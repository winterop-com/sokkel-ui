'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { formatMoney, type MoneyDisplay } from '../lib/money'
import { useLocale, useWords } from '../lib/words'
import { LINE_ITEMS_PART } from './LineItems.shared'

export { LINE_ITEMS_PART, LINE_ITEMS_WORDS } from './LineItems.shared'

/** The words line items say. */
export interface LineItemsWords {
    /** The total's label, where `totalLabel` gives none. */
    total: string
}

/** One line: what it is and its sum. */
export interface LineItem {
    /** What names the line among the others; its place when left out. */
    id?: string
    label: ReactNode
    /** A line under the label in the muted ink, such as how the sum was made: `42 hours at $1.20`. */
    detail?: ReactNode
    /** The sum in whole minor units of the list's currency; a negative one (a credit, a discount) is drawn in the good ink. */
    amount: number
}

export interface LineItemsProps {
    items: readonly LineItem[]
    /** The currency every line is in, an ISO 4217 code. */
    currency: string
    /** The total in minor units; the lines' sum when left out. `null` draws no total. */
    total?: number | null
    /** What the total is called; `words.total` ("Total") by default. */
    totalLabel?: ReactNode
    /** A line under the total in the muted ink, such as the tax it includes. */
    note?: ReactNode
    /** The digits after the decimal mark: the currency's own when left out. */
    exponent?: number
    /** How the currency is named: its symbol by default. */
    display?: MoneyDisplay
    /** The locale the sums are written in; the `LocaleProvider`'s by default. */
    locale?: string
    /** What the list is called, for a screen reader. */
    label?: string
    words?: Partial<LineItemsWords>
    className?: string
}

/**
 * Lines of money with their total, as a bill or a receipt lists them: each line's label (with a
 * `detail` under it) and its sum at the right in tabular figures, so the sums line up at their last
 * digit. A negative sum, a credit or a discount, is drawn in the good ink with the minus sign
 * (U+2212). A rule stands before the total, which is the lines' sum unless given, drawn in the strong
 * weight, and a `note` under it says what the total holds, such as the tax it includes.
 */
export function LineItems({
    items,
    currency,
    total,
    totalLabel,
    note,
    exponent,
    display,
    locale,
    label,
    words: said,
    className,
}: LineItemsProps) {
    const provided = useLocale()
    const words = useWords(LINE_ITEMS_PART, said)
    const write = (minor: number) => formatMoney(minor, currency, { locale: locale ?? provided, exponent, display })
    const sum = total === undefined ? items.reduce((all, item) => all + item.amount, 0) : total
    const row = 'col-span-2 grid grid-cols-subgrid items-baseline gap-x-4'
    const figure = 'text-right whitespace-nowrap tabular-nums'
    return (
        <div className={cn('flex min-w-0 flex-col gap-1.5 text-sm', className)}>
            <dl aria-label={label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-y-1.5">
                {items.map((item, index) => (
                    <div key={item.id ?? index} className={row}>
                        <dt className="flex min-w-0 flex-col">
                            <span className="break-words">{item.label}</span>
                            {item.detail !== undefined && <span className="text-help text-muted-foreground">{item.detail}</span>}
                        </dt>
                        <dd className={cn(figure, item.amount < 0 && 'text-good-ink')}>{write(item.amount)}</dd>
                    </div>
                ))}
                {sum !== null && (
                    <div className={cn(row, 'mt-1 border-t border-border pt-2.5 font-semibold')}>
                        <dt className="min-w-0 break-words">{totalLabel ?? words.total}</dt>
                        <dd className={figure}>{write(sum)}</dd>
                    </div>
                )}
            </dl>
            {note !== undefined && <p className="text-help text-muted-foreground">{note}</p>}
        </div>
    )
}
