import { CLIP_TIMELINE_WORDS, CLIP_TIMELINE_ZOOM, ClipTimeline, zoomStep, type TimelineClip } from '@winterop-com/sokkel-ui/ClipTimeline'
import { useIsMobile } from '@winterop-com/sokkel-ui/hooks/use-mobile'
import { useShortcuts } from '@winterop-com/sokkel-ui/hooks/use-shortcuts'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { DockLayout, useDockLayout, type DockLayoutInput } from '@winterop-com/sokkel-ui/DockLayout'
import { ShellTop, useRailMode } from '@winterop-com/sokkel-ui/Shell'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { DragDrop } from '@winterop-com/sokkel-ui/DragDrop'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import {
    Clapperboard,
    Copy,
    Download,
    ChartGantt,
    ListX,
    Maximize2,
    PencilLine,
    Redo2,
    Scissors,
    Settings2,
    SlidersHorizontal,
    Trash2,
    Type,
    Undo2,
    ZoomIn,
    ZoomOut,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { saveEdit } from '../actions'
import { peaksOf, sourceOf, type Source } from '../media'
import {
    addSource,
    addTitle,
    applyChanges,
    deleteClips,
    dropSource,
    end,
    FPS,
    firstTrack,
    lengthOf,
    patchClip,
    splitAll,
    splitClip,
    nameOf,
    type Clip,
    type Edit,
    type Prefs,
    type Project,
    type Track,
} from '../model'
import { setSoundLevel } from '../sound'
import { useEditHistory } from '../history'
import { Bin, type MediaDragValue } from './Bin'
import { ClipActions, ClipInspector } from './ClipInspector'
import { ExportDialog } from './ExportDialog'
import { Preview } from './Preview'
import { usePlayback } from './use-playback'

/** A clip as the timeline draws it: its name, its source's color and length, and a sound's peaks. */
function timelineClip(clip: Clip): TimelineClip {
    const source = sourceOf(clip.source)
    return {
        id: clip.id,
        track: clip.track,
        start: clip.start,
        duration: clip.duration,
        inPoint: clip.inPoint,
        sourceDuration: source?.duration,
        label: nameOf(clip),
        color: source?.color,
        waveform: source?.kind === 'audio' ? peaksOf(source) : undefined,
    }
}

const CUT_PANELS = ['media', 'inspector', 'timeline']

/** The editor's panes: the media on the left, the inspector on the right and the timeline across the bottom, under all three. */
const CUT_LAYOUT: DockLayoutInput = {
    left: { panels: ['media'], size: 320 },
    right: { panels: ['inspector'], size: 320 },
    bottom: { panels: ['timeline'], size: 360 },
}

/** How long the edit waits after the last change before it is saved, in milliseconds. */
const SAVE_AFTER = 600

/** Keeps the edit on the backend a moment after it last changed, and once more as the editor closes. */
function useAutosave(id: string, edit: Edit, initial: Edit) {
    const saved = useRef(initial)
    const latest = useRef(edit)
    latest.current = edit
    useEffect(() => {
        if (edit === saved.current) return
        const timer = window.setTimeout(() => {
            saved.current = edit
            saveEdit(id, edit).catch((error: unknown) => {
                toast.add({
                    type: 'error',
                    title: 'Could not save the edit',
                    description: error instanceof Error ? error.message : String(error),
                })
            })
        }, SAVE_AFTER)
        return () => window.clearTimeout(timer)
    }, [id, edit])
    useEffect(
        () => () => {
            if (latest.current !== saved.current) void saveEdit(id, latest.current).catch(() => undefined)
        },
        [id],
    )
}

/**
 * The editor: the media bin, the preview with its transport and the inspector over the timeline.
 * Every change is a step of undo and is saved as it is made.
 */
export function EditorPage({
    project,
    prefs,
    onRename,
    onDuplicate,
    onDelete,
}: {
    project: Project
    prefs: Prefs
    onRename: () => void
    onDuplicate: () => void
    onDelete: () => void
}) {
    // On a phone the rail is the drawer behind the menu button, the way back to the projects.
    const phone = useIsMobile()
    useRailMode(phone ? undefined : 'none')
    const dock = useDockLayout({ id: 'cut-editor', panels: CUT_PANELS, defaultValue: CUT_LAYOUT })
    const [initial] = useState<Edit>(() => ({ tracks: project.tracks, clips: project.clips }))
    const history = useEditHistory(initial)
    const { edit, apply } = history
    useAutosave(project.id, edit, initial)
    const length = lengthOf(edit)
    const playback = usePlayback(edit, length, prefs.loop)
    const { playhead } = playback
    const [selected, setSelected] = useState<string[]>([])
    const [exporting, setExporting] = useState(false)
    const [level, setLevel] = useState(1)
    const [muted, setMuted] = useState(false)
    // Undefined fits the edit to the timeline's width, which `fit` follows for the zoom buttons.
    const [zoom, setZoom] = useState<number | undefined>(undefined)
    const [fit, setFit] = useState(40)

    useEffect(() => setSoundLevel(muted ? 0 : level), [level, muted])

    const pixels = zoom ?? fit

    // A clip deleted or undone away is no longer chosen.
    const present = selected.filter((id) => edit.clips.some((clip) => clip.id === id))
    if (present.length !== selected.length) setSelected(present)

    const place = (source: Source, at: 'playhead' | 'end') => {
        const track = firstTrack(edit, source.kind)
        const where =
            at === 'playhead' || track === undefined
                ? playhead
                : Math.max(0, ...edit.clips.filter((clip) => clip.track === track.id).map(end))
        const done = addSource(edit, source, where)
        if (done === undefined) {
            toast.add({ type: 'warning', title: `No unlocked ${source.kind === 'video' ? 'picture' : 'sound'} track to place it on` })
            return
        }
        apply(done.edit)
        setSelected([done.id])
    }

    const title = () => {
        const done = addTitle(edit, playhead, 'A new title', prefs.titleLength)
        if (done === undefined) {
            toast.add({ type: 'warning', title: 'No unlocked title track to place it on' })
            return
        }
        apply(done.edit)
        setSelected([done.id])
    }

    const split = () => {
        apply((current) => splitAll(current, playhead, selected))
    }
    const remove = (ripple: boolean) => {
        if (selected.length === 0) return
        apply((current) => deleteClips(current, selected, ripple))
        setSelected([])
    }
    const patch = (id: string, change: Partial<Omit<Clip, 'id'>>, field: string) =>
        apply((current) => patchClip(current, id, change), `${id}:${field}`)
    const setTrack = (id: string, change: Partial<Track>) =>
        apply((current) => ({ ...current, tracks: current.tracks.map((track) => (track.id === id ? { ...track, ...change } : track)) }))
    const zoomBy = (steps: number) => setZoom(zoomStep(pixels, steps))
    const timelineClips = useMemo(() => edit.clips.map((clip) => timelineClip(clip)), [edit.clips])

    const group = 'Editing'
    useShortcuts(
        [
            { id: 'play', key: ' ', label: 'Play or pause', group: 'Playback', run: playback.toggle },
            { id: 'forward', key: 'l', label: 'Play forward, faster on each press', group: 'Playback', run: playback.forward },
            { id: 'pause', key: 'k', label: 'Pause', group: 'Playback', run: playback.pause },
            { id: 'backward', key: 'j', label: 'Play backward, faster on each press', group: 'Playback', run: playback.backward },
            { id: 'frame-back', key: 'ArrowLeft', label: 'A frame back', group: 'Playback', repeat: true, run: () => playback.step(-1) },
            { id: 'frame-on', key: 'ArrowRight', label: 'A frame on', group: 'Playback', repeat: true, run: () => playback.step(1) },
            {
                id: 'second-back',
                key: 'ArrowLeft',
                shift: true,
                label: 'A second back',
                group: 'Playback',
                repeat: true,
                run: () => playback.step(-30),
            },
            {
                id: 'second-on',
                key: 'ArrowRight',
                shift: true,
                label: 'A second on',
                group: 'Playback',
                repeat: true,
                run: () => playback.step(30),
            },
            { id: 'start', key: 'Home', label: 'To the start', group: 'Playback', run: () => playback.seek(0) },
            { id: 'end', key: 'End', label: 'To the end', group: 'Playback', run: () => playback.seek(length) },
            { id: 'undo', key: 'z', mod: true, label: 'Undo', group, run: history.undo, disabled: !history.canUndo },
            { id: 'redo', key: 'z', mod: true, shift: true, label: 'Redo', group, run: history.redo, disabled: !history.canRedo },
            { id: 'split', key: 's', label: 'Split at the playhead', group, run: split },
            { id: 'delete', key: 'Delete', label: 'Delete', group, run: () => remove(prefs.rippleByDefault) },
            { id: 'backspace', key: 'Backspace', group, run: () => remove(prefs.rippleByDefault) },
            { id: 'ripple', key: 'Delete', shift: true, label: 'Ripple delete', group, run: () => remove(true) },
            { id: 'title', key: 't', label: 'Add a title at the playhead', group, run: title },
            { id: 'zoom-in', key: '=', label: 'Zoom in', group: 'Timeline', run: () => zoomBy(1) },
            { id: 'zoom-out', key: '-', label: 'Zoom out', group: 'Timeline', run: () => zoomBy(-1) },
            { id: 'zoom-fit', key: '0', label: 'Fit the edit', group: 'Timeline', run: () => setZoom(undefined) },
            { id: 'none', key: 'Escape', label: 'Choose no clip', group, run: () => setSelected([]) },
        ],
        [playback, history, length, selected, playhead, prefs, pixels, edit],
    )

    const chosenUnder = edit.clips.some(
        (clip) => (selected.length === 0 || selected.includes(clip.id)) && clip.start < playhead && playhead < end(clip),
    )
    const timelineActions = (
        <>
            <IconButton label="Split at the playhead" size="xs" disabled={!chosenUnder} onClick={split}>
                <Scissors aria-hidden />
            </IconButton>
            <IconButton label="Delete" size="xs" disabled={selected.length === 0} onClick={() => remove(prefs.rippleByDefault)}>
                <Trash2 aria-hidden />
            </IconButton>
            <IconButton label="Ripple delete" size="xs" disabled={selected.length === 0} onClick={() => remove(true)}>
                <ListX aria-hidden />
            </IconButton>
            <IconButton
                label={CLIP_TIMELINE_WORDS.zoomOut}
                size="xs"
                disabled={pixels <= CLIP_TIMELINE_ZOOM.min}
                onClick={() => zoomBy(-1)}
            >
                <ZoomOut aria-hidden />
            </IconButton>
            <IconButton label={CLIP_TIMELINE_WORDS.zoomIn} size="xs" disabled={pixels >= CLIP_TIMELINE_ZOOM.max} onClick={() => zoomBy(1)}>
                <ZoomIn aria-hidden />
            </IconButton>
            <IconButton label={CLIP_TIMELINE_WORDS.zoomFit} size="xs" disabled={zoom === undefined} onClick={() => setZoom(undefined)}>
                <Maximize2 aria-hidden />
            </IconButton>
        </>
    )
    const timeline = (
        <div className="flex min-h-0 flex-1 flex-col p-2">
            <ClipTimeline
                className="min-h-0 flex-1"
                tracks={edit.tracks}
                clips={timelineClips}
                duration={Math.max(length + 5, 30)}
                playhead={playhead}
                onPlayheadChange={playback.seek}
                selected={selected}
                onSelectedChange={setSelected}
                onClipsChange={(changes) => apply((current) => applyChanges(current, changes))}
                onSplit={(id, at) => apply((current) => splitClip(current, id, at)?.edit, `split:${String(at)}`)}
                onDelete={(ids, ripple) => {
                    apply((current) => deleteClips(current, ids, ripple || prefs.rippleByDefault))
                    setSelected([])
                }}
                onTrackChange={setTrack}
                zoom={zoom}
                onZoomChange={setZoom}
                onFitChange={setFit}
                accepts={(drag, track) => drag.kind === 'media' && (drag.value as MediaDragValue).kind === track.kind}
                onDrop={({ data, track, at }) => {
                    const source = sourceOf((data.value as MediaDragValue).source)
                    const done = source === undefined ? undefined : dropSource(edit, source, track, at)
                    if (done === undefined) return
                    apply(done.edit)
                    setSelected([done.id])
                }}
                fps={FPS}
                snap={prefs.snap}
            />
        </div>
    )

    return (
        <>
            <ShellTop>
                <TopBar
                    sidebar={dock.toggle('left')}
                    trail={[{ label: 'Tidevann', href: '#/' }, { label: 'Projects', href: '#/projects' }, { label: project.name }]}
                    actions={
                        <IconButton label="Settings" variant="ghost" size="sm" onClick={() => navigate('/settings')}>
                            <Settings2 aria-hidden />
                        </IconButton>
                    }
                />
            </ShellTop>
            <PageHeader
                title={project.name}
                items={[
                    {
                        id: 'undo',
                        label: 'Undo',
                        icon: <Undo2 aria-hidden />,
                        onSelect: history.undo,
                        reason: history.canUndo ? undefined : 'Nothing to undo.',
                    },
                    {
                        id: 'redo',
                        label: 'Redo',
                        icon: <Redo2 aria-hidden />,
                        onSelect: history.redo,
                        reason: history.canRedo ? undefined : 'Nothing to redo.',
                    },
                    { id: 'rename', label: 'Rename', icon: <PencilLine aria-hidden />, onSelect: onRename },
                    { id: 'duplicate', label: 'Duplicate', icon: <Copy aria-hidden />, onSelect: onDuplicate },
                    { id: 'delete', label: 'Delete', icon: <Trash2 aria-hidden />, onSelect: onDelete, destructive: true },
                ]}
                primary={{
                    id: 'export',
                    label: 'Export',
                    icon: <Download aria-hidden />,
                    onSelect: () => setExporting(true),
                    reason: length === 0 ? 'The edit has nothing in it to export.' : undefined,
                }}
            />
            <DragDrop>
                <DockLayout
                    className="min-h-0 flex-1"
                    bottomSpan="full"
                    panels={[
                        {
                            id: 'media',
                            title: 'Media',
                            icon: Clapperboard,
                            content: <Bin onAdd={(source) => place(source, 'playhead')} onAppend={(source) => place(source, 'end')} />,
                            actions: (
                                <IconButton label="Add a title at the playhead" size="xs" onClick={title}>
                                    <Type aria-hidden />
                                </IconButton>
                            ),
                        },
                        {
                            id: 'inspector',
                            title: 'Inspector',
                            icon: SlidersHorizontal,
                            content: <ClipInspector edit={edit} selected={selected} onPatch={patch} />,
                            actions: <ClipActions edit={edit} selected={selected} playhead={playhead} onSplit={split} onDelete={remove} />,
                        },
                        { id: 'timeline', title: 'Timeline', icon: ChartGantt, content: timeline, actions: timelineActions },
                    ]}
                    value={dock.value}
                    onValueChange={dock.onValueChange}
                    toggleOutside={['left']}
                >
                    <Preview
                        edit={edit}
                        length={length}
                        playback={playback}
                        light={prefs.lightPreview}
                        level={level}
                        muted={muted}
                        onLevelChange={setLevel}
                        onMutedChange={setMuted}
                    />
                </DockLayout>
            </DragDrop>
            {exporting && <ExportDialog name={project.name} edit={edit} size={prefs.exportSize} onClose={() => setExporting(false)} />}
        </>
    )
}
