'use client'

import { AudioLines, Eye, EyeOff, Film, Lock, LockOpen, Type, Volume2, VolumeX, type LucideIcon } from 'lucide-react'
import {
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
    type KeyboardEvent,
    type MouseEvent as ReactMouseEvent,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
} from 'react'

import { cn } from '../lib/cn'
import type { KindColor } from '../lib/kind'
import { useWords } from '../lib/words'
import type { ClipArrival, ClipCarry, ClipGrip } from './clip-timeline-drag'
import type { DragData } from './DragDrop'
import { IconButton } from './IconButton'
import {
    CLIP_TIMELINE_PART,
    CLIP_TIMELINE_ZOOM,
    NEAR,
    clipFitZoom,
    clipTickStep,
    end,
    formatTimecode,
    nearest,
    placeClip,
} from './ClipTimeline.shared'

export {
    CLIP_TIMELINE_FIT,
    CLIP_TIMELINE_MESSAGES,
    CLIP_TIMELINE_PART,
    CLIP_TIMELINE_WORDS,
    CLIP_TIMELINE_ZOOM,
    clipFitZoom,
    clipTickStep,
    formatTimecode,
    placeClip,
    snapTime,
    zoomStep,
} from './ClipTimeline.shared'

/** What a track contains. */
export type ClipTrackKind = 'video' | 'audio' | 'title'

/** One row of the timeline. */
export interface TimelineTrack {
    id: string
    name: string
    kind: ClipTrackKind
    /** The sound of the track is off, and its clips are faint. */
    muted?: boolean
    /** The user cannot move, trim, split or delete the clips of the track. */
    locked?: boolean
    /** The track is not in the picture, and its clips are faint. */
    hidden?: boolean
}

/** One clip on a track. */
export interface TimelineClip {
    id: string
    /** The id of the clip's track. */
    track: string
    /** The start of the clip on the timeline, in seconds. */
    start: number
    /** The length of the clip, in seconds. */
    duration: number
    /** The start of the clip in its source, in seconds. The default is 0. */
    inPoint?: number
    /** The length of the source, in seconds. A trim never goes past either end of it. */
    sourceDuration?: number
    label: string
    /** The color of the clip. The default is from the kind of its track: blue for video, green for audio, violet for a title. */
    color?: KindColor
    /** The loudness of the full source, from 0 to 1. An audio clip draws the part that it plays. */
    waveform?: readonly number[]
}

/** The change to one clip from a move or a trim. It contains only the changed values. */
export interface ClipChange {
    id: string
    start?: number
    duration?: number
    inPoint?: number
    track?: string
}

/** A thing from elsewhere in the same `DragDrop` that the user drops on a track. */
export interface ClipDrop {
    /** The data of the thing: its kind, its label and the app's own value. */
    data: DragData
    /** The id of the track under the drop. */
    track: string
    /**
     * Where the thing lands, in seconds. The time is snapped. When the length of the thing is known, the
     * place is also clear of the track's clips.
     */
    at: number
}

export interface ClipTimelineWords {
    /** The name of the timeline for a screen reader. */
    label: string
    /** The name of the playhead for a screen reader. */
    playhead: string
    /** The name of each kind of track, beside its icon. */
    kinds: Record<ClipTrackKind, string>
    /** The toggles in the header of a track, on or off. */
    mute: string
    lock: string
    hide: string
    /** The name of a clip for a screen reader, with its start and end as timecode. */
    clip: (label: string, start: string, end: string) => string
    /** The text on the card at the pointer while a clip moves. */
    start: (at: string) => string
    /** The text on the card at the pointer during the trim of a clip. */
    length: (length: string) => string
    /** The announcement after a clip moves, with the new track if the track changed. */
    moved: (clip: string, at: string, track?: string) => string
    trimmed: (clip: string, length: string) => string
    split: (clip: string, at: string) => string
    deleted: (count: number, ripple: boolean) => string
    /** The announcement when a move would land on another clip or a locked track. */
    blocked: (clip: string) => string
    /** The announcement after a thing from elsewhere lands on a track. */
    dropped: (item: string, track: string, at: string) => string
    /** The announcement when a key moves the playhead. */
    at: (at: string) => string
    /** For the zoom buttons that an app draws beside the timeline. */
    zoomIn: string
    zoomOut: string
    zoomFit: string
}

