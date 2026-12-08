import type { WordsPart } from '../lib/words'
import { storedKey, parseStored, readStored, writeStored } from '../lib/stored'
import type { SplitPaneWords, SplitPaneDirection, SplitPaneNarrow } from './SplitPane'

export const SPLIT_PANE_WORDS: SplitPaneWords = { resize: 'Resize the panes' }

/** Where a catalog holds a split pane's words. */
export const SPLIT_PANE_PART: WordsPart<SplitPaneWords> = { id: 'splitPane', words: SPLIT_PANE_WORDS }

/** A share held within its bounds, the bounds themselves held within 0 and 1; a share that is not a number takes the lower bound. */
export function clampShare(share: number, min = 0, max = 1): number {
    const low = Math.min(1, Math.max(0, min))
    const high = Math.max(low, Math.min(1, max))
    if (Number.isNaN(share)) return low
    return Math.min(high, Math.max(low, share))
}

/**
 * How a split lays its panes out: which pane it shows alone, whether they stand side by side, and
 * whether they flow, stacked at their own heights in one column that scrolls. A split flows when it
 * stacks while narrow on a phone, so two small panes that each scroll never share a phone's height.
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

/** The key a split's share is kept under: the app's prefix, then `split-pane.` and the split's id. */
export function shareKey(id: string): string {
    return storedKey(`split-pane.${id}`)
}

/** A kept share read back: a number from 0 to 1, or undefined when nothing is kept or what is kept is not one. */
export function parseShare(raw: string | null): number | undefined {
    return parseStored<number | undefined>(raw, undefined, (value) => typeof value === 'number' && value >= 0 && value <= 1)
}

/** The share a split remembers under `id`, read back as it starts; undefined when it remembers none. */
export function keptShare(id: string): number | undefined {
    return parseShare(readStored(shareKey(id)))
}

/** Remembers a split's share under `id`, or forgets it with undefined. */
export function keepShare(id: string, share: number | undefined): void {
    writeStored(shareKey(id), share === undefined ? null : JSON.stringify(Math.round(share * 10_000) / 10_000))
}
