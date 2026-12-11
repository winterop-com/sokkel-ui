import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { SwitchField } from '@winterop-com/sokkel-ui/SwitchField'
import { Toolbar } from '@winterop-com/sokkel-ui/Toolbar'
import { MapCompass } from '@winterop-com/sokkel-ui-maps/MapCompass'
import { MapCoordinates } from '@winterop-com/sokkel-ui-maps/MapCoordinates'
import { MapLegend } from '@winterop-com/sokkel-ui-maps/MapLegend'
import { MapRuler } from '@winterop-com/sokkel-ui-maps/MapRuler'
import { MapOverlay, MapView } from '@winterop-com/sokkel-ui-maps/MapView'
import { PointLayer } from '@winterop-com/sokkel-ui-maps/PointLayer'
import { TrackLayer, type Track } from '@winterop-com/sokkel-ui-maps/TrackLayer'
import { ZoneLayer, type Zone } from '@winterop-com/sokkel-ui-maps/ZoneLayer'
import { WORLD_BASEMAP } from '@winterop-com/sokkel-ui-maps/world'
import { parseReadsb, type ReadsbResponse } from '@winterop-com/sokkel-ui-tracking/adsb'
import { createAisDecoder } from '@winterop-com/sokkel-ui-tracking/ais'
import { destination } from '@winterop-com/sokkel-ui-tracking/geo'
import type { Track as Report } from '@winterop-com/sokkel-ui-tracking/track'
import type { FeatureCollection, Point } from 'geojson'
import { useMemo, useState } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import type { CaseView } from '../desk'
import { counted } from '../format'
import type { CaptureRow, EntityRow } from '../model'

/** How far round a site its zone reaches, in meters: the reach the collectors call near. */
const REACH = 3000

/** The map's own buttons. */
const CONTROLS = { projection: false }

/** A circle of `meters` round a point, as a ring of positions. */
function circle(center: [number, number], meters: number, steps = 48): [number, number][] {
    return Array.from({ length: steps + 1 }, (_, index) => destination(center, (index / steps) * 360, meters) as [number, number])
}

/** The vessels the AIS captures place, read by the AIS decoder in the order they were taken, each with its trail. */
function vesselTracks(captured: readonly CaptureRow[], byMmsi: ReadonlyMap<number, EntityRow>): Track[] {
    const decoder = createAisDecoder({ trail: 40 })
    for (const capture of [...captured].sort((a, b) => a.at - b.at)) {
        if (capture.kind === 'ais' && capture.text !== undefined) decoder.push(capture.text, capture.at)
    }
    return decoder.tracks().flatMap((track) => {
        const entity = byMmsi.get(Number(track.id))
        if (entity === undefined) return []
        return [
            {
                id: entity.id,
                position: [track.lon, track.lat] as [number, number],
                ...(track.heading === undefined ? {} : { heading: track.heading }),
                affiliation: 'unknown' as const,
                kind: 'vessel' as const,
                label: entity.name,
                trail: track.trail ?? [],
            },
        ]
    })
}

/** The aircraft the flight captures place, each at its last report with the reports before it as its trail. */
function aircraftTracks(captured: readonly CaptureRow[], byHex: ReadonlyMap<string, EntityRow>): Track[] {
    const seen = new Map<string, { last: Report; trail: [number, number][] }>()
    for (const capture of [...captured].sort((a, b) => a.at - b.at)) {
        if (capture.kind !== 'flights' || capture.text === undefined) continue
        let answer: ReadsbResponse
        try {
            answer = JSON.parse(capture.text) as ReadsbResponse
        } catch {
            continue
        }
        for (const track of parseReadsb(answer)) {
            const kept = seen.get(track.id)
            const trail = [...(kept?.trail ?? []), [track.lon, track.lat] as [number, number]].slice(-40)
            seen.set(track.id, { last: track, trail })
        }
    }
    return [...seen.entries()].flatMap(([hex, { last, trail }]) => {
        const entity = byHex.get(hex.replace(/^~/, '').toLowerCase())
        if (entity === undefined) return []
        return [
            {
                id: entity.id,
                position: [last.lon, last.lat] as [number, number],
                ...(last.heading === undefined ? {} : { heading: last.heading }),
                ...(last.speed === undefined ? {} : { speed: last.speed }),
                affiliation: 'neutral' as const,
                kind: 'aircraft' as const,
                label: entity.name,
                trail,
            },
        ]
    })
}

/** The colors the map paints by: vessels, aircraft and sites each their own. */
const COLORS = { unknown: 'var(--kind-teal)', neutral: 'var(--kind-violet)' }

