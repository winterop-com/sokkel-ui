'use client'

import { Code2, Image } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { cssPixels } from '../lib/css-pixels'
import { CopyButton } from './CopyButton'
import { mermaidConfig, plotVariables } from './mermaid-config'
import { useWindowedPane, WindowedPane, WindowedPaneButton } from './WindowedPane'
import { MERMAID_DIAGRAM_PART, lookKey, namedSvg } from './MermaidDiagram.shared'

export { MERMAID_DIAGRAM_PART, MERMAID_DIAGRAM_WORDS, lookKey } from './MermaidDiagram.shared'

let count = 0

/** A key that changes whenever the document's scheme, theme or inline token overrides change; empty outside a page. */
function useLook(): string {
    const read = () => {
        if (typeof document === 'undefined') return ''
        const root = document.documentElement
        return lookKey(root.className, root.getAttribute('data-theme'), root.getAttribute('style'))
    }
    const [look, setLook] = useState(read)
    useEffect(() => {
        const observer = new MutationObserver(() => setLook(read()))
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] })
        return () => observer.disconnect()
    }, [])
    return look
}

/** A token's color as hex, read back from a painted pixel, since mermaid takes no other form. */
function tokenHex(name: string, probe: HTMLElement, context: CanvasRenderingContext2D): string {
    probe.style.color = `var(--${name})`
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = getComputedStyle(probe).color
    context.fillRect(0, 0, 1, 1)
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data
    return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

/**
 * Mermaid's theme variables from the tokens and typeface where the diagram sits, so a theme or face
 * scoped to an element around it reaches it too. Its text is small text, `--text-xs`, in pixels.
 */
function themeVariables(host: HTMLElement): Record<string, unknown> {
    const probe = document.createElement('span')
    probe.hidden = true
    host.append(probe)
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    try {
        if (context === null) return {}
        const hex = (name: string) => tokenHex(name, probe, context)
        probe.style.fontFamily = 'var(--font-sans)'
        probe.style.fontSize = 'var(--text-xs)'
        const face = getComputedStyle(probe)
        return {
            fontFamily: face.fontFamily,
            fontSize: face.fontSize,
            background: hex('card'),
            primaryColor: hex('secondary'),
            primaryTextColor: hex('foreground'),
            nodeTextColor: hex('foreground'),
            primaryBorderColor: hex('border-strong'),
            secondaryColor: hex('muted'),
            secondaryTextColor: hex('foreground'),
            secondaryBorderColor: hex('border-strong'),
            tertiaryColor: hex('card'),
            tertiaryTextColor: hex('foreground'),
            tertiaryBorderColor: hex('border'),
            lineColor: hex('muted-foreground'),
            textColor: hex('foreground'),
            mainBkg: hex('secondary'),
            nodeBorder: hex('border-strong'),
            clusterBkg: hex('muted'),
            clusterBorder: hex('border'),
            edgeLabelBackground: hex('card'),
            titleColor: hex('foreground'),
            noteBkgColor: hex('muted'),
            noteTextColor: hex('foreground'),
            noteBorderColor: hex('border-strong'),
            actorBkg: hex('secondary'),
            actorBorder: hex('border-strong'),
            actorTextColor: hex('foreground'),
            signalColor: hex('muted-foreground'),
            signalTextColor: hex('foreground'),
            ...plotVariables(hex),
        }
    } finally {
        probe.remove()
    }
}

/** A drawn diagram: its SVG and the least width the window shows it at, in pixels. */
interface Drawn {
    svg: string
    least: number
}

/**
 * Draws the diagram. Its labels are `--text-xs`; in the window it shrinks only until they are
 * `--text-2xs`, the smallest text the tokens have, so `least` is its own width at that scale.
 */
async function render(code: string, host: HTMLElement): Promise<Drawn> {
    const mermaid = (await import('mermaid')).default
    mermaid.initialize(mermaidConfig(themeVariables(host)))
    // Parsing first refuses bad source before mermaid draws its own error graphic into the page.
    await mermaid.parse(code)
    count += 1
    const { svg } = await mermaid.render(`winterop-mermaid-${count}`, code)
    const width = Number(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) [\d.]+"/.exec(svg)?.[1] ?? 0)
    const scale = cssPixels('var(--text-2xs)', 11, host) / cssPixels('var(--text-xs)', 13, host)
    return { svg, least: Math.round(width * Math.min(1, scale)) }
}

export interface MermaidDiagramWords {
    source: string
    diagram: string
    failed: string
    /** The expand button's label. */
    expand: string
    /** The window's close button's label. */
    close: string
    /** The text in the diagram's place while it is open in the window. */
    away: string
    /** The copy button's label, and its label for a moment after a press. */
    copy: string
    copied: string
}

export interface MermaidDiagramProps {
    code: string
    streaming?: boolean
    /** The window's title when the diagram is expanded. The default is `Diagram`. */
    title?: ReactNode
    /** Opens the diagram in the window at the start. */
    defaultExpanded?: boolean
    words?: Partial<MermaidDiagramWords>
}

/**
 * A mermaid diagram in the colors and typeface of the current theme. It draws again when the
 * scheme, the theme or a token override changes. The source shows while the diagram loads, while it
 * streams, and when it does not parse. A toggle changes between the diagram and the source. Mermaid
 * loads the first time that a diagram is drawn.
 *
 * The full diagram always shows. A diagram that is wider than its box shrinks to fit it, so that no
 * part is cut off at any width. An expand button beside the toggle opens the diagram near full
 * screen through `WindowedPane`. There it is as large as the window permits, and its labels are
 * never smaller than the smallest text size. Thus a person can read a wide diagram there, and pan
 * it where the window is narrower. Escape or the close button closes the window.
 */
export function MermaidDiagram({ code, streaming = false, title, defaultExpanded = false, words: given }: MermaidDiagramProps) {
    const words = useWords(MERMAID_DIAGRAM_PART, given)
    const look = useLook()
    const host = useRef<HTMLDivElement>(null)
    const [drawn, setDrawn] = useState<Drawn | null>(null)
    const [failed, setFailed] = useState(false)
    const [source, setSource] = useState(false)

    useEffect(() => {
        if (streaming || host.current === null) return
        let cancelled = false
        render(code, host.current).then(
            (out) => {
                if (cancelled) return
                setFailed(false)
                setDrawn(out)
            },
            () => {
                if (cancelled) return
                setFailed(true)
                setDrawn(null)
            },
        )
        return () => {
            cancelled = true
        }
    }, [code, look, streaming])

    return (
        <div ref={host} className="min-w-0">
            <WindowedPane
                title={title ?? words.diagram}
                button="none"
                defaultOpen={defaultExpanded}
                words={{ expand: words.expand, close: words.close, away: words.away }}
            >
                <Diagram
                    code={code}
                    drawn={drawn}
                    failed={failed}
                    streaming={streaming}
                    source={source}
                    setSource={setSource}
                    words={words}
                />
            </WindowedPane>
        </div>
    )
}

/** The diagram's box, in its place or filling the window. */
function Diagram({
    code,
    drawn,
    failed,
    streaming,
    source,
    setSource,
    words,
}: {
    code: string
    drawn: Drawn | null
    failed: boolean
    streaming: boolean
    source: boolean
    setSource: (source: boolean) => void
    words: MermaidDiagramWords
}) {
    const windowed = useWindowedPane()?.windowed === true
    const asSource = streaming || failed || source || drawn === null
    return (
        <div
            className={cn(
                'group/mermaid relative overflow-hidden rounded-surface border border-input dark:bg-input/30',
                windowed && 'flex min-h-0 flex-1 flex-col',
            )}
        >
            <div className="absolute top-2 right-2 z-10 flex items-center gap-1 opacity-0 transition-opacity group-focus-within/mermaid:opacity-100 group-hover/mermaid:opacity-100 pointer-coarse:opacity-100">
                {!failed && !streaming && drawn !== null && (
                    <button
                        type="button"
                        onClick={() => setSource(!source)}
                        className="inline-flex h-6 items-center gap-1 rounded-md bg-background px-2 text-xs text-muted-foreground ring-1 ring-foreground/10 hover:text-foreground"
                    >
                        {source ? <Image className="size-3.5" aria-hidden /> : <Code2 className="size-3.5" aria-hidden />}
                        {source ? words.diagram : words.source}
                    </button>
                )}
                <CopyButton
                    value={code}
                    words={{ copy: words.copy, copied: words.copied }}
                    size="xs"
                    className="bg-background ring-1 ring-foreground/10"
                />
                {!streaming && <WindowedPaneButton className="bg-background ring-1 ring-foreground/10" />}
            </div>
            {failed && <p className="px-3 pt-3 text-xs text-muted-foreground">{words.failed}</p>}
            {asSource ? (
                <pre className={cn('overflow-x-auto p-3 font-mono text-sm leading-relaxed', windowed && 'flex-1')}>
                    <code>{code}</code>
                </pre>
            ) : (
                <div
                    data-slot="mermaid-diagram"
                    className={cn(
                        'flex p-4',
                        '[&_:is(.node,.cluster)_:is(rect,polygon,circle)]:filter-none! [&_:is(.node,.cluster)_rect]:[rx:var(--radius)] [&_:is(.node,.cluster)_rect]:[ry:var(--radius)]',
                        windowed
                            ? 'min-h-0 flex-1 items-center-safe justify-center-safe overflow-auto [&_svg]:size-full [&_svg]:max-w-none! [&_svg]:min-w-(--diagram-least)'
                            : 'justify-center [&_svg]:h-auto [&_svg]:max-w-full',
                    )}
                    style={{ '--diagram-least': `${String(drawn.least)}px` } as CSSProperties}
                    // The SVG comes from mermaid run with `securityLevel: 'strict'` and the style keys locked in `mermaidConfig`.
                    dangerouslySetInnerHTML={{ __html: namedSvg(drawn.svg, words.diagram) }}
                />
            )}
        </div>
    )
}
