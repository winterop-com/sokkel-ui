/**
 * The cases the workbench starts with: three of Tidevann's analysts' questions about public
 * information, each with its entities, the links between them, the sources its collectors read,
 * the captures they have brought in over the last hours, its events, notes and findings. Every
 * name in them is made up.
 */
import { collect, type Take } from './collect'
import type { CaptureRow, CaseRow, EntityRow, EventRow, FindingRow, LinkRow, NoteRow, SourceRow } from './model'
import { byteSize, sha256 } from './sim'
import { picture } from './imagery'

const HOUR = 3_600_000

/** Every collection's first rows, made together so the ids they share agree. */
export interface Seed {
    cases: CaseRow[]
    entities: EntityRow[]
    links: LinkRow[]
    sources: SourceRow[]
    captures: CaptureRow[]
    events: EventRow[]
    notes: NoteRow[]
    findings: FindingRow[]
}

type EntitySpec = Omit<EntityRow, 'case' | 'added' | 'confidence' | 'tags' | 'facts'> &
    Partial<Pick<EntityRow, 'confidence' | 'tags' | 'facts'>>

function entity(caseId: string, at: number, spec: EntitySpec): EntityRow {
    return { confidence: 3, tags: [], facts: [], ...spec, case: caseId, added: at }
}

/** The capture a collector's take becomes, hashed as it is kept. */
export function captureOf(take: Take, caseId: string, source: SourceRow | null, at: number, by: string, id: string): CaptureRow {
    const content = take.picture !== undefined ? picture(take.picture.scene, take.picture.seed).svg : (take.text ?? '')
    return {
        id,
        case: caseId,
        source: source?.id ?? null,
        kind: source?.kind ?? 'file',
        name: take.name,
        file: take.file,
        ...(take.text === undefined ? {} : { text: take.text }),
        ...(take.language === undefined ? {} : { language: take.language }),
        ...(take.picture === undefined ? {} : { picture: take.picture }),
        ...(take.marks === undefined ? {} : { marks: take.marks }),
        at,
        size: byteSize(content),
        hash: sha256(content),
        by,
        entities: take.entities,
        reviewed: false,
    }
}

/** The name a source's collector goes by. */
export function collectorName(source: Pick<SourceRow, 'kind'>): string {
    return `${source.kind} collector`
}

