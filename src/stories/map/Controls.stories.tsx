import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Feature } from 'geojson'
import { MapPin, MousePointerClick, Spline, SquareDashed } from 'lucide-react'
import { useState } from 'react'

import { BoundaryLayer } from '@winterop-com/sokkel-ui-maps/BoundaryLayer'
import { distance } from '@winterop-com/sokkel-ui-maps/geodesy'
import { boxArea, circleArea, MapArea, type DrawnArea, type MapAreaShape } from '@winterop-com/sokkel-ui-maps/MapArea'
import { MapLayerToggle } from '@winterop-com/sokkel-ui-maps/MapLayerToggle'
import { MapNote } from '@winterop-com/sokkel-ui-maps/MapNote'
import { MapView } from '@winterop-com/sokkel-ui-maps/MapView'
import { PointLayer } from '@winterop-com/sokkel-ui-maps/PointLayer'
import { categoricalScale } from '@winterop-com/sokkel-ui-maps/scale'
import { places, regions, sites } from './data'
import { Page } from './Page'

const status = categoricalScale([
    { value: 'open', label: 'Open', color: 'var(--status-succeeded)' },
    { value: 'closed', label: 'Closed', color: 'var(--status-failed)' },
    { value: 'planned', label: 'Planned', color: 'var(--status-queued)' },
])
const statusOf = (place: Feature) => sites[String(place.id)]?.status

function Note() {
    const [selected, setSelected] = useState<string | null>(null)
    const site = places.features.find((place) => String(place.id) === selected)
    return (
        <Page title="Sites" period="Choose one to inspect">
            <MapView label="Sites" selected={selected} onSelectedChange={(id) => setSelected(id)} className="flex-1">
                <BoundaryLayer id="regions" data={regions} interactive={false} />
                <PointLayer id="sites" data={places} scale={status} value={statusOf} radius={4} />
                <MapNote icon={site === undefined ? <MousePointerClick /> : <MapPin />}>
                    {site === undefined ? 'Press a site to inspect it' : `${site.properties.name} chosen`}
                </MapNote>
            </MapView>
        </Page>
    )
}

/** Whether a site stands inside an area: within a box's bounds, or a circle's reach of its center. */
function inside(area: DrawnArea, place: (typeof places.features)[number]): boolean {
    const [lng, lat] = place.geometry.coordinates as [number, number]
    if (area.shape === 'circle') return distance(area.center, [lng, lat]) <= (area.radius ?? 0)
    const [west, south, east, north] = area.bounds
    return lng >= west && lng <= east && lat >= south && lat <= north
}

/** The areas the stories open on, over the middle of the sites. */
const OPENING: Record<MapAreaShape, DrawnArea> = {
    box: boxArea([-10.4, 6.2], [-9.2, 7.4]),
    circle: circleArea([-9.8, 6.8], 70_000),
}

function Area({ shape }: { shape: MapAreaShape }) {
    const [area, setArea] = useState<DrawnArea | null>(OPENING[shape])
    const chosen = area === null ? [] : places.features.filter((place) => inside(area, place))
    return (
        <Page title="Sites" period={shape === 'box' ? 'Draw a box to choose sites' : 'Draw a circle to choose sites'}>
            <MapView label="Sites" className="flex-1">
                <BoundaryLayer id="regions" data={regions} interactive={false} />
                <PointLayer
                    id="sites"
                    data={places}
                    scale={status}
                    value={statusOf}
                    radius={4}
                    highlighted={chosen.map((place) => String(place.id))}
                />
                <MapArea shape={shape} area={area} onAreaChange={setArea} />
                <MapNote icon={<SquareDashed />}>{area === null ? 'No area drawn' : `${chosen.length} sites in the area`}</MapNote>
            </MapView>
        </Page>
    )
}

function Toggles() {
    const [sitesShown, setSitesShown] = useState(true)
    const [regionsShown, setRegionsShown] = useState(true)
    return (
        <Page title="Sites" period="By status, November 2026">
            <MapView label="Sites" className="flex-1">
                <BoundaryLayer id="regions" data={regions} interactive={false} visible={regionsShown} />
                <PointLayer id="sites" data={places} scale={status} value={statusOf} radius={4} visible={sitesShown} />
                <MapLayerToggle label="Sites" icon={<MapPin />} visible={sitesShown} onVisibleChange={setSitesShown} />
                <MapLayerToggle label="Regions" icon={<Spline />} visible={regionsShown} onVisibleChange={setRegionsShown} />
            </MapView>
        </Page>
    )
}

const meta: Meta = { title: 'Maps/Controls' }
export default meta

/** A note in the map's top left saying what a press does, then which site is chosen once one is. */
export const WithNote: StoryObj = { name: 'Note', render: () => <Note /> }
/**
 * A box over the sites, its corners and middle as handles: drag them, or focus one and move it
 * with the arrow keys. The button draws a new box; the sites inside are highlighted and counted.
 */
export const AreaBox: StoryObj = { name: 'Area', render: () => <Area shape="box" /> }
/** The same with a circle, its center moving it and the handle on its edge setting its radius. */
export const AreaCircle: StoryObj = { name: 'Circle area', render: () => <Area shape="circle" /> }
/** Two layers each shown or hidden by a button among the map's controls, pressed while the layer is shown. */
export const LayerToggles: StoryObj = { name: 'Layer toggles', render: () => <Toggles /> }
