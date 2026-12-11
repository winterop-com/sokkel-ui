import { type DataColumn, DataTable } from '@winterop-com/sokkel-ui/DataTable'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { LineBadge } from '@winterop-com/sokkel-ui/LineBadge'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'

import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { useNow } from '../clock'
import { holds, LINES, noticesFor, stationId, type Line } from '../sim/network'

/** Every line: its badge, where it runs, how often, the stations it calls at, and whether trouble touches it now. */
export function Lines() {
    const now = useNow()
    const minute = Math.floor(now / 60) * 60
    const troubled = new Set(
        noticesFor(minute)
            .filter((notice) => holds(notice, minute))
            .flatMap((notice) => notice.lines),
    )
    const columns: DataColumn<Line>[] = [
        {
            id: 'code',
            header: 'Line',
            width: '5rem',
            cell: (line) => <LineBadge code={line.code} hue={line.hue} />,
            sortValue: (line) => line.code,
        },
        { id: 'name', header: 'Runs', width: 'minmax(10rem,1fr)', cell: (line) => line.name, sortValue: (line) => line.name },
        {
            id: 'every',
            header: 'Every',
            width: '6rem',
            align: 'end',
            cell: (line) => `${String(line.every)} min`,
            sortValue: (line) => line.every,
        },
        { id: 'stops', header: 'Calls at', width: 'minmax(14rem,2fr)', cell: (line) => line.stops.join(' · '), stack: 'secondary' },
        {
            id: 'now',
            header: 'Now',
            width: '8rem',
            cell: (line) => (troubled.has(line.code) ? 'Disrupted' : 'Running'),
            sortValue: (line) => String(troubled.has(line.code)),
        },
    ]
    return (
        <Stack gap="section" className="h-full">
            <PageHeader title="Lines" count={`${String(LINES.length)} lines`} />
            <DataTable
                className="min-h-0 flex-1"
                columns={columns}
                rows={LINES}
                rowKey={(line) => line.code}
                onOpen={(line) => navigate(`/stations/${stationId(line.stops[0] as string)}`)}
            />
        </Stack>
    )
}
