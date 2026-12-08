/** A clock every part that reads the time as often shares: one timer however many are drawn. */
export interface Clock {
    now: Date
    listeners: Set<() => void>
    timer?: ReturnType<typeof setInterval>
}

export const clocks = new Map<number, Clock>()

/** How many timers run now, one per period something reads; for a test. */
export function runningClocks(): number {
    let count = 0
    for (const clock of clocks.values()) if (clock.timer !== undefined) count += 1
    return count
}
