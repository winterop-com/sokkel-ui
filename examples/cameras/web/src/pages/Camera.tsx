import { CameraControl, type CameraMove } from '@winterop-com/sokkel-ui/CameraControl'
import { Chip } from '@winterop-com/sokkel-ui/Chip'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { DetectionOverlay } from '@winterop-com/sokkel-ui/DetectionOverlay'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { PropertyGroup, PropertyRow } from '@winterop-com/sokkel-ui/PropertyRow'
import { PictureZones, type PictureZone, type PicturePoint } from '@winterop-com/sokkel-ui/PictureZones'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { PanelSection, SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { VideoFollow } from '@winterop-com/sokkel-ui/VideoFollow'
import { createStore, useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { VideoPlayer } from '@winterop-com/sokkel-ui/media/VideoPlayer'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { Input } from '@winterop-com/sokkel-ui/primitives/input'
import { Circle, CircleOff, History, Moon, Move, Pencil, Plug, Power, Spline, Square, Trash2, Video } from 'lucide-react'
import { useEffect, useRef } from 'react'

import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { cameras, LABEL_WORDS, zones, type ZoneRow } from '../data'
import { liveSource, setView, viewOf } from '../feed'
import { formatClock } from '../format'
import { useLive, useView } from '../parts/live'
import { cameraOf, HOME, LABELS, toPanorama, toPicture, type CameraSpec, type Label, type View } from '../sim/world'
import { reconnect, sending, setRecording, takeOffline, useWatch, wake } from '../watch'

/** The detection the camera page follows, by camera. */
export const followed = createStore<{ camera: string; id: string } | null>(null)

/** The zone chosen on the camera page, whose corners can be moved. */
export const chosenZone = createStore<string | undefined>(undefined)

/** A zone being drawn: the kind, on which camera. */
const drawing = createStore<{ camera: string; kind: 'region' | 'line' } | null>(null)

const STATE_WORDS = { live: 'Live', recording: 'Recording', offline: 'Offline', connecting: 'Connecting', asleep: 'Asleep' } as const

/** A camera's zones as the picture shows them, through its view. */
function shownZones(rows: readonly ZoneRow[], camera: string, view: View): PictureZone[] {
    return rows
        .filter((zone) => zone.camera === camera)
        .map((zone) => ({
            id: zone.id,
            name: zone.name,
            kind: zone.kind,
            tone: zone.tone,
            points: zone.points.map((point) => toPicture(view, point)),
        }))
}

/** What is drawn on the live picture: the zones, and the finder's boxes, which follow takes one of. */
function LivePicture({ spec }: { spec: CameraSpec }) {
    const watch = useWatch()
    const live = useLive(spec.id)
    const follow = useStore(followed)
    const chosen = useStore(chosenZone)
    const draw = useStore(drawing)
    const editing = draw?.camera === spec.id || chosen !== undefined
    const shown = shownZones(watch.zones, spec.id, live.view)
    const selected = follow?.camera === spec.id ? follow.id : undefined
    const moved = (next: PictureZone[]) => {
        for (const zone of next) {
            const row = watch.zones.find((one) => one.id === zone.id)
            const was = shown.find((one) => one.id === zone.id)
            if (row === undefined || was === undefined || JSON.stringify(was.points) === JSON.stringify(zone.points)) continue
            void zones.update(zone.id, { points: zone.points.map((point) => toPanorama(live.view, point) as PicturePoint) })
        }
    }
    const drawn = async (points: PicturePoint[]) => {
        if (draw === null) return
        const count = watch.zones.filter((zone) => zone.camera === spec.id).length + 1
        const zone = await zones.create({
            camera: spec.id,
            name: `${draw.kind === 'line' ? 'Line' : 'Zone'} ${String(count)}`,
            kind: draw.kind,
            points: points.map((point) => toPanorama(live.view, point) as PicturePoint),
            tone: 'warning',
            labels: [...LABELS],
        })
        drawing.set(null)
        chosenZone.set(zone.id)
    }
    return (
        <>
            {(watch.options.zones || editing) && (
                <PictureZones
                    zones={shown}
                    selected={chosen}
                    onSelect={(id) => chosenZone.set(id)}
                    onZonesChange={moved}
                    draw={draw?.camera === spec.id ? draw.kind : undefined}
                    onDrawn={(points) => void drawn(points)}
                    onDrawCancel={() => drawing.set(null)}
                />
            )}
            {!editing && (
                <DetectionOverlay
                    detections={live.detections}
                    time={live.time}
                    look={watch.options.look}
                    trail={watch.options.trail}
                    ids={watch.options.ids}
                    selected={selected}
                    onSelect={(id) => followed.set(id === undefined ? null : { camera: spec.id, id })}
                />
            )}
        </>
    )
}

/** The banner of what the view follows, kept on the detection as it moves. */
function Following({ spec }: { spec: CameraSpec }) {
    const live = useLive(spec.id)
    const follow = useStore(followed)
    const detection = follow?.camera === spec.id ? live.detections.find((one) => one.id === follow.id) : undefined
    if (follow?.camera !== spec.id) return null
    // Out of the finder's window altogether: the passage is over.
    if (detection === undefined)
        return <VideoFollow detection={{ id: follow.id, samples: [] }} time={live.time} onRelease={() => followed.set(null)} />
    return <VideoFollow detection={detection} time={live.time} onRelease={() => followed.set(null)} />
}

/** One camera live, large: its picture with the finder's boxes and its zones, follow, and its state's actions. */
export function CameraPage({ id }: { id: string }) {
    const watch = useWatch()
    const spec = cameraOf(id)
    const row = watch.cameras.find((one) => one.id === id)
    if (spec === undefined || row === undefined) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyTitle>No such camera</EmptyTitle>
                    <EmptyDescription>It may have been taken off the watch.</EmptyDescription>
                </EmptyHeader>
            </Empty>
        )
    }
    const on = sending(row)
    return (
        <Stack gap="section">
            <PageHeader
                title={spec.name}
                count={STATE_WORDS[row.state]}
                actions={
                    <Row gap="sm">
                        {row.recordingSince !== null && (
                            <Button variant="outline" size="sm" onClick={() => navigate(`/cameras/${id}/review`)}>
                                <History aria-hidden />
                                Review
                            </Button>
                        )}
                        {row.state === 'offline' ? (
                            <Button size="sm" onClick={() => void reconnect(id)}>
                                <Plug aria-hidden />
                                Reconnect
                            </Button>
                        ) : row.state === 'asleep' ? (
                            <Button size="sm" onClick={() => void wake(id)}>
                                <Moon aria-hidden />
                                Wake
                            </Button>
                        ) : row.state === 'connecting' ? null : (
                            <>
                                <Button variant="outline" size="sm" onClick={() => void setRecording(id, row.state !== 'recording')}>
                                    {row.state === 'recording' ? <Square aria-hidden /> : <Circle aria-hidden />}
                                    {row.state === 'recording' ? 'Stop recording' : 'Record'}
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => void takeOffline(id)}>
                                    <Power aria-hidden />
                                    Take offline
                                </Button>
                            </>
                        )}
                    </Row>
                }
            />
            {on ? (
                <VideoPlayer
                    live
                    source={liveSource(id)}
                    title={`${spec.name} · ${formatClock(watch.now)}`}
                    muted
                    autoPlay
                    picture={<LivePicture spec={spec} />}
                    overlay={<Following spec={spec} />}
                />
            ) : (
                <Empty>
                    <EmptyHeader>
                        <EmptyTitle>
                            {row.state === 'connecting' ? 'Connecting' : row.state === 'asleep' ? 'Asleep' : 'No picture'}
                        </EmptyTitle>
                        <EmptyDescription>
                            {row.state === 'connecting'
                                ? 'The camera is coming back on.'
                                : row.state === 'asleep'
                                  ? 'The camera rests its battery. Wake it to see its picture.'
                                  : 'The camera is offline. Reconnect it to see its picture.'}
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            )}
        </Stack>
    )
}

