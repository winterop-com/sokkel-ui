import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import type { PaletteGroup } from '@winterop-com/sokkel-ui/CommandPalette'
import { NotFound } from '@winterop-com/sokkel-ui/NotFound'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { useOverlayRoute } from '@winterop-com/sokkel-ui/hooks/use-overlay-route'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { Megaphone, MonitorPlay, Route, Settings as SettingsIcon, TrainFront } from 'lucide-react'

import { APPEARANCE, settingsSection, useFrame } from 'tidevann-shared/frame'
import { TidevannMark } from 'tidevann-shared/mark'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { clockOf, holds, noticesFor, STATIONS, stationId, stationOf } from './sim/network'
import { useNow } from './clock'
import { Board, Wall } from './pages/Board'
import { Lines } from './pages/Lines'
import { Settings } from './pages/Settings'
import { Traffic } from './pages/Traffic'
import { settings } from './settings'
import { CARRIED } from './themes'

/** The departures app: each station's board, the traffic page and the lines inside the shell; a station's wall screen on its own. */
function Departures({ frame }: { frame: ReturnType<typeof useFrame> }) {
    const now = useNow()
    const options = useStore(settings)
    const overlay = useOverlayRoute(frame.route, 'settings')
    const [first, second, third] = overlay.route
    const place = first === undefined || first === '' ? 'stations' : first
    const station = place === 'stations' ? stationOf(second ?? 'harbor') : undefined
    const missing =
        !['stations', 'traffic', 'lines'].includes(place) ||
        (place === 'stations' && station === undefined) ||
        (third !== undefined && third !== 'wall')
    const minute = Math.floor(now / 60) * 60
    const affecting = noticesFor(minute).filter((notice) => holds(notice, minute) && notice.kind !== 'planned').length

    if (station !== undefined && third === 'wall') return <Wall station={station} />

    const groups: RailGroup[] = [
        {
            id: 'travel',
            entries: [
                {
                    id: 'traffic',
                    label: 'Traffic',
                    icon: Megaphone,
                    href: '#/traffic',
                    description: 'Incidents and work',
                    count: affecting > 0 ? affecting : undefined,
                    active: place === 'traffic',
                },
                { id: 'lines', label: 'Lines', icon: Route, href: '#/lines', description: 'Where each runs', active: place === 'lines' },
            ],
        },
        {
            id: 'stations',
            title: 'Stations',
            entries: STATIONS.map((name) => ({
                id: `station-${stationId(name)}`,
                label: name,
                icon: TrainFront,
                href: `#/stations/${stationId(name)}`,
                active: station === name,
            })),
        },
        {
            id: 'system',
            entries: [{ id: 'settings', label: 'Settings', icon: SettingsIcon, href: '#/settings', description: 'Boards, look' }],
        },
    ]
    const palette: PaletteGroup[] = [
        ...(station === undefined
            ? []
            : [
                  {
                      title: 'Board',
                      commands: [
                          {
                              id: 'wall',
                              label: `Show ${station} on a wall`,
                              icon: MonitorPlay,
                              onSelect: () => navigate(`/stations/${stationId(station)}/wall`),
                          },
                      ],
                  },
              ]),
        ...placeCommands(groups, (href) => navigate(href.slice(1)), { title: 'Go to' }),
        ...frame.palette,
    ]
    const page = missing ? (
        <NotFound />
    ) : place === 'traffic' ? (
        <Traffic />
    ) : place === 'lines' ? (
        <Lines />
    ) : station !== undefined ? (
        <Board station={station} />
    ) : null
    const label = missing ? 'Not found' : place === 'traffic' ? 'Traffic' : place === 'lines' ? 'Lines' : (station ?? '')
    return (
        <>
            <Shell
                palette={palette}
                paletteFilter="terms"
                desktop={frame.desktop}
                route={overlay.route.join('/')}
                rail={
                    <Rail
                        mark={<TidevannMark />}
                        markHref="#/stations/harbor"
                        name="Departures"
                        groups={groups}
                        foot={
                            <AccountMenu
                                name="ada"
                                where="tidevann.example.org"
                                onSettings={() => navigate('/settings')}
                                onAppearance={() => navigate(APPEARANCE)}
                            />
                        }
                    />
                }
                top={<TopBar trail={[{ label: 'Departures', href: '#/stations/harbor' }, { label }]} />}
                foot={
                    <StatusLine live tone="live" note={`Live ${clockOf(now)}`}>
                        <StatusItem label="disruptions">{affecting}</StatusItem>
                        <StatusItem label="board shows">{options.rows}</StatusItem>
                    </StatusLine>
                }
            >
                <Page className={place === 'lines' ? 'h-full' : undefined}>{page}</Page>
            </Shell>
            {overlay.open && (
                <Settings
                    options={options}
                    appearance={frame.appearance}
                    themes={frame.themes}
                    section={settingsSection(frame.route)}
                    onClose={overlay.close}
                />
            )}
        </>
    )
}

export function App() {
    const frame = useFrame(CARRIED)
    return (
        <TooltipProvider>
            <Departures frame={frame} />
            {frame.dialogs}
        </TooltipProvider>
    )
}
