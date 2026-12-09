import { Tree, type TreeNode } from '@winterop-com/sokkel-ui/Tree'
import {
    Anchor,
    Boxes,
    Copy,
    Eye,
    EyeOff,
    FileCode,
    Focus,
    Lamp,
    Mountain,
    Sailboat,
    Ship,
    Trash2,
    Waypoints,
    type LucideIcon,
} from 'lucide-react'

import type { PrefabId, Thing } from '../model'

const ICONS: Record<PrefabId, LucideIcon> = {
    lighthouse: Lamp,
    pier: Waypoints,
    buoy: Anchor,
    trawler: Ship,
    skiff: Sailboat,
    rock: Mountain,
}

/** The scene's objects under the scene, the selected one picked; F2 or a double-click renames, the eye hides. */
export function Hierarchy({
    sceneName,
    things,
    selected,
    onSelect,
    onRename,
    onRenameScene,
    onPatch,
    onShowAll,
    onDuplicate,
    onDelete,
    onFrame,
}: {
    sceneName: string
    things: readonly Thing[]
    selected: string | null
    onSelect: (id: string | null) => void
    onRename: (id: string, name: string) => void
    onRenameScene: (name: string) => void
    onPatch: (id: string, patch: Partial<Thing>) => void
    onShowAll: (visible: boolean) => void
    onDuplicate: (id: string) => void
    onDelete: (id: string) => void
    onFrame: (id: string) => void
}) {
    const nodes: TreeNode[] = [
        {
            id: 'scene',
            label: sceneName,
            icon: Boxes,
            children: things.map((thing) => ({
                id: thing.id,
                label: thing.name,
                icon: ICONS[thing.prefab],
                meta: thing.script === null ? undefined : <FileCode aria-label={thing.script} className="size-3.5 text-muted-foreground" />,
            })),
        },
    ]
    const byId = new Map(things.map((thing) => [thing.id, thing]))
    return (
        <Tree
            label="Hierarchy"
            nodes={nodes}
            selectionMode="single"
            selected={selected === null ? [] : [selected]}
            onSelectedChange={(ids) => {
                const id = ids[0]
                onSelect(id === undefined || id === 'scene' ? null : id)
            }}
            defaultExpanded={['scene']}
            onRename={(id, name) => {
                if (name.trim() === '') return
                if (id === 'scene') onRenameScene(name.trim())
                else onRename(id, name.trim())
            }}
            rowToggles={[
                {
                    id: 'hidden',
                    icon: EyeOff,
                    iconOff: Eye,
                    label: 'Hide',
                    value: (node) =>
                        node.id === 'scene'
                            ? things.length > 0 && things.every((thing) => !thing.visible)
                            : byId.get(node.id)?.visible === false,
                    onValueChange: (node, hidden) => {
                        if (node.id === 'scene') onShowAll(!hidden)
                        else onPatch(node.id, { visible: !hidden })
                    },
                },
            ]}
            actions={(node) =>
                node.id === 'scene'
                    ? undefined
                    : [
                          { id: 'frame', label: 'Frame in view', icon: <Focus aria-hidden />, onSelect: () => onFrame(node.id) },
                          { id: 'duplicate', label: 'Duplicate', icon: <Copy aria-hidden />, onSelect: () => onDuplicate(node.id) },
                          { id: 'line', separator: true },
                          {
                              id: 'delete',
                              label: 'Delete',
                              icon: <Trash2 aria-hidden />,
                              destructive: true,
                              onSelect: () => onDelete(node.id),
                          },
                      ]
            }
        />
    )
}
