'use client'

import { useEffect, useRef, useState } from 'react'

import { reloadReason, type ReloadReason } from './use-auto-reload.shared'

export { reloadReason, type ReloadReason } from './use-auto-reload.shared'

export interface AutoReloadOptions {
    /** The current build, as the app knows it, such as its version or commit. */
    build?: string
    /**
     * Reads the build that is deployed now, such as from a version file without the cache. The hook
     * ignores a failed read.
     */
    readBuild?: () => Promise<string | undefined>
    /** The time between two reads of the deployed build, in milliseconds. The default is five minutes. */
    checkEvery?: number
    /** Reloads the page when it is this old, in milliseconds, such as a day. Thus the page starts clean. */
    maxAge?: number
    /** The time without a touch on the page before it reloads, in milliseconds. The default is one minute. */
    quietFor?: number
    /** With `false`, the hook does not read and does not reload. */
    enabled?: boolean
    /** Reloads the page. The default is `location.reload()`. */
    reload?: () => void
}

/**
 * Reloads a page that stays open, such as a screen on a wall that runs for weeks, at a quiet moment.
 * The reason is a deployed build that is not the current one (read every `checkEvery`), or an age of
 * `maxAge`.
 *
 * The hook waits until nobody presses a key or moves the pointer for `quietFor`. While the page is
 * out of view, it reloads immediately. The address stays the same, so the page opens at the same
 * place. The hook returns the reason for a reload that waits, or undefined.
 */
export function useAutoReload({
    build,
    readBuild,
    checkEvery = 300_000,
    maxAge,
    quietFor = 60_000,
    enabled = true,
    reload,
}: AutoReloadOptions = {}): ReloadReason | undefined {
    const [deployed, setDeployed] = useState<string>()
    const [startedAt] = useState(() => Date.now())
    const [aged, setAged] = useState(false)
    const read = useRef(readBuild)
    const reloader = useRef(reload)
    useEffect(() => {
        read.current = readBuild
        reloader.current = reload
    })
    // Reads the deployed build now and every `checkEvery`.
    useEffect(() => {
        if (!enabled || read.current === undefined) return undefined
        let gone = false
        const check = () => {
            // A read that throws at once is passed over like one that rejects later.
            Promise.resolve()
                .then(() => read.current?.())
                .then(
                    (next) => {
                        if (!gone && next !== undefined) setDeployed(next)
                    },
                    () => undefined,
                )
        }
        check()
        const timer = setInterval(check, checkEvery)
        return () => {
            gone = true
            clearInterval(timer)
        }
    }, [enabled, checkEvery])
    // Marks the page aged once it has run `maxAge`.
    useEffect(() => {
        if (!enabled || maxAge === undefined || !(maxAge > 0)) return undefined
        const timer = setTimeout(() => setAged(true), Math.max(0, startedAt + maxAge - Date.now()))
        return () => clearTimeout(timer)
    }, [enabled, maxAge, startedAt])
    const reason = enabled ? reloadReason({ build, deployed, aged }) : undefined
    // Reloads once nobody has touched the page for `quietFor`, or at once while it is out of view.
    useEffect(() => {
        if (reason === undefined) return undefined
        const go = () => (reloader.current ?? (() => globalThis.location.reload()))()
        if (document.visibilityState === 'hidden') {
            go()
            return undefined
        }
        let timer = setTimeout(go, quietFor)
        const touched = () => {
            clearTimeout(timer)
            timer = setTimeout(go, quietFor)
        }
        const hidden = () => {
            if (document.visibilityState === 'hidden') go()
        }
        const events = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const
        for (const event of events) globalThis.addEventListener(event, touched, { passive: true })
        document.addEventListener('visibilitychange', hidden)
        return () => {
            clearTimeout(timer)
            for (const event of events) globalThis.removeEventListener(event, touched)
            document.removeEventListener('visibilitychange', hidden)
        }
    }, [reason, quietFor])
    return reason
}