function harbor(now: number): Omit<Seed, 'captures' | 'events'> & { events: EventRow[] } {
    const id = 'harbor'
    const opened = now - 9 * 24 * HOUR
    const e = (spec: EntitySpec) => entity(id, opened, spec)
    const entities: EntityRow[] = [
        e({
            id: 'ferncastle',
            kind: 'organization',
            name: 'Ferncastle Trading',
            summary: 'The registered owner of the tanker since its change of flag; a holding company with no other vessels on record.',
            confidence: 4,
            tags: ['owner', 'shell'],
            facts: [
                { term: 'Registry number', value: 'FT-448210' },
                { term: 'Registered in', value: 'Limassol, Cyprus' },
                { term: 'Incorporated', value: '2019' },
            ],
        }),
        e({
            id: 'saltmarsh',
            kind: 'organization',
            name: 'Saltmarsh Ship Management',
            summary: 'Named as the technical manager of both vessels in the port notices.',
            tags: ['manager'],
            facts: [
                { term: 'Registry number', value: 'SSM-77104' },
                { term: 'Registered in', value: 'Piraeus, Greece' },
            ],
        }),
        e({
            id: 'silver-tern',
            kind: 'vessel',
            name: 'Silver Tern',
            summary: 'A product tanker that changed flag and owner this spring and now trades along the west coast of Norway.',
            confidence: 4,
            tags: ['tanker', 'reflagged'],
            facts: [
                { term: 'MMSI', value: '538007311' },
                { term: 'Flag', value: 'Marshall Islands' },
                { term: 'Built', value: '2006' },
            ],
            mmsi: 538007311,
            callsign: 'V7TN3',
            knots: 11,
            route: [
                [5.29, 60.39],
                [5.04, 60.78],
                [4.45, 60.95],
                [4.75, 60.55],
            ],
        }),
        e({
            id: 'kelp-runner',
            kind: 'vessel',
            name: 'Kelp Runner',
            summary: 'A smaller tanker under the same manager, seen meeting the Silver Tern offshore.',
            tags: ['tanker'],
            facts: [
                { term: 'MMSI', value: '636092217' },
                { term: 'Flag', value: 'Liberia' },
            ],
            mmsi: 636092217,
            callsign: 'D5KR8',
            knots: 9,
            route: [
                [4.45, 60.95],
                [4.05, 61.2],
                [4.7, 61.42],
                [4.9, 61.1],
            ],
        }),
        e({
            id: 'north-quay',
            kind: 'site',
            name: 'North Quay, Bergen',
            summary: 'The quay where the Silver Tern loads, by the port notices.',
            facts: [{ term: 'Port', value: 'Bergen, Norway' }],
            position: [5.3, 60.4],
            scene: 'quay',
        }),
        e({
            id: 'fuel-terminal',
            kind: 'site',
            name: 'Fuel terminal north of Bergen',
            summary: 'A terminal on the Silver Tern’s route north, where it lies for a few hours each lap.',
            position: [5.03, 60.79],
            scene: 'quay',
        }),
        e({
            id: 'ferncastle-domain',
            kind: 'domain',
            name: 'ferncastle-trading.example.org',
            summary: 'Ferncastle Trading, shipping and trade',
            tags: ['website'],
            facts: [{ term: 'Registered', value: '2019' }],
        }),
        e({
            id: 'charter-party',
            kind: 'document',
            name: 'Charter party, March',
            summary: 'A charter party filed with the port, naming Ferncastle Trading as owner.',
            confidence: 2,
            tags: ['filed'],
        }),
        e({
            id: 'saltmarsh-account',
            kind: 'account',
            name: '@saltmarsh_ships',
            summary: 'The manager’s public account on social.example.org, which posts the fleet’s port calls.',
            facts: [{ term: 'On', value: 'social.example.org' }],
        }),
    ]
    const links: LinkRow[] = [
        { id: 'h1', case: id, from: 'ferncastle', to: 'silver-tern', relation: 'owns', confidence: 4 },
        { id: 'h2', case: id, from: 'saltmarsh', to: 'silver-tern', relation: 'manages', confidence: 4 },
        { id: 'h3', case: id, from: 'saltmarsh', to: 'kelp-runner', relation: 'manages', confidence: 3 },
        { id: 'h4', case: id, from: 'silver-tern', to: 'north-quay', relation: 'loads at', confidence: 4 },
        { id: 'h5', case: id, from: 'silver-tern', to: 'fuel-terminal', relation: 'calls at', confidence: 3 },
        { id: 'h6', case: id, from: 'kelp-runner', to: 'silver-tern', relation: 'met offshore', confidence: 2 },
        { id: 'h7', case: id, from: 'ferncastle', to: 'ferncastle-domain', relation: 'runs', confidence: 4 },
        { id: 'h8', case: id, from: 'charter-party', to: 'ferncastle', relation: 'names', confidence: 3 },
        { id: 'h9', case: id, from: 'saltmarsh-account', to: 'saltmarsh', relation: 'speaks for', confidence: 3 },
    ]
    const sources: SourceRow[] = [
        source(id, 'harbor-ais', 'ais', 'AIS receivers, west coast', ['silver-tern', 'kelp-runner']),
        source(id, 'harbor-registry', 'registry', 'Company registries', ['ferncastle', 'saltmarsh']),
        source(id, 'harbor-imagery', 'imagery', 'Overhead imagery', ['north-quay', 'fuel-terminal']),
        source(id, 'harbor-web', 'web', 'Web archive', ['ferncastle-domain']),
        source(id, 'harbor-records', 'records', 'Port notices', ['silver-tern', 'kelp-runner']),
    ]
    return {
        cases: [
            {
                id,
                name: 'Reflagged tanker',
                summary: 'Who owns and runs the Silver Tern since its change of flag, and whom does it meet off the coast?',
                status: 'open',
                lead: 'ada',
                analysts: ['ada', 'grace'],
                confidence: 3,
                tags: ['maritime', 'ownership'],
                region: { center: [4.85, 60.75], zoom: 7 },
                opened,
                updated: now,
            },
        ],
        entities,
        links,
        sources,
        events: [
            event(id, 'h-opened', 'analysis', opened, 'Case opened', 'Opened by ada on a tip from the port notices.', 'running'),
            event(
                id,
                'h-flag',
                'observed',
                opened - 120 * 24 * HOUR,
                'Silver Tern changed flag',
                'Now flagged in the Marshall Islands.',
                'waiting',
                'silver-tern',
            ),
            event(
                id,
                'h-owner',
                'observed',
                opened - 118 * 24 * HOUR,
                'Ferncastle Trading became owner',
                'By the registry’s record of the sale.',
                'neutral',
                'ferncastle',
            ),
        ],
        notes: [
            {
                id: 'harbor-ownership',
                case: id,
                title: 'Ownership chain',
                author: 'ada',
                updated: now - 5 * HOUR,
                body: [
                    '# Ownership chain',
                    '',
                    'The [[Silver Tern]] has been owned by [[Ferncastle Trading]] since the spring, by the registry extracts.',
                    'Ferncastle has no other vessels on record, and its only public face is [[ferncastle-trading.example.org]].',
                    '',
                    '## Open questions',
                    '',
                    '- Who stands behind Ferncastle? The registry names only a nominee service.',
                    '- Is [[Saltmarsh Ship Management]] paid by Ferncastle or by a third party?',
                    '',
                    'See also the [[Charter party, March]].',
                ].join('\n'),
            },
            {
                id: 'harbor-meetings',
                case: id,
                title: 'Meetings offshore',
                author: 'grace',
                updated: now - 2 * HOUR,
                body: [
                    '# Meetings offshore',
                    '',
                    'The AIS tracks put the [[Kelp Runner]] close to the [[Silver Tern]] west of the coast once each lap.',
                    'Neither vessel reports a port call for those hours.',
                    '',
                    'Next: compare the imagery of the [[Fuel terminal north of Bergen]] before and after each meeting.',
                ].join('\n'),
            },
        ],
        findings: [],
    }
}

