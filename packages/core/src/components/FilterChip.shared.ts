import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { FilterChipWords, FilterOption } from './FilterChip'

export const FILTER_CHIP_WORDS: FilterChipWords = {
    clear: (facet) => `Clear ${facet}`,
    any: 'Any',
    more: (count) => `+${writeCount(count)}`,
    search: 'Search',
    empty: 'Nothing matches.',
}

/** Where a catalog holds a filter chip's words, and the arguments its phrases name. */
export const FILTER_CHIP_PART: WordsPart<FilterChipWords> = {
    id: 'filterChip',
    words: FILTER_CHIP_WORDS,
    args: { clear: 'facet', more: 'count' },
}

/** A filter chip's phrases as ICU messages in English, for the catalog. */
export const FILTER_CHIP_MESSAGES: WordMessages<FilterChipWords> = {
    clear: 'Clear {facet}',
    more: '+{count}',
}

/**
 * The text of the chosen options for the chip: one or two labels, or the first label and the number
 * of others. They are in the order of the options, or with `picked` in the order of `chosen`.
 */
export function saidOptions(
    options: readonly FilterOption[],
    chosen: readonly string[],
    more: (count: number) => string = FILTER_CHIP_WORDS.more,
    picked = false,
): string | undefined {
    const ordered = picked
        ? chosen.flatMap((value) => options.filter((option) => option.value === value))
        : options.filter((option) => chosen.includes(option.value))
    const labels = ordered.map((option) => option.label ?? option.value)
    if (labels.length === 0) return undefined
    if (labels.length <= 2) return labels.join(', ')
    return `${labels[0]} ${more(labels.length - 1)}`
}
