/** Which paint a progress cell's bar takes while partial: `primary`, as `Progress` fills, or `good`, as a done bar is. */
export type ProgressCellTone = 'primary' | 'good'

/** How a progress cell stands: partial, every step done, nothing done yet, or failed at the step it reached. */
export type ProgressCellState = 'rest' | 'good' | 'done' | 'zero' | 'failed'

/** The steps done, whole, from 0 up to the total; a total under 1 has none. */
export function progressDone(value: number, max: number): number {
    if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0
    return Math.min(Math.max(0, Math.floor(value)), Math.floor(max))
}

/**
 * The share of the steps done, 0 to 1, which a column of progress cells sorts by (`sortValue`):
 * 1 of 2 before 2 of 3, and a thing with no steps as 0.
 */
export function progressShare(value: number, max: number): number {
    const total = Number.isFinite(max) ? Math.floor(max) : 0
    return total <= 0 ? 0 : progressDone(value, max) / total
}

/** How a cell stands for its count: failed wins, then done (every step of at least one), then nothing done, then the tone. */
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

/** The count's room in figures: `max/max` written out, so cells with the same total line their bars up. */
export const progressCountChars = (max: number): number => {
    const total = String(Math.max(0, Number.isFinite(max) ? Math.floor(max) : 0))
    return total.length * 2 + 1
}