function juniper(now: number): Omit<Seed, 'captures'> {
    const id = 'juniper'
    const opened = now - 4 * 24 * HOUR
    const e = (spec: EntitySpec) => entity(id, opened, spec)
    const entities: EntityRow[] = [
        e({
            id: 'gullwing',
            kind: 'organization',
            name: 'Gullwing Air Charter',
            summary: 'A charter operator flying two jets on a loop round the Baltic Sea.',
            confidence: 4,
            tags: ['operator'],
            facts: [
                { term: 'Registry number', value: 'GAC-20931' },
                { term: 'Registered in', value: 'Tallinn, Estonia' },
            ],
        }),
        e({
            id: 'brightwater',
            kind: 'organization',
            name: 'Brightwater Aviation Leasing',
            summary: 'The lessor of both jets, by the operator certificate.',
            tags: ['lessor'],
            facts: [{ term: 'Registry number', value: 'BAL-5512' }],
        }),
        e({
            id: 'gwc214',
            kind: 'aircraft',
            name: 'GWC214',
            summary: 'A business jet flying Gdansk, Riga and Visby in turn.',
            confidence: 4,
            tags: ['jet'],
            facts: [
                { term: 'Address', value: '47c2d1' },
                { term: 'Type', value: 'Business jet' },
            ],
            hex: '47c2d1',
            callsign: 'GWC214',
            knots: 420,
            feet: 31000,
            route: [
                [18.47, 54.38],
                [23.97, 56.92],
                [18.35, 57.66],
            ],
        }),
        e({
            id: 'gwc377',
            kind: 'aircraft',
            name: 'GWC377',
            summary: 'The second jet, on the same loop the other way.',
            tags: ['jet'],
            facts: [{ term: 'Address', value: '47c2e8' }],
            hex: '47c2e8',
            callsign: 'GWC377',
            knots: 400,
            feet: 27000,
            route: [
                [18.35, 57.66],
                [23.97, 56.92],
                [18.47, 54.38],
            ],
        }),
        e({
            id: 'gdansk-apron',
            kind: 'site',
            name: 'Apron 2, Gdansk airport',
            summary: 'Where both jets park overnight.',
            position: [18.47, 54.38],
            scene: 'apron',
        }),
        e({
            id: 'riga-stands',
            kind: 'site',
            name: 'Cargo stands, Riga airport',
            summary: 'A cargo apron the jets use rather than the passenger terminal.',
            position: [23.97, 56.92],
            scene: 'apron',
        }),
        e({
            id: 'visby-hangars',
            kind: 'site',
            name: 'Hangar row, Visby',
            summary: 'A row of private hangars on the island.',
            position: [18.35, 57.66],
            scene: 'apron',
        }),
        e({ id: 'gullwing-domain', kind: 'domain', name: 'gullwing-air.example.org', summary: 'Gullwing Air Charter, private flights' }),
        e({
            id: 'gullwing-certificate',
            kind: 'document',
            name: 'Air operator certificate',
            summary: 'The operator certificate as published by the authority, naming the lessor.',
            confidence: 4,
        }),
        e({
            id: 'gullwing-account',
            kind: 'account',
            name: '@gullwing_air',
            summary: 'The operator’s account on social.example.org.',
            facts: [{ term: 'On', value: 'social.example.org' }],
        }),
    ]
    const links: LinkRow[] = [
        { id: 'j1', case: id, from: 'gullwing', to: 'gwc214', relation: 'operates', confidence: 4 },
        { id: 'j2', case: id, from: 'gullwing', to: 'gwc377', relation: 'operates', confidence: 4 },
        { id: 'j3', case: id, from: 'brightwater', to: 'gwc214', relation: 'leases', confidence: 3 },
        { id: 'j4', case: id, from: 'brightwater', to: 'gwc377', relation: 'leases', confidence: 3 },
        { id: 'j5', case: id, from: 'gwc214', to: 'riga-stands', relation: 'parks at', confidence: 3 },
        { id: 'j6', case: id, from: 'gwc377', to: 'visby-hangars', relation: 'parks at', confidence: 2 },
        { id: 'j7', case: id, from: 'gullwing', to: 'gdansk-apron', relation: 'based at', confidence: 4 },
        { id: 'j8', case: id, from: 'gullwing', to: 'gullwing-domain', relation: 'runs', confidence: 4 },
        { id: 'j9', case: id, from: 'gullwing-certificate', to: 'brightwater', relation: 'names', confidence: 4 },
        { id: 'j10', case: id, from: 'gullwing-account', to: 'gullwing', relation: 'speaks for', confidence: 3 },
    ]
    return {
        cases: [
            {
                id,
                name: 'Baltic charter flights',
                summary: 'Why does a small charter operator fly the same loop round the Baltic Sea every day, and who leases it the jets?',
                status: 'open',
                lead: 'linus',
                analysts: ['linus', 'ada', 'margaret'],
                confidence: 2,
                tags: ['aviation'],
                region: { center: [20.8, 56.2], zoom: 5 },
                opened,
                updated: now,
            },
        ],
        entities,
        links,
        sources: [
            source(id, 'juniper-flights', 'flights', 'Flight tracks, Baltic Sea', ['gwc214', 'gwc377']),
            source(id, 'juniper-registry', 'registry', 'Company registries', ['gullwing', 'brightwater']),
            source(id, 'juniper-imagery', 'imagery', 'Overhead imagery', ['gdansk-apron', 'riga-stands', 'visby-hangars']),
            source(id, 'juniper-web', 'web', 'Web archive', ['gullwing-domain']),
            source(id, 'juniper-records', 'records', 'Airport notices', ['gwc214', 'gwc377']),
        ],
        events: [
            event(
                id,
                'j-opened',
                'analysis',
                opened,
                'Case opened',
                'Opened by linus after the same loop was flown a week running.',
                'running',
            ),
            event(
                id,
                'j-lease',
                'observed',
                opened - 60 * 24 * HOUR,
                'Jets leased to Gullwing',
                'By the published operator certificate.',
                'neutral',
                'brightwater',
            ),
        ],
        notes: [
            {
                id: 'juniper-loop',
                case: id,
                title: 'The daily loop',
                author: 'linus',
                updated: now - 6 * HOUR,
                body: [
                    '# The daily loop',
                    '',
                    '[[GWC214]] flies Gdansk, Riga, Visby; [[GWC377]] flies it the other way.',
                    'At Riga both use the [[Cargo stands, Riga airport]] rather than the terminal.',
                    '',
                    'The lessor, [[Brightwater Aviation Leasing]], is named only in the [[Air operator certificate]].',
                ].join('\n'),
            },
        ],
        findings: [],
    }
}