/** Turns a camera while a direction or a zoom is held, and keeps where it ends up. */
function useTurning(id: string) {
    const held = useRef<{ move: CameraMove | null; zoom: -1 | 0 | 1 }>({ move: null, zoom: 0 })
    const timer = useRef<ReturnType<typeof setInterval> | null>(null)
    const keep = () => void cameras.update(id, { view: viewOf(id), preset: null })
    const step = () => {
        const { move, zoom } = held.current
        const view = viewOf(id)
        const rate = 0.03 / view.zoom
        // Zooms about the picture's middle, and turns by a share of what is in view.
        const middle = { x: view.x + 0.5 / view.zoom, y: view.y + 0.5 / view.zoom }
        const next = view.zoom * (1 + zoom * 0.04)
        setView(id, {
            zoom: next,
            x: middle.x - 0.5 / next + (move?.pan ?? 0) * rate,
            y: middle.y - 0.5 / next + (move?.tilt ?? 0) * rate,
        })
    }
    const hold = () => {
        const { move, zoom } = held.current
        if (move === null && zoom === 0) {
            if (timer.current !== null) {
                clearInterval(timer.current)
                timer.current = null
                keep()
            }
            return
        }
        timer.current ??= setInterval(step, 40)
    }
    useEffect(
        () => () => {
            if (timer.current !== null) clearInterval(timer.current)
        },
        [],
    )
    return {
        onMove: (move: CameraMove | null) => {
            held.current.move = move
            hold()
        },
        onZoom: (zoom: -1 | 0 | 1) => {
            held.current.zoom = zoom
            hold()
        },
        goTo: (view: View, preset: string | null) => {
            setView(id, view)
            void cameras.update(id, { view: viewOf(id), preset })
        },
    }
}

