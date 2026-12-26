'use client'

import { Children, createContext, useContext, type MouseEvent, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Link } from './Link'

export interface ListRowProps {
    /** The row's first line, in the body ink. */
    title: ReactNode
    /** The second line under the title, in the muted ink, such as what failed, a place or a count. */
    detail?: ReactNode
    /** Content before the two lines at the icon size, such as a status icon, a dot, or a dot and a mark side by side. */
    icon?: ReactNode
    /** Content at the row's end in the muted ink, such as a time or a chip. Use only plain content when a person can press the row. */
    aside?: ReactNode
    /** Makes the full row a button that opens the row's item on the same page, such as in a detail or a sheet. */
    onPress?: (event: MouseEvent<HTMLButtonElement>) => void
    /** Makes the full row a link to its item. The app's `LinkProvider` draws the link. */
    href?: string
    /** Marks the row whose detail is open, with the accent's light tint. */
    current?: boolean
    /** The text on hover over the row, such as the full text of a title that is cut short, or what a press opens. */
    tooltip?: string
    /** Lets the title and the detail wrap onto more lines. Without it, they end in an ellipsis. */
    wrap?: boolean
    /**
     * Makes the row one shorter line, with the detail beside the title and not under it. Use it for
     * a dense list, such as that of a health panel. Below `md`, the detail stays on its own line
     * under the title, so that a long title never hides it. There, a dense row that a person can
     * press has the height of a touch target, which has room for both lines.
     */
    dense?: boolean
    /** Shows the title in the code face, for a code value such as a job, a host or a key. */
    mono?: boolean
    className?: string
}

/** How the rows sit, from their `ListRows`: boxed, or flush at a panel's inset or at a card's. */
const FlushContext = createContext<false | ListRowsInset>(false)

const ROW = 'flex w-full min-w-0 items-center gap-3 text-start'
const BOXED = 'rounded-control px-2.5'
const FLUSH: Record<ListRowsInset, string> = {
    panel: 'px-(--density-panel-pad)',
    card: 'px-[var(--card-spacing,--spacing(4))]',
}

const PRESS =
    'cursor-pointer outline-none hover:bg-hover focus-visible:outline-focus focus-visible:-outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid aria-current:bg-accent aria-current:text-accent-foreground'

/**
 * One row of a list that is not a table. It has a title above a muted second line, an optional
 * `icon` before them and an `aside` at the end. With `onPress`, the full row is a button, and with
 * `href` it is a link. Each row has the full width of the list. Use it for a list whose rows each
 * open their own detail, such as the failed runs of a job. `current` marks the row whose detail is
 * open.
 *
 * Both lines end in an ellipsis when they have no more room, or wrap with `wrap`. `tooltip` shows a
 * text on hover over the row. `mono` shows a title that is a code in the code face. `icon` can be a
 * dot and a mark side by side.
 *
 * `dense` makes the row one shorter line, with the detail beside the title. Below `md`, the detail
 * goes under the title, so that a long title does not hide it. There, a row that a person can press
 * has the height of a touch target. Put the rows in `ListRows`, which makes them flush in a panel
 * with `flush`.
 */
export function ListRow({
    title,
    detail,
    icon,
    aside,
    onPress,
    href,
    current = false,
    tooltip,
    wrap = false,
    dense = false,
    mono = false,
    className,
}: ListRowProps) {
    const flush = useContext(FlushContext)
    const pressable = onPress !== undefined || href !== undefined
    const row = cn(ROW, dense ? ['min-h-8 py-1', pressable && 'max-md:min-h-finger'] : 'py-2', flush === false ? BOXED : FLUSH[flush])
    const line = wrap ? 'break-words' : 'truncate'
    const body = (
        <>
            {icon !== undefined && (
                <span aria-hidden className="flex h-4 min-w-4 shrink-0 items-center gap-1.5 text-muted-foreground [&_svg]:size-4">
                    {icon}
                </span>
            )}
            <span className={cn('flex min-w-0 flex-1 flex-col', dense && 'md:flex-row md:items-baseline md:gap-2')}>
                <span
                    data-slot="list-row-title"
                    className={cn(line, mono ? 'font-mono text-xs' : 'text-sm', dense && 'max-w-full shrink-0')}
                >
                    {title}
                </span>
                {detail !== undefined && <span className={cn(line, 'min-w-0 text-xs text-muted-foreground')}>{detail}</span>}
            </span>
            {aside !== undefined && <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">{aside}</span>}
        </>
    )
    const mark = current ? 'true' : undefined
    if (onPress !== undefined) {
        return (
            <button
                type="button"
                data-slot="list-row"
                aria-current={mark}
                title={tooltip}
                onClick={onPress}
                className={cn(row, PRESS, className)}
            >
                {body}
            </button>
        )
    }
    if (href !== undefined) {
        return (
            <Link href={href} data-slot="list-row" aria-current={mark} title={tooltip} className={cn(row, PRESS, className)}>
                {body}
            </Link>
        )
    }
    return (
        <div data-slot="list-row" title={tooltip} className={cn(row, className)}>
            {body}
        </div>
    )
}

/**
 * The inset that flush rows align with. `panel` is the inset of a panel (`--density-panel-pad`).
 * `card` is the inset of a card, as wide as the padding of a `Card` or a dashboard panel.
 */
export type ListRowsInset = 'panel' | 'card'

export interface ListRowsProps {
    /** The rows, each a `ListRow`. */
    children: ReactNode
    /** The list's name for a screen reader, when no heading names the list. */
    label?: string
    /**
     * Makes the rows flush in the panel or section around the list. They are square, have the
     * panel's own inset as padding, and have a hairline between them.
     */
    flush?: boolean
    /** The padding that flush rows align with: that of the panel, which is the default, or the wider one of a card. */
    inset?: ListRowsInset
    className?: string
}

/**
 * A list of `ListRow`s, one under the other, each in its own list item. `flush` puts them edge to
 * edge in a panel. They then align with the panel's padding and have hairlines between them.
 */
export function ListRows({ children, label, flush = false, inset = 'panel', className }: ListRowsProps) {
    return (
        <FlushContext value={flush && inset}>
            <ul
                aria-label={label}
                data-slot="list-rows"
                data-flush={flush ? '' : undefined}
                className={cn('flex min-w-0 flex-col', flush && 'divide-y divide-border', className)}
            >
                {Children.map(children, (child) =>
                    child === null || child === undefined || child === false ? null : <li className="min-w-0">{child}</li>,
                )}
            </ul>
        </FlushContext>
    )
}
