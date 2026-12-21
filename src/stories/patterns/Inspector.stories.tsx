import type { Meta, StoryObj } from '@storybook/react-vite'
import { AudioLines, Cloud, Copy, FileCode, Lightbulb, Move3d, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { CapabilityPicker } from '@winterop-com/sokkel-ui/CapabilityPicker'
import { ColorField } from '@winterop-com/sokkel-ui/ColorField'
import { FileTypeIcon } from '@winterop-com/sokkel-ui/FileList'
import { ComponentSection, Inspector, type DataAction } from '@winterop-com/sokkel-ui/Inspector'
import { NumberField } from '@winterop-com/sokkel-ui/NumberField'
import { PropertyGroup, PropertyRow } from '@winterop-com/sokkel-ui/PropertyRow'
import { ReferenceField, type Reference } from '@winterop-com/sokkel-ui/ReferenceField'
import { SchemaForm, useSchemaForm, type SchemaFieldRenderer } from '@winterop-com/sokkel-ui/schema/SchemaForm'
import { SliderField } from '@winterop-com/sokkel-ui/SliderField'
import { SwatchPicker } from '@winterop-com/sokkel-ui/SwatchPicker'
import { VectorField } from '@winterop-com/sokkel-ui/VectorField'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { NativeSelect, NativeSelectOption } from '@winterop-com/sokkel-ui/primitives/native-select'
import { Popover, PopoverContent, PopoverTrigger } from '@winterop-com/sokkel-ui/primitives/popover'
import {
    AMBIENT_COLOR,
    BEAM_COLOR,
    COMPONENT_CAPABILITIES,
    LIGHTHOUSE,
    LIGHTHOUSE_SCHEMA,
    REFERENCE_FILE_KIND,
    SCENE_COMPONENTS,
    SCENE_REFERENCES,
} from '../fixtures/editorScene'
import { SKIES } from '../fixtures/photos'

/**
 * The panel beside a scene that shows the chosen object: its name over its components, each a
 * foldable section of property rows. The lighthouse drawn twice, once row by row and once from a
 * schema by `SchemaForm`'s inline layout.
 */
const meta: Meta = { title: 'Patterns/Forms/Inspector', parameters: { frame: 'padded' } }
export default meta

const noop = () => undefined

const MENU: DataAction[] = [
    { id: 'reset', label: 'Reset', icon: <RotateCcw aria-hidden />, onSelect: noop },
    { id: 'copy', label: 'Copy values', icon: <Copy aria-hidden />, onSelect: noop },
    { id: 'line', separator: true },
    { id: 'remove', label: 'Remove', icon: <Trash2 aria-hidden />, destructive: true, onSelect: noop },
]

const SKY_OPTIONS = [
    { value: 'dusk', label: 'Dusk', image: SKIES.dusk },
    { value: 'clear', label: 'Clear', image: SKIES.clear },
    { value: 'overcast', label: 'Overcast', image: SKIES.overcast },
    { value: 'night', label: 'Night', image: SKIES.night },
]

const referenceIcon = (reference: Reference) => <FileTypeIcon kind={REFERENCE_FILE_KIND[reference.kind ?? ''] ?? 'other'} />

const known = (id: string) => SCENE_REFERENCES.find((reference) => reference.id === id) ?? null

/** One reference row: the field narrowed to a kind, its icon the kind's. */
function ReferenceRow({ id, label, accept, start }: { id: string; label: string; accept: string; start: string }) {
    return (
        <PropertyRow label={label} htmlFor={id}>
            <ReferenceField
                id={id}
                label={label}
                accept={[accept]}
                options={SCENE_REFERENCES}
                defaultValue={known(start)}
                renderIcon={referenceIcon}
            />
        </PropertyRow>
    )
}

/** Add component: a button that opens the components to add, searched and narrowed, in a popover. */
function AddComponent() {
    const [open, setOpen] = useState(false)
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                render={
                    <Button variant="outline" size="xs">
                        <Plus aria-hidden />
                        Add component
                    </Button>
                }
            />
            <PopoverContent align="start" className="w-auto p-0">
                <CapabilityPicker items={SCENE_COMPONENTS} capabilities={COMPONENT_CAPABILITIES} onSelect={() => setOpen(false)} />
            </PopoverContent>
        </Popover>
    )
}

