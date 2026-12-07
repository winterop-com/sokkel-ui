import { Chip } from '@winterop-com/sokkel-ui/Chip'
import { type DataColumn, DataTable } from '@winterop-com/sokkel-ui/DataTable'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { Toolbar } from '@winterop-com/sokkel-ui/Toolbar'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Check, CheckCheck, History } from 'lucide-react'
import { useState } from 'react'

import { alerts, LABEL_WORDS, ME, type AlertRow } from '../data'
import { formatAgo, formatStamp } from '../format'
import { cameraOf } from '../sim/world'
import { useWatch } from '../watch'
import { reviewCamera } from './Review'

type Shown = 'open' | 'all' | 'critical'

/** Marks an alert read, and taken by whoever is on watch here. */
export function acknowledge(alert: AlertRow): Promise<AlertRow> {
    return alerts.update(alert.id, { read: true, acknowledgedBy: alert.acknowledgedBy ?? ME })
}

/** Every alert the zones raised, the newest first: open ones to take, and the way to each one's moment in the review. */
export function Alerts() {
    const watch = useWatch()
    const [shown, setShown] = useState<Shown>('open')
    const [search, setSearch] = useState('')
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const all = [...watch.alerts].sort((a, b) => b.at - a.at)
    const open = all.filter((alert) => alert.acknowledgedBy === null)
    const listed = (shown === 'open' ? open : shown === 'critical' ? all.filter((alert) => alert.tone === 'critical') : all).filter(
        (alert) =>
            words.every((word) =>
                `${alert.zoneName} ${cameraOf(alert.camera)?.name ?? ''} ${LABEL_WORDS[alert.label]} ${alert.detection}`
                    .toLowerCase()
                    .includes(word),
            ),
    )
    const columns: DataColumn<AlertRow>[] = [
        { id: 'at', header: 'When', width: '9rem', cell: (alert) => formatStamp(alert.at), sortValue: (alert) => alert.at },
        {
            id: 'tone',
            header: 'Level',
            width: '7rem',
            cell: (alert) => (
                <Chip tone={alert.tone === 'critical' ? 'critical' : 'warning'}>{alert.tone === 'critical' ? 'Critical' : 'Warning'}</Chip>
            ),
            sortValue: (alert) => alert.tone,
        },
        { id: 'zone', header: 'Zone', width: 'minmax(8rem,1fr)', cell: (alert) => alert.zoneName, sortValue: (alert) => alert.zoneName },
        {
            id: 'camera',
            header: 'Camera',
            width: 'minmax(8rem,1fr)',
            cell: (alert) => cameraOf(alert.camera)?.name ?? alert.camera,
            sortValue: (alert) => alert.camera,
        },
        {
            id: 'what',
            header: 'What',
            width: '7rem',
            cell: (alert) => LABEL_WORDS[alert.label],
            sortValue: (alert) => alert.label,
            stack: 'secondary',
        },
        {
            id: 'by',
            header: 'Taken',
            width: '9rem',
            cell: (alert) => (alert.acknowledgedBy === null ? formatAgo(alert.at, watch.now) : `by ${alert.acknowledgedBy}`),
            stack: 'secondary',
        },
    ]
    return (
        <Stack gap="section" className="h-full">
            <PageHeader
                title="Alerts"
                count={`${String(open.length)} open`}
                actions={
                    open.length > 0 && (
                        <Button variant="outline" size="sm" onClick={() => void Promise.all(open.map(acknowledge))}>
                            <CheckCheck aria-hidden />
                            Take all
                        </Button>
                    )
                }
            />
            <Toolbar>
                <Segmented
                    label="Alerts shown"
                    value={shown}
                    onValueChange={setShown}
                    options={[
                        { value: 'open', label: 'Open', count: open.length },
                        { value: 'critical', label: 'Critical', count: all.filter((alert) => alert.tone === 'critical').length },
                        { value: 'all', label: 'All', count: all.length },
                    ]}
                />
            </Toolbar>
            <DataTable
                className="min-h-0 flex-1"
                columns={columns}
                rows={listed}
                rowKey={(alert) => alert.id}
                search={<SearchField value={search} onValueChange={setSearch} placeholder="Search" />}
                onOpen={(alert) => {
                    void acknowledge(alert)
                    reviewCamera(alert.camera, alert.at - 3)
                }}
                rowActions={(alert) => [
                    {
                        id: 'review',
                        label: 'Review',
                        icon: <History />,
                        inline: true,
                        onSelect: () => {
                            void alerts.update(alert.id, { read: true })
                            reviewCamera(alert.camera, alert.at - 3)
                        },
                    },
                    ...(alert.acknowledgedBy === null
                        ? [{ id: 'take', label: 'Take', icon: <Check />, onSelect: () => void acknowledge(alert) }]
                        : []),
                ]}
                empty={shown === 'open' ? 'No open alerts.' : 'No alerts.'}
            />
        </Stack>
    )
}
