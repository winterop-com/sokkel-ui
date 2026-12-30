'use client'

import { TriangleAlert } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'

import { useScrollStop } from '../hooks/use-scroll-stop'
import { SCROLL_STOP } from '../hooks/use-scroll-stop.shared'
import { cn } from '../lib/cn'
import { PaneHeader } from './PaneHeader'

/** The look of a section's body or edge: plain, the dot grid of a graph, or a problem. */
export type SectionTone = 'plain' | 'graph' | 'critical'

// The graph canvas's ground and its dots, on the canvas's 18px grid.
const GRAPH = 'bg-canvas bg-[radial-gradient(circle,var(--panel-dot)_1px,transparent_1px)] bg-[length:18px_18px] bg-center'

export interface SectionProps {
    title: ReactNode
    /** A count or a short fact beside the title, in a more muted style. */
    meta?: ReactNode
    /** A sentence under the title that tells what is in this part of the page. */
    description?: ReactNode
    /** Controls at the right end of the heading. */
    actions?: ReactNode
    variant?: 'flat' | 'boxed'
    /**
     * `graph` puts the body on the dot grid of a graph canvas, for a drawing without its own background.
     * `critical` draws a line in the critical tone across the top, and a warning mark before the title.
     */
    tone?: SectionTone
    /** The id of the heading. The heading always labels the section, also without this id. */
    headingId?: string
    /** Removes the padding, for content that fills the box to its edges, such as a list or a graph. */
    flush?: boolean
    /** The box takes the height of its container, and its body scrolls inside it, as for an editor or a preview pane. */
    fill?: boolean
    children: ReactNode
    className?: string
    /** Classes for the body, for the layout of its content. */
    bodyClassName?: string
}

/**
 * A part of a page with a title.
 *
 * `boxed`, the default, is a surface with a border, and its head is a separate bar. The title has the
 * style of a table's column heads, but in the text color and without a change of case. Thus the head of
 * every box looks the same, and a title can be a name, such as that of a job. A count beside the title has
 * the look of the count in a page header. `flat` is a heading above a line with the content on the page's
 * own background, for the few pages that need it.
 *
 * Both can have actions at the right end of the heading, and a count or a fact beside the title. A
 * `description` under the title tells what is in the part. The heading labels the section. A `tone` shows
 * the body as the canvas of a graph, or marks the section as critical.
 *
 * The border and background of the box are those of a framed DataTable and of a card. Its head is as tall
 * as the head row of a listing. Thus they look correct together in every theme.
 */
export function Section({
    title,
    meta,
    description,
    actions,
    variant = 'boxed',
    tone = 'plain',
    headingId: givenId,
    flush = false,
    fill = false,
    children,
    className,
    bodyClassName,
}: SectionProps) {
    const ownId = useId()
    const headingId = givenId ?? ownId
    const [scroller, setScroller] = useState<HTMLElement | null>(null)
    const stop = useScrollStop(scroller)
    const critical = tone === 'critical'
    const mark = critical ? <TriangleAlert aria-hidden className="size-4 shrink-0 text-critical" /> : undefined
    const toned = tone === 'plain' ? undefined : tone
    if (variant === 'boxed') {
        return (
            <section
                aria-labelledby={headingId}
                data-tone={toned}
                className={cn(
                    'overflow-hidden rounded-surface border border-border-strong bg-card',
                    critical && 'border-t-2 border-t-critical',
                    fill ? 'flex min-h-0 min-w-0 flex-col' : 'shrink-0',
                    className,
                )}
            >
                <PaneHeader
                    variant="panel"
                    title={title}
                    headingId={headingId}
                    start={mark}
                    meta={meta}
                    description={description}
                    actions={actions}
                />
                <div
                    ref={fill ? setScroller : undefined}
                    tabIndex={fill ? stop : undefined}
                    className={cn(
                        !flush && 'p-(--density-panel-pad)',
                        tone === 'graph' && GRAPH,
                        fill && cn('min-h-0 flex-1 overflow-auto', SCROLL_STOP),
                        bodyClassName,
                    )}
                >
                    {children}
                </div>
            </section>
        )
    }
    return (
        <section aria-labelledby={headingId} data-tone={toned} className={cn('flex flex-col gap-(--density-section-gap)', className)}>
            <PaneHeader
                title={title}
                headingId={headingId}
                start={mark}
                meta={meta}
                description={description}
                actions={actions}
                inset={false}
                className={critical ? 'border-critical' : undefined}
            />
            <div className={cn(tone === 'graph' && ['rounded-surface', GRAPH], bodyClassName)}>{children}</div>
        </section>
    )
}

export type SurfaceTone = 'card' | 'well' | 'inset'

const SURFACE_TONE: Record<SurfaceTone, string> = {
    card: 'border-border-strong bg-card',
    well: 'border-border bg-panel-ground',
    inset: 'border-border bg-background',
}

export interface SurfaceProps extends ComponentProps<'div'> {
    /**
     * `card` raises the content on the background of a card. `well` puts it on the background of a panel,
     * and `inset` on that of the page.
     */
    tone?: SurfaceTone
    /** Adds the panel padding of the density, for fields or text and not for a list or a graph. */
    pad?: boolean
    children: ReactNode
}

/**
 * A surface with a border and no heading, for content such as a graph, a list or a group of fields. It
 * clips nothing, so the full focus ring of a control at its edge shows. Without padding, its first and
 * last children take its corners, so that content at the edge keeps them. It takes a `ref` and the props
 * of a div, so that a surface that scrolls (a log) can follow its own scroll.
 */
export function Surface({ tone = 'card', pad = false, children, className, ...props }: SurfaceProps) {
    return (
        <div
            {...props}
            data-tone={tone}
            className={cn(
                'rounded-surface border',
                SURFACE_TONE[tone],
                pad ? 'p-(--density-panel-pad)' : '[&>:first-child]:rounded-t-[inherit] [&>:last-child]:rounded-b-[inherit]',
                className,
            )}
        >
            {children}
        </div>
    )
}
