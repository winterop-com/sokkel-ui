import { AlertTicker } from '@winterop-com/sokkel-ui/AlertTicker'
import { DepartureBoard } from '@winterop-com/sokkel-ui/DepartureBoard'
import { Kiosk } from '@winterop-com/sokkel-ui/Kiosk'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Minimize2, MonitorPlay } from 'lucide-react'

import { TidevannMark } from 'tidevann-shared/mark'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { useNow } from '../clock'
import { settings } from '../settings'
import { clockOf, departuresFrom, holds, noticesFor, stationId, type Station } from '../sim/network'

/** One station's next departures, as its board shows them, moving on with the clock. */
export function Board({ station }: { station: Station }) {
    const now = useNow()
    const options = useStore(settings)
    const minute = Math.floor(now / 60) * 60
    const departures = departuresFrom(station, minute, options.rows)
    return (
        <Stack gap="section">
            <PageHeader
                title={station}
                count={`${String(departures.length)} next departures`}
                actions={
                    <Button variant="outline" size="sm" onClick={() => navigate(`/stations/${stationId(station)}/wall`)}>
                        <MonitorPlay aria-hidden />
                        Show on a wall
                    </Button>
                }
            />
            <DepartureBoard
                departures={departures}
                subtitle={options.twoLanguages ? 'Avganger' : undefined}
                clock={clockOf(now)}
                showVia={options.via}
            />
        </Stack>
    )
}

/** The station's board for a screen on its wall: large, the disruptions running along its foot. */
export function Wall({ station }: { station: Station }) {
    const now = useNow()
    const options = useStore(settings)
    const minute = Math.floor(now / 60) * 60
    const troubles = noticesFor(minute).filter((notice) => notice.kind !== 'planned' && holds(notice, minute))
    return (
        <div className="h-dvh">
            <Kiosk
                mark={<TidevannMark />}
                title={`${station} station`}
                actions={
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/stations/${stationId(station)}`)}>
                        <Minimize2 aria-hidden />
                        Leave the wall
                    </Button>
                }
                foot={
                    <AlertTicker
                        label="Disruptions"
                        items={troubles.map((notice) => ({
                            id: notice.id,
                            text: `${notice.title}: ${notice.body}`,
                            tone: notice.kind === 'incident' ? 'critical' : 'warning',
                        }))}
                    />
                }
            >
                <DepartureBoard
                    departures={departuresFrom(station, minute, options.rows)}
                    subtitle={options.twoLanguages ? 'Avganger' : undefined}
                    clock={clockOf(now)}
                    showVia={options.via}
                    size="lg"
                />
            </Kiosk>
        </div>
    )
}