/** The labels a zone watches for, each a chip that turns on and off. */
function LabelChips({ zone }: { zone: ZoneRow }) {
    const flip = (label: Label) => {
        const labels = zone.labels.includes(label) ? zone.labels.filter((one) => one !== label) : [...zone.labels, label]
        void zones.update(zone.id, { labels })
    }
    return (
        <Row gap="sm" wrap>
            {LABELS.map((label) => (
                <Chip key={label} selected={zone.labels.includes(label)} onSelect={() => flip(label)}>
                    {LABEL_WORDS[label]}
                </Chip>
            ))}
        </Row>
    )
}

/** The chosen zone's name, tone and what it watches for, each in an inspector row, and the way to remove it. */
function ZoneEditor({ zone }: { zone: ZoneRow }) {
    return (
        <Stack gap="md">
            <PropertyGroup>
                <PropertyRow label="Name" htmlFor="zone-name">
                    <Input
                        id="zone-name"
                        className="h-(--density-control-sm) px-2 md:text-xs"
                        value={zone.name}
                        onChange={(event) => void zones.update(zone.id, { name: event.target.value })}
                    />
                </PropertyRow>
                <PropertyRow label="Tone">
                    <Segmented
                        label="Tone"
                        size="sm"
                        fill
                        value={zone.tone}
                        onValueChange={(tone) => void zones.update(zone.id, { tone })}
                        options={[
                            { value: 'primary', label: 'Count' },
                            { value: 'warning', label: 'Warn' },
                            { value: 'critical', label: 'Alert' },
                        ]}
                    />
                </PropertyRow>
                <PropertyRow label="Watches for">
                    <LabelChips zone={zone} />
                </PropertyRow>
            </PropertyGroup>
            <Row gap="sm">
                <Button variant="outline" size="sm" onClick={() => chosenZone.set(undefined)}>
                    Done
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        chosenZone.set(undefined)
                        void zones.remove(zone.id)
                    }}
                >
                    <Trash2 aria-hidden />
                    Remove
                </Button>
            </Row>
        </Stack>
    )
}