/**
 * The case on a map, drawn with no network: its sites with the zone the collectors watch round
 * each, and its vessels and aircraft where their AIS and flight captures last put them, with the
 * way they came. Picking one opens its entity beside the map.
 */
export function MapPage({ view, selected }: { view: CaseView; selected: string | undefined }) {
    const [zones, setZones] = useState(true)
    const [trails, setTrails] = useState(true)
    const caseId = view.row.id
    const sites = view.entities.filter((row) => row.kind === 'site' && row.position !== undefined)
    // The layers are drawn again only when a capture comes or an entity moves, not on every tick of the desk.
    const signature = JSON.stringify([
        view.captures.map((capture) => capture.id),
        view.entities.map((row) => [row.id, row.name, row.position]),
    ])
    const { tracks, points, rings } = useMemo(() => {
        const byMmsi = new Map(view.entities.flatMap((row) => (row.mmsi === undefined ? [] : [[row.mmsi, row] as const])))
        const byHex = new Map(view.entities.flatMap((row) => (row.hex === undefined ? [] : [[row.hex.toLowerCase(), row] as const])))
        const placed = sites.filter((row): row is EntityRow & { position: [number, number] } => row.position !== undefined)
        const collection: FeatureCollection<Point, { name: string }> = {
            type: 'FeatureCollection',
            features: placed.map((row) => ({
                type: 'Feature',
                id: row.id,
                geometry: { type: 'Point', coordinates: row.position },
                properties: { name: row.name },
            })),
        }
        const around: Zone[] = placed.map((row) => ({
            id: `zone-${row.id}`,
            area: circle(row.position, REACH),
            tone: 'plain',
            label: row.name,
        }))
        return {
            tracks: [...vesselTracks(view.captures, byMmsi), ...aircraftTracks(view.captures, byHex)],
            points: collection,
            rings: around,
        }
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- the signature says when what is drawn changes
    }, [signature])
    const vessels = tracks.filter((track) => track.kind === 'vessel').length
    const aircraft = tracks.length - vessels
    const shownLegend = [
        { entry: { label: 'Sites', color: 'var(--primary)', shape: 'point' as const }, count: sites.length },
        { entry: { label: 'Vessels', color: COLORS.unknown, shape: 'point' as const }, count: vessels },
        { entry: { label: 'Aircraft', color: COLORS.neutral, shape: 'point' as const }, count: aircraft },
    ].filter((one) => one.count > 0)
    return (
        <Stack gap="section" className="h-full">
            <PageHeader
                title="Map"
                count={`${counted(sites.length, 'site')}, ${counted(vessels, 'vessel')}, ${String(aircraft)} aircraft`}
                description="Sites where the record puts them, and vessels and aircraft where their latest captures do. Drawn from the map the app carries, with no network."
            />
            <Toolbar>
                <SwitchField id="map-zones" label="Zones" checked={zones} onCheckedChange={setZones} />
                <SwitchField id="map-trails" label="Trails" checked={trails} onCheckedChange={setTrails} />
            </Toolbar>
            <MapView
                label={`The map of ${view.row.name}`}
                defaultBasemap={WORLD_BASEMAP}
                basemaps={[WORLD_BASEMAP]}
                camera={{ center: view.row.region.center, zoom: view.row.region.zoom }}
                controls={CONTROLS}
                selected={selected ?? null}
                onSelectedChange={(id) => {
                    if (id === null) navigate(`/cases/${caseId}/map`)
                    else if (view.entityById.has(id)) navigate(`/cases/${caseId}/map/${id}`)
                }}
                notes={[`Zones reach ${String(REACH / 1000)} km round each site: a vessel or aircraft inside one goes on the timeline.`]}
                file={`${caseId}-map`}
                className="min-h-80 flex-1"
            >
                <ZoneLayer id="zones" zones={rings} visible={zones} interactive={false} labels={false} />
                <PointLayer id="sites" data={points} color="var(--primary)" radius={7} label="name" />
                <TrackLayer id="tracks" tracks={tracks} trails={trails} labels colors={COLORS} transition={0} />
                <MapRuler />
                <MapCompass />
                <MapCoordinates />
                <MapOverlay corner="bottom-right">
                    <MapLegend
                        title="On the map"
                        entries={shownLegend.map((entry) => entry.entry)}
                        counts={shownLegend.map((entry) => entry.count)}
                        className="w-44"
                    />
                </MapOverlay>
            </MapView>
        </Stack>
    )
}
