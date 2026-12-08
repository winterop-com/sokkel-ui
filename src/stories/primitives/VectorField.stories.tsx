import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { ColorField } from '@winterop-com/sokkel-ui/ColorField'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { fromHsv } from '@winterop-com/sokkel-ui/lib/color-value'
import { NumberField } from '@winterop-com/sokkel-ui/NumberField'
import { PropertyGroup, PropertyRow } from '@winterop-com/sokkel-ui/PropertyRow'
import { SliderField } from '@winterop-com/sokkel-ui/SliderField'
import { VectorField } from '@winterop-com/sokkel-ui/VectorField'

/**
 * Two, three or four numbers in one row, each with its axis tag in the axis color. Drag a tag
 * sideways to scrub that axis, Shift for fine steps; the arrow keys step the focused one.
 */
const meta: Meta = { title: 'Primitives/Inputs/Vector field', parameters: { frame: 'column' } }
export default meta

/** A sea blue at 40 percent, as `#rrggbbaa`. */
const TINT = fromHsv({ h: 204, s: 0.58, v: 0.89, a: 0.4 })

/** A position in three axes. */
export const Plain: StoryObj = {
    render: function Render() {
        const [position, setPosition] = useState([12.4, 0, -3.75])
        return (
            <Stack className="max-w-sm">
                <VectorField id="plain-position" label="Position" value={position} onValueChange={setPosition} precision={2} />
            </Stack>
        )
    },
}

/** Two axes for an offset, and four for a rotation as a quaternion, small for a dense row. */
export const Axes: StoryObj = {
    render: () => (
        <Stack gap="md" className="max-w-sm">
            <VectorField id="axes-offset" label="Offset" axes="xy" size="sm" defaultValue={[0.5, 1]} />
            <VectorField
                id="axes-rotation"
                label="Rotation"
                axes="xyzw"
                size="sm"
                step={0.01}
                precision={2}
                defaultValue={[0, 0.38, 0, 0.92]}
            />
        </Stack>
    ),
}

/**
 * A light's inspector built from the parts: vectors, numbers that scrub from their labels, sliders
 * with a number box and a color with its alpha, every control starting at the same line.
 */
export const Inspector: StoryObj = {
    render: function Render() {
        const [position, setPosition] = useState([12.4, 0, -3.75])
        const [rotation, setRotation] = useState([0, 35, 0])
        const [scale, setScale] = useState([1, 1, 1])
        const [intensity, setIntensity] = useState(2.4)
        const [fog, setFog] = useState(0.24)
        const [tint, setTint] = useState<string | null>(TINT)
        return (
            <PropertyGroup className="max-w-sm">
                <PropertyRow label="Position" htmlFor="light-position">
                    <VectorField
                        id="light-position"
                        label="Position"
                        size="sm"
                        precision={2}
                        value={position}
                        onValueChange={setPosition}
                    />
                </PropertyRow>
                <PropertyRow label="Rotation" htmlFor="light-rotation">
                    <VectorField id="light-rotation" label="Rotation" size="sm" step={1} value={rotation} onValueChange={setRotation} />
                </PropertyRow>
                <PropertyRow label="Scale" htmlFor="light-scale">
                    <VectorField id="light-scale" label="Scale" size="sm" step={0.01} value={scale} onValueChange={setScale} />
                </PropertyRow>
                <PropertyRow label="Range" htmlFor="light-range">
                    <NumberField id="light-range" label="Range" bare scrub size="sm" min={0} max={500} suffix="m" defaultValue={140} />
                </PropertyRow>
                <PropertyRow label="Spot angle" htmlFor="light-angle">
                    <NumberField
                        id="light-angle"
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
                <PropertyRow label="Intensity" htmlFor="light-intensity">
                    <SliderField
                        id="light-intensity"
                        label="Intensity"
                        inline
                        editable
                        size="sm"
                        value={intensity}
                        onValueChange={setIntensity}
                        max={8}
                        step={0.1}
                    />
                </PropertyRow>
                <PropertyRow label="Fog" htmlFor="light-fog">
                    <SliderField
                        id="light-fog"
                        label="Fog"
                        inline
                        editable
                        size="sm"
                        value={fog}
                        onValueChange={setFog}
                        max={1}
                        step={0.01}
                    />
                </PropertyRow>
                <PropertyRow label="Tint" htmlFor="light-tint">
                    <ColorField id="light-tint" label="Tint" bare alpha size="sm" value={tint} onValueChange={setTint} />
                </PropertyRow>
            </PropertyGroup>
        )
    },
}
