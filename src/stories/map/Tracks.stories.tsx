import type { Meta, StoryObj } from '@storybook/react-vite'
import { useMemo, useState, type ReactNode } from 'react'

import { DARK_BASEMAP } from '@winterop-com/sokkel-ui-maps/basemap'
import { CoverageLayer } from '@winterop-com/sokkel-ui-maps/CoverageLayer'
import { formatBearing, formatCoordinates, parseCoordinates } from '@winterop-com/sokkel-ui-maps/geodesy'
import type { LngLat } from '@winterop-com/sokkel-ui-maps/geometry'
import { LinkLayer } from '@winterop-com/sokkel-ui-maps/LinkLayer'
import { MapCompass } from '@winterop-com/sokkel-ui-maps/MapCompass'
import { MapCoordinates } from '@winterop-com/sokkel-ui-maps/MapCoordinates'
import { MapFollow } from '@winterop-com/sokkel-ui-maps/MapFollow'
import { MapGoTo } from '@winterop-com/sokkel-ui-maps/MapGoTo'
import { MapLegend } from '@winterop-com/sokkel-ui-maps/MapLegend'
import { MapPopup } from '@winterop-com/sokkel-ui-maps/MapPopup'
import { MapRuler } from '@winterop-com/sokkel-ui-maps/MapRuler'
import { MapOverlay, MapView, type MapCamera, type MapViewport } from '@winterop-com/sokkel-ui-maps/MapView'
import { TRACK_COLORS, TRACK_WORDS, TrackLayer, trackCounts, trackLegendEntries, type Track } from '@winterop-com/sokkel-ui-maps/TrackLayer'
import { WORLD_BASEMAP } from '@winterop-com/sokkel-ui-maps/world'
import { ZoneLayer, zoneLegendEntry } from '@winterop-com/sokkel-ui-maps/ZoneLayer'
import { ALTITUDE_BANDS, altitudeBand, parseReadsb, type AltitudeBand } from '@winterop-com/sokkel-ui-tracking/adsb'
import { parseMgrs, toMgrs } from '@winterop-com/sokkel-ui-tracking/geo'
import { FLIGHTS_POINT } from '../fixtures/flights'
import { Page } from './Page'
import {
    APPROACH_CAMERA,
    AREAS_CAMERA,
    HARBOR_CAMERA,
    HARBOR_RINGS,
    HARBORS,
    RADAR_CONES,
    RADAR_LINKS,
    WATCH_CAMERA,
    ZONES,
    denseRoutes,
    objectiveLinks,
    speedOf,
    trackCone,
    useWatchClock,
    watchAt,
} from './tracks'

/** The dark street map of the coast: its shores, roads and place names, and the countries from the geometry the maps package carries wherever its tiles cannot be had. */
function Watch({
    title,
    description,
    camera = WATCH_CAMERA,
    selected,
    onSelectedChange,
    rotate = false,
    children,
}: {
    title: string
    description: string
    camera?: MapCamera
    selected?: string | null
    onSelectedChange?: (id: string | null) => void
    rotate?: boolean
    children: ReactNode
}) {
    return (
        <Page title={title} period={description}>
            <MapView
                label={title}
                defaultBasemap={DARK_BASEMAP}
                basemaps={[DARK_BASEMAP]}
                fallbackBasemap={WORLD_BASEMAP}
                camera={camera}
                rotate={rotate}
                selected={selected}
                onSelectedChange={onSelectedChange === undefined ? undefined : (id) => onSelectedChange(id)}
                className="flex-1"
            >
                {children}
            </MapView>
        </Page>
    )
}

/** The legend of the affiliations, with how many tracks each has. */
function Legend({ tracks }: { tracks: readonly Track[] }) {
    return (
        <MapOverlay corner="bottom-right">
            <MapLegend title="Affiliation" entries={trackLegendEntries()} counts={trackCounts(tracks)} shape="point" className="w-40" />
        </MapOverlay>
    )
}

