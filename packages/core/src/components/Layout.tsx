import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '../lib/cn'
import { FieldRows } from './field-rows'

/**
 * The gaps between the cells of a layout, smallest to largest. For a gap between two steps, use the
 * smaller step, which keeps the library's density. `page` is the density's gap between a page's
 * sections. `section` is its gap between a section's head and body. `inspector` is its gap between
 * a list and its inspector. Thus all three are smaller with compact density.
 */
export const GAP = {
    none: 'gap-0',
    '3xs': 'gap-0.5',
    '2xs': 'gap-1',
    xs: 'gap-1.5',
    sm: 'gap-2',
    md: 'gap-3',
    lg: 'gap-4',
    xl: 'gap-6',
    '2xl': 'gap-8',
    '3xl': 'gap-10',
    page: 'gap-(--density-page-gap)',
    section: 'gap-(--density-section-gap)',
    inspector: 'gap-(--density-inspector-gap)',
} as const

export type Gap = keyof typeof GAP

/** The gap between wrapped lines alone, for a row or a grid whose lines sit further apart than its cells. */
const ROW_GAP: Record<Gap, string> = {
    none: 'gap-y-0',
    '3xs': 'gap-y-0.5',
    '2xs': 'gap-y-1',
    xs: 'gap-y-1.5',
    sm: 'gap-y-2',
    md: 'gap-y-3',
    lg: 'gap-y-4',
    xl: 'gap-y-6',
    '2xl': 'gap-y-8',
    '3xl': 'gap-y-10',
    page: 'gap-y-(--density-page-gap)',
    section: 'gap-y-(--density-section-gap)',
    inspector: 'gap-y-(--density-inspector-gap)',
}

/** The window widths where a layout can change: 40, 48, 64 and 80rem. */
export type Breakpoint = 'sm' | 'md' | 'lg' | 'xl'

/**
 * The widths of a room where a layout can change: 24, 28, 32, 36, 42 and 48rem. A room is the
 * nearest layout above with `room`. Thus a part adapts to the space that it has, and not to the
 * window.
 */
export type RoomSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl'

/** Hidden below the window width, shown from it: an aside a phone has no room for. */
const FROM: Record<Breakpoint, string> = {
    sm: 'max-sm:hidden',
    md: 'max-md:hidden',
    lg: 'max-lg:hidden',
    xl: 'max-xl:hidden',
}

/** Hidden while the room is narrower than the size. */
const FROM_ROOM: Record<RoomSize, string> = {
    sm: '@max-sm:hidden',
    md: '@max-md:hidden',
    lg: '@max-lg:hidden',
    xl: '@max-xl:hidden',
    '2xl': '@max-2xl:hidden',
    '3xl': '@max-3xl:hidden',
}

/** A row's cells stacked one under the other while the room is narrower than the size. */
const STACK_BELOW_ROOM: Record<RoomSize, string> = {
    sm: '@max-sm:flex-col @max-sm:items-stretch',
    md: '@max-md:flex-col @max-md:items-stretch',
    lg: '@max-lg:flex-col @max-lg:items-stretch',
    xl: '@max-xl:flex-col @max-xl:items-stretch',
    '2xl': '@max-2xl:flex-col @max-2xl:items-stretch',
    '3xl': '@max-3xl:flex-col @max-3xl:items-stretch',
}

/** A row's cells stacked one under the other below the window width, each as wide as the row. */
const STACK_BELOW: Record<Breakpoint, string> = {
    sm: 'max-sm:flex-col max-sm:items-stretch',
    md: 'max-md:flex-col max-md:items-stretch',
    lg: 'max-lg:flex-col max-lg:items-stretch',
    xl: 'max-xl:flex-col max-xl:items-stretch',
}

const ALIGN = {
    start: 'items-start',
    center: 'items-center',
    end: 'items-end',
    baseline: 'items-baseline',
    stretch: 'items-stretch',
} as const

const JUSTIFY = {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
    between: 'justify-between',
} as const

/** The element that a layout renders, for the document's outline. */
type As = 'div' | 'span' | 'p' | 'label' | 'section' | 'ul' | 'ol' | 'li' | 'dl' | 'nav' | 'header' | 'footer' | 'form' | 'main' | 'aside'

/** A layout passes the element's own attributes to it, such as an id, `dir`, a role, data attributes or a form's submit handler. */
interface Base extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'className'> {
    children?: ReactNode
    gap?: Gap
    as?: As
    /** Hides the layout below this window width and shows it from that width. Use it for a page's own structure. */
    from?: Breakpoint
    /** Hides the layout while its room is narrower than this. Use it for a part inside a component. */
    fromRoom?: RoomSize
    /**
     * Makes this layout a room. The parts inside it that adapt to the width of a room measure this
     * one. A room gets its width from its place, never from its content. Thus it is correct for a
     * page body, a panel, or a cell that fills its share of a row.
     */
    room?: boolean
    className?: string
}

