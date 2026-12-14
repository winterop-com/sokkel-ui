import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Feature, FeatureCollection, Point } from 'geojson'
import { Move } from 'lucide-react'
import { useState } from 'react'

import { Columns } from '@winterop-com/sokkel-ui/Layout'

import { BoundaryLayer } from '@winterop-com/sokkel-ui-maps/BoundaryLayer'
import type { LngLat } from '@winterop-com/sokkel-ui-maps/geometry'
import { MapLegend, type MapLegendEntry } from '@winterop-com/sokkel-ui-maps/MapLegend'
import { MapNote } from '@winterop-com/sokkel-ui-maps/MapNote'
import { MapPopup } from '@winterop-com/sokkel-ui-maps/MapPopup'
import { MapOverlay, MapView } from '@winterop-com/sokkel-ui-maps/MapView'
import { PointLayer, type PointShape } from '@winterop-com/sokkel-ui-maps/PointLayer'
import { categoricalScale, classCounts, colorOf } from '@winterop-com/sokkel-ui-maps/scale'
import { NUMBER, places, regionName, regions, sites } from './data'
import { Page } from './Page'

const status = categoricalScale([
    { value: 'open', label: 'Open', color: 'var(--status-succeeded)' },
    { value: 'closed', label: 'Closed', color: 'var(--status-failed)' },
    { value: 'planned', label: 'Planned', color: 'var(--status-queued)' },
])

const statusOf = (place: Feature) => sites[String(place.id)]?.status
const bySize = {
    value: (place: Feature) => sites[String(place.id)]?.capacity,
    domain: [0, 800] as [number, number],
    range: [2.5, 14] as [number, number],
}
const tally = classCounts(
    status,
    places.features.map((place) => statusOf(place)),
)

const STATUS_WORDS = { open: 'Open', closed: 'Closed', planned: 'Planned' }

/** The site the status story opens on: the first open one in Bo. */
const OPEN = places.features.find((place) => statusOf(place) === 'open' && regionName[place.properties.region] === 'Bo')

function Status() {
    const [selected, setSelected] = useState<string | null>(OPEN === undefined ? null : String(OPEN.id))
    const place = places.features.find((feature) => String(feature.id) === selected)
    const site = selected === null ? undefined : sites[selected]
    return (
        <Page title="Sites" period="By status, November 2026">
            <MapView label="Sites by status" selected={selected} onSelectedChange={(id) => setSelected(id)} className="flex-1">
                <BoundaryLayer id="regions" data={regions} interactive={false} />
                <PointLayer id="sites" data={places} scale={status} value={statusOf} radius={4} />
                <MapOverlay corner="bottom-left">
                    <MapLegend
                        title="Status"
                        description={`${places.features.length} sites`}
                        scale={status}
                        shape="point"
                        counts={tally.counts}
                        className="w-44"
                    />
                </MapOverlay>
                {place !== undefined && site !== undefined && (
                    <MapPopup
                        feature={place as Feature}
                        title={place.properties.name}
                        description={`${regionName[place.properties.region]} region`}
                        rows={[
                            { label: 'Status', value: STATUS_WORDS[site.status], color: colorOf(status, site.status) ?? undefined },
                            { label: 'Capacity', value: site.capacity === null ? 'Not set' : `${NUMBER.format(site.capacity)} people` },
                        ]}
                        action={{ label: 'Open site', onClick: () => undefined }}
                        onOpenChange={() => setSelected(null)}
                    />
                )}
            </MapView>
        </Page>
    )
}

/** Each status's shape, so the statuses read apart without their colors. */
const STATUS_SHAPES: Record<string, PointShape> = { open: 'circle', closed: 'square', planned: 'diamond' }
const shapeOf = (place: Feature) => STATUS_SHAPES[statusOf(place) ?? '']
const SHAPE_ENTRIES: MapLegendEntry[] = status.categories.map((category) => ({
    label: category.label,
    color: category.color,
    shape: STATUS_SHAPES[category.value],
}))

function Shaped() {
    return (
        <Page title="Sites" period="By status, November 2026">
            <MapView label="Sites by status" className="flex-1">
                <BoundaryLayer id="regions" data={regions} interactive={false} />
                <PointLayer id="sites" data={places} scale={status} value={statusOf} shape={shapeOf} radius={4.5} />
                <MapOverlay corner="bottom-left">
                    <MapLegend
                        title="Status"
                        description={`${places.features.length} sites`}
                        entries={SHAPE_ENTRIES}
                        counts={tally.counts}
                        className="w-44"
                    />
                </MapOverlay>
            </MapView>
        </Page>
    )
}