/** A track's card: what it is, whose it is, how fast and which way it goes, and where it is. */
function TrackPopup({ track, onClose, onFollow }: { track: Track; onClose: () => void; onFollow?: () => void }) {
    const speed = speedOf(track.id)
    return (
        <MapPopup
            at={track.position}
            title={track.label ?? track.id}
            description={TRACK_WORDS[track.kind]}
            rows={[
                { label: 'Affiliation', value: TRACK_WORDS[track.affiliation], color: TRACK_COLORS[track.affiliation] },
                ...(speed === undefined || speed === 0 ? [] : [{ label: 'Speed', value: `${String(Math.round(speed))} kn` }]),
                ...(track.heading === undefined ? [] : [{ label: 'Heading', value: formatBearing(track.heading) }]),
                { label: 'Position', value: formatCoordinates(track.position) },
            ]}
            action={onFollow === undefined ? undefined : { label: 'Follow', onClick: onFollow }}
            onOpenChange={onClose}
        />
    )
}

function Plain({ trails }: { trails: boolean }) {
    const tracks = useMemo(() => watchAt(0, trails), [trails])
    return (
        <Watch title="Harbor watch" description="Vessels and aircraft near harbor, juniper and larkspur">
            <TrackLayer id="tracks" tracks={tracks} />
            <Legend tracks={tracks} />
        </Watch>
    )
}

/**
 * The camera on southern Norway and the North Sea, where the flights are, framed on the tiles the
 * harbor watch draws, so the flight stories need none recorded of their own.
 */
const FLIGHTS_CAMERA: MapCamera = { center: [7.2, 59.9], zoom: 5.3 }

/** Each altitude band's color and name, from the ground up. */
const BAND_COLORS: Record<AltitudeBand, string> = {
    ground: 'var(--muted-foreground)',
    low: 'var(--chart-3)',
    medium: 'var(--chart-2)',
    high: 'var(--chart-4)',
}
const BAND_NAMES: Record<AltitudeBand, string> = {
    ground: 'On the ground',
    low: 'Below 10,000 ft',
    medium: '10,000 to 25,000 ft',
    high: 'Above 25,000 ft',
}

/** The flights read from a readsb answer, each placed in its altitude band. */
function flightTracks(): Track[] {
    return parseReadsb(FLIGHTS_POINT).map((flight) => ({
        id: flight.id,
        position: [flight.lon, flight.lat],
        heading: flight.heading,
        affiliation: flight.affiliation,
        kind: flight.kind,
        label: flight.label,
        band: altitudeBand(flight),
    }))
}

function Altitude() {
    const tracks = useMemo(flightTracks, [])
    return (
        <Watch title="Flight watch" description="Aircraft colored by how high they fly" camera={FLIGHTS_CAMERA}>
            <TrackLayer id="flights" tracks={tracks} bands={BAND_COLORS} />
            <MapOverlay corner="bottom-right">
                <MapLegend
                    title="Altitude"
                    entries={ALTITUDE_BANDS.map((band) => ({ label: BAND_NAMES[band], color: BAND_COLORS[band] }))}
                    counts={ALTITUDE_BANDS.map((band) => tracks.filter((track) => track.band === band).length)}
                    shape="point"
                    className="w-48"
                />
            </MapOverlay>
        </Watch>
    )
}

/** What a few tracks carry or tow beyond their kinds, each as a mark of its own shape. */
const MARKS: Record<string, Pick<Track, 'mark'> & { what: string }> = {
    'shore-3': { mark: 'square', what: 'Carrying a load' },
    'contact-9': { mark: 'diamond', what: 'Under tow' },
}

function Marked() {
    const tracks = useMemo(() => watchAt(0, false).map((track) => ({ ...track, mark: MARKS[track.id]?.mark })), [])
    return (
        <Watch title="Harbor watch" description="What a few tracks carry, marked at their corners">
            <TrackLayer id="tracks" tracks={tracks} />
            <MapOverlay corner="bottom-right">
                <MapLegend
                    title="Marks"
                    entries={Object.values(MARKS).map(({ mark, what }) => ({ label: what, color: 'var(--foreground)', shape: mark }))}
                    className="w-40"
                />
            </MapOverlay>
        </Watch>
    )
}