/** Beside a camera: its controls, its zones and what the finder sees now. */
export function CameraPanel({ id }: { id: string }) {
    const watch = useWatch()
    const spec = cameraOf(id)
    const row = watch.cameras.find((one) => one.id === id)
    const view = useView(id)
    const turning = useTurning(id)
    const chosen = useStore(chosenZone)
    const draw = useStore(drawing)
    const follow = useStore(followed)
    if (spec === undefined || row === undefined) return null
    const on = sending(row)
    const own = watch.zones.filter((zone) => zone.camera === id)
    const zone = own.find((one) => one.id === chosen)
    const raised = watch.alerts.filter((alert) => alert.camera === id)
    return (
        <SidePanel
            tabs={[
                {
                    id: 'camera',
                    label: 'Camera',
                    icon: Video,
                    content: (
                        <>
                            {spec.turns && (
                                <PanelSection title="Turn">
                                    <Stack gap="md">
                                        <CameraControl
                                            onMove={turning.onMove}
                                            onZoom={turning.onZoom}
                                            onHome={() => turning.goTo(HOME, null)}
                                            presets={spec.presets}
                                            preset={row.preset ?? undefined}
                                            onPreset={(preset) => {
                                                const found = spec.presets.find((one) => one.id === preset)
                                                if (found !== undefined) turning.goTo(found.view, preset)
                                            }}
                                            disabled={!on}
                                        />
                                    </Stack>
                                </PanelSection>
                            )}
                            <PanelSection title="Camera">
                                <DescriptionList
                                    size="sm"
                                    items={[
                                        { term: 'State', value: STATE_WORDS[row.state] },
                                        { term: 'Zoom', value: `${view.zoom.toFixed(1)}×`, numeric: true },
                                        {
                                            term: 'Recording',
                                            value:
                                                row.recordingSince === null ? 'Not recording' : `Since ${formatClock(row.recordingSince)}`,
                                        },
                                        { term: 'Alerts', value: String(raised.length), numeric: true },
                                        {
                                            term: 'Following',
                                            value: follow?.camera === id ? follow.id : 'Nothing; press a box to follow it',
                                        },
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
                        <>
                            <PanelSection title={zone === undefined ? 'Zones' : zone.name}>
                                {zone !== undefined ? (
                                    <ZoneEditor zone={zone} />
                                ) : draw?.camera === id ? (
                                    <Stack gap="md">
                                        <p className="text-sm text-muted-foreground">
                                            Press the picture for each corner, then Enter or a double press to finish. Escape gives up.
                                        </p>
                                        <Button variant="outline" size="sm" onClick={() => drawing.set(null)}>
                                            Give up
                                        </Button>
                                    </Stack>
                                ) : (
                                    <Stack gap="md">
                                        <Row gap="sm" wrap>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={!on}
                                                onClick={() => drawing.set({ camera: id, kind: 'region' })}
                                            >
                                                <Pencil aria-hidden />
                                                Draw a zone
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={!on}
                                                onClick={() => drawing.set({ camera: id, kind: 'line' })}
                                            >
                                                <Move aria-hidden />
                                                Draw a line
                                            </Button>
                                        </Row>
                                        {own.length === 0 ? (
                                            <p className="text-sm text-muted-foreground">No zones on this camera.</p>
                                        ) : (
                                            <Stack gap="sm">
                                                {own.map((one) => (
                                                    <Button
                                                        key={one.id}
                                                        variant="ghost"
                                                        size="sm"
                                                        className="justify-start"
                                                        onClick={() => chosenZone.set(one.id)}
                                                    >
                                                        {one.tone === 'primary' ? <CircleOff aria-hidden /> : <Circle aria-hidden />}
                                                        {one.name}
                                                    </Button>
                                                ))}
                                            </Stack>
                                        )}
                                    </Stack>
                                )}
                            </PanelSection>
                        </>
                    ),
                },
            ]}
        />
    )
}

/** Puts each camera's kept view on its feed as the page loads. */
export function useKeptViews(rows: readonly { id: string; view: View }[]): void {
    const done = useRef(new Set<string>())
    useEffect(() => {
        for (const row of rows) {
            if (done.current.has(row.id)) continue
            done.current.add(row.id)
            setView(row.id, row.view)
        }
    }, [rows])
}
