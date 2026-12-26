'use client'

import type { ReactNode } from 'react'

import { useClamped } from '../hooks/use-clamped'
import { cn } from '../lib/cn'
import { TITLE_LINES, type TitleLines } from '../lib/title-lines'
import { codeBreaks, identityOf } from './ItemHeading.shared'

export { codeBreaks, identityOf } from './ItemHeading.shared'

/**
 * The content of a thing's heading: its name, or its code when it has no name. The code is beside
 * or under the heading only when the heading is the name.
 */
export interface Identity {
    heading: ReactNode
    /** The code to show apart from the heading. It is undefined when the code is the heading or there is no code. */
    code?: string
    /** The heading is the code, so it shows in the code face. */
    codeIsHeading: boolean
}

export interface ItemHeadingProps {
    /** The thing's name. Without it, the code is the heading. */
    name?: ReactNode
    /** The code that addresses the thing, in the code face. */
    code?: string
    /** `stacked` puts the code under the name. `inline` puts it beside the name, on one line. */
    variant?: 'stacked' | 'inline'
    /** `panel` is for a card, a list's detail or a side panel. `dialog` is for the head of a dialog or a sheet. */
    size?: 'panel' | 'dialog'
    /**
     * The heading element, from the place of the heading in the page's outline. Use `span` when the
     * heading is inside another heading, such as the title of a dialog or a sheet. The default is
     * `h2` for a panel and `span` for a dialog.
     */
    as?: 'h1' | 'h2' | 'h3' | 'h4' | 'span'
    /**
     * A word before the name in the heading's own face, never in the code face. An example is the
     * "Edit" of a dialog's "Edit nightly-export".
     */
    lead?: ReactNode
    /** An icon before the name, which shows what kind of thing it is. */
    glyph?: ReactNode
    /** Chips after the name, such as a status and tags. With `inline`, they are after the code. */
    chips?: ReactNode
    /** One line under the heading. If it is cut short, it shows its full text on hover. */
    description?: ReactNode
    /** The maximum number of lines for the name. A longer name is cut short. The default is one. */
    lines?: TitleLines
    className?: string
}

const NAME = { panel: 'text-section-title', dialog: 'font-heading text-detail-title' } as const
const GLYPH = { panel: "[&_svg:not([class*='size-'])]:size-4", dialog: "[&_svg:not([class*='size-'])]:size-5" } as const
const SMALL = { panel: 'text-xs', dialog: 'text-sm' } as const

/**
 * The heading of one thing, as `ItemCard` draws it. It is the thing's name, or its code when it has
 * no name. The code shows only once, in the code face, under the name (`stacked`) or beside it on
 * one line (`inline`). A `glyph` can be before the name, `chips` come after it, and a `description`
 * of one line is under it. `size` adapts the heading to a panel or to the head of a dialog.
 *
 * A name, a code or a description that is cut short shows its full text on hover. With `inline`,
 * the name shrinks before the code, and the code keeps at least half the row. With `as="span"`, the
 * default at `size="dialog"`, every part is a `span`. Thus the heading is valid inside another
 * heading, such as the title of `DialogShell`.
 */
export function ItemHeading({
    name,
    code: given,
    variant = 'stacked',
    size = 'panel',
    as,
    lead,
    glyph,
    chips,
    description,
    lines = 1,
    className,
}: ItemHeadingProps) {
    const { heading, code, codeIsHeading } = identityOf(name, given)
    const [nameRef, nameClamped] = useClamped<HTMLElement>()
    const [descriptionRef, descriptionClamped] = useClamped<HTMLSpanElement>()
    const Heading = as ?? (size === 'dialog' ? 'span' : 'h2')
    // A span heading may sit inside another heading, so everything around it is a span too.
    const Box = Heading === 'span' ? 'span' : 'div'
    const hasLead = lead !== undefined && lead !== null && lead !== false
    const inline = variant === 'inline'
    // Beside a glyph every line after the first starts where the name starts.
    const after = glyph !== undefined && 'col-start-2'
    const hasChips = chips !== undefined && chips !== null && chips !== false
    // Inline the code keeps to one line, cut short with its whole on hover; stacked it is never cut, wrapping at its own breaks.
    const codeLine = code !== undefined && (
        <span
            title={inline ? code : undefined}
            className={cn(
                'min-w-0 font-mono font-normal text-muted-foreground',
                SMALL[size],
                inline ? 'max-w-[max(50%,100%_-_--spacing(32))] shrink-0 truncate' : 'break-words',
            )}
        >
            {inline ? code : codeBreaks(code)}
        </span>
    )
    const whole = hasLead && typeof lead === 'string' && typeof heading === 'string' ? `${lead} ${heading}` : heading
    return (
        <Box
            className={cn(
                'grid min-w-0 items-center gap-x-2 gap-y-0.5',
                glyph !== undefined && 'grid-cols-[auto_minmax(0,1fr)]',
                className,
            )}
        >
            {glyph !== undefined && (
                <span aria-hidden className={cn('row-start-1 flex shrink-0 items-center text-muted-foreground', GLYPH[size])}>
                    {glyph}
                </span>
            )}
            <Box className={cn('row-start-1 flex min-w-0 gap-2', after, inline ? 'items-baseline' : 'items-center')}>
                <Heading
                    ref={nameRef}
                    title={nameClamped && typeof whole === 'string' ? whole : undefined}
                    className={cn('min-w-0', NAME[size], TITLE_LINES[lines], codeIsHeading && !hasLead && 'font-mono')}
                >
                    {hasLead ? (
                        <>
                            {lead} <span className={cn(codeIsHeading && 'font-mono')}>{heading}</span>
                        </>
                    ) : (
                        heading
                    )}
                </Heading>
                {inline && codeLine}
                {hasChips && <span className="flex shrink-0 items-center gap-1.5 self-center">{chips}</span>}
            </Box>
            {!inline && codeLine !== undefined && codeLine !== false && <Box className={cn('flex min-w-0', after)}>{codeLine}</Box>}
            {description !== undefined && description !== null && (
                <span
                    ref={descriptionRef}
                    title={descriptionClamped && typeof description === 'string' ? description : undefined}
                    className={cn('block truncate font-normal text-muted-foreground', SMALL[size], after)}
                >
                    {description}
                </span>
            )}
        </Box>
    )
}