export interface ClipTimelineProps {
    tracks: readonly TimelineTrack[]
    clips: readonly TimelineClip[]
    /** The length of the timeline in seconds. The ruler is at least this long, and longer when a clip goes past it. */
    duration: number
    /** The position of the playhead, in seconds. */
    playhead: number
    /** Called with the new position of the playhead, after a press or a drag on the ruler, or an arrow key. */
    onPlayheadChange: (seconds: number) => void
    /** The ids of the chosen clips, which have an outline. */
    selected?: readonly string[]
    /** Called with the chosen clips. A press chooses one clip. A press with Shift or the command key adds a clip or removes it. */
    onSelectedChange?: (ids: string[]) => void
    /**
     * Called when the user moves clips along their track or to another of the same kind, or trims them at
     * either end. The clips do not move until the app moves them. Without it, the clips are read-only.
     */
    onClipsChange?: (changes: ClipChange[]) => void
    /** Called on the S key, to split each chosen clip under the playhead, at the playhead. */
    onSplit?: (id: string, at: number) => void
    /** Called on Delete or Backspace, for the chosen clips. With Shift, `ripple` closes the gap that they leave. */
    onDelete?: (ids: string[], ripple: boolean) => void
    /**
     * Called when the user drops a thing from another part of the same `DragDrop` on a track, such as a tile
     * from a media bin. It gets the data of the thing, the track and the landing time.
     *
     * While the thing is over a track that takes it, an outline shows where it lands. The outline snaps as a
     * move does, and is as long as `dropDuration` says. From the keyboard, the thing lands at the playhead.
     */
    onDrop?: (drop: ClipDrop) => void
    /**
     * Which things from outside a track takes, such as only video onto a video track. Without it, a track
     * takes everything. A locked track takes nothing.
     */
    accepts?: (drag: DragData, track: TimelineTrack) => boolean
    /**
     * The length of a thing from outside after the drop, in seconds. The timeline uses it for the outline,
     * for the snap at both ends, and to keep the thing off the track's clips. The default is its
     * `value.duration` when that is a number.
     */
    dropDuration?: (drag: DragData) => number | undefined
    /** Called when the user changes a toggle in the header of a track. Without it, the header has no toggles. */
    onTrackChange?: (id: string, patch: Partial<Pick<TimelineTrack, 'muted' | 'locked' | 'hidden'>>) => void
    /**
     * The width of a second, in pixels. Without it, the length of the timeline fits its width. Without
     * `onZoomChange` also, the timeline controls its own zoom.
     *
     * A fit is never less than the minimum of `clipFitZoom`. A second keeps the smaller of two widths. One is
     * `CLIP_TIMELINE_FIT.pixelsPerSecond`, which leaves space for the first few characters of the label on a
     * typical clip. The other is the width that fits the full length in `CLIP_TIMELINE_FIT.room` pixels. In a
     * space that is too narrow for this, as on a phone, the lanes scroll sideways inside the timeline.
     */
    zoom?: number
    /**
     * Called when the user asks for a zoom with the command key and the wheel, or with a pinch. The zoom
     * keeps the time at the pointer in place.
     */
    onZoomChange?: (pixelsPerSecond: number) => void
    /**
     * Called with the zoom of the fitted view when the width changes. The zoom is `clipFitZoom` for the width
     * of the lanes. The zoom buttons of an app can start from it.
     */
    onFitChange?: (pixelsPerSecond: number) => void
    /** Frames per second. It sets the timecode of the ruler, the snap of a time and the step of an arrow key. The default is 30. */
    fps?: number
    /** Whether a dragged edge snaps to the playhead, to the edge of another clip and to 0. On by default. */
    snap?: boolean
    words?: Partial<ClipTimelineWords>
    className?: string
}

/** How near an edge comes to a time before it snaps to it, in pixels. */
const SNAP_REACH = 8

const DEFAULT_COLOR: Record<ClipTrackKind, KindColor> = { video: 'blue', audio: 'green', title: 'violet' }

/** A clip's block in its color: a wash with its ink, edged in the color. */
const CLIP_LOOK: Record<KindColor, string> = {
    blue: 'border-kind-blue/60 bg-kind-blue/25 text-kind-blue-ink',
    green: 'border-kind-green/60 bg-kind-green/25 text-kind-green-ink',
    jade: 'border-kind-jade/60 bg-kind-jade/25 text-kind-jade-ink',
    pink: 'border-kind-pink/60 bg-kind-pink/25 text-kind-pink-ink',
    teal: 'border-kind-teal/60 bg-kind-teal/25 text-kind-teal-ink',
    violet: 'border-kind-violet/60 bg-kind-violet/25 text-kind-violet-ink',
}

const KIND_ICON: Record<ClipTrackKind, LucideIcon> = { video: Film, audio: AudioLines, title: Type }

type DragLayer = typeof import('./clip-timeline-drag')
let dragLayer: DragLayer | undefined
let dragLoad: Promise<DragLayer> | undefined

/** The drag layer, fetched the first time a timeline that changes its clips is drawn. */
function useDragLayer(wanted: boolean): DragLayer | undefined {
    const [loaded, setLoaded] = useState(dragLayer)
    useEffect(() => {
        if (!wanted || loaded !== undefined) return
        let live = true
        dragLoad ??= import('./clip-timeline-drag').then(
            (module) => (dragLayer = module),
            (error: unknown) => {
                dragLoad = undefined
                throw error
            },
        )
        dragLoad.then(
            (module) => {
                if (live) setLoaded(module)
            },
            () => undefined,
        )
        return () => {
            live = false
        }
    }, [wanted, loaded])
    return wanted ? (loaded ?? dragLayer) : undefined
}

/** Where a drag would put a clip. */
interface Proposal {
    id: string
    grip: ClipGrip
    start: number
    duration: number
    inPoint: number
    track: string
    /** Whether it lands there; false when it would cover another clip. */
    fits: boolean
    /** The time an edge snapped to, drawn as a line. */
    snapped?: number
}

interface ProposalStore {
    get: () => Proposal | null
    set: (value: Proposal | null) => void
    subscribe: (listener: () => void) => () => void
}

