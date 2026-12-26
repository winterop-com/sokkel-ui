'use client'

import { useEffect, useRef, type ReactNode } from 'react'

import { useWords } from '@winterop-com/sokkel-ui/lib/words'

import { sessionWrite, type SessionWritten, type TerminalEntry } from './session'
import { TerminalView, type TerminalHandle } from './TerminalView'
import { TERMINAL_PART } from './Terminal.shared'

export { TERMINAL_MESSAGES, TERMINAL_PART, TERMINAL_WORDS } from './Terminal.shared'

export type { TerminalEntry } from './session'

export interface TerminalWords {
    copy: string
    copied: string
    clear: string
    latest: string
    exited: (code: number) => string
}

// xterm draws no cursor until the terminal is focused, typed into or switches screens, so showing it
// also switches to the normal screen, where a read-only terminal already is.
const SHOW_CURSOR = '\u001b[?1047l\u001b[?25h'
const HIDE_CURSOR = '\u001b[?25l'

export interface TerminalProps {
    entries: readonly TerminalEntry[]
    /** The text in the title bar, which tells what runs here: a host, a job, a shell. */
    title?: ReactNode
    prompt?: string
    streaming?: boolean
    onClear?: () => void
    /** More controls in the title bar. */
    actions?: ReactNode
    /** A fixed number of rows, which sets the height of the terminal. Without it, the terminal fills its given height. */
    rows?: number
    className?: string
    words?: Partial<TerminalWords>
}

/**
 * A terminal that shows commands and their output. It has a title bar with copy and clear. Each command comes
 * after its prompt, and its output shows escape codes as colors. It uses the same engine as `TerminalView`.
 *
 * While `streaming`, the output can arrive in parts, and the terminal writes only the new part. The view
 * follows the newest line, unless the user scrolled up. A button then goes back to the newest line. A cursor
 * is after the last character. A carriage return draws its line again, as for a progress bar.
 *
 * The terminal does not read an entry again when it is the same object. Thus a new part in a long session
 * needs work only for the entry that changed.
 */
export function Terminal({
    entries,
    title,
    prompt = '$',
    streaming = false,
    onClear,
    actions,
    rows,
    className,
    words: given,
}: TerminalProps) {
    const view = useRef<TerminalHandle>(null)
    const written = useRef<SessionWritten | undefined>(undefined)
    const words = useWords(TERMINAL_PART, given)
    const exited = words.exited

    // The view disposes its engine when its effects are cleaned up and makes an empty one when they
    // run again, so nothing counts as written until the text is written to the new one.
    useEffect(
        () => () => {
            written.current = undefined
        },
        [],
    )

    useEffect(() => {
        const handle = view.current
        if (handle === null) return
        const before = written.current
        const next = sessionWrite(before, entries, prompt, exited)
        if (next.reset) handle.reset()
        if (next.reset || before === undefined || !before.texts.some((text) => text !== ''))
            handle.write(streaming ? SHOW_CURSOR : HIDE_CURSOR)
        if (next.data !== '') handle.write(next.data)
        written.current = next.written
        // The cursor is written with the text that changes it; `streaming` alone follows below.
        // oxlint-disable-next-line react/exhaustive-deps
    }, [entries, prompt, exited])

    const firstStreaming = useRef(true)
    useEffect(() => {
        if (firstStreaming.current) {
            firstStreaming.current = false
            return
        }
        view.current?.write(streaming ? SHOW_CURSOR : HIDE_CURSOR)
    }, [streaming])

    return (
        <TerminalView
            ref={view}
            readOnly
            cursorBlink={false}
            title={title ?? ''}
            actions={actions}
            onClear={onClear}
            rows={rows}
            className={className}
            words={words}
        />
    )
}
