/** Where an arrow, Home or End moves focus in a row of `count` tabs from `at`, wrapping; undefined for any other key. */
export function stripStep(key: string, at: number, count: number): number | undefined {
    if (key === 'ArrowRight') return (at + 1) % count
    if (key === 'ArrowLeft') return (at - 1 + count) % count
    if (key === 'Home') return 0
    if (key === 'End') return count - 1
    return undefined
}
