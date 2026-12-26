'use client'

import type { CSSProperties } from 'react'

import { cn } from '../lib/cn'
import { detectionAt, detectionTrail, type Detection, type DetectionBox, type DetectionSample } from '../lib/detections'
import { usePercent } from '../lib/percent'
import { TRACK_COLORS } from '../lib/tracks'
import { useWords } from '../lib/words'
import { useVideoPicture, useVideoTime } from './media/video-picture'
import { DETECTION_OVERLAY_PART } from './DetectionOverlay.shared'

export { DETECTION_OVERLAY_PART, DETECTION_OVERLAY_WORDS } from './DetectionOverlay.shared'

export type { Detection, DetectionSample }

/**
 * How a detection looks. `box` is its full outline. `brackets` are only its four corners, which hide
 * less of the content. `marker` is a dot at its center, for a crowd that is too dense for outlines.
 */
export type DetectionLook = 'box' | 'brackets' | 'marker'

export interface DetectionOverlayWords {
    /** The name of the layer for a screen reader. */
    detections: string
    /** The name of a detection that has no label. */
    detection: string
}

export interface DetectionOverlayProps {
    detections: readonly Detection[]
    /**
     * The moment to draw, in seconds of the video. In the `picture` of a `VideoPlayer`, the overlay
     * follows the video frame by frame without this prop. Give it to draw on a still image, or to
     * control the overlay from outside.
     */
    time?: number
    /**
     * The seconds to add to the time before the overlay reads the samples. Use it when the times of
     * the detections come from another stream than the one on the screen.
     */
    offset?: number
    /** How long a box stays after its last sample, in seconds. */
    hold?: number
    /** The maximum gap between two samples, in seconds, across which a box moves smoothly. */
    gap?: number
    /** The number of seconds of its path that each detection shows behind it, as a line that fades. With 0 there is no line. */
    trail?: number
    look?: DetectionLook
    /** Also shows the id of the detection after the label in each tag. */
    ids?: boolean
    /** Writes a confidence. The default is a whole percent in the locale. */
    format?: (value: number) => string
    /** The id of the selected detection. The others are less strong. */
    selected?: string
    /** Makes each detection a button. A press selects the detection, and a press on the selected one clears the selection (`undefined`). */
    onSelect?: (id: string | undefined) => void
    words?: Partial<DetectionOverlayWords>
    className?: string
}

/**
 * The detections of a finder on top of a video. Each detection has its box at the current moment,
 * with a tag at its top edge. The tag tells what it is and the confidence of the finder. The color
 * is that of its affiliation, as for a track on a map, or the primary color without one. In the
 * `picture` of a `VideoPlayer`, the overlay reads the time of the video on every frame. Thus the
 * boxes move with their content. They move smoothly between samples, and stay for a short time after
 * the last one.
 *
 * The app finds the detections with its own finder and gives them as samples. The overlay never
 * looks at the picture. The selected detection has a stronger line and a tint, and the others are
 * less strong. With `onSelect` each detection is a button, so that a list or a map beside the video
 * can select the same one.
 */