function larkspur(now: number): Omit<Seed, 'captures'> {
    const id = 'larkspur'
    const opened = now - 15 * 24 * HOUR
    const e = (spec: EntitySpec) => entity(id, opened, spec)
    const entities: EntityRow[] = [
        e({
            id: 'thornfield',
            kind: 'organization',
            name: 'Thornfield Hosting',
            summary: 'A hosting provider whose customers were sent to look-alike sign-in pages.',
            confidence: 5,
            tags: ['target'],
            facts: [{ term: 'Registry number', value: 'TH-90211' }],
        }),
        e({
            id: 'quillon',
            kind: 'organization',
            name: 'Quillon Domains',
            summary: 'The registrar of every look-alike domain in the case.',
            tags: ['registrar'],
            facts: [{ term: 'Registry number', value: 'QD-31873' }],
        }),
        e({
            id: 'thornfield-real',
            kind: 'domain',
            name: 'thornfield-hosting.example.org',
            summary: 'Thornfield Hosting, servers in Frankfurt and Amsterdam',
            confidence: 5,
            tags: ['genuine'],
        }),
        e({
            id: 'thornfield-fake',
            kind: 'domain',
            name: 'thornfield-host1ng.example.org',
            summary: 'Thornfield Hosting, sign in to your account',
            confidence: 4,
            tags: ['look-alike'],
        }),
        e({
            id: 'thornfield-billing',
            kind: 'domain',
            name: 'thornfield-billing.example.org',
            summary: 'Thornfield billing, pay your invoice',
            confidence: 4,
            tags: ['look-alike'],
        }),
        e({
            id: 'thornfield-login',
            kind: 'domain',
            name: 'login-thornfield.example.org',
            summary: 'Thornfield Hosting, sign in',
            confidence: 3,
            tags: ['look-alike'],
        }),
        e({
            id: 'frankfurt-hall',
            kind: 'site',
            name: 'Data hall, Frankfurt',
            summary: 'Where the look-alike domains are hosted, by their addresses.',
            position: [8.68, 50.11],
            scene: 'hall',
        }),
        e({
            id: 'amsterdam-hall',
            kind: 'site',
            name: 'Data hall, Amsterdam',
            summary: 'Thornfield’s own second site.',
            position: [4.9, 52.37],
            scene: 'hall',
        }),
        e({
            id: 'fake-support',
            kind: 'account',
            name: '@thornfield_support',
            summary: 'An account on social.example.org posing as Thornfield’s support, linking to the look-alikes.',
            confidence: 4,
            tags: ['impostor'],
        }),
        e({
            id: 'takedown',
            kind: 'document',
            name: 'Takedown request',
            summary: 'The request to the registrar, drafted from the findings.',
        }),
    ]
    const links: LinkRow[] = [
        { id: 'l1', case: id, from: 'thornfield', to: 'thornfield-real', relation: 'runs', confidence: 5 },
        { id: 'l2', case: id, from: 'thornfield-fake', to: 'thornfield-real', relation: 'imitates', confidence: 4 },
        { id: 'l3', case: id, from: 'thornfield-billing', to: 'thornfield-real', relation: 'imitates', confidence: 4 },
        { id: 'l4', case: id, from: 'thornfield-login', to: 'thornfield-real', relation: 'imitates', confidence: 3 },
        { id: 'l5', case: id, from: 'quillon', to: 'thornfield-fake', relation: 'registered', confidence: 4 },
        { id: 'l6', case: id, from: 'quillon', to: 'thornfield-billing', relation: 'registered', confidence: 4 },
        { id: 'l7', case: id, from: 'quillon', to: 'thornfield-login', relation: 'registered', confidence: 3 },
        { id: 'l8', case: id, from: 'thornfield-fake', to: 'frankfurt-hall', relation: 'hosted in', confidence: 3 },
        { id: 'l9', case: id, from: 'thornfield', to: 'amsterdam-hall', relation: 'operates', confidence: 4 },
        { id: 'l10', case: id, from: 'fake-support', to: 'thornfield-fake', relation: 'links to', confidence: 4 },
        { id: 'l11', case: id, from: 'takedown', to: 'quillon', relation: 'addressed to', confidence: 5 },
    ]
    return {
        cases: [
            {
                id,
                name: 'Look-alike domains',
                summary: 'Which domains imitate Thornfield Hosting’s sign-in, who registered them, and where are they hosted?',
                status: 'review',
                lead: 'margaret',
                analysts: ['margaret', 'grace'],
                confidence: 4,
                tags: ['domains', 'impersonation'],
                region: { center: [6.8, 51.2], zoom: 5 },
                opened,
                updated: now,
            },
        ],
        entities,
        links,
        sources: [
            source(id, 'larkspur-web', 'web', 'Web archive', [
                'thornfield-real',
                'thornfield-fake',
                'thornfield-billing',
                'thornfield-login',
            ]),
            source(id, 'larkspur-registry', 'registry', 'Company registries', ['thornfield', 'quillon']),
            source(id, 'larkspur-imagery', 'imagery', 'Overhead imagery', ['frankfurt-hall', 'amsterdam-hall']),
            source(id, 'larkspur-records', 'records', 'Domain registration notices', [
                'thornfield-fake',
                'thornfield-billing',
                'thornfield-login',
            ]),
        ],
        events: [
            event(
                id,
                'l-opened',
                'analysis',
                opened,
                'Case opened',
                'Opened by margaret on a report from Thornfield’s customers.',
                'running',
            ),
            event(
                id,
                'l-review',
                'analysis',
                now - 20 * HOUR,
                'Sent for review',
                'The findings are ready for a second analyst.',
                'waiting',
            ),
        ],
        notes: [
            {
                id: 'larkspur-pattern',
                case: id,
                title: 'Registration pattern',
                author: 'margaret',
                updated: now - 22 * HOUR,
                body: [
                    '# Registration pattern',
                    '',
                    'All three look-alikes were registered through [[Quillon Domains]] within two days:',
                    '',
                    '- [[thornfield-host1ng.example.org]]',
                    '- [[thornfield-billing.example.org]]',
                    '- [[login-thornfield.example.org]]',
                    '',
                    'The [[@thornfield_support]] account links to the first. The genuine site is [[thornfield-hosting.example.org]].',
                ].join('\n'),
            },
        ],
        findings: [],
    }
}

