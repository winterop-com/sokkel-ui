import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Feature } from 'geojson'
import { MapPin, MousePointerClick, Spline } from 'lucide-react'
import { useState } from 'react'

import { BoundaryLayer } from '@winterop-com/sokkel-ui-maps/BoundaryLayer'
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
/** Two layers each shown or hidden by a button among the map's controls, pressed while the layer is shown. */
export const LayerToggles: StoryObj = { name: 'Layer toggles', render: () => <Toggles /> }
