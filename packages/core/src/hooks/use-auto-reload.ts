'use client'

import { useEffect, useRef, useState } from 'react'

import { reloadReason, type ReloadReason } from './use-auto-reload.shared'

export { reloadReason, type ReloadReason } from './use-auto-reload.shared'

export interface AutoReloadOptions {
    /** The build running, as the app knows it, such as its version or commit. */
    build?: string
    /** Reads the build deployed now, such as from a version file fetched fresh; a failed read is passed over. */
    readBuild?: () => Promise<string | undefined>
    /** How often the deployed build is read, in milliseconds; five minutes by default. */
    checkEvery?: number
    /** Reloads after the page has run this long, in milliseconds, such as a day, so it starts clean. */
    maxAge?: number
    /** How long nobody has touched the page before it reloads, in milliseconds; a minute by default. */
    quietFor?: number
    /** Off, it neither reads nor reloads. */
    enabled?: boolean
    /** Reloads the page; `location.reload()` by default. */
    reload?: () => void
}

/**
 * Reloads a page left running, as a screen on a wall is for weeks, at a quiet moment: when the build
 * deployed is no longer the one running (read every `checkEvery`), or after `maxAge`. It waits until
 * nobody has pressed a key or moved the pointer for `quietFor`, or reloads at once while the page is
 * out of view. The address is kept, so the page comes back where it was. It answers why a reload is
 * waiting, or undefined.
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
