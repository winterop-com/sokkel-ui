'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { formatMoney, type MoneyDisplay } from '../lib/money'
import { useLocale, useWords } from '../lib/words'
import { LINE_ITEMS_PART } from './LineItems.shared'

export { LINE_ITEMS_PART, LINE_ITEMS_WORDS } from './LineItems.shared'

/** The words of line items. */
export interface LineItemsWords {
    /** The total's label, when `totalLabel` does not give one. */
    total: string
}

/** One line: its label and its sum. */
export interface LineItem {
    /** The id of the line among the others. The default is its place. */
    id?: string
    label: ReactNode
    /** A line under the label in the muted ink, such as the calculation of the sum: `42 hours at $1.20`. */
    detail?: ReactNode
    /** The sum in whole minor units of the list's currency. A negative sum, such as a credit or a discount, is in the good ink. */
    amount: number
}

export interface LineItemsProps {
    items: readonly LineItem[]
    /** The currency of every line, an ISO 4217 code. */
    currency: string
    /** The total in minor units. The default is the sum of the lines. `null` draws no total. */
    total?: number | null
    /** The label of the total. The default is `words.total` ("Total"). */
    totalLabel?: ReactNode
    /** A line under the total in the muted ink, such as the tax it includes. */
    note?: ReactNode
    /** The number of digits after the decimal mark. The default is that of the currency. */
    exponent?: number
    /** How the currency shows. The default is its symbol. */
    display?: MoneyDisplay
    /** The locale for the format of the sums. The default is that of the `LocaleProvider`. */
    locale?: string
    /** The name of the list, for a screen reader. */
    label?: string
    words?: Partial<LineItemsWords>
    className?: string
}

/**
 * Lines of money with their total, as on a bill or a receipt. Each line has its label, with an
 * optional `detail` under it, and its sum at the right. The sums are in tabular figures, so that
 * they align at their last digit. A negative sum, such as a credit or a discount, is in the good
 * ink with the minus sign (U+2212).
 *
 * A line separates the total from the sums. The total is the sum of the lines unless it is given,
 * and it is in the strong weight. A `note` under it tells what the total includes, such as the tax.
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
