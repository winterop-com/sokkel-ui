'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { usePercent } from '../lib/percent'
import { useLocale } from '../lib/words'

/** One bar of a bar list: its name and its value. The value is a share from 0 to 1, or a number up to the list's `max`. */
export interface BarListItem {
    /** The id that `active` uses for the bar. The default is the label. */
    id?: string
    label: string
    /** The value: a share from 0 to 1, or a value in any unit up to the list's `max`. */
    value: number
    /** The bar of the answer. It has the accent color, and the other bars are quiet. */
    chosen?: boolean
    /** Text after the value, such as the counts behind the share ("1,740 of 2,866 strings"). */
    note?: ReactNode
}

export interface BarListProps {
    items: readonly BarListItem[]
    /**
     * The value of a full bar. Set it for values in any unit (a sum, a count, a duration) that are not
     * shares. Each bar is its value as a part of `max`, limited to between 0 and a full bar. The default is
     * 1.
     */
    max?: number
    /** Writes a value. The default is a whole percent in the locale, or with a `max` the number in the locale. */
    format?: (value: number) => string
    /** The name of the list, for a screen reader. */
    label?: string
    /** The id of the active bar. */
    active?: string
    /** Called with the bar under the pointer, or with `undefined` when the pointer leaves it. */
    onActiveChange?: (id: string | undefined) => void
    className?: string
}

/**
 * Bars with labels, each for a share from 0 to 1, such as the probability of each class. The chosen bar has
 * the accent color, and the others are quiet. The value is beside its bar, as a percent unless `format`
 * changes it.
 *
 * With `max`, the values can be in any unit, and a full bar is `max`. Thus a short list of sums or counts can
 * show as bars without the charts package. `format` then writes each value in its unit (`formatMoney` for a
 * sum).
 *
 * The labels, bars and values align in three columns. The bars keep at least two fifths of the width, so an
 * ellipsis cuts a label that is too long. The `note` of an item follows its value in a fourth column, such as
 * the counts behind a share. An ellipsis also cuts a note that is too long.
 *
 * `active` and `onActiveChange` connect the list to something beside it, such as the boxes over an image. The
 * list reports the bar under the pointer, and draws the active bar on a light ground.
 */
export function BarList({ items, max, format: givenFormat, label, active, onActiveChange, className }: BarListProps) {
    const locale = useLocale()
    const format = usePercent(givenFormat ?? (max === undefined ? undefined : (value) => value.toLocaleString(locale)))
    const full = max !== undefined && max > 0 ? max : 1
    const noted = items.some((item) => item.note !== undefined && item.note !== null && item.note !== false)
    return (
        <ul
            aria-label={label}
            className={cn(
                'grid gap-x-3 text-sm',
                noted
                    ? 'grid-cols-[minmax(0,max-content)_minmax(40%,1fr)_auto_minmax(0,max-content)]'
                    : 'grid-cols-[minmax(0,max-content)_minmax(40%,1fr)_auto]',
                className,
            )}
        >
            {items.map((item) => {
                const id = item.id ?? item.label
                const chosen = item.chosen === true
                const share = Number.isFinite(item.value) ? Math.min(1, Math.max(0, item.value / full)) : 0
                return (
                    <li
                        key={id}
                        aria-current={chosen || undefined}
                        data-active={active === id || undefined}
                        onPointerEnter={onActiveChange === undefined ? undefined : () => onActiveChange(id)}
                        onPointerLeave={onActiveChange === undefined ? undefined : () => onActiveChange(undefined)}
                        className={cn(
                            'grid grid-cols-subgrid items-center rounded-mini px-1.5 py-1 data-active:bg-hover',
                            noted ? 'col-span-4' : 'col-span-3',
                        )}
                    >
                        <span
                            title={item.label}
                            className={cn('truncate', chosen ? 'font-medium text-foreground' : 'text-muted-foreground')}
                        >
                            {item.label}
                        </span>
                        <span className="h-1.5 overflow-hidden rounded-mini bg-muted">
                            {/* A quiet bar keeps 3:1 against its track in every theme, light and dark. */}
                            <span
                                className={cn('block h-full rounded-mini', chosen ? 'bg-primary' : 'bg-muted-foreground/75')}
                                style={{ width: `${String(share * 100)}%` }}
                            />
                        </span>
                        <span
                            className={cn(
                                'text-right text-xs tabular-nums',
                                chosen ? 'font-medium text-foreground' : 'text-muted-foreground',
                            )}
                        >
                            {format(item.value)}
                        </span>
                        {noted && (
                            <span
                                title={typeof item.note === 'string' ? item.note : undefined}
                                className="truncate text-xs text-muted-foreground tabular-nums"
                            >
                                {item.note}
                            </span>
                        )}
                    </li>
                )
            })}
        </ul>
    )
}