function proposalStore(): ProposalStore {
    let value: Proposal | null = null
    const listeners = new Set<() => void>()
    return {
        get: () => value,
        set: (next) => {
            value = next
            for (const listener of listeners) listener()
        },
        subscribe: (listener) => {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
    }
}

/** A dragged thing's `value.duration`, when it is a length in seconds. */
function durationOf(drag: DragData): number | undefined {
    const value = drag.value as { duration?: unknown } | null | undefined
    return typeof value?.duration === 'number' && value.duration > 0 ? value.duration : undefined
}

/** Where a thing from outside would land. */
interface Landing {
    track: string
    start: number
    /** Its length, when known; a mark at `start` without it. */
    duration?: number
    fits: boolean
    snapped?: number
}

/**
 * The multi-track timeline of a video editor. Each track is a row with a header at the start. The header
 * shows the kind and the name of the track. With `onTrackChange`, it also has toggles to mute, hide and lock
 * the track. It stays in place while the lanes scroll sideways under a ruler of timecode that fits the zoom.
 *
 * Clips are blocks in their color with their label. An audio clip draws its waveform, a title is dashed, and
 * the chosen clips have an outline. A press or a drag on the ruler moves the playhead, a line across every
 * track.
 *
 * With `onClipsChange`, the user drags a clip along its track or onto another of the same kind. A drag of
 * either end trims the clip, but never past its source. A card at the pointer gives the new start or length.
 * The edges snap to the playhead, to other clips' edges and to 0 (`snap`).
 *
 * A clip never lands on another clip. It goes to the nearest free place beside that clip, or back to its old
 * place when none is near. The clips of a locked track do not move. The command key with the wheel, or a
 * pinch, zooms around the pointer.
 *
 * From the keyboard, each clip is a separate tab stop, and these keys work:
 *
 * - Enter chooses the clip.
 * - Left and Right move the playhead by a frame, or by a second with Shift. Home and End move it to either
 *   end.
 * - Alt with Left and Right moves the chosen clips by a frame.
 * - I and O trim the start and end of the chosen clips to the playhead.
 * - S splits the chosen clips at the playhead.
 * - Delete deletes them, and with Shift also closes the gap.
 *
 * A screen reader gets an announcement of each change.
 */
export function ClipTimeline({
    tracks,
    clips,
    duration,
    playhead,
    onPlayheadChange,
    selected = [],
    onSelectedChange,
    onClipsChange,
    onSplit,
    onDelete,
    onDrop,
    accepts,
    dropDuration = durationOf,
    onTrackChange,
    zoom,
    onZoomChange,
    onFitChange,
    fps = 30,
    snap = true,
    words: given,
    className,
}: ClipTimelineProps) {
    const ownWords = useWords(CLIP_TIMELINE_PART)
    const words = useMemo(() => ({ ...ownWords, ...given }), [ownWords, given])
    const frame = 1 / Math.max(Math.round(fps), 1)
    const toFrame = (time: number) => Math.round(time / frame) * frame

    const [scroller, setScroller] = useState<HTMLDivElement | null>(null)
    const content = useRef<HTMLDivElement>(null)
    const root = useRef<HTMLDivElement>(null)
    const side = useRef<HTMLDivElement>(null)
    const ruler = useRef<HTMLDivElement>(null)
    /** The lanes' width in sight: the scroller's, less the header column held at its start. */
    const [viewport, setViewport] = useState(0)
    useLayoutEffect(() => {
        if (scroller === null) return
        const measure = () => setViewport(Math.max(scroller.clientWidth - (side.current?.offsetWidth ?? 0), 0))
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(scroller)
        if (side.current !== null) observer.observe(side.current)
        return () => observer.disconnect()
    }, [scroller])

    const total = Math.max(duration, ...clips.map(end), 0)
    const room = viewport || 640
    const fit = clipFitZoom(room, total)
    const [own, setOwn] = useState<number | null>(null)
    useEffect(() => {
        if (viewport > 0) onFitChange?.(fit)
    }, [fit, viewport, onFitChange])
    const pps = zoom ?? own ?? fit
    const width = Math.max(total * pps, room)
    const reach = width / pps

    const trackOf = (id: string) => tracks.find((track) => track.id === id)
    const clipOf = (id: string) => clips.find((clip) => clip.id === id)
    const locked = (clip: TimelineClip) => trackOf(clip.track)?.locked === true
    const chosen = clips.filter((clip) => selected.includes(clip.id))

    const [said, setSaid] = useState('')
    const layer = useDragLayer(onClipsChange !== undefined || onDrop !== undefined)
    const scope = useId()
    const [landing, setLanding] = useState<Landing | null>(null)
    const [proposal, setProposalState] = useState<Proposal | null>(null)
    const carried = useMemo(() => proposalStore(), [])
    const setProposal = (value: Proposal | null) => {
        setProposalState(value)
        carried.set(value)
    }
    /** How far from the grabbed edge the pointer was pressed, in seconds. */
    const grab = useRef<number | null>(null)

    /** The time under a point on the page, in seconds. */
    const timeAt = (x: number) => {
        const box = content.current?.getBoundingClientRect()
        return box === undefined ? 0 : (x - box.left) / pps
    }

    // A zoom held around the pointer: the time under it stays under it once the new zoom is drawn.
    const anchor = useRef<{ time: number; x: number } | null>(null)
    useLayoutEffect(() => {
        const held = anchor.current
        if (held === null || scroller === null) return
        anchor.current = null
        scroller.scrollLeft = held.time * pps - held.x
    }, [pps, scroller])
    const zoomRef = useRef({ pps, fit, onZoomChange, controlled: zoom !== undefined, timeAt })
    zoomRef.current = { pps, fit, onZoomChange, controlled: zoom !== undefined, timeAt }
    useEffect(() => {
        if (scroller === null) return
        const wheel = (event: WheelEvent) => {
            if (!event.ctrlKey && !event.metaKey) return
            event.preventDefault()
            const now = zoomRef.current
            const rate = Math.abs(event.deltaY) < 50 ? 0.01 : 0.002
            const next = Math.min(
                Math.max(now.pps * Math.exp(-event.deltaY * rate), now.fit / 2, CLIP_TIMELINE_ZOOM.min),
                CLIP_TIMELINE_ZOOM.max,
            )
            if (Math.abs(next - now.pps) < NEAR) return
            const time = now.timeAt(event.clientX)
            anchor.current = { time, x: time * now.pps - scroller.scrollLeft }
            now.onZoomChange?.(next)
            if (now.onZoomChange === undefined && !now.controlled) setOwn(next)
        }
        scroller.addEventListener('wheel', wheel, { passive: false })
        return () => scroller.removeEventListener('wheel', wheel)
    }, [scroller])

    // The playhead is in sight when the timeline is first drawn, and stays in sight as a key moves it.
    const follow = useRef(true)
    useLayoutEffect(() => {
        if (!follow.current || scroller === null) return
        follow.current = false
        const x = playhead * pps
        if (x < scroller.scrollLeft) scroller.scrollLeft = x - room / 4
        else if (x > scroller.scrollLeft + room) scroller.scrollLeft = x - (room * 3) / 4
    }, [playhead, pps, scroller, room])

    const seek = (time: number, byKey = false) => {
        const at = Math.min(Math.max(toFrame(time), 0), toFrame(reach))
        if (byKey) {
            follow.current = true
            setSaid(words.at(formatTimecode(at, fps)))
        }
        onPlayheadChange(at)
    }

    /** The times an edge snaps to: 0, the playhead and every other clip's edges. */
    const targetsFor = (id: string) =>
        snap ? [0, playhead, ...clips.filter((clip) => clip.id !== id).flatMap((clip) => [clip.start, end(clip)])] : []

    /** The track whose lane holds a point on the page, its lanes' visible part only: past the headers and under the ruler. */
    const laneUnder = (point: { x: number; y: number }): TimelineTrack | undefined => {
        if (scroller === null) return undefined
        const shown = scroller.getBoundingClientRect()
        const left = side.current?.getBoundingClientRect().right ?? shown.left
        const top = ruler.current?.getBoundingClientRect().bottom ?? shown.top
        if (point.x < left || point.x > shown.left + scroller.clientWidth) return undefined
        if (point.y < top || point.y > shown.top + scroller.clientHeight) return undefined
        const lanes = root.current?.querySelectorAll<HTMLElement>('[data-track-lane]') ?? []
        for (const lane of lanes) {
            const box = lane.getBoundingClientRect()
            if (point.y >= box.top && point.y < box.bottom) return trackOf(lane.dataset.trackLane ?? '')
        }
        return undefined
    }

    /** The track under a point, if it takes a clip of `kind`. */
    const laneAt = (point: { x: number; y: number }, kind: ClipTrackKind): TimelineTrack | undefined => {
        const track = laneUnder(point)
        return track !== undefined && track.kind === kind && track.locked !== true ? track : undefined
    }

    /** A span asked to start at `asked`, snapped by whichever end comes nearer a target, else to a frame. */
    const snapSpan = (asked: number, length: number, targets: readonly number[]): { start: number; snapped?: number } => {
        const near = SNAP_REACH / pps
        const byStart = nearest(asked, targets, near)
        const byEnd = length > 0 ? nearest(asked + length, targets, near) : undefined
        if (byStart !== undefined && (byEnd === undefined || Math.abs(byStart - asked) <= Math.abs(byEnd - asked - length)))
            return { start: byStart, snapped: byStart }
        if (byEnd !== undefined) return { start: byEnd - length, snapped: byEnd }
        return { start: toFrame(asked) }
    }

    /** Whether a track takes a thing dragged from outside. */
    const trackTakes = (track: TimelineTrack, drag: DragData) => track.locked !== true && (accepts?.(drag, track) ?? true)

    /** Where a thing from outside would land, or null over no track that takes it. */
    const landingFor = (from: ClipArrival): Landing | null => {
        const track = from.point === null ? (from.over === null ? undefined : trackOf(from.over)) : laneUnder(from.point)
        if (track === undefined || !trackTakes(track, from.data)) return null
        const length = dropDuration(from.data)
        const asked = from.point === null ? playhead : timeAt(from.point.x)
        const { start, snapped } = snapSpan(asked, length ?? 0, targetsFor(''))
        const at = Math.max(start, 0)
        if (length === undefined) return { track: track.id, start: at, fits: true, snapped }
        const placed = placeClip(
            at,
            length,
            clips.filter((clip) => clip.track === track.id),
        )
        return {
            track: track.id,
            start: placed ?? at,
            duration: length,
            fits: placed !== null,
            snapped: placed !== null && Math.abs(placed - start) < NEAR ? snapped : undefined,
        }
    }

    /** Where the drag in `carry` would put its clip. */
    const propose = (carry: ClipCarry): Proposal | null => {
        const clip = clipOf(carry.id)
        const home = clip === undefined ? undefined : trackOf(clip.track)
        if (clip === undefined || home === undefined || carry.point === null) return null
        const inPoint = clip.inPoint ?? 0
        const edge = carry.grip === 'end' ? end(clip) : clip.start
        if (grab.current === null) grab.current = carry.start === null ? 0 : timeAt(carry.start.x) - edge
        const asked = timeAt(carry.point.x) - grab.current
        const targets = targetsFor(clip.id)
        const near = SNAP_REACH / pps
        const neighbors = (track: string) => clips.filter((other) => other.track === track && other.id !== clip.id)

        if (carry.grip === 'move') {
            const track = laneAt(carry.point, home.kind) ?? home
            const { start, snapped } = snapSpan(asked, clip.duration, targets)
            const placed = placeClip(Math.max(start, 0), clip.duration, neighbors(track.id))
            return {
                id: clip.id,
                grip: 'move',
                start: placed ?? Math.max(start, 0),
                duration: clip.duration,
                inPoint,
                track: track.id,
                fits: placed !== null,
                snapped: placed !== null && Math.abs(placed - start) < NEAR ? snapped : undefined,
            }
        }

        const others = neighbors(clip.track)
        const snapped = nearest(asked, targets, near)
        const at = snapped ?? toFrame(asked)
        if (carry.grip === 'start') {
            const before = Math.max(0, clip.start - inPoint, ...others.filter((other) => end(other) <= clip.start + NEAR).map(end))
            const start = Math.min(Math.max(at, before), end(clip) - frame)
            return {
                id: clip.id,
                grip: 'start',
                start,
                duration: end(clip) - start,
                inPoint: inPoint + start - clip.start,
                track: clip.track,
                fits: true,
                snapped: snapped !== undefined && Math.abs(start - snapped) < NEAR ? snapped : undefined,
            }
        }
        const after = Math.min(
            Number.POSITIVE_INFINITY,
            ...others.filter((other) => other.start >= end(clip) - NEAR).map((other) => other.start),
            clip.sourceDuration === undefined ? Number.POSITIVE_INFINITY : clip.start + clip.sourceDuration - inPoint,
        )
        const finish = Math.max(Math.min(at, after), clip.start + frame)
        return {
            id: clip.id,
            grip: 'end',
            start: clip.start,
            duration: finish - clip.start,
            inPoint,
            track: clip.track,
            fits: true,
            snapped: snapped !== undefined && Math.abs(finish - snapped) < NEAR ? snapped : undefined,
        }
    }

    /** The change a proposal makes to its clip, or undefined when it makes none. */
    const changeOf = (to: Proposal): ClipChange | undefined => {
        const clip = clipOf(to.id)
        if (clip === undefined || !to.fits) return undefined
        const change: ClipChange = { id: clip.id }
        if (Math.abs(to.start - clip.start) > NEAR) change.start = to.start
        if (Math.abs(to.duration - clip.duration) > NEAR) change.duration = to.duration
        if (Math.abs(to.inPoint - (clip.inPoint ?? 0)) > NEAR) change.inPoint = to.inPoint
        if (to.track !== clip.track) change.track = to.track
        return Object.keys(change).length === 1 ? undefined : change
    }

    const sayChange = (clip: TimelineClip, change: ClipChange) => {
        if (change.duration !== undefined) setSaid(words.trimmed(clip.label, formatTimecode(change.duration, fps)))
        else
            setSaid(
                words.moved(
                    clip.label,
                    formatTimecode(change.start ?? clip.start, fps),
                    change.track === undefined ? undefined : trackOf(change.track)?.name,
                ),
            )
    }

    const settle = () => {
        grab.current = null
        setProposal(null)
    }

    /** Moves the chosen clips a frame along their tracks, each only where it stays clear of the others. */
    const nudge = (by: number) => {
        if (onClipsChange === undefined) return
        const changes: ClipChange[] = []
        for (const clip of chosen) {
            const start = toFrame(clip.start + by)
            const others = clips.filter((other) => other.track === clip.track && other.id !== clip.id)
            if (locked(clip) || start < -NEAR || placeClip(start, clip.duration, others) !== start) {
                setSaid(words.blocked(clip.label))
                return
            }
            changes.push({ id: clip.id, start: Math.max(start, 0) })
        }
        if (changes.length === 0) return
        onClipsChange(changes)
        if (chosen.length === 1) sayChange(chosen[0], changes[0])
    }

    /**
     * Trims each chosen clip's start (I) or end (O) to the playhead, held within its source and its
     * neighbors as a drag is; a clip on a locked track, or one the playhead stands beyond, stays put.
     */
    const trimTo = (edge: 'start' | 'end') => {
        if (onClipsChange === undefined) return
        const at = toFrame(playhead)
        const changes: [TimelineClip, ClipChange][] = []
        for (const clip of chosen) {
            if (locked(clip)) continue
            const inPoint = clip.inPoint ?? 0
            const others = clips.filter((other) => other.track === clip.track && other.id !== clip.id)
            if (edge === 'start') {
                if (at >= end(clip) - NEAR) continue
                const before = Math.max(0, clip.start - inPoint, ...others.filter((other) => end(other) <= clip.start + NEAR).map(end))
                const start = Math.max(at, before)
                if (Math.abs(start - clip.start) <= NEAR) continue
                changes.push([clip, { id: clip.id, start, duration: end(clip) - start, inPoint: inPoint + start - clip.start }])
            } else {
                if (at <= clip.start + NEAR) continue
                const after = Math.min(
                    ...others.filter((other) => other.start >= end(clip) - NEAR).map((other) => other.start),
                    clip.sourceDuration === undefined ? Number.POSITIVE_INFINITY : clip.start + clip.sourceDuration - inPoint,
                )
                const finish = Math.min(at, after)
                if (Math.abs(finish - end(clip)) <= NEAR) continue
                changes.push([clip, { id: clip.id, duration: finish - clip.start }])
            }
        }
        if (changes.length === 0) return
        onClipsChange(changes.map(([, change]) => change))
        const [clip, change] = changes[changes.length - 1]
        sayChange(clip, change)
    }

    const split = () => {
        if (onSplit === undefined) return
        const at = toFrame(playhead)
        for (const clip of chosen) {
            if (locked(clip) || at <= clip.start + NEAR || at >= end(clip) - NEAR) continue
            onSplit(clip.id, at)
            setSaid(words.split(clip.label, formatTimecode(at, fps)))
        }
    }

    const remove = (ripple: boolean) => {
        if (onDelete === undefined) return
        const ids = chosen.filter((clip) => !locked(clip)).map((clip) => clip.id)
        if (ids.length === 0) return
        onDelete(ids, ripple)
        setSaid(words.deleted(ids.length, ripple))
    }

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.defaultPrevented) return
        const mod = event.metaKey || event.ctrlKey
        if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !mod) {
            const sign = event.key === 'ArrowLeft' ? -1 : 1
            event.preventDefault()
            if (event.altKey) nudge(sign * frame)
            else seek(playhead + sign * (event.shiftKey ? 1 : frame), true)
        } else if ((event.key === 'Home' || event.key === 'End') && !mod && !event.altKey) {
            event.preventDefault()
            seek(event.key === 'Home' ? 0 : total, true)
        } else if ((event.key === 's' || event.key === 'S') && !mod && !event.altKey && onSplit !== undefined) {
            event.preventDefault()
            split()
        } else if ((event.key === 'i' || event.key === 'I' || event.key === 'o' || event.key === 'O') && !mod && !event.altKey) {
            if (onClipsChange === undefined) return
            event.preventDefault()
            trimTo(event.key.toLowerCase() === 'i' ? 'start' : 'end')
        } else if ((event.key === 'Delete' || event.key === 'Backspace') && !mod && onDelete !== undefined && chosen.length > 0) {
            event.preventDefault()
            remove(event.shiftKey)
        }
    }

    const choose = (id: string, adding: boolean) => {
        if (onSelectedChange === undefined) return
        if (!adding) onSelectedChange([id])
        else onSelectedChange(selected.includes(id) ? selected.filter((each) => each !== id) : [...selected, id])
    }

    /** Follows a press on the ruler, the playhead going where the pointer is. */
    const scrub = (press: ReactPointerEvent<HTMLElement>) => {
        if (press.button !== 0) return
        press.preventDefault()
        const target = press.currentTarget
        target.setPointerCapture(press.pointerId)
        seek(timeAt(press.clientX))
        const move = (event: PointerEvent) => seek(timeAt(event.clientX))
        const up = () => {
            target.removeEventListener('pointermove', move)
            target.removeEventListener('pointerup', up)
            target.removeEventListener('pointercancel', up)
        }
        target.addEventListener('pointermove', move)
        target.addEventListener('pointerup', up)
        target.addEventListener('pointercancel', up)
    }

    const step = clipTickStep(pps, fps)
    const ticks = useMemo(() => {
        const list: number[] = []
        for (let index = 0; index * step <= reach + NEAR; index++) list.push(index * step)
        return list
    }, [step, reach])
    const minor = step / 5
    const minors = useMemo(() => {
        if (minor * pps < 8) return []
        const list: number[] = []
        for (let index = 1; index * minor <= reach + NEAR; index++) if (index % 5 !== 0) list.push(index * minor)
        return list
    }, [minor, pps, reach])

    const head = Math.min(Math.max(playhead, 0), reach) * pps
    const changing = onClipsChange !== undefined

    const body = (
        <div
            ref={root}
            role="group"
            aria-label={words.label}
            onKeyDown={onKeyDown}
            className={cn('flex min-h-0 min-w-0 flex-col overflow-hidden rounded-surface border border-border bg-card text-sm', className)}
        >
            <div ref={setScroller} data-timeline-scroller className="relative min-h-0 flex-1 overflow-auto overscroll-x-contain">
                <div className="flex min-h-full w-max min-w-full">
                    <div ref={side} className="sticky start-0 z-5 w-28 shrink-0 overflow-clip border-e border-border bg-card sm:w-44">
                        <div className="sticky top-0 z-1 flex h-8 items-center border-b border-border bg-card px-3 font-mono text-xs text-foreground tabular-nums">
                            {formatTimecode(playhead, fps)}
                        </div>
                        {tracks.map((track) => (
                            <TrackHeader key={track.id} track={track} words={words} onTrackChange={onTrackChange} />
                        ))}
                    </div>
                    <div ref={content} className="relative shrink-0" style={{ width: `${String(width)}px` }}>
                        <div
                            ref={ruler}
                            data-ruler
                            onPointerDown={scrub}
                            className="sticky top-0 z-4 h-8 cursor-col-resize touch-none overflow-hidden border-b border-border bg-card select-none"
                        >
                            <span
                                aria-hidden
                                className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-primary"
                                style={{ left: `${String(head)}px` }}
                            />
                            {minors.map((at) => (
                                <span
                                    key={at}
                                    aria-hidden
                                    className="absolute bottom-0 h-1.5 w-px bg-border"
                                    style={{ left: `${String(at * pps)}px` }}
                                />
                            ))}
                            {ticks.map((at) => (
                                <span
                                    key={at}
                                    aria-hidden
                                    className="absolute inset-y-0 border-s border-border-strong ps-1 pt-1 font-mono text-2xs whitespace-nowrap text-muted-foreground tabular-nums"
                                    style={{ left: `${String(at * pps)}px` }}
                                >
                                    {formatTimecode(at, fps)}
                                </span>
                            ))}
                            <span
                                role="slider"
                                tabIndex={0}
                                aria-label={words.playhead}
                                aria-valuemin={0}
                                aria-valuemax={total}
                                aria-valuenow={playhead}
                                aria-valuetext={formatTimecode(playhead, fps)}
                                data-playhead
                                className="absolute bottom-0 z-3 h-4 w-3 -translate-x-1/2 cursor-ew-resize rounded-b-mini bg-primary focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                                style={{ left: `${String(head)}px` }}
                            />
                        </div>
                        {tracks.map((track, index) => {
                            const lane = (ref?: (element: HTMLElement | null) => void) => (
                                <div
                                    key={track.id}
                                    ref={ref}
                                    data-track-lane={track.id}
                                    onClick={(event: ReactMouseEvent) => {
                                        if (event.target === event.currentTarget && selected.length > 0) onSelectedChange?.([])
                                    }}
                                    className={cn(
                                        'relative h-14',
                                        index < tracks.length - 1 && 'border-b border-border',
                                        track.locked === true && 'bg-muted/50',
                                    )}
                                >
                                    {clips
                                        .filter((clip) => clip.track === track.id)
                                        .map((clip) => (
                                            <ClipBlock
                                                key={clip.id}
                                                clip={clip}
                                                track={track}
                                                pps={pps}
                                                fps={fps}
                                                words={words}
                                                chosen={selected.includes(clip.id)}
                                                faded={proposal?.id === clip.id}
                                                layer={changing && track.locked !== true ? layer : undefined}
                                                store={carried}
                                                onSelect={choose}
                                            />
                                        ))}
                                    {proposal !== null && proposal.track === track.id && (
                                        <span
                                            aria-hidden
                                            data-landing
                                            className={cn(
                                                'pointer-events-none absolute inset-y-1 z-2 rounded-control border-2 border-dashed',
                                                proposal.fits ? 'border-primary' : 'border-destructive',
                                            )}
                                            style={{
                                                left: `${String(proposal.start * pps)}px`,
                                                width: `${String(proposal.duration * pps)}px`,
                                            }}
                                        />
                                    )}
                                    {landing !== null && landing.track === track.id && (
                                        <span
                                            aria-hidden
                                            data-landing
                                            className={cn(
                                                'pointer-events-none absolute inset-y-1 z-2 rounded-control border-2 border-dashed',
                                                landing.duration === undefined && '-translate-x-1/2',
                                                landing.fits ? 'border-primary bg-primary/10' : 'border-destructive',
                                            )}
                                            style={{
                                                left: `${String(landing.start * pps)}px`,
                                                width: landing.duration === undefined ? undefined : `${String(landing.duration * pps)}px`,
                                            }}
                                        />
                                    )}
                                </div>
                            )
                            if (layer === undefined || onDrop === undefined) return lane()
                            return (
                                <layer.ClipLane
                                    key={track.id}
                                    scope={scope}
                                    track={track.id}
                                    label={track.name}
                                    accepts={(drag) => trackTakes(track, drag)}
                                >
                                    {lane}
                                </layer.ClipLane>
                            )
                        })}
                        {(proposal?.snapped ?? landing?.snapped) !== undefined && (
                            <span
                                aria-hidden
                                className="pointer-events-none absolute top-8 bottom-0 z-2 w-px bg-ring"
                                style={{ left: `${String((proposal?.snapped ?? landing?.snapped ?? 0) * pps)}px` }}
                            />
                        )}
                        <span
                            aria-hidden
                            className="pointer-events-none absolute top-0 bottom-0 z-3 w-px -translate-x-1/2 bg-primary"
                            style={{ left: `${String(head)}px` }}
                        />
                    </div>
                </div>
            </div>
            <span aria-live="polite" className="sr-only">
                {said}
            </span>
        </div>
    )

    if (layer === undefined) return body
    return (
        <layer.ClipDragArea
            onMove={(carry) => setProposal(propose(carry))}
            onArrive={(from) => setLanding(from === null || onDrop === undefined ? null : landingFor(from))}
            onLand={(from) => {
                const to = onDrop === undefined ? null : landingFor(from)
                if (to === null) return
                if (!to.fits) {
                    setSaid(words.blocked(from.data.label))
                    return
                }
                onDrop?.({ data: from.data, track: to.track, at: to.start })
                setSaid(words.dropped(from.data.label, trackOf(to.track)?.name ?? to.track, formatTimecode(to.start, fps)))
            }}
            onEnd={(carry) => {
                const to = propose(carry)
                settle()
                const clip = clipOf(carry.id)
                if (to === null || clip === undefined || onClipsChange === undefined) return
                if (!to.fits) {
                    setSaid(words.blocked(clip.label))
                    return
                }
                const change = changeOf(to)
                if (change === undefined) return
                onClipsChange([change])
                sayChange(clip, change)
            }}
            onCancel={settle}
        >
            {body}
        </layer.ClipDragArea>
    )
}