/** Three sensors of the harbor project, placed by hand. */
const SENSORS: FeatureCollection<Point, { name: string }> = {
    type: 'FeatureCollection',
    features: [
        { type: 'Feature', id: 'north-quay', properties: { name: 'North quay' }, geometry: { type: 'Point', coordinates: [10.72, 59.91] } },
        { type: 'Feature', id: 'breakwater', properties: { name: 'Breakwater' }, geometry: { type: 'Point', coordinates: [10.68, 59.89] } },
        { type: 'Feature', id: 'east-pier', properties: { name: 'East pier' }, geometry: { type: 'Point', coordinates: [10.76, 59.9] } },
    ],
}

const COORDINATE = new Intl.NumberFormat('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })

function Movable() {
    const [sensors, setSensors] = useState(SENSORS)
    const [selected, setSelected] = useState<string | null>('north-quay')
    const [last, setLast] = useState<{ name: string; at: LngLat } | null>(null)
    const move = (id: string, at: LngLat) => {
        setSensors((all) => ({
            ...all,
            features: all.features.map((sensor) =>
                sensor.id === id ? { ...sensor, geometry: { type: 'Point', coordinates: at } } : sensor,
            ),
        }))
        setLast({ name: sensors.features.find((sensor) => sensor.id === id)?.properties.name ?? id, at })
    }
    return (
        <Page title="Sensors" period="Harbor project">
            <MapView label="Sensors" selected={selected} onSelectedChange={(id) => setSelected(id)} className="flex-1">
                <PointLayer id="sensors" data={sensors} color="var(--chart-1)" radius={6} label="name" draggable onPositionChange={move} />
                <MapNote icon={<Move />}>
                    {last === null
                        ? 'Drag a sensor to move it, or select one and nudge it with the arrow keys'
                        : `${last.name} moved to ${COORDINATE.format(last.at[1])}, ${COORDINATE.format(last.at[0])}`}
                </MapNote>
            </MapView>
        </Page>
    )
}

function Sized({ cluster }: { cluster: boolean }) {
    return (
        <Page title="Capacity" period="People each site holds">
            <MapView label="Site capacity" className="flex-1">
                <BoundaryLayer id="regions" data={regions} interactive={false} />
                <PointLayer id="sites" data={places} color="var(--chart-1)" size={bySize} cluster={cluster} />
            </MapView>
        </Page>
    )
}

/** A small map of one region's sites by status, its legend collapsed while the map is narrow. */
function RegionMap({ region }: { region: Feature }) {
    const name = regionName[String(region.id)]
    const inRegion = { ...places, features: places.features.filter((place) => place.properties.region === String(region.id)) }
    const counts = classCounts(
        status,
        inRegion.features.map((place) => statusOf(place)),
    )
    return (
        <MapView label={`Sites in ${name}`} className="h-96">
            <BoundaryLayer id="region" data={{ ...regions, features: [region] }} interactive={false} />
            <PointLayer id="sites" data={inRegion} scale={status} value={statusOf} radius={4} />
            <MapOverlay corner="bottom-left">
                <MapLegend
                    title={name}
                    description={`${inRegion.features.length} sites`}
                    scale={status}
                    shape="point"
                    counts={counts.counts}
                />
            </MapOverlay>
        </MapView>
    )
}

function RegionMaps() {
    return (
        <Page title="Sites" period="By region and status, November 2026">
            <Columns count={3} gap="lg">
                {regions.features.slice(0, 3).map((region) => (
                    <RegionMap key={String(region.id)} region={region} />
                ))}
            </Columns>
        </Page>
    )
}

const meta: Meta = { title: 'Maps/Points' }
export default meta

/** Sites colored by status, with the count in each class and one site's popup open. */
export const Categorical: StoryObj = { name: 'Categories', render: () => <Status /> }
/** The same sites shaped by status as well as colored, a circle, a square or a diamond, keyed in the legend in the same shapes. */
export const Shapes: StoryObj = { name: 'Shapes', render: () => <Shaped /> }
/**
 * Sensors a reader moves by hand: each follows the pointer or the finger, lifted while held, and
 * the selected one nudges with the arrow keys; the note says where the last one was set down.
 */
export const Draggable: StoryObj = { name: 'Draggable', render: () => <Movable /> }
/** Sites sized by capacity, area growing with the value. */
export const SizedByValue: StoryObj = { name: 'Sized', render: () => <Sized cluster={false} /> }
/** The same sites gathered into counted clusters, which zoom in when clicked. */
export const Clustered: StoryObj = { name: 'Clustered', render: () => <Sized cluster /> }
/**
 * Three small maps side by side, one region's sites each. Each map is narrower than its legend's
 * `collapseBelow`, so each legend starts collapsed to a button with its title, which opens it.
 */
export const SmallMaps: StoryObj = { name: 'Small maps', render: () => <RegionMaps /> }
