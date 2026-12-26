/**
 * A simulated clock. Its time starts at a given time and moves at a multiple of real time. An app can pause
 * it, move it and change its speed.
 *
 * The clock moves in full ticks, so all readers get the same time until the next tick. A clock that starts at
 * the same time goes through the same times each time.
 */

export interface SimClockOptions {
    /** The simulated time at the start, in milliseconds since the epoch. */
    start: number
    /**
     * The number of simulated milliseconds in one real millisecond. 1 is real time, and 30 is half a minute
     * each second. The default is 1.
     */
    speed?: number
    /** Whether the clock plays from the start. With false, it stays at `start` until `play`. The default is true. */
    playing?: boolean
    /** The number of real milliseconds between ticks. The default is one second. */
    tick?: number
    /** The real clock, in milliseconds. A test can give its own. */
    now?: () => number
}

export interface SimClock {
    /** The simulated time at the last tick, in milliseconds since the epoch. It stays the same until the next tick. */
    get: () => number
    /**
     * Calls `listener` after each tick, and after each `seek`, `play`, `pause` and `setSpeed`. It returns the
     * function that stops this. One timer moves the clock while the clock plays and has a listener.
     */
    subscribe: (listener: () => void) => () => void
    readonly playing: boolean
    readonly speed: number
    /** Continues from the current simulated time. */
    play: () => void
    /** Stops at the current simulated time. */
    pause: () => void
    /** Moves to a time. The clock continues from it, unless it is paused. */
    seek: (time: number) => void
    /** Changes the speed, from the next tick. */
    setSpeed: (speed: number) => void
}

/** The most a timer may fire before its tick is wholly past and still count it, in real milliseconds. */
const EARLY = 16

/**
 * Makes a clock at `start` that moves on every `tick` by the length of the tick multiplied by `speed`. It
 * follows the real clock and does not count its own timer. A browser can slow the timer in a hidden tab, but
 * the clock does not become late, because the next tick includes all missed ticks. Only complete ticks count,
 * each at the speed of its own time.
 */
export function createSimClock(options: SimClockOptions): SimClock {
    const now = options.now ?? (() => performance.now())
    const tick = Math.max(1, options.tick ?? 1000)
    const early = Math.min(EARLY, tick / 10)
    const listeners = new Set<() => void>()
    let time = options.start
    let speed = options.speed ?? 1
    let playing = options.playing ?? true
    /** The real moment `time` was reached at: the tick boundary every later tick is counted from. */
    let reached = now()
    let timer: ReturnType<typeof setTimeout> | undefined

    const tell = () => {
        // A copy, so a listener that stops itself does not skip the next one.
        for (const listener of Array.from(listeners)) listener()
    }

    /** Moves `time` on by the ticks wholly past since it was reached, a timer's own tick allowed to come `slack` early. */
    const advance = (slack = 0): boolean => {
        if (!playing) return false
        const ticks = Math.floor((now() - reached + slack) / tick)
        if (!(ticks > 0)) return false
        time += ticks * tick * speed
        reached += ticks * tick
        return true
    }

    const stop = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = undefined
    }

    /** Sets the timer for the next tick boundary when the clock plays and something listens. */
    const run = () => {
        stop()
        if (!playing || listeners.size === 0) return
        timer = setTimeout(
            () => {
                const moved = advance(early)
                run()
                if (moved) tell()
            },
            Math.max(1, reached + tick - now()),
        )
    }

    return {
        // While the timer runs it alone moves the clock, so every listener is told of each moment a reader sees.
        get() {
            if (timer === undefined) advance()
            return time
        },
        subscribe(listener) {
            listeners.add(listener)
            if (listeners.size === 1) {
                advance()
                run()
            }
            return () => {
                listeners.delete(listener)
                if (listeners.size === 0) stop()
            }
        },
        get playing() {
            return playing
        },
        get speed() {
            return speed
        },
        play() {
            if (playing) return
            playing = true
            reached = now()
            run()
            tell()
        },
        pause() {
            if (!playing) return
            advance()
            playing = false
            stop()
            tell()
        },
        seek(to) {
            time = to
            reached = now()
            run()
            tell()
        },
        setSpeed(next) {
            advance()
            speed = next
            run()
            tell()
        },
    }
}
