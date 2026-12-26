/** A clock that all parts with the same period share. There is one timer for any number of parts. */
export interface Clock {
    now: Date
    listeners: Set<() => void>
    timer?: ReturnType<typeof setInterval>
}

export const clocks = new Map<number, Clock>()

/** The number of timers that run now, one for each period in use. Use it in a test. */
export function runningClocks(): number {
    let count = 0
    for (const clock of clocks.values()) if (clock.timer !== undefined) count += 1
    return count
}
