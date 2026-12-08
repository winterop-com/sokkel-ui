'use client'

import { useLocale } from './words'
import { formatPercent } from './percent.shared'

export { formatPercent, percentShare } from './percent.shared'
export type { PercentEdge } from './percent.shared'

/** A part's way of writing a share: the app's `format`, or `formatPercent` in the `LocaleProvider`'s locale. */
export function usePercent(format?: (value: number) => string): (value: number) => string {
    const locale = useLocale()
    return format ?? ((value) => formatPercent(value, locale))
}
