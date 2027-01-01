import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import type { PaletteGroup } from '@winterop-com/sokkel-ui/CommandPalette'
import { NotificationInbox, type Notice } from '@winterop-com/sokkel-ui/NotificationInbox'
import { NotFound } from '@winterop-com/sokkel-ui/NotFound'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { Tour, type TourStep } from '@winterop-com/sokkel-ui/Tour'
import { useOverlayRoute } from '@winterop-com/sokkel-ui/hooks/use-overlay-route'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import { Toaster, createToastManager } from '@winterop-com/sokkel-ui/primitives/toast'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { BellRing, Compass, Grid2x2, Images, Settings as SettingsIcon, Spline, Video } from 'lucide-react'
import { useEffect, useState } from 'react'

import { APPEARANCE, settingsSection, useFrame } from 'tidevann-shared/frame'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { alerts, LABEL_WORDS, ME } from './data'
import { formatAgo, formatClock } from './format'
import { acknowledge, Alerts } from './pages/Alerts'
import { CameraPage, CameraPanel, useKeptViews } from './pages/Camera'
import { reviewCamera, Review } from './pages/Review'
import { Settings } from './pages/Settings'
import { Sightings } from './pages/Sightings'
import { focusedCamera, Wall } from './pages/Wall'
import { Zones } from './pages/Zones'
import { setSettings } from './settings'
import { CAMERAS, cameraOf } from './sim/world'
import { CARRIED } from './themes'
import { raised, sending, useWatch, WatchProvider } from './watch'

/** The notices in the corner: a critical zone entered. */
const notices = createToastManager()

const PLACES = ['wall', 'cameras', 'sightings', 'alerts', 'zones'] as const
type Place = (typeof PLACES)[number]

const LABELS: Record<Place, string> = { wall: 'Wall', cameras: 'Cameras', sightings: 'Sightings', alerts: 'Alerts', zones: 'Zones' }

/** What the tour shows on a first visit. */
const TOUR: TourStep[] = [
    {
        title: 'The camera watch',
        body: 'Six cameras round harbor, juniper and larkspur. Their pictures are drawn live in the page, and a finder boxes what it sees in them.',
    },
    {
        target: '[data-tour="wall"]',
        title: 'The wall',
        body: 'Every camera at once, each with its state and how many things it sees. Press a camera’s name to take it large with its boxes drawn.',
        side: 'top',
    },
    {
        target: '[data-slot="notification-bell"]',
        title: 'Alerts',
        body: 'A zone that something enters, or a line it crosses, raises an alert here. Press one to see that moment again.',
        side: 'bottom',
    },
    {
        target: 'a[href="#/cameras/harbor-quay"]',
        title: 'One camera',
        body: 'Open a camera to turn it, follow a box, draw its zones and review its last half hour.',
        side: 'right',
    },
]

/** Tells a critical alert in the corner, with a way to its moment. */
function Notices() {
    const watch = useWatch()
    const alert = useStore(raised)
    useEffect(() => {
        if (alert === null || !watch.options.toasts) return
        raised.set(null)
        notices.add({
            title: `${LABEL_WORDS[alert.label]} in ${alert.zoneName}`,
            description: `${cameraOf(alert.camera)?.name ?? alert.camera}, ${formatClock(alert.at)}`,
            type: 'error',
            timeout: 8000,
            actionProps: { children: 'Review', onClick: () => reviewCamera(alert.camera, alert.at - 3) },
        })
    }, [alert, watch.options.toasts])
    return null
}

