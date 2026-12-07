import type { Meta, StoryObj } from '@storybook/react-vite'
import { BellRing, Grid2x2, History, Images, Pencil, Settings, Spline, Square, Video } from 'lucide-react'
import { useRef, useState } from 'react'

import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import { CameraControl } from '@winterop-com/sokkel-ui/CameraControl'
import { CameraWall, type Camera } from '@winterop-com/sokkel-ui/CameraWall'
import { Chip } from '@winterop-com/sokkel-ui/Chip'
import { type DataColumn, DataTable } from '@winterop-com/sokkel-ui/DataTable'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { DetectionGallery, type Sighting } from '@winterop-com/sokkel-ui/DetectionGallery'
import { DetectionOverlay } from '@winterop-com/sokkel-ui/DetectionOverlay'
import { DetectionTimeline, type TimelineSpan } from '@winterop-com/sokkel-ui/DetectionTimeline'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { detectionSpans } from '@winterop-com/sokkel-ui/lib/detections'
import { VideoPlayer, type VideoPlayerHandle } from '@winterop-com/sokkel-ui/media/VideoPlayer'
import { NotificationInbox, type Notice } from '@winterop-com/sokkel-ui/NotificationInbox'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { PictureZones, type PictureZone } from '@winterop-com/sokkel-ui/PictureZones'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { PanelSection, SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { TagsField } from '@winterop-com/sokkel-ui/TagsField'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { VideoFollow } from '@winterop-com/sokkel-ui/VideoFollow'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { STREET_DETECTIONS } from '../fixtures/detections'
import { TidevannMark } from '../fixtures/TidevannMark'
import clip from '../media/fixtures/clip.webm?url'
import frame2 from '../media/fixtures/street-2.jpg?url'
import frame4 from '../media/fixtures/street-4.jpg?url'
import frame6 from '../media/fixtures/street-6.jpg?url'
import frame9 from '../media/fixtures/street-9.jpg?url'
import street from '../media/fixtures/street.webm?url'

/**
 * A camera watch, as `examples/cameras` builds it: a wall of feeds round harbor, juniper and
 * larkspur, one camera large with the finder's boxes, zones drawn on its picture and a pad to turn
 * it, its recording reviewed on a timeline of what was seen, and the alerts its zones raised behind
 * the bell. Each screen stands still on a moment of the street clip.
 */
const meta: Meta = {
    title: 'Apps/Camera watch',
    decorators: [
        (Story) => (
            <TooltipProvider>
                <Story />
            </TooltipProvider>
        ),
    ],
}
export default meta

type Place = 'wall' | 'camera' | 'review' | 'alerts'

const CAMERAS: Camera[] = [
    { id: 'harbor-gate', name: 'Harbor gate', state: 'recording', src: `${street}#t=4`, detections: 3, alert: true },
    { id: 'harbor-quay', name: 'Harbor quay', state: 'recording', src: `${clip}#t=6`, detections: 1 },
    { id: 'juniper-dock', name: 'Juniper dock', state: 'recording', src: `${clip}#t=14` },
    { id: 'juniper-yard', name: 'Juniper yard', state: 'live', src: `${street}#t=9`, detections: 2 },
    { id: 'larkspur-road', name: 'Larkspur road', state: 'connecting' },
    { id: 'larkspur-pier', name: 'Larkspur pier', state: 'offline' },
]

const ZONES: PictureZone[] = [
    {
        id: 'gate',
        name: 'Gate',
        kind: 'region',
        tone: 'critical',
        points: [
            [0.38, 0.55],
            [0.62, 0.55],
            [0.62, 0.95],
            [0.38, 0.95],
        ],
    },
    {
        id: 'gate-line',
        name: 'Gate line',
        kind: 'line',
        tone: 'primary',
        points: [
            [0.8, 0.35],
            [0.8, 0.9],
        ],
    },
]

const FRAMES: Record<number, string> = { 2: frame2, 4: frame4, 6: frame6, 9: frame9 }

const SPANS: TimelineSpan[] = detectionSpans(STREET_DETECTIONS).map((span) => ({ ...span, alert: span.affiliation === 'unknown' }))

/** What the finder saw on the gate's recording, at four moments. */
const SIGHTINGS: Sighting[] = [2, 4, 6, 9].flatMap((t) =>
    STREET_DETECTIONS.flatMap((detection) => {
        const sample = detection.samples.find((one) => one.t === t)
        if (sample === undefined) return []
        return [
            {
                id: `${detection.id}@${String(t)}`,
                label: detection.label,
                affiliation: detection.affiliation,
                place: 'Harbor gate',
                when: `14:02:0${String(t)}`,
                image: FRAMES[t] as string,
                box: sample,
                confidence: sample.confidence,
                alert: detection.affiliation === 'unknown',
            },
        ]
    }),
)

interface Alert {
    id: string
    at: string
    tone: 'warning' | 'critical'
    zone: string
    camera: string
    what: string
    taken: string
}

const ALERTS: Alert[] = [
    { id: 'a-41', at: '14:02:05', tone: 'critical', zone: 'Gate', camera: 'Harbor gate', what: 'Person', taken: '1 min ago' },
    { id: 'a-40', at: '13:58:12', tone: 'warning', zone: 'Quay edge', camera: 'Harbor quay', what: 'Person', taken: 'by grace' },
    { id: 'a-39', at: '13:51:40', tone: 'warning', zone: 'Harbor mouth', camera: 'Harbor quay', what: 'Vessel', taken: 'by ada' },
    { id: 'a-38', at: '13:44:02', tone: 'warning', zone: 'Yard', camera: 'Juniper yard', what: 'Person', taken: '18 min ago' },
    { id: 'a-37', at: '13:31:27', tone: 'critical', zone: 'Gate', camera: 'Harbor gate', what: 'Person', taken: 'by linus' },
    { id: 'a-36', at: '13:20:15', tone: 'warning', zone: 'Harbor mouth', camera: 'Harbor quay', what: 'Vessel', taken: 'by ada' },
]

const NOTICES: Notice[] = ALERTS.slice(0, 4).map((alert, index) => ({
    id: alert.id,
    title: `${alert.what} in ${alert.zone}`,
    body: alert.camera,
    when: alert.taken.startsWith('by') ? alert.at : alert.taken,
    tone: alert.tone,
    unread: index < 2,
}))

const ALERT_COLUMNS: DataColumn<Alert>[] = [
    { id: 'at', header: 'When', width: '7rem', cell: (alert) => alert.at, sortValue: (alert) => alert.at },
    {
        id: 'tone',
        header: 'Level',
        width: '7rem',
        cell: (alert) => <Chip tone={alert.tone}>{alert.tone === 'critical' ? 'Critical' : 'Warning'}</Chip>,
        sortValue: (alert) => alert.tone,
    },
    { id: 'zone', header: 'Zone', width: 'minmax(8rem,1fr)', cell: (alert) => alert.zone, sortValue: (alert) => alert.zone },
    { id: 'camera', header: 'Camera', width: 'minmax(8rem,1fr)', cell: (alert) => alert.camera, sortValue: (alert) => alert.camera },
    { id: 'what', header: 'What', width: '6rem', cell: (alert) => alert.what, stack: 'secondary' },
    { id: 'taken', header: 'Taken', width: '8rem', cell: (alert) => alert.taken, stack: 'secondary' },
]

/** The watch's frame: the rail with each camera, the bell in the top bar and the strip at the foot. */
function Frame({ place, camera, panel, children }: { place: Place; camera?: string; panel?: React.ReactNode; children: React.ReactNode }) {
    const groups: RailGroup[] = [
        {
            id: 'watch',
            entries: [
                { id: 'wall', label: 'Wall', icon: Grid2x2, href: '#', description: 'Every camera at once', active: place === 'wall' },
                { id: 'sightings', label: 'Sightings', icon: Images, href: '#', description: 'What the finder saw' },
                {
                    id: 'alerts',
                    label: 'Alerts',
                    icon: BellRing,
                    href: '#',
                    description: 'What the zones raised',
                    count: 2,
                    active: place === 'alerts',
                },
                { id: 'zones', label: 'Zones', icon: Spline, href: '#', description: 'Where the finder watches' },
            ],
        },
        {
            id: 'cameras',
            title: 'Cameras',
            entries: CAMERAS.map((one) => ({
                id: one.id,
                label: one.name,
                icon: Video,
                href: '#',
                description: { live: 'Live', recording: 'Recording', offline: 'Offline', connecting: 'Connecting', asleep: 'Asleep' }[
                    one.state
                ],
                active: one.name === camera,
            })),
        },
        { id: 'system', entries: [{ id: 'settings', label: 'Settings', icon: Settings, href: '#', description: 'Finder, alerts, look' }] },
    ]
    const trail = [
        { label: 'Camera watch', href: '#' },
        ...(place === 'review' && camera !== undefined
            ? [{ label: camera, href: '#' }, { label: 'Review' }]
            : [{ label: camera ?? (place === 'alerts' ? 'Alerts' : 'Wall') }]),
    ]
    return (
        <Shell
            rail={
                <Rail
                    mark={<TidevannMark />}
                    markHref="#"
                    name="Camera watch"
                    groups={groups}
                    foot={<AccountMenu name="ada" where="tidevann.example.org" />}
                />
            }
            top={<TopBar trail={trail} actions={<NotificationInbox notices={NOTICES} />} />}
            panel={panel}
            foot={
                <StatusLine live tone="live" note="Live 14:02:04">
                    <StatusItem label="sending">4 of 6</StatusItem>
                    <StatusItem label="recording">3</StatusItem>
                    <StatusItem label="open alerts">2</StatusItem>
                </StatusLine>
            }
        >
            <Page className={place === 'alerts' ? 'h-full' : undefined}>{children}</Page>
        </Shell>
    )
}

function WallPage() {
    const [focused, setFocused] = useState<string | undefined>('harbor-gate')
    const [shown, setShown] = useState('all')
    const cameras = CAMERAS.map((camera) =>
        camera.id === focused && camera.id === 'harbor-gate'
            ? {
                  ...camera,
                  picture: (
                      <VideoPlayer
                          src={`${street}#t=4`}
                          preload="auto"
                          live
                          title={camera.name}
                          picture={<DetectionOverlay detections={STREET_DETECTIONS} look="brackets" />}
                      />
                  ),
              }
            : camera,
    )
    return (
        <Frame place="wall">
            <Stack gap="section">
                <PageHeader
                    title="Wall"
                    count="4 of 6 sending"
                    actions={
                        <Button variant="outline" size="sm">
                            Open Harbor gate
                        </Button>
                    }
                />
                <Segmented
                    label="Cameras shown"
                    value={shown}
                    onValueChange={setShown}
                    options={[
                        { value: 'all', label: 'All', count: 6 },
                        { value: 'harbor', label: 'Harbor', count: 2 },
                        { value: 'juniper', label: 'Juniper', count: 2 },
                        { value: 'larkspur', label: 'Larkspur', count: 2 },
                    ]}
                />
                <CameraWall cameras={cameras} focused={focused} onFocusChange={setFocused} playing={false} min="md" />
            </Stack>
        </Frame>
    )
}

/** Beside a camera: the pad that turns it, its facts, and its zones. */
function CameraPanel({ zone, onZone }: { zone: string | undefined; onZone: (id: string | undefined) => void }) {
    const [preset, setPreset] = useState<string | undefined>(undefined)
    return (
        <SidePanel
            tabs={[
                {
                    id: 'camera',
                    label: 'Camera',
                    icon: Video,
                    content: (
                        <>
                            <PanelSection title="Turn">
                                <CameraControl
                                    onMove={() => setPreset(undefined)}
                                    onZoom={() => setPreset(undefined)}
                                    onHome={() => setPreset(undefined)}
                                    presets={[
                                        { id: 'gate', name: 'Gate' },
                                        { id: 'road', name: 'Road' },
                                    ]}
                                    preset={preset}
                                    onPreset={setPreset}
                                />
                            </PanelSection>
                            <PanelSection title="Camera">
                                <DescriptionList
                                    size="sm"
                                    items={[
                                        { term: 'State', value: 'Recording' },
                                        { term: 'Zoom', value: '1.0×', numeric: true },
                                        { term: 'Recording', value: 'Since 11:02:04' },
                                        { term: 'Alerts', value: '7', numeric: true },
                                        { term: 'Following', value: 'p-23' },
                                    ]}
                                />
                            </PanelSection>
                        </>
                    ),
                },
                {
                    id: 'zones',
                    label: 'Zones',
                    icon: Spline,
                    content: (
                        <PanelSection title="Zones">
                            <Stack gap="sm">
                                {ZONES.map((one) => (
                                    <Button
                                        key={one.id}
                                        variant={zone === one.id ? 'secondary' : 'ghost'}
                                        size="sm"
                                        className="justify-start"
                                        onClick={() => onZone(zone === one.id ? undefined : one.id)}
                                    >
                                        <Pencil aria-hidden />
                                        {one.name}
                                    </Button>
                                ))}
                            </Stack>
                        </PanelSection>
                    ),
                },
            ]}
        />
    )
}

function CameraPage() {
    const [followed, setFollowed] = useState<string | undefined>('p-23')
    const [zone, setZone] = useState<string | undefined>(undefined)
    const [zones, setZones] = useState(ZONES)
    const detection = STREET_DETECTIONS.find((one) => one.id === followed)
    return (
        <Frame place="camera" camera="Harbor gate" panel={<CameraPanel zone={zone} onZone={setZone} />}>
            <Stack gap="section">
                <PageHeader
                    title="Harbor gate"
                    count="Recording"
                    actions={
                        <Row gap="sm">
                            <Button variant="outline" size="sm">
                                <History aria-hidden />
                                Review
                            </Button>
                            <Button variant="outline" size="sm">
                                <Square aria-hidden />
                                Stop recording
                            </Button>
                        </Row>
                    }
                />
                <VideoPlayer
                    src={`${street}#t=4`}
                    preload="auto"
                    live
                    defaultControlsVisible
                    title="Harbor gate · 14:02:04"
                    picture={
                        <>
                            <PictureZones zones={zones} selected={zone} onSelect={setZone} onZonesChange={setZones} />
                            {zone === undefined && (
                                <DetectionOverlay
                                    detections={STREET_DETECTIONS}
                                    look="brackets"
                                    trail={2}
                                    selected={followed}
                                    onSelect={setFollowed}
                                />
                            )}
                        </>
                    }
                    overlay={
                        detection === undefined ? undefined : <VideoFollow detection={detection} onRelease={() => setFollowed(undefined)} />
                    }
                />
            </Stack>
        </Frame>
    )
}

function ReviewPage() {
    const player = useRef<VideoPlayerHandle>(null)
    const [time, setTime] = useState(4)
    const [selected, setSelected] = useState<string | undefined>('p-23@4')
    const [tags, setTags] = useState(['after hours', 'follow up'])
    return (
        <Frame place="review" camera="Harbor gate">
            <Stack gap="section">
                <PageHeader title="Harbor gate review" count="14:02:00 to 14:02:12" />
                <VideoPlayer
                    ref={player}
                    src={`${street}#t=4`}
                    preload="auto"
                    title="Harbor gate · 14:02:04"
                    onTime={setTime}
                    picture={<DetectionOverlay detections={STREET_DETECTIONS} look="brackets" />}
                />
                <DetectionTimeline spans={SPANS} duration={12} time={time} onSeek={(seconds) => player.current?.seekTo(seconds)} />
                <TagsField
                    id="sighting-tags"
                    label="Tags on the walker p-23"
                    value={tags}
                    onValueChange={setTags}
                    suggestions={['staff', 'visitor', 'delivery', 'after hours', 'checked', 'false alarm', 'follow up']}
                    max={6}
                />
                <DetectionGallery
                    sightings={SIGHTINGS}
                    selected={selected}
                    onSelect={(id) => {
                        setSelected(id)
                        const at = Number(id.split('@')[1])
                        player.current?.seekTo(at)
                    }}
                />
            </Stack>
        </Frame>
    )
}

function AlertsPage() {
    const [shown, setShown] = useState('all')
    return (
        <Frame place="alerts">
            <Stack gap="section" className="h-full">
                <PageHeader
                    title="Alerts"
                    count="2 open"
                    actions={
                        <Button variant="outline" size="sm">
                            Take all
                        </Button>
                    }
                />
                <Segmented
                    label="Alerts shown"
                    value={shown}
                    onValueChange={setShown}
                    options={[
                        { value: 'open', label: 'Open', count: 2 },
                        { value: 'critical', label: 'Critical', count: 2 },
                        { value: 'all', label: 'All', count: ALERTS.length },
                    ]}
                />
                <DataTable
                    className="min-h-0 flex-1"
                    columns={ALERT_COLUMNS}
                    rows={ALERTS}
                    rowKey={(alert) => alert.id}
                    rowActions={() => [{ id: 'review', label: 'Review', icon: <History />, inline: true, onSelect: () => undefined }]}
                />
            </Stack>
        </Frame>
    )
}

/** Six cameras at once, the gate taken large with the finder's boxes; press another tile's name to take it large instead. */
export const Wall: StoryObj = { render: () => <WallPage /> }

/**
 * The gate camera large: the view follows the walker the finder calls unknown, the gate's zones lie
 * on the picture, and the pad beside it turns the camera. Pick a zone in the panel to move its corners.
 */
export const CameraStory: StoryObj = { name: 'Camera', render: () => <CameraPage /> }

/** The gate's recording: its boxes, where things were seen over the twelve seconds, the walker's tags, and each sighting, which seeks the player. */
export const Review: StoryObj = { render: () => <ReviewPage /> }

/** Every alert the zones raised, the open ones still to take, the bell above holding the newest. */
export const Alerts: StoryObj = { render: () => <AlertsPage /> }
