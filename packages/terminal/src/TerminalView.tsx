'use client'

import '@xterm/xterm/css/xterm.css'

import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import { Terminal as Xterm } from '@xterm/xterm'
import { ArrowDown, Check, Copy, Eraser } from 'lucide-react'
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'

import { useCopy } from '@winterop-com/sokkel-ui/hooks/use-copy'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

import { hasBox, linkHandler } from './host'
import { useLookKey, type TerminalLook } from './look'
import { readTerminalLook } from './look.shared'
import { TERMINAL_VIEW_PART } from './TerminalView.shared'

export { TERMINAL_VIEW_PART, TERMINAL_VIEW_WORDS } from './TerminalView.shared'

/** The size of a terminal in character cells. */
export interface TerminalSize {
    cols: number
    rows: number
}

/** The functions of a terminal for the app, such as to write the bytes from its connection. */
export interface TerminalHandle {
    /**
     * Writes output with its escape sequences, as a program writes to its terminal. The terminal calls `done`
     * after it has parsed the output. For a fast stream, an app can use this to stop its connection while
     * output waits.
     */
    write: (data: string | Uint8Array, done?: () => void) => void
    /** Clears the scrollback and the screen, but not the line of the cursor, as Ctrl+L does in a shell. */
    clear: () => void
    /** Clears everything, and sets the terminal back to its state at the start. */
    reset: () => void
    focus: () => void
    /** Gives the text in the scrollback and on the screen. A line that wrapped at the width is one line again. */
    text: () => string
    size: () => TerminalSize
}

export interface TerminalViewWords {
    copy: string
    copied: string
    clear: string
    latest: string
}

export interface TerminalViewProps {
    ref?: Ref<TerminalHandle>
    /** Called with keystrokes and pasted text, as the bytes for the program on the other end. */
    onData?: (data: string) => void
    /** Called with the size in cells, when it is first known and each time that the box changes. */
    onResize?: (size: TerminalSize) => void
    /** Called with the title that a program sets with an escape sequence. */
    onTitleChange?: (title: string) => void
    /**
     * Called when the user opens a link in the output, which the terminal found in the text or the program
     * marked. Without it, the link opens in a new tab.
     */
    onLink?: (uri: string, event: MouseEvent) => void
    /**
     * The text in a title bar with copy, which tells what runs here: a host, a job, a shell. Without it, and
     * without `actions` or `onClear`, there is no bar.
     */
    title?: ReactNode
    /** More controls in the title bar. */
    actions?: ReactNode
    /** Called after the clear button in the title bar clears the screen. The button shows only with this handler. */
    onClear?: () => void
    /** Makes the terminal show only output. It accepts no keystrokes and draws no cursor of its own. */
    readOnly?: boolean
    cursorBlink?: boolean
    /** The number of lines that stay above the screen. */
    scrollback?: number
    /** A fixed number of rows, which sets the height of the terminal. Without it, the terminal fills its given height. */
    rows?: number
    autoFocus?: boolean
    className?: string
    words?: Partial<TerminalViewWords>
}

/** Resolves once the look's typeface has loaded in the plain and bold weights the terminal draws with. */
function fontsLoaded(look: TerminalLook): Promise<unknown> {
    const font = `${look.fontSize}px ${look.fontFamily}`
    return Promise.all([document.fonts.load(font), document.fonts.load(`${look.fontWeightBold} ${font}`)]).catch(() => undefined)
}

/** The buffer's text, each line wrapped to the width joined back to the line it continues. */
function bufferText(term: Xterm): string {
    const buffer = term.buffer.active
    const lines: string[] = []
    for (let index = 0; index < buffer.length; index++) {
        const line = buffer.getLine(index)
        if (line === undefined) continue
        const text = line.translateToString(true)
        if (line.isWrapped && lines.length > 0) lines[lines.length - 1] += text
        else lines.push(text)
    }
    while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
    return lines.join('\n')
}

/**
 * An interactive terminal that xterm.js draws. It has the terminal background with the theme's colors, and
 * the terminal face, `--typeface-terminal`. It fills its box, and reports its size in cells when the box
 * changes.
 *
 * It sends keystrokes and pasted text through `onData`, and gets output through the `write` of its handle.
 * The app controls the connection to the program on the other end. The emulation is full, so a program that
 * moves the cursor or uses the full screen looks the same as in any terminal. There is a scrollback, a
 * selection and copy.
 *
 * When the user scrolled up while output arrives, the view does not move, and a button goes back to the
 * newest line.
 */