/** Whether a position lies in a box of west, south, east and north. */
const inside = ([lng, lat]: readonly [number, number], [west, south, east, north]: MapViewport['bounds']) =>
    lng >= west && lng <= east && lat >= south && lat <= north

function InView() {
    const tracks = useMemo(flightTracks, [])
    const [view, setView] = useState<MapViewport | null>(null)
    const seen = view === null ? [] : tracks.filter((track) => inside(track.position, view.bounds))
    return (
        <Page
            title="Flight watch"
            period={
                view === null
                    ? 'Drawing the map'
                    : `${String(seen.length)} of ${String(tracks.length)} aircraft in view, around ${view.center.map((value) => value.toFixed(2)).join(', ')} at zoom ${view.zoom.toFixed(1)}`
            }
        >
            <MapView
                label="Flight watch"
                defaultBasemap={DARK_BASEMAP}
                basemaps={[DARK_BASEMAP]}
                fallbackBasemap={WORLD_BASEMAP}
                camera={FLIGHTS_CAMERA}
                onViewChange={setView}
                className="flex-1"
            >
                <TrackLayer id="flights" tracks={tracks} />
            </MapView>
        </Page>
    )
}

function Selected() {
    const tracks = useMemo(() => watchAt(0), [])
    const [selected, setSelected] = useState<string | null>('contact-14')
    const track = tracks.find((each) => each.id === selected)
    return (
        <Watch title="Harbor watch" description="One contact picked" selected={selected} onSelectedChange={setSelected}>
            <TrackLayer id="tracks" tracks={tracks} />
            <Legend tracks={tracks} />
            {track !== undefined && <TrackPopup track={track} onClose={() => setSelected(null)} />}
        </Watch>
    )
}

function Dense() {
    const routes = useMemo(() => denseRoutes(), [])
    const tracks = useMemo(() => watchAt(0, false, routes), [routes])
    return (
        <Watch title="Harbor watch" description={`${String(tracks.length)} tracks on a busy day`} camera={APPROACH_CAMERA}>
            <TrackLayer id="tracks" tracks={tracks} cluster labels={false} />
            <Legend tracks={tracks} />
        </Watch>
    )
}

function Live() {
    const minute = useWatchClock()
    const tracks = useMemo(() => watchAt(minute), [minute])
    return (
        <Watch title="Harbor watch" description="Live, a minute a second">
            <TrackLayer id="tracks" tracks={tracks} />
            <Legend tracks={tracks} />
        </Watch>
    )
}

function Ruler() {
    const tracks = useMemo(() => watchAt(0), [])
    const contact = tracks.find((track) => track.id === 'contact-14')
    return (
        <Watch title="Harbor watch" description="From harbor to a contact" camera={APPROACH_CAMERA}>
            <TrackLayer id="tracks" tracks={tracks} />
            <MapRuler defaultActive defaultPoints={contact === undefined ? undefined : [HARBORS.harbor, contact.position]} />
            <MapCoordinates />
        </Watch>
    )
}

/** A position read as latitude, longitude or as an MGRS reference, whichever it is written as. */
const readPosition = (text: string): LngLat | null => parseCoordinates(text) ?? parseMgrs(text, { center: true }) ?? null

function Grid() {
    const tracks = useMemo(() => watchAt(0), [])
    return (
        <Watch title="Harbor watch" description="Positions as MGRS references" camera={APPROACH_CAMERA}>
            <TrackLayer id="tracks" tracks={tracks} />
            <MapGoTo
                parse={readPosition}
                words={{ placeholder: 'Lat, lon or MGRS', invalid: 'Write a position as latitude, longitude or an MGRS reference.' }}
            />
            <MapCoordinates formatPosition={(position) => toMgrs(position) ?? formatCoordinates(position)} />
        </Watch>
    )
}

