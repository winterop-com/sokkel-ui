/**
 * What the workbench keeps on the simulated backend: the cases and everything in them, each a
 * collection of its own, all seeded together from `seed`.
 */
import { collection } from 'tidevann-shared/backend'

import type { CaptureRow, CaseRow, EntityRow, EventRow, FindingRow, LinkRow, NoteRow, SourceRow } from './model'
import { makeSeed, type Seed } from './seed'

let seed: Seed | undefined

/** The first rows, made once per page so the collections that share ids agree. */
function first(): Seed {
    seed ??= makeSeed()
    return seed
}

export const cases = collection<CaseRow>('cases', () => first().cases)
export const entities = collection<EntityRow>('entities', () => first().entities)
export const links = collection<LinkRow>('links', () => first().links)
export const sources = collection<SourceRow>('sources', () => first().sources)
export const captures = collection<CaptureRow>('captures', () => first().captures)
export const events = collection<EventRow>('events', () => first().events)
export const notes = collection<NoteRow>('notes', () => first().notes)
export const findings = collection<FindingRow>('findings', () => first().findings)

/** How many captures a source keeps in the log; older ones no finding cites are let go. */
export const KEEP_PER_SOURCE = 24

/** A new id under a prefix, unique in this browser. */
export function newId(prefix: string): string {
    return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`
}

/** Marks a case as changed now, so the list of cases sorts it to the top. */
export function touch(caseId: string): void {
    void cases.update(caseId, { updated: Date.now() })
}