export function TerminalView({
    ref,
    onData,
    onResize,
    onTitleChange,
    onLink,
    title,
    actions,
    onClear,
    readOnly = false,
    cursorBlink = true,
    scrollback = 5000,
    rows,
    autoFocus = false,
    className,
    words: given,
}: TerminalViewProps) {
    const frame = useRef<HTMLDivElement>(null)
    const host = useRef<HTMLDivElement>(null)
    const term = useRef<Xterm | null>(null)
    const fit = useRef<FitAddon | null>(null)
    /** Output written before the terminal exists, written to it once it does. */
    const pending = useRef<{ data: string | Uint8Array; done?: () => void }[]>([])
    /** Writes the terminal has not yet parsed, and whether it has opened; the frame says it is settling until both are done. */
    const busy = useRef({ writes: 0, open: false })
    const [away, setAway] = useState(false)
    const words = useWords(TERMINAL_VIEW_PART, given)
    const { copied, copy: toClipboard } = useCopy()
    const lookKey = useLookKey()

    const handlers = useRef({ onData, onResize, onTitleChange, onLink })
    handlers.current = { onData, onResize, onTitleChange, onLink }
    const fixedRows = useRef(rows)
    fixedRows.current = rows

    const settle = () => {
        const element = frame.current
        if (element === null) return
        if (busy.current.open && busy.current.writes === 0) element.removeAttribute('data-settling')
        else element.setAttribute('data-settling', '')
    }

    const write = (data: string | Uint8Array, done?: () => void) => {
        const current = term.current
        if (current === null) {
            pending.current.push({ data, done })
            return
        }
        busy.current.writes += 1
        settle()
        current.write(data, () => {
            busy.current.writes -= 1
            settle()
            done?.()
        })
    }

    const fitNow = () => {
        const current = term.current
        const addon = fit.current
        const element = host.current
        if (current === null || addon === null || current.element === undefined || element === null || !hasBox(element)) return
        if (fixedRows.current === undefined) {
            addon.fit()
            return
        }
        const proposed = addon.proposeDimensions()
        const cols = proposed === undefined || Number.isNaN(proposed.cols) ? current.cols : proposed.cols
        if (cols !== current.cols || fixedRows.current !== current.rows) current.resize(cols, fixedRows.current)
    }

    useImperativeHandle(
        ref,
        () => ({
            write,
            clear: () => term.current?.clear(),
            reset: () => {
                pending.current = []
                term.current?.reset()
            },
            focus: () => term.current?.focus(),
            text: () => (term.current === null ? '' : bufferText(term.current)),
            size: () => ({ cols: term.current?.cols ?? 0, rows: term.current?.rows ?? 0 }),
        }),
        // The handle reads the terminal through refs, so one handle serves the component's whole life.
        // oxlint-disable-next-line react/exhaustive-deps
        [],
    )

    useEffect(() => {
        const element = host.current
        if (element === null) return
        const look = readTerminalLook(element)
        const openLink = (uri: string, event: MouseEvent) => {
            if (handlers.current.onLink !== undefined) handlers.current.onLink(uri, event)
            else window.open(uri, '_blank', 'noopener')
        }
        const current = new Xterm({
            ...look,
            cursorBlink,
            cursorInactiveStyle: readOnly ? 'block' : 'outline',
            disableStdin: readOnly,
            scrollback,
            ...(fixedRows.current === undefined ? {} : { rows: fixedRows.current }),
            allowProposedApi: false,
            linkHandler: linkHandler(openLink),
        })
        const addon = new FitAddon()
        current.loadAddon(addon)
        current.loadAddon(new WebLinksAddon((event, uri) => openLink(uri, event)))
        term.current = current
        fit.current = addon
        busy.current = { writes: 0, open: false }
        settle()

        const checkAway = () => {
            const buffer = current.buffer.active
            setAway(buffer.viewportY < buffer.baseY)
        }
        // Whether a size has been reported yet: a hidden terminal reports none until it is shown and fitted.
        let reported = false
        const subscriptions = [
            current.onData((data) => handlers.current.onData?.(data)),
            current.onResize((size) => {
                reported = true
                handlers.current.onResize?.({ cols: size.cols, rows: size.rows })
            }),
            current.onTitleChange((text) => handlers.current.onTitleChange?.(text)),
            current.onScroll(checkAway),
            current.onWriteParsed(checkAway),
        ]
        for (const { data, done } of pending.current) write(data, done)
        pending.current = []

        // Fits the terminal to its box, and reports the first size even when the fit kept xterm's starting one.
        const fitFirst = () => {
            if (!hasBox(element)) return
            const before = { cols: current.cols, rows: current.rows }
            fitNow()
            if (!reported && current.cols === before.cols && current.rows === before.rows) {
                reported = true
                handlers.current.onResize?.({ cols: current.cols, rows: current.rows })
            }
        }

        let alive = true
        let frameId = 0
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(frameId)
            frameId = requestAnimationFrame(fitFirst)
        })
        // xterm measures a cell once, when it opens, so it opens once the typeface has loaded.
        void fontsLoaded(look).then(() => {
            if (!alive) return
            current.open(element)
            fitFirst()
            observer.observe(element)
            if (autoFocus) current.focus()
            busy.current.open = true
            settle()
        })

        return () => {
            alive = false
            cancelAnimationFrame(frameId)
            observer.disconnect()
            for (const subscription of subscriptions) subscription.dispose()
            current.dispose()
            term.current = null
            fit.current = null
        }
        // The terminal is made once; its options follow below without making it again.
        // oxlint-disable-next-line react/exhaustive-deps
    }, [])

    useEffect(() => {
        const current = term.current
        if (current === null) return
        current.options.cursorBlink = cursorBlink
        current.options.disableStdin = readOnly
        current.options.cursorInactiveStyle = readOnly ? 'block' : 'outline'
        current.options.scrollback = scrollback
        fitNow()
        // oxlint-disable-next-line react/exhaustive-deps
    }, [cursorBlink, readOnly, scrollback, rows])

    // The theme, scheme or typeface changed: read the look again and measure the cells anew.
    const firstLook = useRef(true)
    useEffect(() => {
        if (firstLook.current) {
            firstLook.current = false
            return
        }
        const element = host.current
        const current = term.current
        if (element === null || current === null) return
        const look = readTerminalLook(element)
        let alive = true
        void fontsLoaded(look).then(() => {
            if (!alive) return
            current.options.theme = look.theme
            current.options.fontFamily = look.fontFamily
            current.options.fontSize = look.fontSize
            current.options.lineHeight = look.lineHeight
            fitNow()
        })
        return () => {
            alive = false
        }
        // oxlint-disable-next-line react/exhaustive-deps
    }, [lookKey])

    const copy = () => {
        const current = term.current
        if (current === null) return
        const text = current.hasSelection() ? current.getSelection() : bufferText(current)
        toClipboard(text)
    }

    const bar = title !== undefined || actions !== undefined || onClear !== undefined
    const tool =
        'flex size-6 items-center justify-center rounded-sm text-terminal-muted outline-none hover:bg-terminal-foreground/10 hover:text-terminal-foreground focus-visible:outline-focus focus-visible:outline-solid focus-visible:outline-ring'

    return (
        <div
            ref={frame}
            data-settling=""
            className={cn(
                'flex min-h-0 min-w-0 flex-col overflow-hidden rounded-surface border border-terminal-bar bg-terminal font-terminal text-xs leading-5',
                rows === undefined && 'h-full',
                className,
            )}
        >
            {bar && (
                <div className="flex h-8 shrink-0 items-center gap-2 border-b border-terminal-foreground/10 bg-terminal-bar px-3">
                    <span className="min-w-0 flex-1 truncate text-terminal-muted">{title}</span>
                    {actions}
                    <button
                        type="button"
                        aria-label={copied ? words.copied : words.copy}
                        title={copied ? words.copied : words.copy}
                        className={tool}
                        onClick={copy}
                    >
                        {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                    </button>
                    {onClear !== undefined && (
                        <button
                            type="button"
                            aria-label={words.clear}
                            title={words.clear}
                            className={tool}
                            onClick={() => {
                                term.current?.clear()
                                onClear()
                            }}
                        >
                            <Eraser className="size-3.5" aria-hidden />
                        </button>
                    )}
                </div>
            )}
            <div className={cn('relative min-h-0 py-2 pl-3', rows === undefined && 'flex-1')}>
                <div ref={host} className={cn('w-full', rows === undefined && 'h-full')} />
                {away && (
                    <button
                        type="button"
                        onClick={() => {
                            term.current?.scrollToBottom()
                            setAway(false)
                        }}
                        className="absolute right-5 bottom-3 z-10 flex items-center gap-1 rounded-md border border-terminal-foreground/15 bg-terminal-bar px-2 py-1 font-sans text-xs text-terminal-foreground shadow-pop hover:bg-terminal-foreground/10"
                    >
                        <ArrowDown className="size-3.5" aria-hidden />
                        {words.latest}
                    </button>
                )}
            </div>
        </div>
    )
}