function Follow() {
    const minute = useWatchClock()
    const tracks = useMemo(() => watchAt(minute), [minute])
    const [followed, setFollowed] = useState<string | null>('patrol-7')
    const track = tracks.find((each) => each.id === followed)
    return (
        <Watch title="Harbor watch" description="Following a patrol" camera={HARBOR_CAMERA} selected={followed}>
            <TrackLayer id="tracks" tracks={tracks} />
            {track !== undefined && (
                <MapFollow position={track.position} name={track.label ?? track.id} zoom={8} onRelease={() => setFollowed(null)} />
            )}
        </Watch>
    )
}

/** The watch's areas keyed by how each is drawn. */
const ZONE_ENTRIES = ZONES.map((zone) => zoneLegendEntry(zone.label ?? zone.id, zone.tone ?? 'plain', zone.fill))

function Zones() {
    const tracks = useMemo(() => watchAt(0, false), [])
    const [selected, setSelected] = useState<string | null>('closed-area')
    return (
        <Watch
            title="Harbor watch"
            description="The areas the watch keeps"
            camera={AREAS_CAMERA}
            selected={selected}
            onSelectedChange={setSelected}
        >
            <ZoneLayer id="zones" zones={ZONES} />
            <TrackLayer id="tracks" tracks={tracks} labels={false} />
            <MapOverlay corner="bottom-right">
                <MapLegend title="Areas" entries={ZONE_ENTRIES} shape="area" className="w-40" />
            </MapOverlay>
        </Watch>
    )
}

function Coverage() {
    const tracks = useMemo(() => watchAt(0, false), [])
    return (
        <Watch title="Harbor watch" description="What the three radars cover">
            <CoverageLayer id="radars" cones={RADAR_CONES} />
            <TrackLayer id="tracks" tracks={tracks} />
            <Legend tracks={tracks} />
        </Watch>
    )
}

function Rings() {
    const tracks = useMemo(() => watchAt(0, false), [])
    return (
        <Watch title="Harbor watch" description="Every 20 km from harbor" camera={APPROACH_CAMERA}>
            <CoverageLayer id="rings" rings={[HARBOR_RINGS]} />
            <TrackLayer id="tracks" tracks={tracks} />
            <MapCoordinates />
        </Watch>
    )
}

function Links() {
    const tracks = useMemo(() => watchAt(0, false), [])
    const links = useMemo(() => [...RADAR_LINKS, ...objectiveLinks(tracks)], [tracks])
    return (
        <Watch title="Harbor watch" description="Who goes after whom, and the radars harbor reads">
            <LinkLayer id="links" links={links} />
            <TrackLayer id="tracks" tracks={tracks} />
            <Legend tracks={tracks} />
        </Watch>
    )
}

function Console() {
    const minute = useWatchClock()
    const tracks = useMemo(() => watchAt(minute), [minute])
    const [selected, setSelected] = useState<string | null>('contact-14')
    const [followed, setFollowed] = useState<string | null>(null)
    const track = tracks.find((each) => each.id === selected)
    const followedTrack = tracks.find((each) => each.id === followed)
    const cones = useMemo(() => {
        const patrol = tracks.find((each) => each.id === 'patrol-7')
        return patrol === undefined ? RADAR_CONES : [...RADAR_CONES, trackCone(patrol)]
    }, [tracks])
    const links = useMemo(() => objectiveLinks(tracks, [['patrol-7', 'contact-14']]), [tracks])
    return (
        <Watch
            title="Harbor watch"
            description="Tracks, tools and a contact picked"
            selected={selected}
            onSelectedChange={setSelected}
            rotate
        >
            <ZoneLayer id="zones" zones={ZONES} />
            <CoverageLayer id="cover" cones={cones} />
            <LinkLayer id="links" links={links} />
            <TrackLayer id="tracks" tracks={tracks} />
            <MapRuler />
            <MapCompass />
            <MapGoTo />
            <MapCoordinates />
            <Legend tracks={tracks} />
            {followedTrack !== undefined && (
                <MapFollow
                    position={followedTrack.position}
                    name={followedTrack.label ?? followedTrack.id}
                    onRelease={() => setFollowed(null)}
                />
            )}
            {track !== undefined && (
                <TrackPopup
                    track={track}
                    onClose={() => setSelected(null)}
                    onFollow={followed === track.id ? undefined : () => setFollowed(track.id)}
                />
            )}
        </Watch>
    )
}

