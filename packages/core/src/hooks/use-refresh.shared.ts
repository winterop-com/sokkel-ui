import type { RefreshState, Refresher } from './use-refresh'

/**
 * Runs `run` on request and on a clock, one at a time. It ignores a request while a refresh runs,
 * and skips a tick of the clock while the page is hidden. When the page shows again, it refreshes
 * immediately if a tick was skipped or is due, and the clock starts again from that moment.
 *
 * `changed` is called when a refresh starts and ends. A failed refresh ends without a new
 * `updated`, and the app must show the problem.
 */
export function refresher(run: () => unknown, changed: (state: Partial<RefreshState>) => void): Refresher {
    let running = false
    let timer: ReturnType<typeof setInterval> | undefined
    let stopShown: (() => void) | undefined
    // When the clock last ran or started, and whether a tick was skipped while the page was hidden.
    let ticked = 0
    let missed = false
    const refresh = () => {
        if (running) return
        running = true
        changed({ refreshing: true })
        const end = (updated?: number) => {
            running = false
            changed(updated === undefined ? { refreshing: false } : { refreshing: false, updated })
        }
        void Promise.resolve()
            .then(run)
            .then(
                () => end(Date.now()),
                () => end(),
            )
    }
    const hidden = () => typeof document !== 'undefined' && document.hidden
    const stop = () => {
        clearInterval(timer)
        stopShown?.()
        stopShown = undefined
    }
    const every = (interval: number, paused: boolean) => {
        stop()
        if (interval <= 0 || paused) return
        const start = () => {
            ticked = Date.now()
            missed = false
            timer = setInterval(() => {
                ticked = Date.now()
                if (hidden()) missed = true
                else refresh()
            }, interval * 1000)
        }
        start()
        if (typeof document === 'undefined') return
        const shown = () => {
            if (hidden() || !(missed || Date.now() - ticked >= interval * 1000)) return
            clearInterval(timer)
            refresh()
            start()
        }
        document.addEventListener('visibilitychange', shown)
        stopShown = () => document.removeEventListener('visibilitychange', shown)
    }
    return { refresh, every, stop }
}