function source(caseId: string, id: string, kind: SourceRow['kind'], name: string, targets: string[]): SourceRow {
    return { id, case: caseId, kind, name, targets, active: true, runs: 0, lastRun: null, lastError: null }
}

function event(
    caseId: string,
    id: string,
    kind: EventRow['kind'],
    at: number,
    title: string,
    detail: string,
    tone: EventRow['tone'],
    entityId?: string,
): EventRow {
    return { id, case: caseId, kind, at, title, detail, tone, ...(entityId === undefined ? {} : { entity: entityId }) }
}

/** What each case's findings say, and the kinds of capture each rests on. */
const FINDINGS: { case: string; statement: string; confidence: number; author: FindingRow['author']; kinds: string[] }[] = [
    {
        case: 'harbor',
        statement: 'Ferncastle Trading is the registered owner of the Silver Tern and holds no other vessel.',
        confidence: 4,
        author: 'ada',
        kinds: ['registry', 'records'],
    },
    {
        case: 'harbor',
        statement: 'The Kelp Runner meets the Silver Tern offshore on each lap, with no port call reported for those hours.',
        confidence: 3,
        author: 'grace',
        kinds: ['ais'],
    },
    {
        case: 'juniper',
        statement: 'Both jets are leased from Brightwater Aviation Leasing and operated by Gullwing Air Charter.',
        confidence: 4,
        author: 'linus',
        kinds: ['registry', 'web'],
    },
    {
        case: 'larkspur',
        statement: 'Three look-alike domains of Thornfield Hosting were registered through Quillon Domains.',
        confidence: 5,
        author: 'margaret',
        kinds: ['records', 'web'],
    },
    {
        case: 'larkspur',
        statement: 'The look-alike sign-in page is hosted in Frankfurt, not at Thornfield’s own sites.',
        confidence: 3,
        author: 'grace',
        kinds: ['imagery', 'web'],
    },
]

