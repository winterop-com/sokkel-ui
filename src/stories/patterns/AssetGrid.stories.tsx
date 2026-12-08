import type { Meta, StoryObj } from '@storybook/react-vite'
import { Blend, CloudSun, FileMusic, FileTerminal, Folder, FolderOpen, Package } from 'lucide-react'
import { useState } from 'react'

import { AssetGrid, type AssetItem } from '@winterop-com/sokkel-ui/AssetGrid'
import { DragDrop } from '@winterop-com/sokkel-ui/DragDrop'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import type { FileKind } from '@winterop-com/sokkel-ui/FileList'
import { Section } from '@winterop-com/sokkel-ui/Section'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SliderField } from '@winterop-com/sokkel-ui/SliderField'
import { SplitPane } from '@winterop-com/sokkel-ui/SplitPane'
import { Tree, type TreeNode } from '@winterop-com/sokkel-ui/Tree'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'

/** The harbor scene's assets: a scene, materials, clips, scripts, prefabs, a sky and textures. */
const ASSETS: AssetItem[] = [
    { id: 'pier-scene', name: 'Pier scene', kind: 'scene' },
    { id: 'planks', name: 'Planks', kind: 'material' },
    { id: 'water', name: 'Water', kind: 'material' },
    { id: 'rust', name: 'Rust', kind: 'material' },
    { id: 'foghorn', name: 'foghorn', kind: 'audio' },
    { id: 'gulls', name: 'gulls', kind: 'audio' },
    { id: 'beam', name: 'beam.lua', kind: 'script' },
    { id: 'buoy-bob', name: 'buoy_bob.lua', kind: 'script' },
    { id: 'skiff', name: 'Skiff', kind: 'prefab' },
    { id: 'trawler', name: 'Trawler', kind: 'prefab' },
    { id: 'buoy', name: 'Buoy', kind: 'prefab' },
    { id: 'dusk', name: 'Dusk', kind: 'sky' },
    { id: 'beam-cookie', name: 'beam_cookie', kind: 'image' },
    { id: 'wood-albedo', name: 'wood_albedo', kind: 'image' },
]

/** The project's folders. */
const FOLDERS: TreeNode[] = [
    {
        id: 'assets',
        label: 'Assets',
        icon: Folder,
        openIcon: FolderOpen,
        children: [
            {
                id: 'harbor',
                label: 'Harbor',
                icon: Folder,
                openIcon: FolderOpen,
                children: [
                    { id: 'materials', label: 'Materials', icon: Folder, children: [] },
                    { id: 'audio', label: 'Audio', icon: Folder, children: [] },
                    { id: 'scripts', label: 'Scripts', icon: Folder, children: [] },
                ],
            },
            { id: 'skies', label: 'Skies', icon: Folder, children: [] },
            { id: 'prefabs', label: 'Prefabs', icon: Folder, children: [] },
        ],
    },
    { id: 'packages', label: 'Packages', icon: Folder, children: [] },
]

type KindFilter = 'all' | Extract<FileKind, 'material' | 'audio' | 'script' | 'prefab' | 'sky'>

function Ground({ children }: { children: React.ReactNode }) {
    return <TooltipProvider>{children}</TooltipProvider>
}

/** The assets as tiles, one chosen. */
function Tiles() {
    return (
        <Ground>
            <AssetGrid label="Harbor" items={ASSETS} defaultSelected={['beam']} />
        </Ground>
    )
}

/** The same assets as a list, with the switch back to tiles. */
function Listed() {
    return (
        <Ground>
            <AssetGrid label="Harbor" items={ASSETS} defaultView="list" defaultSelected={['planks']} />
        </Ground>
    )
}

/** A project browser: the folders in a tree beside the assets, filtered by kind, sized, switched to a list, and dragged out. */
function Project() {
    const [folder, setFolder] = useState<string[]>(['harbor'])
    const [kind, setKind] = useState<KindFilter>('all')
    const [size, setSize] = useState(88)
    const [selected, setSelected] = useState<string[]>(['beam'])
    const [opened, setOpened] = useState<string | null>(null)
    const items = kind === 'all' ? ASSETS : ASSETS.filter((item) => item.kind === kind)
    return (
        <Ground>
            <DragDrop>
                <Section title="Project" meta={opened === null ? undefined : `Opened ${opened}`} flush className="h-[32rem]" fill>
                    <SplitPane
                        defaultShare={0.28}
                        minShare={0.18}
                        maxShare={0.45}
                        narrow="second"
                        first={
                            <div className="p-1">
                                <Tree
                                    label="Folders"
                                    nodes={FOLDERS}
                                    selected={folder}
                                    onSelectedChange={setFolder}
                                    defaultExpanded={['assets', 'harbor']}
                                />
                            </div>
                        }
                        second={
                            <Stack gap="none" className="h-full p-2">
                                <AssetGrid
                                    label="Harbor"
                                    items={items}
                                    selected={selected}
                                    onSelectedChange={setSelected}
                                    defaultView="grid"
                                    tileSize={size}
                                    onOpen={(item) => setOpened(item.name)}
                                    draggable
                                    toolbar={
                                        <>
                                            <Segmented<KindFilter>
                                                label="Kind"
                                                value={kind}
                                                onValueChange={setKind}
                                                options={[
                                                    { value: 'all', label: 'All' },
                                                    { value: 'material', label: 'Materials', icon: Blend, iconOnly: true },
                                                    { value: 'audio', label: 'Audio', icon: FileMusic, iconOnly: true },
                                                    { value: 'script', label: 'Scripts', icon: FileTerminal, iconOnly: true },
                                                    { value: 'prefab', label: 'Prefabs', icon: Package, iconOnly: true },
                                                    { value: 'sky', label: 'Skies', icon: CloudSun, iconOnly: true },
                                                ]}
                                            />
                                            <SliderField
                                                id="tile-size"
                                                label="Tile size"
                                                inline
                                                min={64}
                                                max={128}
                                                step={8}
                                                unit="px"
                                                value={size}
                                                onValueChange={setSize}
                                            />
                                        </>
                                    }
                                    className="min-h-0 flex-1"
                                />
                            </Stack>
                        }
                    />
                </Section>
            </DragDrop>
        </Ground>
    )
}

const meta: Meta = { title: 'Patterns/Asset grid', parameters: { frame: 'padded' } }
export default meta

/** A project's assets as tiles: kind icons where there is no picture. A press chooses a tile alone, Cmd (Ctrl) adds one, Shift the run. */
export const Grid: StoryObj = { name: 'Grid', render: () => <Tiles /> }
/** The assets as a DataTable list, each with its kind, and the switch back to tiles. */
export const List: StoryObj = { name: 'List', render: () => <Listed /> }
/**
 * A project browser: the folders in a tree beside the assets. The bar holds kind filters drawn as
 * Segmented icons, a tile size and the view switch; a double-click or Enter opens an asset, and a
 * tile drags out to a target in the same DragDrop.
 */
export const ProjectBrowser: StoryObj = { name: 'Project', render: () => <Project /> }
