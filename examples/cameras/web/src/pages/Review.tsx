import { DetectionGallery, type Sighting } from '@winterop-com/sokkel-ui/DetectionGallery'
import { DetectionOverlay } from '@winterop-com/sokkel-ui/DetectionOverlay'
import { DetectionTimeline, type TimelineSpan } from '@winterop-com/sokkel-ui/DetectionTimeline'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { createStore, useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { detectionAt, detectionSpans } from '@winterop-com/sokkel-ui/lib/detections'
import { TransportButton } from '@winterop-com/sokkel-ui/media/MediaControls'
import { AspectRatio } from '@winterop-com/sokkel-ui/primitives/aspect-ratio'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { Pause, Play, Radio, SkipBack, SkipForward } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'

import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { KEPT, LABEL_WORDS } from '../data'
import { drawInto, stillOf } from '../feed'
import { formatClock, formatOffset } from '../format'
import { useView } from '../parts/live'
import { cameraOf, detectionsBetween } from '../sim/world'
import { useWatch } from '../watch'

/** The moment the review stands at, in scene seconds, by camera; set before opening a review at a sighting or an alert. */
export const reviewAt = createStore<Record<string, number>>({})

const playing = createStore(false)
const speed = createStore<1 | 4 | 16>(4)

/** Opens a camera's review at a moment. */
export function reviewCamera(camera: string, at: number): void {
    reviewAt.set({ ...reviewAt.get(), [camera]: at })
    navigate(`/cameras/${camera}/review`)
}

/** A camera's recorded half hour played back: its picture with the finder's boxes, where things were seen over it, and each sighting. */
export function Review({ id }: { id: string }) {
    const watch = useWatch()
    const spec = cameraOf(id)
    const row = watch.cameras.find((one) => one.id === id)
    const view = useView(id)
    const at = useStore(reviewAt)[id]
    const play = useStore(playing)
    const rate = useStore(speed)
    const canvas = useRef<HTMLCanvasElement>(null)
    const minute = Math.floor(watch.now / 60) * 60
    const from = Math.max(minute - KEPT, row?.recordingSince ?? minute)
    const to = minute
    const shown = Math.min(to, Math.max(from, at ?? to - 300))
    const detections = useMemo(() => detectionsBetween(id, view, from, to, 1), [id, view, from, to])
    const alerted = new Set(watch.alerts.filter((alert) => alert.camera === id).map((alert) => alert.detection))
    const spans: TimelineSpan[] = detectionSpans(detections, { hold: 1, gap: 2 }).map((span) => ({
        ...span,
        start: span.start - from,
        end: span.end - from,
        alert: alerted.has(span.id),
    }))

    // Leaving the review stops it, so it does not play on unseen.
    useEffect(() => () => playing.set(false), [])
    const set = (t: number) => reviewAt.set({ ...reviewAt.get(), [id]: Math.min(to, Math.max(from, t)) })
    useEffect(() => {
        if (canvas.current !== null) drawInto(canvas.current, id, view, shown)
    }, [id, view, shown])
    useEffect(() => {
        if (!play) return
        let last = performance.now()
        let frame = 0
        const tick = (now: number) => {
            const current = reviewAt.get()[id] ?? shown
            const next = current + ((now - last) / 1000) * rate
            last = now
            if (next >= to) {
                set(to)
                playing.set(false)
                return
            }
            set(next)
            frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(frame)
    }, [play, rate, id, to])

    if (spec === undefined || row === undefined) return null
    if (row.recordingSince === null) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyTitle>Not recording</EmptyTitle>
                    <EmptyDescription>{spec.name} keeps nothing to review. Record it from its page.</EmptyDescription>
                </EmptyHeader>
            </Empty>
        )
    }

    const sightings: Sighting[] = spans
        .map((span): Sighting | undefined => {
            const detection = detections.find((one) => one.id === span.id)
            if (detection === undefined) return undefined
            const middle = from + (span.start + span.end) / 2
            const box = detectionAt(detection, middle, { hold: 1, gap: 2 })
            return {
                id: span.id,
                label: detection.label === undefined ? undefined : LABEL_WORDS[detection.label as keyof typeof LABEL_WORDS].toLowerCase(),
                place: spec.name,
                when: formatClock(from + span.start),
                image: stillOf(id, view, Math.round(middle)),
                box,
                confidence: box?.confidence,
                alert: span.alert,
            }
        })
        .filter((one) => one !== undefined)
        .reverse()

    return (
        <Stack gap="section">
            <PageHeader
                title={`${spec.name} review`}
                count={`${formatClock(from)} to ${formatClock(to)}`}
                actions={
                    <Button variant="outline" size="sm" onClick={() => navigate(`/cameras/${id}`)}>
                        <Radio aria-hidden />
                        Live
                    </Button>
                }
            />
            <AspectRatio ratio={16 / 9} className="overflow-hidden rounded-surface bg-terminal">
                <canvas
                    ref={canvas}
                    width={960}
                    height={540}
                    className="absolute inset-0 size-full"
                    aria-label={`${spec.name} at ${formatClock(shown)}`}
                />
                <DetectionOverlay
                    detections={detections}
                    time={shown}
                    hold={1}
                    gap={2}
                    look={watch.options.look}
                    trail={watch.options.trail}
                    ids={watch.options.ids}
                />
            </AspectRatio>
            <Row gap="sm" wrap>
                <TransportButton label="Back 10 seconds" onClick={() => set(shown - 10)}>
                    <SkipBack aria-hidden />
                </TransportButton>
                <TransportButton label={play ? 'Pause' : 'Play'} onClick={() => playing.set(!play)}>
                    {play ? <Pause aria-hidden /> : <Play aria-hidden />}
                </TransportButton>
                <TransportButton label="On 10 seconds" onClick={() => set(shown + 10)}>
                    <SkipForward aria-hidden />
                </TransportButton>
                <span className="text-sm text-muted-foreground tabular-nums">
                    {formatClock(shown)} · {formatOffset(shown - from)} of {formatOffset(to - from)}
                </span>
                <Segmented
                    label="Speed"
                    value={String(rate)}
                    onValueChange={(value) => speed.set(Number(value) as 1 | 4 | 16)}
                    options={[
                        { value: '1', label: '1×' },
                        { value: '4', label: '4×' },
                        { value: '16', label: '16×' },
                    ]}
                />
            </Row>
            <DetectionTimeline spans={spans} duration={to - from} time={shown - from} onSeek={(seconds) => set(from + seconds)} />
            {sightings.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing was seen in this stretch.</p>
            ) : (
                <DetectionGallery
                    sightings={sightings}
                    selected={
                        sightings.find((one) => {
                            const span = spans.find((each) => each.id === one.id)
                            return span !== undefined && shown - from >= span.start && shown - from <= span.end
                        })?.id
                    }
                    onSelect={(sighting) => {
                        const span = spans.find((each) => each.id === sighting)
                        if (span !== undefined) set(from + span.start)
                    }}
                />
            )}
        </Stack>
    )
}
