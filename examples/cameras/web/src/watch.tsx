/**
 * The watch as every page reads it: the clock, the rows the backend keeps, and the zones' alerts,
 * raised second by second from what the scenes hold.
 */
import { createStore, useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useCollection } from 'tidevann-shared/backend'

import { alerts, cameras, KEEP_ALERTS, KEPT, marks, now, zones, type AlertRow, type CameraRow, type MarkRow, type ZoneRow } from './data'
import { settings, type Settings } from './settings'
import { hitsBetween } from './sim/zones'

/** Up to when the zones have been watched, in scene seconds, so a visit raises what happened while it was away. */
const checked = createStore<number>(0, { key: 'checked', check: (value) => typeof value === 'number' && Number.isFinite(value) })

/** A new critical alert, for the notice in the corner. */
export const raised = createStore<AlertRow | null>(null)

export interface Watch {
    /** Scene seconds, moved on each second. */
    now: number
    options: Settings
    cameras: CameraRow[]
    zones: ZoneRow[]
    alerts: AlertRow[]
    marks: MarkRow[]
    error: string | undefined
}

const WatchContext = createContext<Watch | null>(null)

/** Whether a camera sends a picture. */
export const sending = (row: CameraRow | undefined): boolean => row?.state === 'live' || row?.state === 'recording'

/** Raises the alerts the zones saw from where they were last watched up to `to`. */
async function watchZones(rows: readonly CameraRow[], all: readonly ZoneRow[], kept: readonly AlertRow[], to: number): Promise<void> {
    const from = Math.max(checked.get(), to - KEPT)
    checked.set(to)
    if (to - from < 1) return
    const known = new Set(kept.map((alert) => alert.id))
    const fresh: AlertRow[] = []
    for (const row of rows) {
        if (!sending(row)) continue
        for (const hit of hitsBetween(row.id, all, from, to)) {
            if (hit.zone.tone === 'primary') continue
            const id = `${row.id}/${hit.zone.id}/${hit.detection}`
            if (known.has(id)) continue
            known.add(id)
            fresh.push({
                id,
                camera: row.id,
                zone: hit.zone.id,
                zoneName: hit.zone.name,
                tone: hit.zone.tone,
                detection: hit.detection,
                label: hit.label,
                at: hit.at,
                read: false,
                acknowledgedBy: null,
            })
        }
    }
    if (fresh.length === 0) return
    await alerts.insert(fresh)
    const overflow = kept.length + fresh.length - KEEP_ALERTS
    if (overflow > 0) {
        for (const old of [...kept].sort((a, b) => a.at - b.at).slice(0, overflow)) await alerts.remove(old.id)
    }
    // Only an alert raised now is told; one found for the time away waits in the inbox.
    const latest = fresh.filter((alert) => alert.tone === 'critical' && to - alert.at < 5).at(-1)
    if (latest !== undefined) raised.set(latest)
}

/** Holds the watch for every page under it. */
export function WatchProvider({ children }: { children: ReactNode }) {
    const options = useStore(settings)
    const cameraRows = useCollection(cameras)
    const zoneRows = useCollection(zones)
    const alertRows = useCollection(alerts)
    const markRows = useCollection(marks)
    const [time, setTime] = useState(now)
    useEffect(() => {
        const timer = setInterval(() => setTime(now()), 1000)
        return () => clearInterval(timer)
    }, [])
    const ready = cameraRows.rows !== undefined && zoneRows.rows !== undefined && alertRows.rows !== undefined
    // The zones are watched once a second, as the clock moves, over the rows as they stand then.
    const rows = useRef({ cameras: cameraRows.rows, zones: zoneRows.rows, alerts: alertRows.rows })
    rows.current = { cameras: cameraRows.rows, zones: zoneRows.rows, alerts: alertRows.rows }
    const second = Math.floor(time)
    useEffect(() => {
        if (!ready) return
        const { cameras: all, zones: drawn, alerts: kept } = rows.current
        void watchZones(all ?? [], drawn ?? [], kept ?? [], second)
    }, [ready, second])
    const watch: Watch = {
        now: time,
        options,
        cameras: cameraRows.rows ?? [],
        zones: zoneRows.rows ?? [],
        alerts: alertRows.rows ?? [],
        marks: markRows.rows ?? [],
        error: cameraRows.error ?? zoneRows.error ?? alertRows.error ?? markRows.error,
    }
    return <WatchContext.Provider value={watch}>{children}</WatchContext.Provider>
}

export function useWatch(): Watch {
    const watch = useContext(WatchContext)
    if (watch === null) throw new Error('useWatch is used outside WatchProvider')
    return watch
}

/** Turns a camera back on after it lost its link: connecting for a moment, then recording again. */
export async function reconnect(id: string): Promise<void> {
    await cameras.update(id, { state: 'connecting' })
    setTimeout(() => {
        void cameras.update(id, (row) => ({ state: 'recording', recordingSince: row.recordingSince ?? now() }))
    }, 3000)
}

/** How long a battery camera stays awake once woken, in seconds, before it rests again. */
export const AWAKE = 120

/** Wakes a battery camera: it comes on live, and rests again after `AWAKE` unless someone set it recording. */
export async function wake(id: string): Promise<void> {
    await cameras.update(id, { state: 'connecting' })
    setTimeout(() => {
        void cameras.update(id, { state: 'live' })
        setTimeout(() => {
            void cameras.update(id, (row) => (row.state === 'live' ? { state: 'asleep', asleepSince: now() } : {}))
        }, AWAKE * 1000)
    }, 2000)
}

/** Starts or stops a camera's recording; a stopped camera stays live. */
export async function setRecording(id: string, on: boolean): Promise<void> {
    await cameras.update(id, { state: on ? 'recording' : 'live', recordingSince: on ? now() : null })
}

/** Takes a camera off the watch, as for its upkeep. */
export async function takeOffline(id: string): Promise<void> {
    await cameras.update(id, { state: 'offline', recordingSince: null })
}
