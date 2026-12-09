import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { NumberField } from '@winterop-com/sokkel-ui/NumberField'
import { PropertyGroup, PropertyRow } from '@winterop-com/sokkel-ui/PropertyRow'
import { Checkbox } from '@winterop-com/sokkel-ui/primitives/checkbox'
import { NativeSelect, NativeSelectOption } from '@winterop-com/sokkel-ui/primitives/native-select'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { VectorField } from '@winterop-com/sokkel-ui/VectorField'

/**
 * Compact rows of an inspector: each property's name in a label column its group sets to one width,
 * so every control starts at the same line, and the control filling the rest of the row.
 */
const meta: Meta = { title: 'Primitives/Inputs/Property row', parameters: { frame: 'column' } }
export default meta

/** A body's properties: two numbers, a box and a select, their labels in one column. */
export const Plain: StoryObj = {
    render: function Render() {
        const [gravity, setGravity] = useState(true)
        const [interpolate, setInterpolate] = useState('none')
        return (
            <PropertyGroup className="max-w-xs">
                <PropertyRow label="Mass" htmlFor="plain-mass">
                    <NumberField id="plain-mass" label="Mass" bare size="sm" min={0} step={0.1} defaultValue={1} />
                </PropertyRow>
                <PropertyRow label="Drag" htmlFor="plain-drag">
                    <NumberField id="plain-drag" label="Drag" bare size="sm" min={0} step={0.01} defaultValue={0.05} />
                </PropertyRow>
                <PropertyRow label="Use gravity" htmlFor="plain-gravity">
                    <Checkbox id="plain-gravity" checked={gravity} onCheckedChange={setGravity} />
                </PropertyRow>
                <PropertyRow label="Interpolate" htmlFor="plain-interpolate">
                    <NativeSelect
                        id="plain-interpolate"
                        size="sm"
                        value={interpolate}
                        onChange={(event) => setInterpolate(event.target.value)}
                    >
                        <NativeSelectOption value="none">None</NativeSelectOption>
                        <NativeSelectOption value="interpolate">Interpolate</NativeSelectOption>
                        <NativeSelectOption value="extrapolate">Extrapolate</NativeSelectOption>
                    </NativeSelect>
                </PropertyRow>
            </PropertyGroup>
        )
    },
}

/** Numbers with `scrub`: drag a row's label sideways to change its number, Shift for fine steps. */
export const Scrub: StoryObj = {
    render: () => (
        <PropertyGroup className="max-w-xs">
            <PropertyRow label="Range" htmlFor="scrub-range">
                <NumberField id="scrub-range" label="Range" bare scrub size="sm" min={0} max={500} suffix="m" defaultValue={140} />
            </PropertyRow>
            <PropertyRow label="Spot angle" htmlFor="scrub-angle">
                <NumberField
                    id="scrub-angle"
                    label="Spot angle"
                    bare
                    scrub
                    size="sm"
                    min={1}
                    max={179}
                    step={0.5}
                    suffix="°"
                    defaultValue={30}
                />
            </PropertyRow>
        </PropertyGroup>
    ),
}

/** Extra small rows under a wider label column, for labels that run longer. */
export const Small: StoryObj = {
    render: () => (
        <PropertyGroup labelWidth={32} className="max-w-xs">
            <PropertyRow label="Sample rate" htmlFor="small-rate" size="xs">
                <NumberField id="small-rate" label="Sample rate" bare scrub size="xs" min={0} suffix="Hz" step={100} defaultValue={44100} />
            </PropertyRow>
            <PropertyRow label="Fade out after" htmlFor="small-fade" size="xs">
                <NumberField id="small-fade" label="Fade out after" bare scrub size="xs" min={0} suffix="s" step={0.1} defaultValue={2.5} />
            </PropertyRow>
        </PropertyGroup>
    ),
}

/**
 * Controls of different heights in one group: a switch, a number and a vector. On a phone each
 * one-line control is centered on its label's line, and the vector, its axes stacked, keeps its
 * label beside the first axis.
 */
export const Mixed: StoryObj = {
    render: function Render() {
        const [visible, setVisible] = useState(true)
        const [position, setPosition] = useState([12.4, 0, -3.75])
        return (
            <PropertyGroup className="max-w-sm">
                <PropertyRow label="Visible" htmlFor="mixed-visible">
                    <Switch id="mixed-visible" checked={visible} onCheckedChange={setVisible} />
                </PropertyRow>
                <PropertyRow label="Range" htmlFor="mixed-range">
                    <NumberField id="mixed-range" label="Range" bare scrub size="sm" min={0} max={500} suffix="m" defaultValue={140} />
                </PropertyRow>
                <PropertyRow label="Position" htmlFor="mixed-position">
                    <VectorField
                        id="mixed-position"
                        label="Position"
                        size="sm"
                        precision={2}
                        value={position}
                        onValueChange={setPosition}
                    />
                </PropertyRow>
            </PropertyGroup>
        )
    },
}
