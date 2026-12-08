import { Box, Boxes, Camera, Folder, Lamp, Package, Sun, Waves } from 'lucide-react'

import type { AssetItem } from '@winterop-com/sokkel-ui/AssetGrid'
import type { Capability, PickerItem } from '@winterop-com/sokkel-ui/CapabilityPicker'
import type { Description } from '@winterop-com/sokkel-ui/DescriptionList'
import type { FileKind } from '@winterop-com/sokkel-ui/FileList'
import type { LogLine } from '@winterop-com/sokkel-ui/LogView'
import type { Reference } from '@winterop-com/sokkel-ui/ReferenceField'
import { fromHsv } from '@winterop-com/sokkel-ui/lib/color-value'
import type { JsonSchema } from '@winterop-com/sokkel-ui/schema/read'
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

/** The project's folders, the harbor's open. */
export const PROJECT_FOLDERS: TreeNode[] = [
    {
        id: 'assets',
        label: 'Assets',
        icon: Folder,
        children: [
            {
                id: 'harbor',
                label: 'Harbor',
                icon: Folder,
                children: [
                    { id: 'materials', label: 'Materials', icon: Folder },
                    { id: 'audio', label: 'Audio', icon: Folder },
                    { id: 'scripts', label: 'Scripts', icon: Folder },
                ],
            },
            { id: 'skies', label: 'Skies', icon: Folder },
            { id: 'prefabs', label: 'Prefabs', icon: Folder },
        ],
    },
    { id: 'packages', label: 'Packages', icon: Folder, children: [{ id: 'water-kit', label: 'Water kit', icon: Folder }] },
]

/** What the scene wrote to the console in its first seconds of play, repeats among it. */
export const PLAY_CONSOLE: LogLine[] = [
    { at: '19:30:00', level: 'info', source: 'scene', text: 'Scene "Pier scene" loaded in 412 ms' },
    { at: '19:30:01', level: 'info', source: 'Lighthouse', text: 'Beam rate set to 12' },
    { at: '19:30:02', level: 'warning', source: 'Buoy green', text: 'Mesh has no collider' },
    { at: '19:30:04', level: 'info', source: 'audio', text: 'foghorn queued' },
    { at: '19:30:04', level: 'info', source: 'audio', text: 'foghorn queued' },
    { at: '19:30:04', level: 'info', source: 'audio', text: 'foghorn queued' },
    { at: '19:30:05', level: 'warning', source: 'buoy_bob.lua:14', text: 'Amplitude above 2.0 is clamped' },
    { at: '19:30:06', level: 'error', source: 'Trawler', text: 'Missing material "Rust 2"' },
    { at: '19:30:08', level: 'info', source: 'Skiff', text: 'Sail set to 0.6' },
    { at: '19:30:09', level: 'warning', source: 'buoy_bob.lua:14', text: 'Amplitude above 2.0 is clamped' },
    { at: '19:30:12', level: 'info', source: 'scene', text: 'Fog density 0.24' },
]

/** What the lighthouse's fields can point at: its cookie texture, its clips and its scripts. */
export const SCENE_REFERENCES: Reference[] = [
    { id: 'beam_cookie', label: 'beam_cookie', kind: 'texture' },
    { id: 'ripple', label: 'ripple', kind: 'texture' },
    { id: 'foghorn', label: 'foghorn', kind: 'audio' },
    { id: 'gulls', label: 'gulls', kind: 'audio' },
    { id: 'beam.lua', label: 'beam.lua', kind: 'script' },
    { id: 'buoy_bob.lua', label: 'buoy_bob.lua', kind: 'script' },
]

/** The file kind whose icon a reference's kind takes. */
export const REFERENCE_FILE_KIND: Record<string, FileKind> = { texture: 'image', audio: 'audio', script: 'script' }