export function DetectionOverlay({
    detections,
    time,
    offset = 0,
    hold,
    gap,
    trail = 0,
    look = 'box',
    ids = false,
    format: givenFormat,
    selected,
    onSelect,
    words: given,
    className,
}: DetectionOverlayProps) {
    const words = useWords(DETECTION_OVERLAY_PART, given)
    const format = usePercent(givenFormat)
    const video = useVideoPicture()
    const played = useVideoTime(time === undefined ? video : null)
    const now = (time ?? played) + offset
    const timing = { hold, gap }
    const shown = detections.flatMap((detection) => {
        const box = detectionAt(detection, now, timing)
        return box === undefined ? [] : [{ detection, box }]
    })
    return (
        <div role="group" aria-label={words.detections} className={cn('pointer-events-none absolute inset-0', className)}>
            {trail > 0 && (
                <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
                    {shown.map(({ detection }) => {
                        const points = detectionTrail(detection, now, trail, timing)
                        if (points.length < 2) return null
                        return (
                            <polyline
                                key={detection.id}
                                points={points.map((point) => `${String(point.x)},${String(point.y)}`).join(' ')}
                                fill="none"
                                stroke={colorOf(detection)}
                                strokeWidth={2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                vectorEffect="non-scaling-stroke"
                                className={cn('opacity-60', selected !== undefined && selected !== detection.id && 'opacity-25')}
                            />
                        )
                    })}
                </svg>
            )}
            {shown.map(({ detection, box }) => (
                <DetectionMark
                    key={detection.id}
                    detection={detection}
                    box={box}
                    look={look}
                    tag={tagOf(detection, box, ids, format)}
                    name={`${detection.label ?? words.detection} ${detection.id}`}
                    isSelected={selected === detection.id}
                    stepsBack={selected !== undefined && selected !== detection.id}
                    onPress={onSelect === undefined ? undefined : () => onSelect(selected === detection.id ? undefined : detection.id)}
                />
            ))}
        </div>
    )
}

interface DetectionMarkProps {
    detection: Detection
    box: DetectionBox
    look: DetectionLook
    tag: string
    name: string
    isSelected: boolean
    stepsBack: boolean
    onPress?: () => void
}

/** One detection: its outline, corners or dot in its color, and its tag above. */
function DetectionMark({ detection, box, look, tag, name, isSelected, stepsBack, onPress }: DetectionMarkProps) {
    const style = {
        '--detection': colorOf(detection),
        left: `${String(clamp(box.x) * 100)}%`,
        top: `${String(clamp(box.y) * 100)}%`,
        width: `${String(clamp(box.w) * 100)}%`,
        height: `${String(clamp(box.h) * 100)}%`,
    } as CSSProperties
    const Mark = onPress === undefined ? 'span' : 'button'
    return (
        <Mark
            type={onPress === undefined ? undefined : 'button'}
            aria-label={onPress === undefined ? undefined : name}
            aria-pressed={onPress === undefined ? undefined : isSelected}
            data-slot="detection"
            data-selected={isSelected || undefined}
            data-look={look}
            onClick={
                onPress === undefined
                    ? undefined
                    : (event) => {
                          event.stopPropagation()
                          onPress()
                      }
            }
            onPointerUp={onPress === undefined ? undefined : (event) => event.stopPropagation()}
            onDoubleClick={onPress === undefined ? undefined : (event) => event.stopPropagation()}
            className={cn(
                'absolute block rounded-mini transition-opacity duration-fast outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                onPress !== undefined && 'pointer-events-auto cursor-pointer',
                look === 'box' && 'border-2 border-(--detection)',
                look === 'box' && isSelected && 'border-3 bg-(--detection)/15',
                look === 'brackets' && isSelected && 'bg-(--detection)/15',
                stepsBack && 'opacity-45',
            )}
            style={style}
        >
            {look === 'brackets' && <Brackets heavy={isSelected} />}
            {look === 'marker' && (
                <span
                    aria-hidden
                    className={cn(
                        'absolute top-1/2 left-1/2 size-2.5 -translate-1/2 rounded-full border-2 border-terminal bg-(--detection)',
                        isSelected && 'size-3.5 ring-2 ring-(--detection)/50',
                    )}
                />
            )}
            {tag !== '' && (
                <span
                    aria-hidden={onPress !== undefined || undefined}
                    className={cn(
                        'absolute flex items-center gap-1 rounded-mini bg-terminal/80 px-1 text-2xs font-medium whitespace-nowrap text-terminal-foreground tabular-nums',
                        look === 'marker'
                            ? 'top-1/2 left-1/2 mt-2.5 -translate-x-1/2'
                            : box.y < 0.06
                              ? 'top-0.5 left-0.5'
                              : '-top-1 -left-0.5 -translate-y-full',
                    )}
                >
                    <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-(--detection)" />
                    {tag}
                </span>
            )}
        </Mark>
    )
}

/** The four corners of a box, each an L along its two edges. */
function Brackets({ heavy }: { heavy: boolean }) {
    const corner = 'absolute size-3 max-h-1/2 max-w-1/2 border-(--detection)'
    return (
        <span aria-hidden>
            <span className={cn(corner, 'top-0 left-0 rounded-tl-mini', heavy ? 'border-t-3 border-l-3' : 'border-t-2 border-l-2')} />
            <span className={cn(corner, 'top-0 right-0 rounded-tr-mini', heavy ? 'border-t-3 border-r-3' : 'border-t-2 border-r-2')} />
            <span className={cn(corner, 'bottom-0 left-0 rounded-bl-mini', heavy ? 'border-b-3 border-l-3' : 'border-b-2 border-l-2')} />
            <span className={cn(corner, 'right-0 bottom-0 rounded-br-mini', heavy ? 'border-r-3 border-b-3' : 'border-r-2 border-b-2')} />
        </span>
    )
}

function tagOf(detection: Detection, box: DetectionBox, ids: boolean, format: (value: number) => string): string {
    return [detection.label, ids ? detection.id : undefined, box.confidence === undefined ? undefined : format(box.confidence)]
        .filter((part) => part !== undefined)
        .join(' ')
}

function colorOf(detection: Detection): string {
    return detection.affiliation === undefined ? 'var(--primary)' : TRACK_COLORS[detection.affiliation]
}

function clamp(value: number): number {
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}
