'use client'

import {
    ArrowDown,
    ArrowDownLeft,
    ArrowDownRight,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    ArrowUpLeft,
    ArrowUpRight,
    House,
    ZoomIn,
    ZoomOut,
} from 'lucide-react'
import { useRef, type KeyboardEvent, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { Button } from './ui/button'
import { CAMERA_CONTROL_PART } from './CameraControl.shared'

export { CAMERA_CONTROL_PART, CAMERA_CONTROL_WORDS } from './CameraControl.shared'

/** Where a camera turns: -1, 0 or 1 across the picture (left to right) and down it (up to down). */
export interface CameraMove {
    pan: -1 | 0 | 1
    tilt: -1 | 0 | 1
}

/** A position that the camera keeps. One press moves the camera back to it. */
export interface CameraPreset {
    id: string
    name: string
}

export interface CameraControlWords {
    /** The name of the pad. */
    pad: string
    up: string
    down: string
    left: string
    right: string
    upLeft: string
    upRight: string
    downLeft: string
    downRight: string
    /** The middle of the pad: the home position of the camera. */
    home: string
    zoomIn: string
    zoomOut: string
    /** The group of the presets. */
    presets: string
}

export interface CameraControlProps {
    /** Called with a direction when the user holds it down, and with `null` on release. The camera turns until the release. */
    onMove: (move: CameraMove | null) => void
    /** Called with 1 (in) or -1 (out) when the user holds a zoom button down, and with 0 on release. */
    onZoom?: (step: -1 | 0 | 1) => void
    /** Sends the camera to its home position. The middle of the pad calls it, and so does the Home key while the pad has the focus. */
    onHome?: () => void
    presets?: readonly CameraPreset[]
    /** The preset of the current camera position. It shows as chosen. */
    preset?: string
    onPreset?: (id: string) => void
    /** Disables every control, for example while the camera is offline. */
    disabled?: boolean
    words?: Partial<CameraControlWords>
    className?: string
}

type Way = 'upLeft' | 'up' | 'upRight' | 'left' | 'home' | 'right' | 'downLeft' | 'down' | 'downRight'

const PAD: readonly { way: Way; move?: CameraMove; icon: ReactNode }[] = [
    { way: 'upLeft', move: { pan: -1, tilt: -1 }, icon: <ArrowUpLeft aria-hidden /> },
    { way: 'up', move: { pan: 0, tilt: -1 }, icon: <ArrowUp aria-hidden /> },
    { way: 'upRight', move: { pan: 1, tilt: -1 }, icon: <ArrowUpRight aria-hidden /> },
    { way: 'left', move: { pan: -1, tilt: 0 }, icon: <ArrowLeft aria-hidden /> },
    { way: 'home', icon: <House aria-hidden /> },
    { way: 'right', move: { pan: 1, tilt: 0 }, icon: <ArrowRight aria-hidden /> },
    { way: 'downLeft', move: { pan: -1, tilt: 1 }, icon: <ArrowDownLeft aria-hidden /> },
    { way: 'down', move: { pan: 0, tilt: 1 }, icon: <ArrowDown aria-hidden /> },
    { way: 'downRight', move: { pan: 1, tilt: 1 }, icon: <ArrowDownRight aria-hidden /> },
]

/** The arrow keys a focused pad turns the camera with; two held together add up to a diagonal. */
const KEYS: Record<string, CameraMove> = {
    ArrowUp: { pan: 0, tilt: -1 },
    ArrowDown: { pan: 0, tilt: 1 },
    ArrowLeft: { pan: -1, tilt: 0 },
    ArrowRight: { pan: 1, tilt: 0 },
}

/** The keys that hold a focused zoom button, as a press does. */
const ZOOM_KEYS = new Set(['Enter', ' '])

/**
 * The controls of a camera that turns and zooms. A pad has eight directions around a home button.
 * The zoom buttons are beside it, and the presets of the camera are below.
 *
 * A direction or a zoom acts while the user holds it down, as on the camera's own controls. On the
 * press, the camera starts to turn (`onMove` with the direction). On the release, it stops
 * (`onMove(null)`).
 *
 * While the pad has the focus, the arrow keys do the same. Two arrow keys together turn the camera
 * on the diagonal between them, and Home sends it home. Enter or Space, when held on a zoom button,
 * zooms. A preset sends the camera to a position that it keeps.
 */
export function CameraControl({
    onMove,
    onZoom,
    onHome,
    presets = [],
    preset,
    onPreset,
    disabled = false,
    words: given,
    className,
}: CameraControlProps) {
    const words = useWords(CAMERA_CONTROL_PART, given)
    const held = useRef<string | null>(null)

    const hold = (key: string, start: () => void) => {
        if (disabled || held.current !== null) return
        held.current = key
        start()
    }
    const release = (stop: () => void) => {
        if (held.current === null) return
        held.current = null
        stop()
    }
    const holding = (key: string, start: () => void, stop: () => void) => ({
        onPointerDown: (event: { currentTarget: HTMLElement; pointerId: number }) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            hold(key, start)
        },
        onPointerUp: () => release(stop),
        onPointerCancel: () => release(stop),
        onLostPointerCapture: () => release(stop),
    })

    // The arrows held on the pad, in the order pressed; the move they add up to is what the camera was told.
    const arrows = useRef<string[]>([])
    const told = useRef<CameraMove | null>(null)
    const tell = () => {
        const pan = Math.sign(arrows.current.reduce((sum, key) => sum + KEYS[key].pan, 0)) as CameraMove['pan']
        const tilt = Math.sign(arrows.current.reduce((sum, key) => sum + KEYS[key].tilt, 0)) as CameraMove['tilt']
        const next = pan === 0 && tilt === 0 ? null : { pan, tilt }
        if (next?.pan === told.current?.pan && next?.tilt === told.current?.tilt) return
        told.current = next
        onMove(next)
    }
    const letGoArrows = () => {
        if (arrows.current.length === 0) return
        arrows.current = []
        tell()
    }

    const onPadKey = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Home') {
            if (event.type !== 'keydown' || disabled || onHome === undefined) return
            event.preventDefault()
            if (!event.repeat) onHome()
            return
        }
        if (!(event.key in KEYS)) return
        event.preventDefault()
        if (event.type === 'keydown') {
            // A press of the pointer holds the camera on its own; the keys wait until it is let go.
            if (disabled || held.current !== null || arrows.current.includes(event.key)) return
            arrows.current = [...arrows.current, event.key]
        } else {
            if (!arrows.current.includes(event.key)) return
            arrows.current = arrows.current.filter((key) => key !== event.key)
        }
        tell()
    }

    const zoomKeys = (key: string, step: -1 | 1) => ({
        onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
            if (!ZOOM_KEYS.has(event.key) || onZoom === undefined) return
            event.preventDefault()
            if (!event.repeat) hold(key, () => onZoom(step))
        },
        onKeyUp: (event: KeyboardEvent<HTMLButtonElement>) => {
            if (!ZOOM_KEYS.has(event.key) || held.current !== key) return
            event.preventDefault()
            release(() => onZoom?.(0))
        },
        onBlur: () => {
            if (held.current === key) release(() => onZoom?.(0))
        },
    })

    return (
        <div data-slot="camera-control" className={cn('flex flex-col gap-3', className)}>
            <div className="flex items-center gap-3">
                <div
                    role="group"
                    aria-label={words.pad}
                    tabIndex={disabled ? undefined : 0}
                    aria-keyshortcuts={
                        onHome === undefined ? 'ArrowUp ArrowDown ArrowLeft ArrowRight' : 'ArrowUp ArrowDown ArrowLeft ArrowRight Home'
                    }
                    onKeyDown={onPadKey}
                    onKeyUp={onPadKey}
                    onBlur={letGoArrows}
                    data-slot="camera-pad"
                    className="grid grid-cols-3 gap-1 rounded-surface bg-muted/60 p-1.5 outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                >
                    {PAD.map(({ way, move, icon }) =>
                        move === undefined ? (
                            <Button
                                key={way}
                                variant="ghost"
                                square
                                aria-label={words.home}
                                disabled={disabled || onHome === undefined}
                                onClick={onHome}
                            >
                                {icon}
                            </Button>
                        ) : (
                            <Button
                                key={way}
                                variant="secondary"
                                square
                                tabIndex={-1}
                                aria-label={words[way]}
                                disabled={disabled}
                                data-way={way}
                                className="touch-none"
                                {...holding(
                                    way,
                                    () => onMove(move),
                                    () => onMove(null),
                                )}
                            >
                                {icon}
                            </Button>
                        ),
                    )}
                </div>
                {onZoom !== undefined && (
                    <div className="flex flex-col gap-1">
                        <Button
                            variant="secondary"
                            square
                            aria-label={words.zoomIn}
                            disabled={disabled}
                            className="touch-none"
                            {...holding(
                                'in',
                                () => onZoom(1),
                                () => onZoom(0),
                            )}
                            {...zoomKeys('in', 1)}
                        >
                            <ZoomIn aria-hidden />
                        </Button>
                        <Button
                            variant="secondary"
                            square
                            aria-label={words.zoomOut}
                            disabled={disabled}
                            className="touch-none"
                            {...holding(
                                'out',
                                () => onZoom(-1),
                                () => onZoom(0),
                            )}
                            {...zoomKeys('out', -1)}
                        >
                            <ZoomOut aria-hidden />
                        </Button>
                    </div>
                )}
            </div>
            {presets.length > 0 && (
                <div role="group" aria-label={words.presets} className="flex flex-wrap gap-1">
                    {presets.map((one) => (
                        <Button
                            key={one.id}
                            variant={one.id === preset ? 'secondary' : 'outline'}
                            size="sm"
                            aria-pressed={one.id === preset}
                            disabled={disabled || onPreset === undefined}
                            onClick={() => onPreset?.(one.id)}
                        >
                            {one.name}
                        </Button>
                    ))}
                </div>
            )}
        </div>
    )
}
