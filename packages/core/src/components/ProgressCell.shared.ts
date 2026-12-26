/** The color of a progress cell's bar while it is partial: `primary`, as for `Progress`, or `good`, as for a complete bar. */
export type ProgressCellTone = 'primary' | 'good'

/** The state of a progress cell: partial, all steps done, no step done, or failed at the step that it reached. */
export type ProgressCellState = 'rest' | 'good' | 'done' | 'zero' | 'failed'

/** The number of steps done, as an integer from 0 to the total. A total below 1 has none. */
export function progressDone(value: number, max: number): number {
    if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0
    return Math.min(Math.max(0, Math.floor(value)), Math.floor(max))
}

/**
 * The share of the steps done, from 0 to 1. A column of progress cells sorts by it (`sortValue`): 1
 * of 2 comes before 2 of 3, and a thing with no steps is 0.
 */
export function progressShare(value: number, max: number): number {
    const total = Number.isFinite(max) ? Math.floor(max) : 0
    return total <= 0 ? 0 : progressDone(value, max) / total
}

/**
 * The state of a cell for its count. Failed has priority. Then comes done, when there is at least
 * one step and all are done. Then comes no step done, and last the tone.
 */
export function progressState(
    value: number,
    max: number,
    { failed = false, tone = 'primary' }: { failed?: boolean; tone?: ProgressCellTone } = {},
): ProgressCellState {
    if (failed) return 'failed'
    const total = Number.isFinite(max) ? Math.floor(max) : 0
    const done = progressDone(value, max)
    if (total > 0 && done === total) return 'done'
    if (done === 0) return 'zero'
    return tone === 'good' ? 'good' : 'rest'
}

/** The width of the count in characters. It is that of `max/max`, so that the bars of cells with the same total align. */
export const progressCountChars = (max: number): number => {
    const total = String(Math.max(0, Number.isFinite(max) ? Math.floor(max) : 0))
    return total.length * 2 + 1
}
