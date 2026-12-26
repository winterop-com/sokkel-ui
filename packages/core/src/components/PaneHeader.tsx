import type { ReactNode } from 'react'

import { cn } from '../lib/cn'

const GROUND = {
    panel: 'border-section-head-line bg-section-head-ground',
    plain: 'border-border',
} as const

// Every title is set in the heading face and the section heads' ink, which a theme may change.
const TITLE = {
    panel: 'truncate font-heading text-head text-section-head-ink',
    plain: 'truncate font-heading text-section-title text-section-head-ink',
    large: 'font-heading text-detail-title text-pretty break-words text-section-head-ink',
} as const

export interface PaneHeaderProps {
    title?: ReactNode
    /** The heading's level in the page's outline. */
    as?: 'h1' | 'h2' | 'h3' | 'p'
    /** The heading's id, so that the pane can refer to it with `aria-labelledby`. */
    headingId?: string
    /**
     * A count or a short fact beside the title. It is quieter than the title, like the count of a
     * page header, in the body face with tabular figures.
     */
    meta?: ReactNode
    /**
     * A sentence under the title that tells what is in the pane. It is in a `<p>`, so it takes only
     * phrasing content (text, links, inline marks). Use `children` for chips or a row.
     */
    description?: ReactNode
    /** The code that addresses the thing, above the title in the code face. */
    code?: ReactNode
    /** Controls before the title, such as a back button or a pane's own tools. */
    start?: ReactNode
    /** Controls at the right end. */
    actions?: ReactNode
    /** A line under the title, such as chips or labels. */
    children?: ReactNode
    variant?: keyof typeof GROUND
    size?: 'md' | 'lg'
    /** Whether the strip has padding at its sides. */
    inset?: boolean
    className?: string
}

/**
 * The strip across the top of a pane, with a line under it. It has the pane's title, controls
 * before the title, such as a back button, and actions at its right end. A pane that has only tools
 * omits the title.
 *
 * `panel` is the head of a boxed section. It has the background of section heads with their line,
 * and its title looks like a table's column heads. `plain` has the pane's own background.
 * `size="lg"` is the head for the detail of one thing. Its code is above a larger title that wraps,
 * and `children` (chips, labels) are on a line under it. `inset={false}` removes the side padding,
 * for a head at the page's own edge.
 *
 * `description` is a sentence under the title that tells what is in the pane, and the strip becomes
 * taller for it. On a narrow head, a `meta` that does not fit beside the title goes under it, so
 * that it never covers the actions. If the actions do not leave sufficient room for the title, they
 * go under it, as on a phone. They wrap onto more lines when they are wider than the strip itself.
 */
export function PaneHeader({
    title,
    as: Heading = 'h2',
    headingId,
    meta,
    description,
    code,
    start,
    actions,
    children,
    variant = 'plain',
    size = 'md',
    inset = true,
    className,
}: PaneHeaderProps) {
    const large = size === 'lg'
    const titled = title !== undefined || code !== undefined || children !== undefined
    const described = description !== undefined
    return (
        <header
            className={cn(
                'flex min-h-(--density-panel-head) shrink-0 flex-wrap items-center gap-2 border-b',
                GROUND[variant],
                inset && (large ? 'px-4' : 'px-(--density-panel-pad)'),
                large && 'items-start py-3',
                described && !large && 'items-start py-2',
                className,
            )}
        >
            {start !== undefined && <div className="flex shrink-0 items-center gap-0.5">{start}</div>}
            {titled && (
                // The actions stay beside the title while it has 10rem or its own width, and go under it otherwise.
                <div className={cn('flex max-w-max min-w-0 grow basis-40 flex-col', large && 'gap-2', !large && !described && 'py-1')}>
                    {code !== undefined && <span className="truncate font-mono text-xs text-muted-foreground">{code}</span>}
                    {title !== undefined && (
                        // The meta stays beside the title while both fit with the title at 6rem or its
                        // own width, and drops under it otherwise, cut short where it is wider still.
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2">
                            <Heading id={headingId} className={cn('max-w-max min-w-0 grow basis-24', TITLE[large ? 'large' : variant])}>
                                {title}
                            </Heading>
                            {meta !== undefined && (
                                <span className="min-w-0 truncate text-help text-muted-foreground tabular-nums">{meta}</span>
                            )}
                        </div>
                    )}
                    {described && <p className="text-help text-pretty text-muted-foreground">{description}</p>}
                    {children !== undefined && <div className="flex flex-wrap items-center gap-1.5">{children}</div>}
                </div>
            )}
            {/* Actions wider than the whole strip wrap onto lines of their own, from the end, rather than run past its edge. */}
            {actions !== undefined && (
                <div className="ml-auto flex max-w-full shrink-0 flex-wrap items-center justify-end gap-1">{actions}</div>
            )}
        </header>
    )
}
