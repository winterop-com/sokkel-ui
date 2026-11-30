/**
 * The collectors: each reads its public source about the entities it targets and hands back what it
 * took, as a capture's content. AIS reports are written as the sentences a receiver hears, flight
 * reports as a readsb answer, registry extracts as CSV, web captures as the page's HTML, public
 * records as a notice's text and imagery as a scene drawn from above.
 */
import type { FileKind } from '@winterop-com/sokkel-ui/FileList'
import type { ImageBox } from '@winterop-com/sokkel-ui/ImageAnnotations'
import { distance } from '@winterop-com/sokkel-ui-tracking/geo'
import { encodeAisPosition, encodeAisStatic } from '@winterop-com/sokkel-ui-tracking/simulate'

import { picture } from './imagery'
import type { EntityRow, EventRow, SourceKind, SourceRow } from './model'
import { fixAt } from './sim'

/** What one run of a collector took, before the desk hashes and keeps it. */
export interface Take {
    name: string
    file: FileKind
    text?: string
    language?: string
    picture?: { scene: string; seed: number }
    marks?: ImageBox[]
    entities: string[]
    /** What the take showed happening, for the timeline. */
    events: Omit<EventRow, 'id' | 'case' | 'capture'>[]
}

/** A stamp for a file name: `20261130-1402`. */
function stamp(at: number): string {
    const date = new Date(at)
    const two = (value: number) => String(value).padStart(2, '0')
    return `${String(date.getFullYear())}${two(date.getMonth() + 1)}${two(date.getDate())}-${two(date.getHours())}${two(date.getMinutes())}${two(date.getSeconds())}`
}

/** A day as the records write it: `2026-11-30`. */
export function isoDay(at: number): string {
    return new Date(at).toISOString().slice(0, 10)
}

/** How close a vessel or an aircraft comes to a site before the timeline says so, in meters. */
const NEAR = 3000

/** The sites a moving entity is near at `at`, and where it is. */
function nearSites(entity: EntityRow, sites: readonly EntityRow[], at: number): EntityRow[] {
    const fix = fixAt(entity, at)
    if (fix === undefined) return []
    return sites.filter((site) => site.position !== undefined && distance([fix.lon, fix.lat], site.position) < NEAR)
}

/** The events of a moving entity coming within reach of a site between two runs. */
function arrivals(entity: EntityRow, sites: readonly EntityRow[], from: number, to: number): Take['events'] {
    const before = new Set(nearSites(entity, sites, from).map((site) => site.id))
    return nearSites(entity, sites, to)
        .filter((site) => !before.has(site.id))
        .map((site) => ({
            kind: 'observed' as const,
            at: to,
            title: `${entity.name} near ${site.name}`,
            detail: `Within ${String(NEAR / 1000)} km of the site, by its ${entity.kind === 'vessel' ? 'AIS reports' : 'flight reports'}.`,
            tone: 'waiting' as const,
            entity: entity.id,
        }))
}

function ais(source: SourceRow, targets: readonly EntityRow[], sites: readonly EntityRow[], at: number, last: number | null): Take {
    const vessels = targets.filter((entity) => entity.kind === 'vessel' && entity.mmsi !== undefined)
    const lines: string[] = []
    vessels.forEach((vessel, index) => {
        if (source.runs % 5 === 0)
            lines.push(
                ...encodeAisStatic(
                    {
                        mmsi: vessel.mmsi ?? 0,
                        callsign: vessel.callsign ?? '',
                        name: vessel.name.toUpperCase(),
                        shipType: 70,
                        length: 120,
                        beam: 18,
                    },
                    index % 10,
                ),
            )
        for (const back of [120, 60, 0]) {
            const when = at - back * 1000
            const fix = fixAt(vessel, when)
            if (fix === undefined) continue
            lines.push(
                encodeAisPosition({
                    mmsi: vessel.mmsi ?? 0,
                    lon: fix.lon,
                    lat: fix.lat,
                    speed: fix.knots,
                    course: fix.course,
                    heading: fix.course,
                    second: new Date(when).getUTCSeconds(),
                }),
            )
        }
    })
    return {
        name: `ais-${stamp(at)}.nmea`,
        file: 'text',
        text: `${lines.join('\n')}\n`,
        entities: vessels.map((vessel) => vessel.id),
        events: last === null ? [] : vessels.flatMap((vessel) => arrivals(vessel, sites, last, at)),
    }
}

