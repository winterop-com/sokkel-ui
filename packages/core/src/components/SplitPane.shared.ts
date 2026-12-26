import type { WordsPart } from '../lib/words'
import { storedKey, parseStored, readStored, writeStored } from '../lib/stored'
import type { SplitPaneWords, SplitPaneDirection, SplitPaneNarrow } from './SplitPane'

export const SPLIT_PANE_WORDS: SplitPaneWords = { resize: 'Resize the panes' }

/** Where a catalog holds a split pane's words. */
export const SPLIT_PANE_PART: WordsPart<SplitPaneWords> = { id: 'splitPane', words: SPLIT_PANE_WORDS }

/** A share between its limits. The limits themselves stay between 0 and 1. A share that is not a number becomes the lower limit. */
export function clampShare(share: number, min = 0, max = 1): number {
    const low = Math.min(1, Math.max(0, min))
    const high = Math.max(low, Math.min(1, max))
    if (Number.isNaN(share)) return low
    return Math.min(high, Math.max(low, share))
}

/**
 * The layout of the panes in a split: which pane shows alone, whether they are side by side, and
 * whether they flow. Panes that flow are one above the other at their own heights, in one column
 * that scrolls. A split flows when it stacks on a phone because it is narrow. Thus two small panes
 * that each scroll never divide the height of a phone.
 */
export function splitLayout({
    direction,
    narrow,
    whenNarrow,
    only,
    phone,
}: {
    direction: SplitPaneDirection
    narrow: boolean
    whenNarrow: SplitPaneNarrow
    only?: 'first' | 'second'
    phone: boolean
}): { alone: 'first' | 'second' | null; across: boolean; flowing: boolean } {
    const alone = only ?? (narrow && whenNarrow !== 'stack' ? whenNarrow : null)
    const stacked = narrow && whenNarrow === 'stack'
    return { alone, across: direction === 'across' && !stacked, flowing: alone === null && stacked && phone }
}

/** The storage key of a split's share: the app's prefix, then `split-pane.` and the id of the split. */
export function shareKey(id: string): string {
    return storedKey(`split-pane.${id}`)
}

/** The share from its stored text: a number from 0 to 1. Undefined when there is no text or it is not such a number. */
export function parseShare(raw: string | null): number | undefined {
    return parseStored<number | undefined>(raw, undefined, (value) => typeof value === 'number' && value >= 0 && value <= 1)
}

/** The share that a split keeps under `id`, which it reads at the start. Undefined when there is none. */
export function keptShare(id: string): number | undefined {
    return parseShare(readStored(shareKey(id)))
}

/** Keeps the share of a split under `id`. With undefined, removes it. */
export function keepShare(id: string, share: number | undefined): void {
    writeStored(shareKey(id), share === undefined ? null : JSON.stringify(Math.round(share * 10_000) / 10_000))
}