function ByHand() {
    const [type, setType] = useState('spot')
    const [intensity, setIntensity] = useState(2.4)
    const [fog, setFog] = useState(0.24)
    return (
        <Inspector title="Lighthouse" code="lighthouse" resizable={false}>
            <ComponentSection title="Transform" icon={<Move3d aria-hidden />} menu={MENU}>
                <PropertyGroup>
                    <PropertyRow label="Position" htmlFor="hand-position">
                        <VectorField id="hand-position" label="Position" size="sm" defaultValue={[12.4, 0, -3.75]} />
                    </PropertyRow>
                    <PropertyRow label="Rotation" htmlFor="hand-rotation">
                        <VectorField id="hand-rotation" label="Rotation" size="sm" step={1} defaultValue={[0, 35, 0]} />
                    </PropertyRow>
                    <PropertyRow label="Scale" htmlFor="hand-scale">
                        <VectorField id="hand-scale" label="Scale" size="sm" defaultValue={[1, 1, 1]} />
                    </PropertyRow>
                </PropertyGroup>
            </ComponentSection>
            <ComponentSection title="Beam light" icon={<Lightbulb aria-hidden />} defaultEnabled menu={MENU}>
                <PropertyGroup>
                    <PropertyRow label="Type" htmlFor="hand-type">
                        <NativeSelect id="hand-type" size="sm" value={type} onChange={(event) => setType(event.target.value)}>
                            <NativeSelectOption value="spot">Spot</NativeSelectOption>
                            <NativeSelectOption value="point">Point</NativeSelectOption>
                            <NativeSelectOption value="directional">Directional</NativeSelectOption>
                        </NativeSelect>
                    </PropertyRow>
                    <PropertyRow label="Color" htmlFor="hand-color">
                        <ColorField id="hand-color" label="Color" bare alpha size="sm" required defaultValue={BEAM_COLOR} />
                    </PropertyRow>
                    <PropertyRow label="Intensity" htmlFor="hand-intensity-value">
                        <SliderField
                            id="hand-intensity"
                            label="Intensity"
                            inline
                            editable
                            size="sm"
                            max={8}
                            step={0.1}
                            value={intensity}
                            onValueChange={setIntensity}
                        />
                    </PropertyRow>
                    <PropertyRow label="Range" htmlFor="hand-range">
                        <NumberField id="hand-range" label="Range" bare scrub size="sm" min={0} max={500} suffix="m" defaultValue={140} />
                    </PropertyRow>
                    <ReferenceRow id="hand-cookie" label="Cookie" accept="texture" start="beam_cookie" />
                </PropertyGroup>
            </ComponentSection>
            <ComponentSection title="Audio source" icon={<AudioLines aria-hidden />} defaultOpen={false} defaultEnabled menu={MENU}>
                <PropertyGroup>
                    <ReferenceRow id="hand-clip" label="Clip" accept="audio" start="foghorn" />
                </PropertyGroup>
            </ComponentSection>
            <ComponentSection title="Beam sweep" icon={<FileCode aria-hidden />} defaultOpen={false} defaultEnabled={false} menu={MENU}>
                <PropertyGroup>
                    <ReferenceRow id="hand-script" label="Script" accept="script" start="beam.lua" />
                </PropertyGroup>
            </ComponentSection>
            <AddComponent />
            <ComponentSection title="Environment" icon={<Cloud aria-hidden />}>
                <PropertyGroup>
                    <PropertyRow label="Skybox">
                        <SwatchPicker label="Skybox" size="sm" defaultValue="dusk" options={SKY_OPTIONS} />
                    </PropertyRow>
                    <PropertyRow label="Ambient" htmlFor="hand-ambient">
                        <ColorField id="hand-ambient" label="Ambient" bare alpha size="sm" required defaultValue={AMBIENT_COLOR} />
                    </PropertyRow>
                    <PropertyRow label="Fog" htmlFor="hand-fog-value">
                        <SliderField
                            id="hand-fog"
                            label="Fog"
                            inline
                            editable
                            size="sm"
                            max={1}
                            step={0.01}
                            value={fog}
                            onValueChange={setFog}
                        />
                    </PropertyRow>
                    <PropertyRow label="Gravity" htmlFor="hand-gravity">
                        <VectorField id="hand-gravity" label="Gravity" size="sm" defaultValue={[0, -9.81, 0]} />
                    </PropertyRow>
                </PropertyGroup>
            </ComponentSection>
        </Inspector>
    )
}

/**
 * The lighthouse's inspector row by row: its transform as vectors; the beam light with its type,
 * color and alpha, an editable intensity slider, a range scrubbed by its label and a cookie texture;
 * the foghorn's audio source and the beam sweep script, folded, the script turned off; Add component,
 * which opens the components to add; and the scene's environment, its skybox picked by picture.
 */
export const Lighthouse: StoryObj = { render: () => <ByHand /> }

/** The skybox's pictures in place of the schema's choice of names: an app's own control, through `field`. */
const skybox: SchemaFieldRenderer = ({ path, value, set, label }) =>
    path.join('.') === 'environment.skybox' ? (
        <SwatchPicker
            label={label}
            size="sm"
            value={typeof value === 'string' ? value : undefined}
            onValueChange={set}
            options={SKY_OPTIONS}
        />
    ) : undefined

function FromSchema() {
    const form = useSchemaForm(LIGHTHOUSE_SCHEMA, { initial: LIGHTHOUSE })
    return (
        <Inspector title="Lighthouse" code="lighthouse" resizable={false}>
            <SchemaForm
                form={form}
                layout="inline"
                marks={false}
                references={SCENE_REFERENCES}
                renderReferenceIcon={referenceIcon}
                field={skybox}
            />
        </Inspector>
    )
}

/**
 * The same lighthouse drawn from its schema by `SchemaForm` with `layout="inline"`: each component an
 * object the form draws as a component section, its vectors, colors, sliders and references picked
 * by the schema, and the skybox's pictures given through `field`.
 */
export const FromASchema: StoryObj = { name: 'From a schema', render: () => <FromSchema /> }
