/**
 * The workbench as every page reads it: the rows the backend keeps, the clock, and the collectors,
 * which take the source longest waiting on each tick and bring its capture into the evidence log.
 */
import { createStore, useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useCollection } from 'tidevann-shared/backend'

import { collect } from './collect'
import { captures, cases, entities, events, findings, KEEP_PER_SOURCE, links, newId, notes, sources, touch } from './data'
import type { CaptureRow, CaseRow, EntityRow, EventRow, FindingRow, LinkRow, NoteRow, SourceRow } from './model'
import { captureOf, collectorName } from './seed'
import { settings, type Settings } from './settings'

/** Something a collector saw happen, for the notice in the corner. */
export const seen = createStore<EventRow | null>(null)

export interface Desk {
    now: number
    options: Settings
    ready: boolean
    cases: CaseRow[]
    entities: EntityRow[]
    links: LinkRow[]
    sources: SourceRow[]
    captures: CaptureRow[]
    events: EventRow[]
    notes: NoteRow[]
    findings: FindingRow[]
    error: string | undefined
}

const DeskContext = createContext<Desk | null>(null)

/** The desk every page under the provider reads. */
export function useDesk(): Desk {
    const desk = useContext(DeskContext)
    if (desk === null) throw new Error('useDesk is used outside the DeskProvider.')
    return desk
}

/** What a case holds, read from the desk. */
export interface CaseView {
    row: CaseRow
    entities: EntityRow[]
    links: LinkRow[]
    sources: SourceRow[]
    captures: CaptureRow[]
    events: EventRow[]
    notes: NoteRow[]
    findings: FindingRow[]
    entityById: Map<string, EntityRow>
}

/** A case's rows, or none when the desk has no case under `id`. */
export function caseView(desk: Desk, id: string): CaseView | undefined {
    const row = desk.cases.find((one) => one.id === id)
    if (row === undefined) return undefined
    const mine = <T extends { case: string }>(rows: readonly T[]) => rows.filter((one) => one.case === id)
    const caseEntities = mine(desk.entities)
    return {
        row,
        entities: caseEntities,
        links: mine(desk.links),
        sources: mine(desk.sources),
        captures: mine(desk.captures),
        events: mine(desk.events),
        notes: mine(desk.notes),
        findings: mine(desk.findings),
        entityById: new Map(caseEntities.map((one) => [one.id, one])),
    }
}

/**
 * Runs a source's collector now: its capture goes into the log, what it saw onto the timeline, and
 * the oldest captures past what a source keeps leave the log unless a finding cites them.
 */
export async function runSource(
    source: SourceRow,
    all: readonly EntityRow[],
    kept: readonly CaptureRow[],
    cited: ReadonlySet<string>,
): Promise<void> {
    const at = Date.now()
    const take = collect(source, all, at)
    const capture = captureOf(take, source.case, source, at, collectorName(source), newId('capture'))
    await captures.insert([capture])
    const fresh: EventRow[] = take.events.map((one) => ({ ...one, id: newId('event'), case: source.case, capture: capture.id }))
    if (fresh.length > 0) await events.insert(fresh)
    await sources.update(source.id, (row) => ({ runs: row.runs + 1, lastRun: at, lastError: null }))
    touch(source.case)
    const mine = kept.filter((one) => one.source === source.id && !cited.has(one.id)).sort((a, b) => a.at - b.at)
    for (const old of mine.slice(0, Math.max(0, mine.length + 1 - KEEP_PER_SOURCE))) await captures.remove(old.id)
    const told = fresh.at(-1)
    if (told !== undefined) seen.set(told)
}

/** Holds the desk for every page under it, and runs the collectors on their tick. */
export function DeskProvider({ children }: { children: ReactNode }) {
    const options = useStore(settings)
    const caseRows = useCollection(cases)
    const entityRows = useCollection(entities)
    const linkRows = useCollection(links)
    const sourceRows = useCollection(sources)
    const captureRows = useCollection(captures)
    const eventRows = useCollection(events)
    const noteRows = useCollection(notes)
    const findingRows = useCollection(findings)
    const [now, setNow] = useState(() => Date.now())

    useEffect(() => {
        // Times are said to the minute, so the clock moves on every ten seconds.
        const timer = window.setInterval(() => setNow(Date.now()), 10_000)
        return () => window.clearInterval(timer)
    }, [])

    const desk = useMemo<Desk>(() => {
        const all = [caseRows, entityRows, linkRows, sourceRows, captureRows, eventRows, noteRows, findingRows]
        return {
            now,
            options,
            ready: all.every((one) => one.rows !== undefined),
            cases: caseRows.rows ?? [],
            entities: entityRows.rows ?? [],
            links: linkRows.rows ?? [],
            sources: sourceRows.rows ?? [],
            captures: captureRows.rows ?? [],
            events: eventRows.rows ?? [],
            notes: noteRows.rows ?? [],
            findings: findingRows.rows ?? [],
            error: all.find((one) => one.error !== undefined)?.error,
        }
    }, [now, options, caseRows, entityRows, linkRows, sourceRows, captureRows, eventRows, noteRows, findingRows])

    // The collectors read the desk as it is at each tick, not as it was when the timer was set.
    const latest = useRef(desk)
    latest.current = desk
    useEffect(() => {
        if (!options.collecting) return
        const tick = () => {
            const current = latest.current
            if (!current.ready) return
            const open = new Set(current.cases.filter((row) => row.status !== 'closed').map((row) => row.id))
            const due = current.sources
                .filter((source) => source.active && open.has(source.case))
                .sort((a, b) => (a.lastRun ?? 0) - (b.lastRun ?? 0))[0]
            if (due === undefined) return
            const cited = new Set(current.findings.flatMap((finding) => finding.evidence))
            void runSource(due, current.entities, current.captures, cited)
        }
        // The first run comes soon after the page opens, then one every `every` seconds.
        const soon = window.setTimeout(tick, 5000)
        const timer = window.setInterval(tick, options.every * 1000)
        return () => {
            window.clearTimeout(soon)
            window.clearInterval(timer)
        }
    }, [options.collecting, options.every])

    return <DeskContext.Provider value={desk}>{children}</DeskContext.Provider>
}
