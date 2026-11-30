/**
 * What a case is made of: the public entities it looks at, the sources collectors read them from,
 * the captures those bring in, the links between the entities, the events on its timeline, the
 * analysts' notes and the findings its report states.
 */
import type { FileKind } from '@winterop-com/sokkel-ui/FileList'
import type { ImageBox } from '@winterop-com/sokkel-ui/ImageAnnotations'
import type { StatusMap } from '@winterop-com/sokkel-ui/lib/status'
import {
    Building2,
    FileText,
    Globe,
    Landmark,
    MapPin,
    Newspaper,
    Plane,
    Radio,
    Satellite,
    Ship,
    UserSquare,
    type LucideIcon,
} from 'lucide-react'

/** The analysts who work the cases. */
export type Person = 'ada' | 'grace' | 'linus' | 'margaret'

export const PEOPLE: readonly Person[] = ['ada', 'grace', 'linus', 'margaret']

/** Who works in this browser. */
export const ME: Person = 'ada'

export type CaseStatus = 'open' | 'review' | 'closed'

export const CASE_STATUS_WORDS: Record<CaseStatus, string> = { open: 'Open', review: 'In review', closed: 'Closed' }

/** How each case state reads in a status chip. */
export const CASE_STATUSES: StatusMap = {
    open: { label: 'open', color: 'info' },
    review: { label: 'in review', color: 'warning' },
    closed: { label: 'closed', color: 'good' },
}

/** A case: one question about public information, the analysts on it, and how sure they are of the answer so far. */
export interface CaseRow {
    id: string
    name: string
    /** The question the case answers. */
    summary: string
    status: CaseStatus
    lead: Person
    analysts: Person[]
    /** How sure the analysts are of the case's answer, from 0 (not rated) to 5. */
    confidence: number
    tags: string[]
    /** Where the map starts: longitude, latitude and zoom. */
    region: { center: [number, number]; zoom: number }
    opened: number
    updated: number
}

export type EntityKind = 'organization' | 'vessel' | 'aircraft' | 'site' | 'domain' | 'document' | 'account'

export const ENTITY_KINDS: readonly EntityKind[] = ['organization', 'vessel', 'aircraft', 'site', 'domain', 'document', 'account']

export const ENTITY_WORDS: Record<EntityKind, string> = {
    organization: 'Organization',
    vessel: 'Vessel',
    aircraft: 'Aircraft',
    site: 'Site',
    domain: 'Domain',
    document: 'Document',
    account: 'Account',
}

export const ENTITY_PLURALS: Record<EntityKind, string> = {
    organization: 'Organizations',
    vessel: 'Vessels',
    aircraft: 'Aircraft',
    site: 'Sites',
    domain: 'Domains',
    document: 'Documents',
    account: 'Accounts',
}

export const ENTITY_ICONS: Record<EntityKind, LucideIcon> = {
    organization: Building2,
    vessel: Ship,
    aircraft: Plane,
    site: MapPin,
    domain: Globe,
    document: FileText,
    account: UserSquare,
}

/** A public thing a case looks at: an organization, a vessel, a site, a domain and the like. Never a private person. */
export interface EntityRow {
    id: string
    case: string
    kind: EntityKind
    name: string
    summary: string
    /** How sure the analysts are of what is known of it, from 0 (not rated) to 5. */
    confidence: number
    tags: string[]
    /** What the public record says of it, as terms and values: a registry number, a flag, a callsign. */
    facts: { term: string; value: string }[]
    /** Where a site stands: longitude, latitude. */
    position?: [number, number]
    /** A vessel's MMSI, which its AIS reports carry. */
    mmsi?: number
    /** An aircraft's transponder address, which its flight reports carry. */
    hex?: string
    /** The callsign a vessel or an aircraft gives. */
    callsign?: string
    /** Where a vessel or an aircraft goes round, in the simulation the collectors read: longitude, latitude. */
    route?: [number, number][]
    /** Its speed along the route, in knots. */
    knots?: number
    /** An aircraft's altitude, in feet. */
    feet?: number
    /** How a site is pictured from above. */
    scene?: 'quay' | 'apron' | 'hall'
    added: number
}

/** A link between two entities, read from one to the other: "operates", "registered at". */
export interface LinkRow {
    id: string
    case: string
    from: string
    to: string
    relation: string
    confidence: number
}

export type SourceKind = 'records' | 'ais' | 'flights' | 'registry' | 'web' | 'imagery'

export const SOURCE_KINDS: readonly SourceKind[] = ['records', 'ais', 'flights', 'registry', 'web', 'imagery']

export const SOURCE_WORDS: Record<SourceKind, string> = {
    records: 'Public records',
    ais: 'AIS tracks',
    flights: 'Flight tracks',
    registry: 'Registry extracts',
    web: 'Web captures',
    imagery: 'Imagery',
}

export const SOURCE_ICONS: Record<SourceKind, LucideIcon> = {
    records: Landmark,
    ais: Radio,
    flights: Plane,
    registry: Newspaper,
    web: Globe,
    imagery: Satellite,
}

/** A public source a collector reads for a case, about the entities it names. */
export interface SourceRow {
    id: string
    case: string
    kind: SourceKind
    name: string
    /** The entities it reads about. */
    targets: string[]
    /** Whether its collector runs. */
    active: boolean
    runs: number
    lastRun: number | null
    /** Why the last run brought nothing in, when it did not. */
    lastError: string | null
}

/** A capture in the evidence log: what a collector or an analyst took from a source, when, and its SHA-256. */
export interface CaptureRow {
    id: string
    case: string
    /** The source it came from, or null for a file an analyst added. */
    source: string | null
    kind: SourceKind | 'file'
    name: string
    file: FileKind
    /** The text taken, for every kind but a picture. */
    text?: string
    /** The language its text is highlighted in. */
    language?: string
    /** A picture's scene, which `imagery` draws, or the data address of an image an analyst added. */
    picture?: { scene: string; seed: number } | { src: string }
    /** What a picture shows, marked over it: by the imagery collector's finder, then labeled by the analysts. */
    marks?: ImageBox[]
    at: number
    size: number
    /** SHA-256 of the content, in hex. */
    hash: string
    /** The collector's name or the analyst who added it. */
    by: string
    entities: string[]
    reviewed: boolean
}

export type EventKind = 'observed' | 'captured' | 'analysis'

export const EVENT_WORDS: Record<EventKind, string> = { observed: 'Observed', captured: 'Captured', analysis: 'Analysis' }

/** Something that happened in a case's world or its work, for the timeline. */
export interface EventRow {
    id: string
    case: string
    kind: EventKind
    at: number
    title: string
    detail: string
    tone: 'neutral' | 'running' | 'succeeded' | 'failed' | 'waiting' | 'skipped'
    entity?: string
    capture?: string
}

/** An analyst's note in markdown, its `[[links]]` naming entities. */
export interface NoteRow {
    id: string
    case: string
    title: string
    body: string
    author: Person
    updated: number
}

/** A finding the report states, how sure the analysts are of it, and the captures it rests on. */
export interface FindingRow {
    id: string
    case: string
    statement: string
    confidence: number
    evidence: string[]
    author: Person
    at: number
}

/** The words of each confidence, from the analysts' scale. */
export const CONFIDENCE_WORDS = ['Not rated', 'Remote', 'Unlikely', 'Even chance', 'Likely', 'Almost certain'] as const

export function confidenceWord(value: number): string {
    return CONFIDENCE_WORDS[Math.max(0, Math.min(5, Math.round(value)))] ?? CONFIDENCE_WORDS[0]
}