/** The components an object can be given, grouped as the Add component list shows them. */
export const SCENE_COMPONENTS: PickerItem[] = [
    { code: 'light', name: 'Light', group: 'Rendering', capabilities: ['visible'] },
    { code: 'particle-system', name: 'Particle system', group: 'Rendering', capabilities: ['visible', 'animated'] },
    { code: 'audio-source', name: 'Audio source', group: 'Audio', capabilities: ['audible'] },
    { code: 'collider', name: 'Collider', group: 'Physics', capabilities: ['physical'] },
    { code: 'rigid-body', name: 'Rigid body', group: 'Physics', capabilities: ['physical', 'animated'] },
    {
        code: 'script',
        name: 'Script',
        description: 'A Lua script that runs while the scene plays',
        group: 'Scripting',
        capabilities: ['animated'],
    },
]

/** What the Add component list narrows by. */
export const COMPONENT_CAPABILITIES: Capability[] = [
    { id: 'visible', label: 'Visible' },
    { id: 'audible', label: 'Audible' },
    { id: 'physical', label: 'Physical' },
    { id: 'animated', label: 'Animated' },
]

const VECTOR3 = { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 } as const
const COLOR = { type: 'string', format: 'color', pattern: '^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$' } as const

/** The lighthouse's components as a schema, for an inspector drawn by `SchemaForm`'s inline layout. */
export const LIGHTHOUSE_SCHEMA: JsonSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name' },
        transform: {
            type: 'object',
            title: 'Transform',
            properties: {
                position: { ...VECTOR3, title: 'Position' },
                rotation: { ...VECTOR3, title: 'Rotation' },
                scale: { ...VECTOR3, title: 'Scale' },
            },
        },
        beam: {
            type: 'object',
            title: 'Beam light',
            properties: {
                type: { type: 'string', title: 'Type', enum: ['Spot', 'Point', 'Directional'] },
                color: { ...COLOR, title: 'Color' },
                intensity: { type: 'number', title: 'Intensity', minimum: 0, maximum: 8, multipleOf: 0.1, 'x-widget': 'slider' },
                range: { type: 'number', title: 'Range', description: 'How far the beam reaches, in meters', minimum: 0, maximum: 500 },
                cookie: { type: 'string', title: 'Cookie', 'x-widget': 'reference', 'x-accept': 'texture' },
            },
        },
        audio: {
            type: 'object',
            title: 'Audio source',
            properties: {
                clip: { type: 'string', title: 'Clip', 'x-widget': 'reference', 'x-accept': 'audio' },
                interval: { type: 'integer', title: 'Interval', minimum: 1 },
            },
        },
        sweep: {
            type: 'object',
            title: 'Beam sweep',
            properties: {
                script: { type: 'string', title: 'Script', 'x-widget': 'reference', 'x-accept': 'script' },
                speed: { type: 'number', title: 'Speed', minimum: 0, maximum: 90, 'x-widget': 'slider' },
            },
        },
        environment: {
            type: 'object',
            title: 'Environment',
            properties: {
                skybox: { type: 'string', title: 'Skybox', enum: ['dusk', 'clear', 'overcast', 'night'] },
                ambient: { ...COLOR, title: 'Ambient' },
                fog: { type: 'number', title: 'Fog', minimum: 0, maximum: 1, multipleOf: 0.01, 'x-widget': 'slider' },
                gravity: { ...VECTOR3, title: 'Gravity' },
            },
        },
    },
}

/** The beam's warm yellow and the harbor's evening blue, fully opaque, as `#rrggbbaa`. */
export const BEAM_COLOR = fromHsv({ h: 42, s: 0.6, v: 1, a: 1 })
export const AMBIENT_COLOR = fromHsv({ h: 209, s: 0.53, v: 0.47, a: 1 })

/** The lighthouse as the schema holds it. */
export const LIGHTHOUSE = {
    name: 'Lighthouse',
    transform: { position: [12.4, 0, -3.75], rotation: [0, 35, 0], scale: [1, 1, 1] },
    beam: { type: 'Spot', color: BEAM_COLOR, intensity: 2.4, range: 140, cookie: 'beam_cookie' },
    audio: { clip: 'foghorn', interval: 30 },
    sweep: { script: 'beam.lua', speed: 12 },
    environment: { skybox: 'dusk', ambient: AMBIENT_COLOR, fog: 0.24, gravity: [0, -9.81, 0] },
}