interface TrackHeaderProps {
    track: TimelineTrack
    words: ClipTimelineWords
    onTrackChange?: ClipTimelineProps['onTrackChange']
}

/** A track's header: its kind and name, and its toggles. */
function TrackHeader({ track, words, onTrackChange }: TrackHeaderProps) {
    const Icon = KIND_ICON[track.kind]
    return (
        <div data-track-header={track.id} className="flex h-14 flex-col justify-center gap-0.5 border-b border-border px-3 last:border-b-0">
            <span className="flex min-w-0 items-center gap-1.5">
                <Icon aria-label={words.kinds[track.kind]} className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate text-xs font-medium">{track.name}</span>
            </span>
            {onTrackChange !== undefined && (
                <span className="-ms-1.5 flex items-center">
                    {track.kind === 'audio' ? (
                        <IconButton
                            size="xs"
                            label={words.mute}
                            pressed={track.muted === true}
                            onClick={() => onTrackChange(track.id, { muted: track.muted !== true })}
                        >
                            {track.muted === true ? <VolumeX /> : <Volume2 />}
                        </IconButton>
                    ) : (
                        <IconButton
                            size="xs"
                            label={words.hide}
                            pressed={track.hidden === true}
                            onClick={() => onTrackChange(track.id, { hidden: track.hidden !== true })}
                        >
                            {track.hidden === true ? <EyeOff /> : <Eye />}
                        </IconButton>
                    )}
                    <IconButton
                        size="xs"
                        label={words.lock}
                        pressed={track.locked === true}
                        onClick={() => onTrackChange(track.id, { locked: track.locked !== true })}
                    >
                        {track.locked === true ? <Lock /> : <LockOpen />}
                    </IconButton>
                </span>
            )}
        </div>
    )
}