function flights(targets: readonly EntityRow[], sites: readonly EntityRow[], at: number, last: number | null): Take {
    const planes = targets.filter((entity) => entity.kind === 'aircraft' && entity.hex !== undefined)
    const ac = planes.flatMap((plane) => {
        const fix = fixAt(plane, at)
        if (fix === undefined) return []
        return [
            {
                hex: plane.hex ?? '',
                flight: (plane.callsign ?? '').padEnd(8, ' '),
                lat: Math.round(fix.lat * 1e5) / 1e5,
                lon: Math.round(fix.lon * 1e5) / 1e5,
                alt_baro: plane.feet ?? 'ground',
                gs: fix.knots,
                track: fix.course,
                seen_pos: 0.4,
                seen: 0.2,
            },
        ]
    })
    return {
        name: `flights-${stamp(at)}.json`,
        file: 'json',
        text: `${JSON.stringify({ now: at, total: ac.length, ac }, null, 2)}\n`,
        entities: planes.map((plane) => plane.id),
        events: last === null ? [] : planes.flatMap((plane) => arrivals(plane, sites, last, at)),
    }
}

/** The filings each registry extract adds, one more every few runs. */
const FILINGS = [
    'Annual accounts',
    'Confirmation statement',
    'Change of registered office',
    'Allotment of shares',
    'Change of company name',
    'Notice of a charge',
    'Accounts overdue notice',
]

function registry(source: SourceRow, targets: readonly EntityRow[], at: number): Take {
    const organizations = targets.filter((entity) => entity.kind === 'organization')
    const rows = ['organization,number,filing,filed']
    const events: Take['events'] = []
    for (const organization of organizations) {
        const number = organization.facts.find((fact) => fact.term === 'Registry number')?.value ?? 'Not given'
        const count = 2 + Math.floor(source.runs / 3)
        for (let index = 0; index < count; index += 1) {
            const filing = FILINGS[index % FILINGS.length] ?? FILINGS[0]
            const filed = at - (count - 1 - index) * 86_400_000 * 9
            rows.push(`"${organization.name}",${number},${filing},${isoDay(filed)}`)
        }
        if (source.runs > 0 && source.runs % 3 === 0) {
            const filing = FILINGS[(count - 1) % FILINGS.length] ?? FILINGS[0]
            events.push({
                kind: 'observed',
                at,
                title: `${organization.name}: ${filing.toLowerCase()}`,
                detail: `A new filing in the registry, number ${number}.`,
                tone: filing.includes('overdue') ? 'failed' : 'neutral',
                entity: organization.id,
            })
        }
    }
    return {
        name: `registry-${stamp(at)}.csv`,
        file: 'table',
        text: `${rows.join('\n')}\n`,
        entities: organizations.map((organization) => organization.id),
        events,
    }
}

/** The lines a captured page's news list gains, one more every other run. */
const NEWS = [
    'Our fleet grows by one more vessel',
    'New routes from the northern ports',
    'Office moved to a new address',
    'Service notice for customers',
    'Partnership with a regional carrier',
    'Annual report published',
    'Change of management announced',
]

