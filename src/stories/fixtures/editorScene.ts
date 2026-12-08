import { Box, Boxes, Camera, Lamp, Package, Sun, Waves } from 'lucide-react'

import type { AssetItem } from '@winterop-com/sokkel-ui/AssetGrid'
import type { Description } from '@winterop-com/sokkel-ui/DescriptionList'
import type { LogLine } from '@winterop-com/sokkel-ui/LogView'
import type { TreeNode } from '@winterop-com/sokkel-ui/Tree'

/** The harbor's pier scene as an editor's hierarchy holds it. */
export const SCENE_NODES: TreeNode[] = [
    {
        id: 'pier-scene',
        label: 'Pier scene',
        icon: Boxes,
        children: [
            { id: 'camera', label: 'Main camera', icon: Camera },
            { id: 'sun', label: 'Sun light', icon: Sun },
            { id: 'water', label: 'Water', icon: Waves },
            {
                id: 'pier',
                label: 'Pier',
                icon: Box,
                children: [
                    { id: 'planks', label: 'Planks', icon: Box },
                    { id: 'bollards', label: 'Bollards', icon: Box },
                ],
            },
            { id: 'lighthouse', label: 'Lighthouse', icon: Box, children: [{ id: 'lamp', label: 'Lamp', icon: Lamp }] },
            {
                id: 'boats',
                label: 'Boats',
                icon: Box,
                children: [
                    { id: 'skiff', label: 'Skiff', icon: Package },
                    { id: 'trawler', label: 'Trawler', icon: Package },
                ],
            },
        ],
    },
]

/** The scene's assets in the project. */
export const SCENE_ASSETS: AssetItem[] = [
    { id: 'pier-scene', name: 'Pier scene', kind: 'scene' },
    { id: 'planks', name: 'Planks', kind: 'material' },
    { id: 'water', name: 'Water', kind: 'material' },
    { id: 'foghorn', name: 'foghorn', kind: 'audio' },
    { id: 'beam', name: 'beam.lua', kind: 'script' },
    { id: 'skiff', name: 'Skiff', kind: 'prefab' },
    { id: 'trawler', name: 'Trawler', kind: 'prefab' },
    { id: 'dusk', name: 'Dusk', kind: 'sky' },
]

/** What the scene's scripts wrote to the console while it played. */
export const SCENE_CONSOLE: LogLine[] = [
    { at: '20:14:02.118', level: 'info', source: 'scene', text: 'Loaded Pier scene with 12 objects' },
    { at: '20:14:02.240', level: 'debug', source: 'beam.lua', text: 'Beam turns at 12 degrees a second after dusk' },
    { at: '20:14:05.002', level: 'info', source: 'foghorn', text: 'Played from Lighthouse', fields: { interval: 30 } },
    { at: '20:14:07.510', level: 'warning', source: 'beam.lua', text: 'Fog density 0.24 is above 0.2: the foghorn plays' },
    { at: '20:14:35.004', level: 'info', source: 'foghorn', text: 'Played from Lighthouse', fields: { interval: 30 } },
]

/** The lighthouse's transform, as an inspector shows it. */
export const LIGHTHOUSE_TRANSFORM: Description[] = [
    { term: 'Position', value: '12.0, 0.0, -4.5', numeric: true },
    { term: 'Rotation', value: '0, 35, 0', numeric: true },
    { term: 'Scale', value: '1, 1, 1', numeric: true },
]

/** The scene's own settings. */
export const SCENE_SETTINGS: Description[] = [
    { term: 'Sky', value: 'Dusk' },
    { term: 'Fog density', value: '0.24', numeric: true },
    { term: 'Ambient', value: 'Harbor evening' },
]

/** The tweaks the scene exposes while it plays. */
export const SCENE_TWEAKS: Description[] = [
    { term: 'Beam speed', value: '12 deg/s', numeric: true },
    { term: 'Foghorn interval', value: '30 s', numeric: true },
    { term: 'Wave height', value: '0.4 m', numeric: true },
]