/** The classes every layout takes from `from`, `fromRoom` and `room`. */
function shown({ from, fromRoom, room }: Pick<Base, 'from' | 'fromRoom' | 'room'>) {
    return cn(from !== undefined && FROM[from], fromRoom !== undefined && FROM_ROOM[fromRoom], room === true && '@container')
}

export type StackProps = Base & { align?: keyof typeof ALIGN; justify?: keyof typeof JUSTIFY; reverse?: boolean }

/**
 * Cells one under the other, each as wide as the stack. The stack itself can shrink below the width
 * of its content. Thus in a row or a grid, it shrinks and does not make its container wider.
 * `justify` places the cells along a stack that is taller than they are, such as at its foot.
 * `reverse` draws the last cell first, so that a scrolling stack opens at its end, as in a chat.
 */
export function Stack({
    children,
    gap = 'md',
    align = 'stretch',
    justify = 'start',
    reverse = false,
    as: Tag = 'div',
    from,
    fromRoom,
    room,
    className,
    ...props
}: StackProps) {
    return (
        <Tag
            {...props}
            className={cn(
                'flex min-w-0',
                reverse ? 'flex-col-reverse' : 'flex-col',
                GAP[gap],
                ALIGN[align],
                justify !== 'start' && JUSTIFY[justify],
                shown({ from, fromRoom, room }),
                className,
            )}
        >
            {children}
        </Tag>
    )
}

export type RowProps = Base & {
    align?: keyof typeof ALIGN
    justify?: keyof typeof JUSTIFY
    wrap?: boolean
    rowGap?: Gap
    inline?: boolean
    /** Puts the cells one under the other below this window width. Use it for a page's own structure. */
    stackBelow?: Breakpoint
    /** Puts the cells one under the other while the row's room is narrower than this. Use it for a part inside a component. */
    stackBelowRoom?: RoomSize
}

/**
 * Cells side by side, centered on one line. `wrap` lets them continue on more lines when the row
 * has no more room, and `rowGap` sets the space between those lines. Without `wrap`, a cell that
 * truncates shrinks first, while icons, avatars and buttons keep their width. If a row must shrink
 * inside another row, give it `min-w-0`. `justify="between"` puts the first cell at the start and
 * the last cell at the end.
 *
 * `stackBelow` puts the cells one under the other below a window width, such as a page's list and
 * its detail on a phone. `stackBelowRoom` does the same while the row's room is narrow. Use it for
 * a row in a component that can be in a side panel or on a full page. `inline` gives the row the
 * size of a piece of text, for use in a sentence.
 */
export function Row({
    children,
    gap = 'sm',
    rowGap,
    align = 'center',
    justify = 'start',
    wrap = false,
    inline = false,
    stackBelow,
    stackBelowRoom,
    as: Tag = 'div',
    from,
    fromRoom,
    room,
    className,
    ...props
}: RowProps) {
    return (
        <Tag
            {...props}
            className={cn(
                inline ? 'inline-flex' : 'flex',
                wrap && 'flex-wrap',
                GAP[gap],
                rowGap !== undefined && ROW_GAP[rowGap],
                ALIGN[align],
                JUSTIFY[justify],
                stackBelow !== undefined && STACK_BELOW[stackBelow],
                stackBelowRoom !== undefined && STACK_BELOW_ROOM[stackBelowRoom],
                shown({ from, fromRoom, room }),
                className,
            )}
        >
            {children}
        </Tag>
    )
}

export type CenterProps = Omit<Base, 'gap'>

/** One cell in the center of its room, horizontally and vertically, such as an icon in its tile or a line in an empty area. */
export function Center({ children, as: Tag = 'div', from, fromRoom, room, className, ...props }: CenterProps) {
    return (
        <Tag {...props} className={cn('flex items-center justify-center', shown({ from, fromRoom, room }), className)}>
            {children}
        </Tag>
    )
}

/** The narrowest a column may get before the grid drops one: a figure's tile, short fields, cards, wide panels. */
const MIN = { '2xs': '5rem', xs: '7.5rem', sm: '10rem', md: '14rem', lg: '18rem', xl: '28rem' } as const

/** Each gap as a length, for the grid to subtract from its width when it divides it into columns. */
const GAP_LENGTH: Record<Gap, string> = {
    none: '0px',
    '3xs': 'calc(var(--spacing) * 0.5)',
    '2xs': 'calc(var(--spacing) * 1)',
    xs: 'calc(var(--spacing) * 1.5)',
    sm: 'calc(var(--spacing) * 2)',
    md: 'calc(var(--spacing) * 3)',
    lg: 'calc(var(--spacing) * 4)',
    xl: 'calc(var(--spacing) * 6)',
    '2xl': 'calc(var(--spacing) * 8)',
    '3xl': 'calc(var(--spacing) * 10)',
    page: 'var(--density-page-gap)',
    section: 'var(--density-section-gap)',
    inspector: 'var(--density-inspector-gap)',
}

