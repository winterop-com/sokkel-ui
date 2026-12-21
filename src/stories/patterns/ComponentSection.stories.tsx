import type { Meta, StoryObj } from '@storybook/react-vite'
import { AudioLines, Copy, Lightbulb, Move3d, RotateCcw, Sun, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { ComponentSection, Inspector, type DataAction } from '@winterop-com/sokkel-ui/Inspector'
import { NumberField } from '@winterop-com/sokkel-ui/NumberField'
import { PropertyGroup, PropertyRow } from '@winterop-com/sokkel-ui/PropertyRow'
import { ReferenceField, type Reference } from '@winterop-com/sokkel-ui/ReferenceField'
import { SliderField } from '@winterop-com/sokkel-ui/SliderField'
import { SwatchPicker } from '@winterop-com/sokkel-ui/SwatchPicker'
import { VectorField } from '@winterop-com/sokkel-ui/VectorField'
import { SKIES } from '../fixtures/photos'

/**
 * A foldable section of an inspector for one component of the thing it shows, such as a light or an
 * audio source: a chevron that folds it, a box that turns the component on and off, its icon and
 * title, and its menu. Folded, open and turned off, then an inspector of a lighthouse built from them.
 */
const meta: Meta = { title: 'Patterns/Forms/Component section', parameters: { frame: 'column' } }
export default meta

const noop = () => undefined

const MENU: DataAction[] = [
    { id: 'reset', label: 'Reset', icon: <RotateCcw aria-hidden />, onSelect: noop },
    { id: 'copy', label: 'Copy values', icon: <Copy aria-hidden />, onSelect: noop },
    { id: 'line', separator: true },
    { id: 'remove', label: 'Remove', icon: <Trash2 aria-hidden />, destructive: true, onSelect: noop },
]

const CLIPS: Reference[] = [
    { id: 'foghorn', label: 'foghorn', kind: 'audio' },
    { id: 'gulls', label: 'gulls', kind: 'audio' },
]

function AudioSource({ prefix, open, enabled }: { prefix: string; open?: boolean; enabled?: boolean }) {
    return (
        <ComponentSection
            title="Audio source"
            icon={<AudioLines aria-hidden />}
            defaultOpen={open}
            defaultEnabled={enabled ?? true}
            menu={MENU}
        >
            <PropertyGroup>
                <PropertyRow label="Clip" htmlFor={`${prefix}-clip`}>
                    <ReferenceField
                        id={`${prefix}-clip`}
                        label="Clip"
                        accept={['audio']}
                        options={CLIPS}
                        defaultValue={CLIPS[0]}
                        renderIcon={() => <AudioLines aria-hidden />}
                    />
                </PropertyRow>
                <PropertyRow label="Interval" htmlFor={`${prefix}-interval`}>
                    <NumberField id={`${prefix}-interval`} label="Interval" bare scrub size="sm" min={0} suffix="s" defaultValue={30} />
                </PropertyRow>
            </PropertyGroup>
        </ComponentSection>
    )
}

/** Folded: only the header shows. */
export const Folded: StoryObj = { render: () => <AudioSource prefix="folded" open={false} /> }

/** Open: the header over the component's rows. A press on the header folds it; the box and the menu keep their own presses. */
export const Open: StoryObj = { render: () => <AudioSource prefix="open" /> }

/** Turned off by its box: the title muted and the body dimmed, still there to edit. */
export const Off: StoryObj = { render: () => <AudioSource prefix="off" enabled={false} /> }

function Lighthouse() {
    const [lit, setLit] = useState(true)
    const [intensity, setIntensity] = useState(2.4)
    return (
        <Inspector title="Lighthouse" code="lighthouse" resizable={false}>
            <ComponentSection title="Transform" icon={<Move3d aria-hidden />} menu={MENU}>
                <PropertyGroup>
                    <PropertyRow label="Position" htmlFor="lh-position">
                        <VectorField id="lh-position" label="Position" size="sm" defaultValue={[12.4, 0, -3.75]} />
                    </PropertyRow>
                    <PropertyRow label="Rotation" htmlFor="lh-rotation">
                        <VectorField id="lh-rotation" label="Rotation" size="sm" step={1} defaultValue={[0, 35, 0]} />
                    </PropertyRow>
                </PropertyGroup>
            </ComponentSection>
            <ComponentSection
                title={lit ? 'Beam light' : 'Beam light (off)'}
                icon={<Lightbulb aria-hidden />}
                enabled={lit}
                onEnabledChange={setLit}
                menu={MENU}
            >
                <PropertyGroup>
                    <PropertyRow label="Range" htmlFor="lh-range">
                        <NumberField id="lh-range" label="Range" bare scrub size="sm" min={0} max={500} suffix="m" defaultValue={140} />
                    </PropertyRow>
                    <PropertyRow label="Intensity" htmlFor="lh-intensity-value">
                        <SliderField
                            id="lh-intensity"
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
                </PropertyGroup>
            </ComponentSection>
            <AudioSource prefix="lh" />
            <ComponentSection title="Sky" icon={<Sun aria-hidden />} defaultOpen={false}>
                <SwatchPicker
                    label="Sky"
                    size="sm"
                    defaultValue="dusk"
                    options={[
                        { value: 'dusk', label: 'Dusk', image: SKIES.dusk },
                        { value: 'clear', label: 'Clear', image: SKIES.clear },
                        { value: 'night', label: 'Night', image: SKIES.night },
                    ]}
                />
            </ComponentSection>
        </Inspector>
    )
}

/**
 * An inspector for a scene's lighthouse built from component sections of property rows: its
 * transform as vectors, a light turned on and off from outside with a scrubbed range and an
 * editable intensity, the foghorn's audio source, and the sky. The light's section says its state
 * in its title as the box turns it.
 */
export const InInspector: StoryObj = { name: 'In an inspector', render: () => <Lighthouse /> }