/** How many runs each source has made before the workbench opens, an hour apart. */
const BACKFILL = 4

/** Every collection's first rows, with each source's collector run a few times over the last hours. */
export function makeSeed(now = Date.now()): Seed {
    const parts = [harbor(now), juniper(now), larkspur(now)]
    const entities = parts.flatMap((part) => part.entities)
    const sources: SourceRow[] = []
    const captures: CaptureRow[] = []
    const events: EventRow[] = parts.flatMap((part) => part.events)
    for (const first of parts.flatMap((part) => part.sources)) {
        let row = first
        for (let run = 0; run < BACKFILL; run += 1) {
            const at = now - (BACKFILL - run) * HOUR + sources.length * 61_000
            const take = collect(row, entities, at)
            const capture = captureOf(take, row.case, row, at, collectorName(row), `${row.id}-${String(run)}`)
            captures.push({ ...capture, reviewed: run < BACKFILL - 1 })
            take.events.forEach((one, index) =>
                events.push({ ...one, id: `${capture.id}-e${String(index)}`, case: row.case, capture: capture.id }),
            )
            row = { ...row, runs: row.runs + 1, lastRun: at }
        }
        sources.push(row)
    }
    const findings: FindingRow[] = FINDINGS.map((spec, index) => ({
        id: `finding-${String(index + 1)}`,
        case: spec.case,
        statement: spec.statement,
        confidence: spec.confidence,
        author: spec.author,
        at: now - (FINDINGS.length - index) * HOUR,
        evidence: captures
            .filter((capture) => capture.case === spec.case && spec.kinds.includes(capture.kind))
            .slice(-2)
            .map((capture) => capture.id),
    }))
    return {
        cases: parts.flatMap((part) => part.cases),
        entities,
        links: parts.flatMap((part) => part.links),
        sources,
        captures: captures.sort((a, b) => b.at - a.at),
        events,
        notes: parts.flatMap((part) => part.notes),
        findings,
    }
}