interface ClipBlockProps {
    clip: TimelineClip
    track: TimelineTrack
    pps: number
    fps: number
    words: ClipTimelineWords
    chosen: boolean
    /** Drawn faint while a drag carries it elsewhere. */
    faded: boolean
    /** The drag layer, for a clip that moves and trims. */
    layer: DragLayer | undefined
    store: ProposalStore
    onSelect: (id: string, adding: boolean) => void
}

/** A clip as a block in its color, its ends grips to trim it by. */
function ClipBlock({ clip, track, pps, fps, words, chosen, faded, layer, store, onSelect }: ClipBlockProps) {
    const color = clip.color ?? DEFAULT_COLOR[track.kind]
    const label = words.clip(clip.label, formatTimecode(clip.start, fps), formatTimecode(end(clip), fps))
    const preview = (grip: ClipGrip) => () => <CarryCard store={store} words={words} fps={fps} clip={clip} grip={grip} />
    const draw = (ref?: (element: HTMLElement | null) => void, press?: object) => (
        <span
            ref={ref}
            {...press}
            role="button"
            tabIndex={0}
            aria-label={label}
            aria-pressed={chosen}
            data-clip={clip.id}
            onClick={(event) => onSelect(clip.id, event.shiftKey || event.metaKey || event.ctrlKey)}
            onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                onSelect(clip.id, event.shiftKey || event.metaKey || event.ctrlKey)
            }}
            className={cn(
                'absolute inset-y-1 z-1 touch-none overflow-hidden rounded-control border select-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                CLIP_LOOK[color],
                track.kind === 'title' && 'border-dashed',
                layer !== undefined ? 'cursor-grab' : 'cursor-default',
                chosen && 'z-2 ring-2 ring-primary',
                (faded || track.hidden === true || track.muted === true) && 'opacity-50',
            )}
            style={{ left: `${String(clip.start * pps)}px`, width: `${String(Math.max(clip.duration * pps, 2))}px` }}
        >
            {track.kind === 'audio' && clip.waveform !== undefined && clip.waveform.length > 1 && <ClipWave clip={clip} />}
            <span className="relative flex items-center gap-1 truncate px-2 pt-1 text-xs leading-4 font-medium">
                {track.kind === 'title' && <Type aria-hidden className="size-3 shrink-0" />}
                <span className="truncate">{clip.label}</span>
            </span>
            {layer !== undefined && (
                <>
                    <Grip layer={layer} clip={clip} grip="start" label={label} preview={preview('start')} />
                    <Grip layer={layer} clip={clip} grip="end" label={label} preview={preview('end')} />
                </>
            )}
        </span>
    )
    if (layer === undefined) return draw()
    return (
        <layer.ClipDrag id={clip.id} grip="move" label={clip.label} preview={preview('move')}>
            {({ ref, press }) => draw(ref, press)}
        </layer.ClipDrag>
    )
}

