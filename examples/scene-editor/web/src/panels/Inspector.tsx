import { FileTypeIcon } from '@winterop-com/sokkel-ui/FileList'
import { Inspector } from '@winterop-com/sokkel-ui/Inspector'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import type { Reference } from '@winterop-com/sokkel-ui/ReferenceField'
import { SchemaForm, useSchemaForm } from '@winterop-com/sokkel-ui/schema/SchemaForm'
import type { JsonSchema } from '@winterop-com/sokkel-ui/schema/read'

import { PREFABS, roundVector, type Script, type Thing } from '../model'

const VECTOR3 = { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 } as const

/** An object's fields as the inspector draws them: its name, its transform, its look and its script. */
const THING_SCHEMA: JsonSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', title: 'Name', minLength: 1 },
        transform: {
            type: 'object',
            title: 'Transform',
            properties: {
                position: { ...VECTOR3, title: 'Position' },
                rotation: { ...VECTOR3, title: 'Rotation' },
                scale: { ...VECTOR3, title: 'Scale' },
            },
        },
        look: {
            type: 'object',
            title: 'Look',
            properties: {
                color: { type: 'string', title: 'Color', format: 'color', pattern: '^#[0-9a-fA-F]{6}$' },
                visible: { type: 'boolean', title: 'Visible' },
            },
        },
        behavior: {
            type: 'object',
            title: 'Script',
            properties: {
                script: {
                    type: 'string',
                    title: 'Script',
                    description: 'The Lua script that plays it',
                    'x-widget': 'reference',
                    'x-accept': 'script',
                },
            },
        },
    },
}

interface ThingValue {
    name: string
    transform: { position: number[]; rotation: number[]; scale: number[] }
    look: { color: string; visible: boolean }
    behavior: { script?: string }
}

const valueOf = (thing: Thing): ThingValue => ({
    name: thing.name,
    transform: { position: [...thing.position], rotation: [...thing.rotation], scale: [...thing.scale] },
    look: { color: thing.color, visible: thing.visible },
    behavior: thing.script === null ? {} : { script: thing.script },
})

/** What a value the form says changes on the object; a half-typed vector or color leaves those fields as they are. */
function patchOf(value: ThingValue, thing: Thing): Partial<Thing> {
    const vector = (given: unknown, was: Thing['position']) =>
        Array.isArray(given) && given.length === 3 && given.every((n) => typeof n === 'number' && Number.isFinite(n))
            ? roundVector(given)
            : was
    const color = typeof value.look?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.look.color) ? value.look.color : thing.color
    return {
        name: typeof value.name === 'string' && value.name.trim() !== '' ? value.name : thing.name,
        position: vector(value.transform?.position, thing.position),
        rotation: vector(value.transform?.rotation, thing.rotation),
        scale: vector(value.transform?.scale, thing.scale),
        color,
        visible: value.look?.visible ?? thing.visible,
        script: typeof value.behavior?.script === 'string' && value.behavior.script !== '' ? value.behavior.script : null,
    }
}

const scriptIcon = () => <FileTypeIcon kind="script" />

function ThingForm({ thing, scripts, onChange }: { thing: Thing; scripts: readonly Script[]; onChange: (patch: Partial<Thing>) => void }) {
    const form = useSchemaForm(THING_SCHEMA, {
        value: valueOf(thing),
        onValueChange: (next) => onChange(patchOf(next as ThingValue, thing)),
    })
    const references: Reference[] = scripts.map((script) => ({ id: script.id, label: script.name, kind: 'script' }))
    return <SchemaForm form={form} layout="inline" marks={false} references={references} renderReferenceIcon={scriptIcon} />
}

/** The selected object's fields, each change one step of undo; while the scene plays, its pose as played. */
export function InspectorPanel({
    thing,
    scripts,
    playing,
    onChange,
}: {
    thing: Thing | undefined
    scripts: readonly Script[]
    playing: boolean
    onChange: (id: string, patch: Partial<Thing>) => void
}) {
    if (thing === undefined)
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyTitle>Nothing selected</EmptyTitle>
                    <EmptyDescription>Pick an object in the viewport or the hierarchy to see its fields here.</EmptyDescription>
                </EmptyHeader>
            </Empty>
        )
    return (
        <Inspector title={thing.name} code={PREFABS[thing.prefab].name} resizable={false}>
            {playing ? (
                <Empty>
                    <EmptyHeader>
                        <EmptyTitle>Playing</EmptyTitle>
                        <EmptyDescription>Stop the scene to edit {thing.name}; what play moved goes back as it was.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <ThingForm key={thing.id} thing={thing} scripts={scripts} onChange={(patch) => onChange(thing.id, patch)} />
            )}
        </Inspector>
    )
}