export type ColumnsProps = Base & {
    count?: 2 | 3 | 4 | 6 | 'fill'
    min?: keyof typeof MIN
    align?: 'start' | 'stretch'
    rowGap?: Gap
    /**
     * Aligns the fields in the grid. Each `Field` shares the rows for its label, description,
     * control and help with the fields beside it. Thus the controls of a row align when one field
     * has a description and the next one has none. Every cell must then be a field.
     */
    fields?: boolean
}

/**
 * Cells in a grid of equal columns. There are up to `count` side by side, and fewer in a narrower
 * room, down to one, so that no column is narrower than `min`. `count="fill"` sets no limit: there
 * are as many columns as fit, for a gallery of tiles. The columns depend on the room of the grid,
 * not on the window. Thus a grid in a side panel has one column, while the same grid on a page has
 * more. With `fields`, the controls of the fields in a row align.
 */
export function Columns({
    children,
    count = 2,
    min = 'md',
    gap = 'xl',
    rowGap,
    align = 'stretch',
    as: Tag = 'div',
    from,
    fromRoom,
    room,
    fields = false,
    className,
    style,
    ...props
}: ColumnsProps) {
    const track =
        count === 'fill'
            ? `minmax(min(${MIN[min]}, 100%), 1fr)`
            : `minmax(max(min(${MIN[min]}, 100%), calc((100% - ${String(count - 1)} * ${GAP_LENGTH[gap]}) / ${String(count)})), 1fr)`
    // Lined-up fields keep the room between their rows as their own foot, since the grid's row gap
    // would also fall between the rows each field spans.
    const between = GAP_LENGTH[rowGap ?? gap]
    const grid = (
        <Tag
            {...props}
            style={{
                gridTemplateColumns: `repeat(auto-fill, ${track})`,
                ...(fields ? { rowGap: 0, marginBottom: `calc(-1 * ${between})` } : undefined),
                ...style,
            }}
            className={cn(
                'grid min-w-0 [:where(&>*)]:min-w-0',
                GAP[gap],
                rowGap !== undefined && ROW_GAP[rowGap],
                align === 'start' && 'items-start',
                shown({ from, fromRoom, room }),
                className,
            )}
        >
            {children}
        </Tag>
    )
    // A grid inside lined-up fields that lines up none of its own leaves its fields as they are.
    return <FieldRows.Provider value={fields ? between : null}>{grid}</FieldRows.Provider>
}

/** The aside's width: a fixed width, or `third`, a third of the room beside two thirds of main content. */
const ASIDE = {
    sm: '@3xl:grid-cols-[minmax(0,1fr)_16rem]',
    md: '@3xl:grid-cols-[minmax(0,1fr)_20rem]',
    lg: '@3xl:grid-cols-[minmax(0,1fr)_24rem]',
    third: '@3xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]',
} as const

const ASIDE_START = {
    sm: '@3xl:grid-cols-[16rem_minmax(0,1fr)]',
    md: '@3xl:grid-cols-[20rem_minmax(0,1fr)]',
    lg: '@3xl:grid-cols-[24rem_minmax(0,1fr)]',
    third: '@3xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]',
} as const

export interface SplitProps {
    children: ReactNode
    aside: ReactNode
    side?: 'start' | 'end'
    width?: keyof typeof ASIDE
    gap?: Gap
    align?: 'start' | 'stretch'
    className?: string
}

/**
 * The main content with an aside beside it, such as details, help or a summary. When the container
 * is too narrow for both, the aside goes under the main content, or above it when `side` is the
 * start. Side by side, the two keep their own heights. `align="stretch"` gives them the same
 * height, for two boxes on a page.
 */
export function Split({ children, aside, side = 'end', width = 'md', gap = 'xl', align = 'start', className }: SplitProps) {
    return (
        <div className="@container min-w-0">
            <div
                className={cn(
                    'grid grid-cols-1 [:where(&>*)]:min-w-0',
                    align === 'start' ? 'items-start' : '*:flex *:*:flex-1 *:flex-col',
                    side === 'end' ? ASIDE[width] : ASIDE_START[width],
                    GAP[gap],
                    className,
                )}
            >
                {side === 'start' && <aside>{aside}</aside>}
                <div>{children}</div>
                {side === 'end' && <aside>{aside}</aside>}
            </div>
        </div>
    )
}

export type FillProps = Omit<Base, 'gap'> & { scroll?: boolean }

/**
 * The cell that takes the rest of the room in a stack or a row. Examples are a list under a header
 * or an editor beside a toolbar. `scroll` scrolls the content that does not fit inside the cell, so
 * that the page around it does not move.
 */
export function Fill({ children, scroll = false, as: Tag = 'div', from, fromRoom, room, className, ...props }: FillProps) {
    return (
        <Tag {...props} className={cn('min-h-0 min-w-0 flex-1', scroll && 'overflow-y-auto', shown({ from, fromRoom, room }), className)}>
            {children}
        </Tag>
    )
}