interface GripProps {
    layer: DragLayer
    clip: TimelineClip
    grip: 'start' | 'end'
    label: string
    preview: () => ReactNode
}

/** One end of a clip, dragged to trim it. */
function Grip({ layer, clip, grip, label, preview }: GripProps) {
    return (
        <layer.ClipDrag id={clip.id} grip={grip} label={label} preview={preview}>
            {({ ref, press }) => (
                <span
                    ref={ref}
                    {...press}
                    aria-hidden
                    data-trim={grip}
                    className={cn(
                        'absolute inset-y-0 z-1 w-2 cursor-ew-resize touch-none hover:bg-current/25',
                        grip === 'start' ? 'start-0' : 'end-0',
                    )}
                />
            )}
        </layer.ClipDrag>
    )
}

/** An audio clip's loudness for the part of its source it plays, mirrored about the middle. */
function ClipWave({ clip }: { clip: TimelineClip }) {
    const peaks = clip.waveform ?? []
    const inPoint = clip.inPoint ?? 0
    const source = clip.sourceDuration ?? inPoint + clip.duration
    const from = Math.floor((inPoint / source) * peaks.length)
    const to = Math.max(Math.ceil(((inPoint + clip.duration) / source) * peaks.length), from + 2)
    const shown = peaks.slice(from, Math.min(to, peaks.length))
    if (shown.length < 2) return null
    const last = shown.length - 1
    const half = (peak: number) => Math.min(Math.max(peak, 0), 1) * 0.5
    const top = shown.map((peak, index) => `${String(index)},${String(0.5 - half(peak))}`)
    const bottom = shown.map((peak, index) => `${String(index)},${String(0.5 + half(peak))}`).reverse()
    return (
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-5 bottom-1">
            <svg viewBox={`0 0 ${String(last)} 1`} preserveAspectRatio="none" className="size-full fill-current opacity-60">
                <polygon points={[...top, ...bottom].join(' ')} />
            </svg>
        </span>
    )
}

/** The new start or length, on the card at the pointer. */
function CarryCard({
    store,
    words,
    fps,
    clip,
    grip,
}: {
    store: ProposalStore
    words: ClipTimelineWords
    fps: number
    clip: TimelineClip
    grip: ClipGrip
}) {
    const carried = useSyncExternalStore(store.subscribe, store.get, store.get)
    // Until the pointer has moved, the clip as it is.
    const shown = carried?.id === clip.id ? carried : clip
    return (
        <span className="block px-2 py-1 font-mono text-xs whitespace-nowrap">
            {grip === 'move' ? words.start(formatTimecode(shown.start, fps)) : words.length(formatTimecode(shown.duration, fps))}
        </span>
    )
}
