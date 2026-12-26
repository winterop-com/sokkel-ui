'use client'

import { Maximize2, Minimize2, Moon, ScanEye, VideoOff } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { IconButton } from './IconButton'
import { Columns } from './Layout'
import { VideoControlsContext } from './media/video-controls'
import { Spinner } from './ui/spinner'
import { CAMERA_WALL_PART } from './CameraWall.shared'

export { CAMERA_WALL_MESSAGES, CAMERA_WALL_PART, CAMERA_WALL_WORDS } from './CameraWall.shared'

/**
 * The state of a camera's feed: live, live with a recording, offline, connecting, or asleep. An
 * asleep camera has a battery and rests until someone asks to see it. Its last picture shows in the
 * meantime.
 */
export type CameraState = 'live' | 'recording' | 'offline' | 'connecting' | 'asleep'

/** A short fact about the health of a camera, such as its battery or signal. It is a chip at the bottom of the tile. */
export interface CameraFact {
    id: string
    /** The name of the fact: Battery, Signal. A screen reader says it before the value, and it shows on hover. */
    label: string
    /** The value as the app writes it: 84%, −62 dBm, 1.2 s behind. */
    value: ReactNode
    /** A small mark before the value. */
    icon?: ReactNode
}

/** One camera on a wall. */
export interface Camera {
    id: string
    /** The name of the camera, which shows on its tile. */
    name: string
    state: CameraState
    /** A plain video file or stream, which the tile plays muted. For media from an engine, give `picture` instead. */
    src?: string
    /** A still image that shows until the video has a frame, or when there is no video. */
    poster?: string
    /** The feed that the app draws in place of `src`, such as a `VideoPlayer` with a `DetectionOverlay` in its picture. */
    picture?: ReactNode
    /** The number of things that the finder sees now. The tile shows a chip when there is at least one. */
    detections?: number
    /** Something on the camera needs attention. The tile has a ring in the critical color. */
    alert?: boolean
    /**
     * Facts about the health of the camera, as chips at the bottom of the tile after its name. In a
     * narrow tile, the facts are clipped before the name.
     */
    facts?: readonly CameraFact[]
}

export interface CameraWallWords {
    live: string
    recording: string
    offline: string
    connecting: string
    asleep: string
    /** The button that wakes an asleep camera, from the name of the camera. */
    wake: (name: string) => string
    /** The chip with the number of things that the finder sees now. */
    detections: (count: number) => string
    /** The name of a tile as a button that enlarges it, from the name of the camera. */
    enlarge: (name: string) => string
}

export interface CameraWallProps {
    cameras: readonly Camera[]
    /** The enlarged camera. It is first on the wall, and two columns wide and two rows tall where the wall has the space. */
    focused?: string
    /** Makes each tile a button. A press enlarges the tile, and a press on the enlarged one restores it (`undefined`). */
    onFocusChange?: (id: string | undefined) => void
    /** Whether the tiles' own videos play. When this is off, each shows its first frame or its poster. */
    playing?: boolean
    /** Wakes an asleep camera. The tile then has a button for it on top of the last picture. */
    onWake?: (id: string) => void
    /** The minimum width of a tile. Below it, the wall removes a column. */
    min?: 'xs' | 'sm' | 'md' | 'lg'
    words?: Partial<CameraWallWords>
    className?: string
}

/** Each state's dot: red and breathing while recording, green while live, quiet while away or on its way. */
const DOT: Record<CameraState, string> = {
    live: 'bg-good',
    recording: 'bg-critical motion-safe:animate-pulse',
    offline: 'bg-faint',
    connecting: 'bg-muted-foreground',
    asleep: 'bg-faint',
}

/**
 * Several cameras side by side, as in a control room. Each feed is in a tile with the shape of the
 * video, on a dark ground. The name is at the bottom of the tile. The state is at the top: live,
 * recording with a red dot, offline with no picture, or connecting with a spinner. The tile also
 * shows how many things the finder sees now, and has a critical ring when the camera needs
 * attention.
 *
 * The wall has as many columns as fit, and no tile is narrower than `min`. The focused camera is
 * first, two columns wide and two rows tall where there is space. Thus the user can look closely at
 * one feed and still see the others.
 *
 * A tile plays `src` muted, or draws the app's `picture`, such as a `VideoPlayer` with a
 * `DetectionOverlay` for the focused camera. With `onFocusChange`, each tile is a button. A tile
 * with the app's `picture`, which handles its own presses, has a button at its top that enlarges it.
 */
export function CameraWall({
    cameras,
    focused,
    onFocusChange,
    onWake,
    playing = true,
    min = 'sm',
    words: given,
    className,
}: CameraWallProps) {
    const words = useWords(CAMERA_WALL_PART, given)
    return (
        <div className={cn('@container', className)}>
            <Columns count="fill" min={min} gap="sm" className="grid-flow-row-dense">
                {cameras.map((camera) => (
                    <CameraTile
                        key={camera.id}
                        camera={camera}
                        large={camera.id === focused}
                        playing={playing}
                        words={words}
                        onWake={onWake === undefined ? undefined : () => onWake(camera.id)}
                        onPress={
                            onFocusChange === undefined ? undefined : () => onFocusChange(camera.id === focused ? undefined : camera.id)
                        }
                    />
                ))}
            </Columns>
        </div>
    )
}

