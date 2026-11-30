import type { Detection } from '@winterop-com/sokkel-ui/DetectionOverlay'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'

import { now } from '../data'
import { subscribeViews, viewOf } from '../feed'
import { detectionsBetween, type View } from '../sim/world'

/** How far either side of now the live boxes are sampled, in seconds; they are sampled again before it runs out. */
const AROUND = 12

/** The scene's time, moved on with each frame the page draws. */
function useFrameTime(): number {
    const [time, setTime] = useState(now)
    useEffect(() => {
        let frame = 0
        const tick = () => {
            setTime(now())
            frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(frame)
    }, [])
    return time
}

/** Where a camera looks, followed as it turns. */
export function useView(camera: string): View {
    return useSyncExternalStore(subscribeViews, () => viewOf(camera))
}

/** A camera's live moment and what the finder sees around it, in the camera's view as it stands. */
export function useLive(camera: string): { time: number; view: View; detections: Detection[] } {
    const time = useFrameTime()
    const view = useView(camera)
    const slot = Math.floor(time / (AROUND / 2))
    const detections = useMemo(
        () => detectionsBetween(camera, view, slot * (AROUND / 2) - AROUND, slot * (AROUND / 2) + AROUND, 0.25),
        [camera, view, slot],
    )
    return { time, view, detections }
}
