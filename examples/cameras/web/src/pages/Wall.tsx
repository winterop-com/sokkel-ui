import { CameraWall, type Camera } from '@winterop-com/sokkel-ui/CameraWall'
import { DetectionOverlay } from '@winterop-com/sokkel-ui/DetectionOverlay'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { VideoPlayer } from '@winterop-com/sokkel-ui/media/VideoPlayer'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { createStore, useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { Maximize2 } from 'lucide-react'

import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { PLACE_WORDS } from '../data'
import { factsOf } from '../facts'
import { liveSource, stillOf, viewOf } from '../feed'
import { useLive } from '../parts/live'
import { CAMERAS, countAt } from '../sim/world'
import { sending, useWatch, wake } from '../watch'

/** The camera taken large on the wall, kept as the viewer moves between pages. */
export const focusedCamera = createStore<string | undefined>('harbor-gate', { key: 'wall-focused' })

type Place = 'all' | 'harbor' | 'juniper' | 'larkspur'

const placeShown = createStore<Place>('all', { key: 'wall-place' })

/** The finder's boxes over the camera taken large, moving with its picture. */
function LiveBoxes({ camera }: { camera: string }) {
    const watch = useWatch()
    const live = useLive(camera)
    return (
        <DetectionOverlay
            detections={live.detections}
            time={live.time}
            look={watch.options.look}
            trail={watch.options.trail}
            ids={watch.options.ids}
        />
    )
}

/** Every camera side by side, each with its state and what the finder sees; one taken large with its boxes drawn. */
export function Wall() {
    const watch = useWatch()
    const focused = useStore(focusedCamera)
    const place = useStore(placeShown)
    const shown = CAMERAS.filter((camera) => place === 'all' || camera.place === place)
    const alerting = new Set(watch.alerts.filter((alert) => !alert.read && watch.now - alert.at < 60).map((alert) => alert.camera))
    const cameras: Camera[] = shown.map((spec) => {
        const row = watch.cameras.find((one) => one.id === spec.id)
        const on = sending(row)
        return {
            id: spec.id,
            name: spec.name,
            state: row?.state ?? 'connecting',
            detections: on ? countAt(spec.id, viewOf(spec.id), watch.now) : undefined,
            alert: alerting.has(spec.id),
            facts: factsOf(spec, row, watch.now),
            poster: row?.state === 'asleep' ? stillOf(spec.id, viewOf(spec.id), Math.floor(row.asleepSince ?? watch.now)) : undefined,
            picture: on ? (
                <VideoPlayer
                    live
                    source={liveSource(spec.id)}
                    title={spec.name}
                    muted
                    autoPlay
                    picture={spec.id === focused ? <LiveBoxes camera={spec.id} /> : undefined}
                />
            ) : undefined,
        }
    })
    const open = focused === undefined ? undefined : CAMERAS.find((camera) => camera.id === focused)
    return (
        <Stack gap="section">
            <PageHeader
                title="Wall"
                count={`${String(cameras.filter((camera) => camera.state === 'live' || camera.state === 'recording').length)} of ${String(cameras.length)} sending`}
                actions={
                    open !== undefined && (
                        <Button variant="outline" size="sm" onClick={() => navigate(`/cameras/${open.id}`)}>
                            <Maximize2 aria-hidden />
                            Open {open.name}
                        </Button>
                    )
                }
            />
            <Segmented
                label="Cameras shown"
                value={place}
                onValueChange={(value) => placeShown.set(value)}
                options={[
                    { value: 'all', label: 'All', count: CAMERAS.length },
                    ...(['harbor', 'juniper', 'larkspur'] as const).map((each) => ({
                        value: each,
                        label: PLACE_WORDS[each],
                        count: CAMERAS.filter((camera) => camera.place === each).length,
                    })),
                ]}
            />
            <div data-tour="wall">
                <CameraWall
                    cameras={cameras}
                    focused={focused}
                    onFocusChange={(id) => focusedCamera.set(id)}
                    onWake={(id) => void wake(id)}
                    min="md"
                />
            </div>
        </Stack>
    )
}
