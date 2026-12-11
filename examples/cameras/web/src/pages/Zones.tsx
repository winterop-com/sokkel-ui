import { Chip } from '@winterop-com/sokkel-ui/Chip'
import { type DataColumn, DataTable } from '@winterop-com/sokkel-ui/DataTable'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { Pencil, Trash2 } from 'lucide-react'

import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { LABEL_WORDS, zones, type ZoneRow } from '../data'
import { cameraOf } from '../sim/world'
import { useWatch } from '../watch'
import { chosenZone } from './Camera'

const TONE_WORDS = { primary: 'Counts', warning: 'Warns', critical: 'Alerts' } as const

/** Opens a zone on its camera's page, chosen so its corners can be moved. */
function editZone(zone: ZoneRow): void {
    chosenZone.set(zone.id)
    navigate(`/cameras/${zone.camera}`)
}

/** Every zone on every camera: what it watches for, how loud it is, and what it raised; each edited on its camera. */
export function Zones() {
    const watch = useWatch()
    const raised = (zone: ZoneRow) => watch.alerts.filter((alert) => alert.zone === zone.id).length
    const columns: DataColumn<ZoneRow>[] = [
        { id: 'name', header: 'Zone', width: 'minmax(9rem,1fr)', cell: (zone) => zone.name, sortValue: (zone) => zone.name },
        {
            id: 'camera',
            header: 'Camera',
            width: 'minmax(9rem,1fr)',
            cell: (zone) => cameraOf(zone.camera)?.name ?? zone.camera,
            sortValue: (zone) => zone.camera,
        },
        {
            id: 'kind',
            header: 'Kind',
            width: '6rem',
            cell: (zone) => (zone.kind === 'line' ? 'Line' : 'Region'),
            sortValue: (zone) => zone.kind,
        },
        {
            id: 'tone',
            header: 'Does',
            width: '7rem',
            cell: (zone) => <Chip tone={zone.tone === 'primary' ? 'neutral' : zone.tone}>{TONE_WORDS[zone.tone]}</Chip>,
            sortValue: (zone) => zone.tone,
        },
        {
            id: 'labels',
            header: 'Watches for',
            width: 'minmax(10rem,1.2fr)',
            cell: (zone) => (zone.labels.length === 0 ? 'Nothing' : zone.labels.map((label) => LABEL_WORDS[label]).join(', ')),
            stack: 'secondary',
        },
        { id: 'alerts', header: 'Alerts', width: '6rem', align: 'end', cell: (zone) => String(raised(zone)), sortValue: raised },
    ]
    return (
        <Stack gap="section" className="h-full">
            <PageHeader
                title="Zones"
                count={`${String(watch.zones.length)} on ${String(new Set(watch.zones.map((zone) => zone.camera)).size)} cameras`}
            />
            <DataTable
                className="min-h-0 flex-1"
                columns={columns}
                rows={watch.zones}
                rowKey={(zone) => zone.id}
                onOpen={editZone}
                rowActions={(zone) => [
                    { id: 'edit', label: 'Edit on its camera', icon: <Pencil />, inline: true, onSelect: () => editZone(zone) },
                    { id: 'remove', label: 'Remove', icon: <Trash2 />, onSelect: () => void zones.remove(zone.id) },
                ]}
                empty="No zones. Draw one on a camera's page."
            />
        </Stack>
    )
}