interface CameraTileProps {
    camera: Camera
    large: boolean
    playing: boolean
    words: CameraWallWords
    onPress?: () => void
    onWake?: () => void
}

/** One feed: the picture, its state and count at the top, its name at the foot. */
function CameraTile({ camera, large, playing, words, onPress, onWake }: CameraTileProps) {
    const away = camera.state === 'offline'
    const asleep = camera.state === 'asleep'
    return (
        <div
            data-slot="camera-tile"
            data-state={camera.state}
            data-large={large || undefined}
            data-alert={camera.alert === true || undefined}
            className={cn(
                'relative isolate aspect-video overflow-hidden rounded-surface bg-terminal text-terminal-foreground',
                large && '-order-1 @2xl:col-span-2 @2xl:row-span-2',
                camera.alert === true && 'ring-2 ring-critical',
            )}
        >
            {away ? (
                <div className="absolute inset-0 flex items-center justify-center text-terminal-foreground/50">
                    <VideoOff aria-hidden className="size-6" />
                </div>
            ) : asleep ? (
                <div className="absolute inset-0 flex items-center justify-center">
                    {camera.poster !== undefined && (
                        <img src={camera.poster} alt="" className="absolute inset-0 size-full object-contain opacity-60" />
                    )}
                    {onWake === undefined ? (
                        <Moon aria-hidden className="relative size-6 text-terminal-foreground/60" />
                    ) : (
                        <button
                            type="button"
                            data-slot="camera-tile-wake"
                            onClick={onWake}
                            className="relative z-3 inline-flex max-w-[90%] items-center gap-2 rounded-control bg-terminal/75 px-3 py-1.5 text-sm whitespace-nowrap text-terminal-foreground outline-none hover:bg-terminal/90 focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                        >
                            <Moon aria-hidden className="size-4 shrink-0" />
                            <span className="truncate">{words.wake(camera.name)}</span>
                        </button>
                    )}
                </div>
            ) : camera.picture !== undefined ? (
                <div className="absolute inset-0">
                    <VideoControlsContext value={false}>{camera.picture}</VideoControlsContext>
                </div>
            ) : camera.src !== undefined ? (
                <video
                    src={camera.src}
                    poster={camera.poster}
                    autoPlay={playing}
                    muted
                    loop
                    playsInline
                    preload="auto"
                    className="absolute inset-0 size-full object-contain"
                />
            ) : camera.poster !== undefined ? (
                <img src={camera.poster} alt="" className="absolute inset-0 size-full object-contain" />
            ) : null}

            {onPress !== undefined && camera.picture === undefined && !(asleep && onWake !== undefined) && (
                <button
                    type="button"
                    data-slot="camera-tile-press"
                    aria-label={words.enlarge(camera.name)}
                    aria-pressed={large}
                    onClick={onPress}
                    className="absolute inset-0 z-1 cursor-pointer rounded-surface outline-none hover:bg-terminal-foreground/5 focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid"
                />
            )}

            <div className="pointer-events-none absolute inset-x-0 top-0 z-2 flex items-start justify-between gap-2 p-2">
                <span className="flex items-center gap-1.5 rounded-mini bg-terminal/70 px-1.5 py-0.5 text-2xs font-medium">
                    {camera.state === 'connecting' ? (
                        <Spinner aria-hidden className="size-3" />
                    ) : (
                        <span aria-hidden className={cn('size-1.5 rounded-full', DOT[camera.state])} />
                    )}
                    {words[camera.state]}
                </span>
                <span className="flex items-center gap-1">
                    {camera.detections !== undefined && camera.detections > 0 && !away && (
                        <span className="flex items-center gap-1 rounded-mini bg-terminal/70 px-1.5 py-0.5 text-2xs font-medium tabular-nums">
                            <ScanEye aria-hidden className="size-3" />
                            {words.detections(camera.detections)}
                        </span>
                    )}
                    {onPress !== undefined && camera.picture !== undefined && (
                        <IconButton
                            label={words.enlarge(camera.name)}
                            aria-pressed={large}
                            size="xs"
                            onClick={onPress}
                            className="pointer-events-auto bg-terminal/70 text-terminal-foreground hover:bg-terminal/85 hover:text-terminal-foreground"
                        >
                            {large ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
                        </IconButton>
                    )}
                </span>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-2 flex min-w-0 items-center gap-1.5 bg-linear-to-t from-terminal/85 to-transparent px-2 pt-4 pb-1.5 text-xs font-medium">
                <span className="shrink-0 truncate">{camera.name}</span>
                {camera.facts !== undefined && camera.facts.length > 0 && (
                    // Facts that do not fit wrap onto a line out of sight, so only whole chips show.
                    <span className="flex h-5 min-w-0 flex-1 flex-wrap justify-end gap-1 overflow-hidden">
                        {camera.facts.map((fact) => (
                            <span
                                key={fact.id}
                                title={fact.label}
                                data-slot="camera-fact"
                                className="flex shrink-0 items-center gap-1 rounded-mini bg-terminal/70 px-1.5 py-0.5 text-2xs font-medium whitespace-nowrap tabular-nums [&_svg]:size-3"
                            >
                                {fact.icon}
                                <span className="sr-only">{fact.label} </span>
                                {fact.value}
                            </span>
                        ))}
                    </span>
                )}
            </div>
        </div>
    )
}