/** The watch inside the shell: the rail, the bell, the palette, the foot strip, and the page the route names. */
function Board({ frame }: { frame: ReturnType<typeof useFrame> }) {
    const watch = useWatch()
    const overlay = useOverlayRoute(frame.route, 'settings')
    const [first, second, third] = overlay.route
    const [touring, setTouring] = useState(!watch.options.toured)
    const [inbox, setInbox] = useState(false)
    useKeptViews(watch.cameras)
    const place: Place = first === undefined || first === '' ? 'wall' : PLACES.includes(first as Place) ? (first as Place) : 'wall'
    const camera = place === 'cameras' && second !== undefined ? cameraOf(second) : undefined
    const reviewing = camera !== undefined && third === 'review'
    const missing =
        (first !== undefined && first !== '' && !PLACES.includes(first as Place)) ||
        (place === 'cameras' && camera === undefined) ||
        (third !== undefined && third !== 'review')
    const open = watch.alerts.filter((alert) => alert.acknowledgedBy === null)
    const unread = watch.alerts.filter((alert) => !alert.read)
    const focused = useStore(focusedCamera)

    const groups: RailGroup[] = [
        {
            id: 'watch',
            entries: [
                { id: 'wall', label: 'Wall', icon: Grid2x2, href: '#/wall', description: 'Every camera at once', active: place === 'wall' },
                {
                    id: 'sightings',
                    label: 'Sightings',
                    icon: Images,
                    href: '#/sightings',
                    description: 'What the finder saw',
                    active: place === 'sightings',
                },
                {
                    id: 'alerts',
                    label: 'Alerts',
                    icon: BellRing,
                    href: '#/alerts',
                    description: 'What the zones raised',
                    count: open.length > 0 ? open.length : undefined,
                    countTone: 'critical' as const,
                    active: place === 'alerts',
                },
                {
                    id: 'zones',
                    label: 'Zones',
                    icon: Spline,
                    href: '#/zones',
                    description: 'Where the finder watches',
                    active: place === 'zones',
                },
            ],
        },
        {
            id: 'cameras',
            title: 'Cameras',
            entries: CAMERAS.map((spec) => {
                const row = watch.cameras.find((one) => one.id === spec.id)
                return {
                    id: `camera-${spec.id}`,
                    label: spec.name,
                    icon: Video,
                    href: `#/cameras/${spec.id}`,
                    description:
                        row === undefined
                            ? undefined
                            : row.state === 'recording'
                              ? 'Recording'
                              : row.state === 'live'
                                ? 'Live'
                                : row.state === 'offline'
                                  ? 'Offline'
                                  : row.state === 'asleep'
                                    ? 'Asleep'
                                    : 'Connecting',
                    active: camera?.id === spec.id,
                }
            }),
        },
        {
            id: 'system',
            entries: [{ id: 'settings', label: 'Settings', icon: SettingsIcon, href: '#/settings', description: 'Finder, alerts, look' }],
        },
    ]

    const inboxNotices: Notice[] = [...watch.alerts]
        .sort((a, b) => b.at - a.at)
        .slice(0, 30)
        .map((alert) => ({
            id: alert.id,
            title: `${LABEL_WORDS[alert.label]} in ${alert.zoneName}`,
            body: cameraOf(alert.camera)?.name,
            when: formatAgo(alert.at, watch.now),
            tone: alert.tone,
            unread: !alert.read,
        }))

    const palette: PaletteGroup[] = [
        {
            title: 'Watch',
            commands: [
                { id: 'tour', label: 'Take the tour', icon: Compass, onSelect: () => setTouring(true) },
                ...(open.length > 0
                    ? [
                          {
                              id: 'take-all',
                              label: 'Take every open alert',
                              icon: BellRing,
                              onSelect: () => void Promise.all(open.map(acknowledge)),
                          },
                      ]
                    : []),
            ],
        },
        ...placeCommands(groups, (href) => navigate(href.slice(1)), { title: 'Go to' }),
        {
            title: 'Review',
            commands: CAMERAS.filter((spec) => watch.cameras.find((row) => row.id === spec.id)?.recordingSince != null).map((spec) => ({
                id: `review-${spec.id}`,
                label: `Review ${spec.name}`,
                icon: Video,
                onSelect: () => navigate(`/cameras/${spec.id}/review`),
            })),
        },
        ...frame.palette,
    ]

    const page = missing ? (
        <NotFound />
    ) : reviewing ? (
        <Review id={camera.id} />
    ) : camera !== undefined ? (
        <CameraPage id={camera.id} />
    ) : place === 'sightings' ? (
        <Sightings />
    ) : place === 'alerts' ? (
        <Alerts />
    ) : place === 'zones' ? (
        <Zones />
    ) : (
        <Wall />
    )

    const trail = [
        { label: 'Camera watch', href: '#/wall' },
        ...(missing
            ? [{ label: 'Not found' }]
            : camera !== undefined
              ? reviewing
                  ? [{ label: camera.name, href: `#/cameras/${camera.id}` }, { label: 'Review' }]
                  : [{ label: camera.name }]
              : [{ label: LABELS[place] }]),
    ]
    const sendingCount = watch.cameras.filter(sending).length
    const recordingCount = watch.cameras.filter((row) => row.state === 'recording').length

    return (
        <>
            <Shell
                palette={palette}
                paletteFilter="terms"
                desktop={frame.desktop}
                route={overlay.route.join('/')}
                panel={camera !== undefined && !reviewing && !missing ? <CameraPanel id={camera.id} /> : undefined}
                rail={
                    <Rail
                        markHref="#/wall"
                        name="Camera watch"
                        groups={groups}
                        {...frame.rail}
                        foot={
                            <AccountMenu
                                name={ME}
                                where="tidevann.example.org"
                                collapsed={frame.rail.collapsed}
                                onSettings={() => navigate('/settings')}
                                onAppearance={() => navigate(APPEARANCE)}
                            />
                        }
                    />
                }
                top={
                    <TopBar
                        trail={trail}
                        actions={
                            <NotificationInbox
                                notices={inboxNotices}
                                open={inbox}
                                onOpenChange={setInbox}
                                onOpen={(id) => {
                                    const alert = watch.alerts.find((one) => one.id === id)
                                    if (alert === undefined) return
                                    setInbox(false)
                                    void alerts.update(id, { read: true })
                                    reviewCamera(alert.camera, alert.at - 3)
                                }}
                                onMarkAllRead={() => void Promise.all(unread.map((alert) => alerts.update(alert.id, { read: true })))}
                            />
                        }
                    />
                }
                foot={
                    <StatusLine live tone="live" note={`Live ${formatClock(watch.now)}`}>
                        <StatusItem label="sending">{`${String(sendingCount)} of ${String(CAMERAS.length)}`}</StatusItem>
                        <StatusItem label="recording">{recordingCount}</StatusItem>
                        <StatusItem label="open alerts">{open.length}</StatusItem>
                        {focused !== undefined && <StatusItem label="on the wall">{cameraOf(focused)?.name ?? focused}</StatusItem>}
                    </StatusLine>
                }
            >
                <Page className={place === 'alerts' || place === 'zones' ? 'h-full' : undefined}>{page}</Page>
            </Shell>
            <Tour
                steps={TOUR}
                open={touring && !overlay.open}
                onOpenChange={(next) => {
                    setTouring(next)
                    if (!next) setSettings({ toured: true })
                }}
            />
            {overlay.open && (
                <Settings
                    options={watch.options}
                    appearance={frame.appearance}
                    themes={frame.themes}
                    section={settingsSection(frame.route)}
                    onTour={() => {
                        navigate('/wall')
                        setTouring(true)
                    }}
                    onClose={overlay.close}
                />
            )}
        </>
    )
}

/** The camera watch: the wall, each camera, its review, the sightings, alerts and zones inside the shell. */
export function App() {
    const frame = useFrame(CARRIED)
    return (
        <TooltipProvider>
            <WatchProvider>
                <Toaster toastManager={notices}>
                    <Notices />
                    <Board frame={frame} />
                </Toaster>
            </WatchProvider>
            {frame.dialogs}
        </TooltipProvider>
    )
}
