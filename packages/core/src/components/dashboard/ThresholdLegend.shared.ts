import type { WordsPart } from '../../lib/words'
import type { Threshold } from './thresholds'
import type { ThresholdWords } from './ThresholdLegend'

export const THRESHOLD_LEGEND_WORDS: ThresholdWords = {
    below: 'Below {value}',
    range: '{from} to {to}',
    atLeast: '{value} and up',
    noData: 'No data',
}

/** Where a catalog holds a threshold legend's words; `{value}`, `{from}` and `{to}` in them are filled by the legend, so a catalog quotes their braces. */
export const THRESHOLD_LEGEND_PART: WordsPart<ThresholdWords> = { id: 'thresholdLegend', words: THRESHOLD_LEGEND_WORDS }

const fill = (template: string, values: Record<string, string>) =>
    template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole)

/** Each band of a threshold scale written out: its color token and the range it covers. */
export function thresholdBands(
    thresholds: readonly Threshold[],
    write: (value: number) => string,
    words: ThresholdWords = THRESHOLD_LEGEND_WORDS,
): { color: string; range: string }[] {
    return thresholds.map((step, index) => {
        const next = thresholds[index + 1]?.value
        const from = index === 0 ? undefined : step.value
        if (thresholds.length === 1) return { color: step.color, range: '' }
        if (from === undefined && next !== undefined) return { color: step.color, range: fill(words.below, { value: write(next) }) }
        if (from !== undefined && next === undefined) return { color: step.color, range: fill(words.atLeast, { value: write(from) }) }
        return { color: step.color, range: fill(words.range, { from: write(from ?? 0), to: write(next ?? 0) }) }
    })
}