function web(source: SourceRow, targets: readonly EntityRow[], at: number): Take {
    const domains = targets.filter((entity) => entity.kind === 'domain')
    const domain = domains[source.runs % Math.max(1, domains.length)]
    const host = domain?.name ?? 'example.org'
    const count = 2 + Math.floor(source.runs / 2)
    const items = Array.from({ length: count }, (_, index) => {
        const title = NEWS[index % NEWS.length] ?? NEWS[0]
        return `      <li><time>${isoDay(at - (count - 1 - index) * 86_400_000 * 4)}</time> ${title}</li>`
    }).reverse()
    const html = [
        '<!doctype html>',
        '<html lang="en">',
        '  <head>',
        `    <title>${host}</title>`,
        `    <link rel="canonical" href="https://${host}/">`,
        '  </head>',
        '  <body>',
        `    <h1>${domain?.summary ?? host}</h1>`,
        '    <ul class="news">',
        ...items,
        '    </ul>',
        `    <footer>Captured from https://${host}/ for the record.</footer>`,
        '  </body>',
        '</html>',
    ].join('\n')
    const events: Take['events'] =
        source.runs > 0 && source.runs % 2 === 0 && domain !== undefined
            ? [
                  {
                      kind: 'observed',
                      at,
                      title: `${host} changed`,
                      detail: `The page now lists "${NEWS[(count - 1) % NEWS.length] ?? NEWS[0]}".`,
                      tone: 'running',
                      entity: domain.id,
                  },
              ]
            : []
    return {
        name: `${host.replaceAll('.', '-')}-${stamp(at)}.html`,
        file: 'code',
        text: `${html}\n`,
        language: 'html',
        entities: domain === undefined ? [] : [domain.id],
        events,
    }
}

function records(source: SourceRow, targets: readonly EntityRow[], at: number): Take {
    const subject = targets[source.runs % Math.max(1, targets.length)]
    const name = subject?.name ?? 'the subject'
    const kinds = ['Port call notice', 'Harbor dues paid', 'Slot request granted', 'Notice to the public', 'Inspection report']
    const kind = kinds[source.runs % kinds.length] ?? kinds[0]
    const text = [
        `${kind.toUpperCase()}`,
        `Published ${isoDay(at)}`,
        '',
        `Subject: ${name}`,
        subject?.callsign !== undefined ? `Callsign: ${subject.callsign}` : `Kind: ${subject?.kind ?? 'unknown'}`,
        '',
        `The notice concerning ${name} is entered in the public record under reference ${String(1000 + source.runs * 7)}.`,
        'It is published as filed, and may be corrected by a later notice.',
    ].join('\n')
    return {
        name: `${kind.toLowerCase().replaceAll(' ', '-')}-${stamp(at)}.txt`,
        file: 'text',
        text: `${text}\n`,
        entities: subject === undefined ? [] : [subject.id],
        events: [],
    }
}

function imagery(source: SourceRow, targets: readonly EntityRow[], at: number): Take {
    const sites = targets.filter((entity) => entity.kind === 'site')
    const site = sites[source.runs % Math.max(1, sites.length)]
    const scene = site?.scene ?? 'quay'
    const seed = Math.floor(at / 1000)
    const drawn = picture(scene, seed)
    const counted = drawn.boxes.filter(
        (box) => box.label === (scene === 'quay' ? 'vessel' : scene === 'apron' ? 'aircraft' : 'vehicle'),
    ).length
    return {
        name: `${(site?.name ?? 'site').toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}-${stamp(at)}.svg`,
        file: 'image',
        picture: { scene, seed },
        marks: drawn.boxes,
        entities: site === undefined ? [] : [site.id],
        events:
            site === undefined
                ? []
                : [
                      {
                          kind: 'observed',
                          at,
                          title: `${site.name} pictured`,
                          detail: `${String(counted)} ${scene === 'quay' ? 'vessels' : scene === 'apron' ? 'aircraft' : 'vehicles'} seen from above.`,
                          tone: 'neutral',
                          entity: site.id,
                      },
                  ],
    }
}

/** Runs one source's collector at `at`: what it took from the entities it targets. */
export function collect(source: SourceRow, entities: readonly EntityRow[], at: number): Take {
    const targets = entities.filter((entity) => source.targets.includes(entity.id))
    const sites = entities.filter((entity) => entity.kind === 'site')
    const takes: Record<SourceKind, () => Take> = {
        ais: () => ais(source, targets, sites, at, source.lastRun),
        flights: () => flights(targets, sites, at, source.lastRun),
        registry: () => registry(source, targets, at),
        web: () => web(source, targets, at),
        records: () => records(source, targets, at),
        imagery: () => imagery(source, targets, at),
    }
    return takes[source.kind]()
}