const meta: Meta = { title: 'Maps/Tracks', globals: { theme: 'dark' } }
export default meta

/** A few tracks off the coast, one of each affiliation, each turned to its heading and named beside it, with a legend that counts them. */
export const Tracks: StoryObj = { name: 'Tracks', render: () => <Plain trails={false} /> }
/** The same tracks with their trails behind them, fading into the past. */
export const Trails: StoryObj = { name: 'Trails', render: () => <Plain trails /> }
/** Flights read from a readsb answer, each painted by its altitude band in place of its affiliation, with a legend counting each band. */
export const Altitudes: StoryObj = { name: 'Altitude', render: () => <Altitude /> }
/** Tracks with a mark beside their symbols for what they carry, keyed by swatches of the marks' shapes. */
export const Marks: StoryObj = { name: 'Marks', render: () => <Marked /> }
/** One contact picked: ringed in the selection color, its name marked, and its card open over it. */
export const Picked: StoryObj = { name: 'Selected', render: () => <Selected /> }
/** Two hundred and forty tracks gathered into counted clusters, a cluster ringed when it holds a hostile track; a click zooms in. */
export const Clustered: StoryObj = { name: 'Dense', render: () => <Dense /> }
/** The watch moving a minute a second from the same start every time, each track gliding to where it is now. */
export const Moving: StoryObj = { name: 'Live', render: () => <Live /> }
/** The ruler on, measuring from harbor to a contact: the distance along the great circle and the bearing, with the cursor's position under the map. */
export const Measuring: StoryObj = { name: 'Ruler', render: () => <Ruler /> }
/** The cursor's position written as an MGRS reference from the tracking add-on's `toMgrs`, and go to taking either latitude, longitude or a reference such as `32V KN 69 20`. */
export const GridReferences: StoryObj = { name: 'Grid references', render: () => <Grid /> }
/** The map keeping a patrol centered as it moves, with a banner that says so and lets it go. */
export const Following: StoryObj = { name: 'Follow', render: () => <Follow /> }
/** The map telling where it looks each time it comes to rest, and the page counting the aircraft in view; a pan or a zoom counts again. */
export const Viewed: StoryObj = { name: 'In view', render: () => <InView /> }
/** The watch's areas: a wash, diagonal lines or only an edge, solid or dashed, each in its tone and named at its middle; the closed area picked. */
export const Areas: StoryObj = { name: 'Zones', render: () => <Zones /> }
/** What the three harbor radars cover: each a wedge out to sea in the friend tone, fading out with distance to its range. */
export const Covered: StoryObj = { name: 'Coverage', render: () => <Coverage /> }
/** Dashed rings every 20 km from harbor out to 80, each written with its distance on the sea side. */
export const Ranges: StoryObj = { name: 'Range rings', render: () => <Rings /> }
/** Lines from harbor along the great circle to the radars it reads, and dashed straight lines from tracks to their objectives, each saying how far and which way. */
export const Linked: StoryObj = { name: 'Links', render: () => <Links /> }
/** Everything together: live tracks over the watch's areas and the radars' cover, a patrol's own sensor turning with it and a line to the contact it goes after, the ruler, a compass on a map that turns, go to coordinates, the cursor's position, the legend, and a picked contact's card, whose Follow keeps it centered. */
export const Full: StoryObj = { name: 'Console', render: () => <Console /> }
