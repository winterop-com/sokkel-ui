import { useLocale } from './words'

/** Where a share stands for `formatPercent`'s edges: above nothing but rounding to 0 (`low`), short of everything but rounding to 100 (`high`), or neither. */
export type PercentEdge = 'low' | 'high' | 'none'

/** A share held to 0 to 1, and its edge, for a word that says it as `formatPercent` does. */
export function percentShare(value: number): [share: number, edge: PercentEdge] {
    const share = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
    const whole = Math.round(share * 100)
    return [share, share > 0 && whole === 0 ? 'low' : share < 1 && whole === 100 ? 'high' : 'none']
}

const writers = new Map<string, Intl.NumberFormat>()

/**
 * A share from 0 to 1 written as a whole percent in `locale` (`en-US` by default): `0.42` is `42%`,
 * and `42 %` in `nb-NO`. A share above nothing that rounds to 0 is `<1%`, and one short of
 * everything that rounds to 100 is `>99%`, so neither reads as certain. Values outside 0 to 1 are
 * held to it.
 */
export function formatPercent(value: number, locale = 'en-US'): string {
    const [share, edge] = percentShare(value)
    let writer = writers.get(locale)
    if (writer === undefined) {
        writer = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 })
        writers.set(locale, writer)
    }
    if (edge === 'low') return `<${writer.format(0.01)}`
    if (edge === 'high') return `>${writer.format(0.99)}`
    return writer.format(Math.round(share * 100) / 100)
}

/** A part's way of writing a share: the app's `format`, or `formatPercent` in the `LocaleProvider`'s locale. */
export function usePercent(format?: (value: number) => string): (value: number) => string {
    const locale = useLocale()
    return format ?? ((value) => formatPercent(value, locale))
}
