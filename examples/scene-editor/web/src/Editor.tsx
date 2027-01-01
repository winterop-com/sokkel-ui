import type { SceneCanvasHandle, SceneTransform } from '@winterop-com/sokkel-ui-scene/SceneCanvas'
import type { SceneTool } from '@winterop-com/sokkel-ui-scene/TransformTools'
import type { PaletteGroup } from '@winterop-com/sokkel-ui/CommandPalette'
import { DockLayout, useDockLayout, type DockLayoutInput, type DockPanel } from '@winterop-com/sokkel-ui/DockLayout'
import { DocumentTabs, type DocumentTab } from '@winterop-com/sokkel-ui/DocumentTabs'
import { useShortcuts } from '@winterop-com/sokkel-ui/hooks/use-shortcuts'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { shortcutLabel } from '@winterop-com/sokkel-ui/lib/keys'
import { Fill, Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import type { LogLine } from '@winterop-com/sokkel-ui/LogView'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { Shell } from '@winterop-com/sokkel-ui/Shell'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import {
    Boxes,
    FileCode,
    FolderOpen,
    ListTree,
    MessageSquare,
    Pause,
    Play,
    Plus,
    Redo2,
    ScrollText,
    Settings2,
    SquareStack,
    Square,
    StepForward,
    Undo2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { savingNote, useSaving } from 'tidevann-shared/backend'
import type { Frame } from 'tidevann-shared/frame'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { answerAll } from './assistant'
import { prefs as prefsStore, scenes, scripts as scriptStore } from './collections'
import { line, stamp } from './console'
import { patchThing, useSceneHistory } from './history'
import {
    copyOf,
    newId,
    PREFABS,
    roundVector,
    sceneObjects,
    thingOf,
    type PrefabId,
    type Prefs,
    type Scene,
    type Script,
    type Thing,
} from './model'
import { Assets } from './panels/Assets'
import { Chat, type Turn } from './panels/Chat'
import { Console } from './panels/Console'
import { Hierarchy } from './panels/Hierarchy'
import { InspectorPanel } from './panels/Inspector'
import { ScriptEditor } from './panels/ScriptEditor'
import { Viewport } from './panels/Viewport'
import { usePlayer } from './play'

/** How long the scene waits after the last change before it is saved, in milliseconds. */
const SAVE_AFTER = 600

const PANELS = ['hierarchy', 'chat', 'inspector', 'project', 'console']

const LAYOUT: DockLayoutInput = {
    left: { panels: ['hierarchy', 'chat'], active: 'hierarchy' },
    right: { panels: ['inspector'], size: 340 },
    bottom: { panels: ['project', 'console'], active: 'console' },
}

const NEW_SCRIPT = `-- Runs on every object that has this script while the scene plays.
local speed = 30 -- degrees a second

function update(dt)
  self.rotation.y = self.rotation.y + speed * dt
end
`

/** Keeps the scene on the backend a moment after it last changed. */
function useAutosave(scene: Scene, things: Thing[]) {
    const saved = useRef(scene.things)
    useEffect(() => {
        if (things === saved.current) return
        const timer = window.setTimeout(() => {
            saved.current = things
            scenes.update(scene.id, { things }).catch((error: unknown) =>
                toast.add({
                    type: 'error',
                    title: 'Could not save the scene',
                    description: error instanceof Error ? error.message : String(error),
                }),
            )
        }, SAVE_AFTER)
        return () => window.clearTimeout(timer)
    }, [scene.id, things])
}

/** The scene editor: the viewport and open scripts in the middle, the panels docked around them. */
export function Editor({ scene, scripts, prefs, frame }: { scene: Scene; scripts: Script[]; prefs: Prefs; frame: Frame }) {
    // A script's source changed by a step, its undo or its redo is saved where the scripts are kept.
    const history = useSceneHistory(scene.things, (changed) => {
        for (const [id, source] of changed) void scriptStore.update(id, { source })
    })
    const { things, apply, applySource, undo, redo } = history
    useAutosave(scene, things)
    const saving = savingNote(useSaving())

    const canvas = useRef<SceneCanvasHandle>(null)
    const [selected, setSelected] = useState<string | null>('lighthouse')
    const [tool, setTool] = useState<SceneTool>('move')
    const [snap, setSnap] = useState(false)
    const [open, setOpen] = useState<string[]>([])
    const [active, setActive] = useState<string | null>('scene')
    const [sceneOpen, setSceneOpen] = useState(true)
    const [lines, setLines] = useState<LogLine[]>(() => [
        line('info', 'scene', `Loaded ${scene.name} with ${String(scene.things.length)} objects`),
    ])
    const [turns, setTurns] = useState<Turn[]>([])

    const log = useCallback((more: LogLine[]) => setLines((before) => [...before, ...more].slice(-2000)), [])
    const player = usePlayer({ things, scripts, timeScale: prefs.timeScale, log })
    const playing = player.state !== 'stopped'
    const shown = player.posed ?? things
    const objects = useMemo(() => sceneObjects(shown), [shown])
    const selectedThing = shown.find((thing) => thing.id === selected)
    const byId = useMemo(() => new Map(scripts.map((script) => [script.id, script])), [scripts])

    // A selection whose object went (deleted, undone) is dropped.
    useEffect(() => {
        if (selected !== null && !things.some((thing) => thing.id === selected)) setSelected(null)
    }, [things, selected])

    const patch = (id: string, change: Partial<Thing>, merge?: string) => {
        if (playing) return
        apply((now) => patchThing(now, id, change), merge)
    }
    const add = (prefab: PrefabId) => {
        if (playing) return
        const made = thingOf(prefab, things)
        apply([...things, made])
        setSelected(made.id)
        openScene()
        log([line('info', 'editor', `Added ${made.name}`)])
    }
    const duplicate = (id: string) => {
        const thing = things.find((one) => one.id === id)
        if (thing === undefined || playing) return
        const copy = copyOf(thing, things)
        apply([...things, copy])
        setSelected(copy.id)
    }
    const remove = (id: string) => {
        const thing = things.find((one) => one.id === id)
        if (thing === undefined || playing) return
        apply(things.filter((one) => one.id !== id))
        toast.add({ title: `Deleted ${thing.name}`, description: 'Undo brings it back.' })
    }
    const frameOn = (id: string) => {
        setSelected(id)
        window.requestAnimationFrame(() => canvas.current?.frame())
    }
    const openScene = () => {
        setSceneOpen(true)
        setActive('scene')
    }
    // Play and step show the scene, so what they move is seen.
    const play = () => {
        openScene()
        player.play()
    }
    const step = () => {
        openScene()
        player.step()
    }
    const openScript = (id: string) => {
        setOpen((now) => (now.includes(id) ? now : [...now, id]))
        setActive(id)
    }
    const newScript = () => {
        const taken = new Set(scripts.map((script) => script.name))
        let n = 1
        while (taken.has(`script_${String(n)}.lua`)) n += 1
        const name = `script_${String(n)}.lua`
        void scriptStore.create({ name, source: NEW_SCRIPT }, name).then(() => openScript(name))
    }
    // Typing in a script is one step of undo until it pauses, as a field typed into is.
    const saveScript = (id: string, source: string, merge?: string) => {
        const script = byId.get(id)
        if (script !== undefined) applySource(id, script.source, source, merge)
    }
    const transform = (id: string, next: SceneTransform) =>
        patch(
            id,
            { position: roundVector(next.position), rotation: roundVector(next.rotation), scale: roundVector(next.scale) },
            // A drag's frames and its end are one step of undo.
            `drag:${id}`,
        )

    const ask = (text: string, withContext: boolean) => {
        const about = withContext ? things.find((thing) => thing.id === selected) : undefined
        const reply = playing
            ? { text: 'The scene is playing. Stop it first, so the change stays.' }
            : answerAll(text, about, things, scripts)
        if (reply.things !== undefined) apply(reply.things)
        if (reply.script !== undefined) saveScript(reply.script.id, reply.script.source)
        if (reply.select !== undefined) setSelected(reply.select)
        setTurns((now) => [
            ...now,
            { id: newId('ask'), who: 'person', text },
            { id: newId('reply'), who: 'assistant', text: reply.text, time: stamp().slice(0, 5) },
        ])
    }

    useShortcuts(
        [
            { id: 'undo', key: 'z', mod: true, label: 'Undo', group: 'Edit', run: undo },
            { id: 'redo', key: 'z', mod: true, shift: true, label: 'Redo', group: 'Edit', run: redo },
            {
                id: 'duplicate',
                key: 'd',
                mod: true,
                label: 'Duplicate the selection',
                group: 'Edit',
                run: () => selected !== null && duplicate(selected),
            },
            { id: 'delete', key: 'Delete', label: 'Delete the selection', group: 'Edit', run: () => selected !== null && remove(selected) },
            {
                id: 'play',
                key: 'p',
                mod: true,
                label: 'Play or pause',
                group: 'Play',
                run: () => (player.state === 'playing' ? player.pause() : play()),
            },
            { id: 'stop', key: 'p', mod: true, shift: true, label: 'Stop', group: 'Play', run: player.stop },
        ],
        [undo, redo, selected, things, playing, player],
    )

    const documents: DocumentTab[] = [
        ...(sceneOpen ? [{ id: 'scene', label: scene.name, icon: Boxes }] : []),
        ...open.flatMap((id) => {
            const script = byId.get(id)
            return script === undefined ? [] : [{ id, label: script.name, icon: FileCode }]
        }),
    ]
    const shownScript = active === null || active === 'scene' ? undefined : byId.get(active)
    const close = (id: string) => {
        const rest = documents.filter((tab) => tab.id !== id)
        if (id === 'scene') {
            player.stop()
            setSceneOpen(false)
        } else setOpen((now) => now.filter((one) => one !== id))
        if (active === id) setActive(rest.at(-1)?.id ?? null)
    }

    const panels: DockPanel[] = [
        {
            id: 'hierarchy',
            title: 'Hierarchy',
            icon: ListTree,
            content: (
                <Hierarchy
                    sceneName={scene.name}
                    things={things}
                    selected={selected}
                    onSelect={setSelected}
                    onRename={(id, name) => patch(id, { name })}
                    onRenameScene={(name) => void scenes.update(scene.id, { name })}
                    onPatch={(id, change) => patch(id, change)}
                    onShowAll={(visible) => !playing && apply(things.map((thing) => ({ ...thing, visible })))}
                    onDuplicate={duplicate}
                    onDelete={remove}
                    onFrame={frameOn}
                />
            ),
        },
        {
            id: 'chat',
            title: 'Chat',
            icon: MessageSquare,
            content: (
                <Chat
                    turns={turns}
                    context={selectedThing === undefined ? undefined : { id: selectedThing.id, name: selectedThing.name }}
                    onAsk={ask}
                />
            ),
        },
        {
            id: 'inspector',
            title: 'Inspector',
            icon: SquareStack,
            content: (
                <InspectorPanel
                    thing={selectedThing}
                    scripts={scripts}
                    playing={playing}
                    onChange={(id, change) => patch(id, change, `inspector:${id}`)}
                />
            ),
        },
        {
            id: 'project',
            title: 'Project',
            icon: FolderOpen,
            content: (
                <Assets
                    sceneName={scene.name}
                    scripts={scripts}
                    onAddPrefab={add}
                    onOpenScript={openScript}
                    onOpenScene={openScene}
                    onNewScript={newScript}
                />
            ),
        },
        { id: 'console', title: 'Console', icon: ScrollText, content: <Console lines={lines} onClear={() => setLines([])} /> },
    ]

    const dock = useDockLayout({ id: 'scene-editor', panels: PANELS, defaultValue: LAYOUT })

    const palette: PaletteGroup[] = [
        {
            title: 'Scene',
            rank: 5,
            commands: [
                {
                    id: 'play',
                    label: player.state === 'playing' ? 'Pause' : 'Play',
                    icon: player.state === 'playing' ? Pause : Play,
                    onSelect: player.state === 'playing' ? player.pause : play,
                },
                ...(playing ? [{ id: 'stop', label: 'Stop', icon: Square, onSelect: player.stop }] : []),
                { id: 'undo', label: 'Undo', icon: Undo2, onSelect: undo },
                { id: 'redo', label: 'Redo', icon: Redo2, onSelect: redo },
                { id: 'new-script', label: 'New script', icon: FileCode, onSelect: newScript },
                ...(Object.keys(PREFABS) as PrefabId[]).map((id) => ({
                    id: `add-${id}`,
                    label: `Add ${PREFABS[id].name.toLowerCase()}`,
                    icon: Plus,
                    onSelect: () => add(id),
                })),
                { id: 'settings', label: 'Settings', icon: Settings2, onSelect: () => navigate('/settings') },
            ],
        },
        ...frame.palette,
    ]

    return (
        <Shell
            rail={null}
            railMode="none"
            palette={palette}
            desktop={frame.desktop}
            route="scene"
            top={
                <TopBar
                    sidebar={dock.toggle('left')}
                    trail={[{ label: 'harbor', href: '#/' }, { label: scene.name }]}
                    center={
                        <Row gap="2xs">
                            <IconButton
                                label={player.state === 'playing' ? 'Pause' : 'Play'}
                                pressed={player.state === 'playing'}
                                side="bottom"
                                shortcut={shortcutLabel('p')}
                                onClick={player.state === 'playing' ? player.pause : play}
                            >
                                {player.state === 'playing' ? <Pause /> : <Play />}
                            </IconButton>
                            <IconButton
                                label="Step"
                                side="bottom"
                                onClick={step}
                                reason={player.state === 'playing' ? 'Pause first to step a frame' : undefined}
                            >
                                <StepForward />
                            </IconButton>
                            <IconButton
                                label="Stop"
                                side="bottom"
                                onClick={player.stop}
                                reason={playing ? undefined : 'The scene is not playing'}
                            >
                                <Square />
                            </IconButton>
                        </Row>
                    }
                    actions={
                        <Row gap="2xs">
                            <IconButton
                                label="Undo"
                                side="bottom"
                                shortcut={shortcutLabel('z')}
                                onClick={undo}
                                reason={history.canUndo ? undefined : 'Nothing to undo'}
                            >
                                <Undo2 />
                            </IconButton>
                            <IconButton
                                label="Redo"
                                side="bottom"
                                shortcut={`Shift ${shortcutLabel('z')}`}
                                onClick={redo}
                                reason={history.canRedo ? undefined : 'Nothing to redo'}
                            >
                                <Redo2 />
                            </IconButton>
                            <IconButton label="Settings" side="bottom" onClick={() => navigate('/settings')}>
                                <Settings2 />
                            </IconButton>
                        </Row>
                    }
                />
            }
            foot={
                <StatusLine note={saving.note} tone={saving.tone} live={saving.live}>
                    <StatusItem label={things.length === 1 ? 'object' : 'objects'}>{things.length}</StatusItem>
                    {selectedThing !== undefined && <StatusItem label="selected">{selectedThing.name}</StatusItem>}
                    {playing && (
                        <StatusItem label={player.state === 'paused' ? 'paused at' : 'playing'}>{`${player.time.toFixed(2)} s`}</StatusItem>
                    )}
                </StatusLine>
            }
        >
            <DockLayout panels={panels} value={dock.value} onValueChange={dock.onValueChange} toggleOutside={['left']} bottomSpan="full">
                <Stack gap="none" className="h-full">
                    <DocumentTabs tabs={documents} active={active} onActiveChange={setActive} onRemove={close} />
                    <Fill>
                        {documents.length === 0 && (
                            <Empty>
                                <EmptyHeader>
                                    <EmptyTitle>Nothing open</EmptyTitle>
                                    <EmptyDescription>Open the scene, or a script from the project.</EmptyDescription>
                                </EmptyHeader>
                                <EmptyContent>
                                    <Button variant="outline" size="sm" onClick={openScene}>
                                        <Boxes aria-hidden />
                                        Open {scene.name}
                                    </Button>
                                </EmptyContent>
                            </Empty>
                        )}
                        {sceneOpen && (
                            <div className={shownScript === undefined ? 'h-full' : 'hidden'}>
                                <Viewport
                                    canvas={canvas}
                                    objects={objects}
                                    selected={selected}
                                    onSelectedChange={setSelected}
                                    tool={tool}
                                    onToolChange={setTool}
                                    onTransform={transform}
                                    snap={snap}
                                    onSnapChange={setSnap}
                                    snapSteps={{ move: prefs.snapMove, rotate: prefs.snapRotate, scale: prefs.snapScale }}
                                    grid={prefs.grid}
                                    onGridChange={(grid) => void prefsStore.update(prefs.id, { grid })}
                                    playing={player.state === 'playing'}
                                    onFrame={player.frame}
                                    locked={playing}
                                />
                            </div>
                        )}
                        {shownScript !== undefined && (
                            <ScriptEditor
                                key={shownScript.id}
                                script={{ ...shownScript, source: history.sources[shownScript.id] ?? shownScript.source }}
                                onChange={(source) => saveScript(shownScript.id, source, `script:${shownScript.id}`)}
                            />
                        )}
                    </Fill>
                </Stack>
            </DockLayout>
        </Shell>
    )
}
