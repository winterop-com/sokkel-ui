import type { Meta, StoryObj } from '@storybook/react-vite'
import { AudioLines, Copy, Lightbulb, Move3d, RotateCcw, Sun, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { ComponentSection, Inspector, type DataAction } from '@winterop-com/sokkel-ui/Inspector'
import { InlineField } from '@winterop-com/sokkel-ui/InlineField'
import { Input } from '@winterop-com/sokkel-ui/primitives/input'
import { ReferenceField, type Reference } from '@winterop-com/sokkel-ui/ReferenceField'
import { SwatchPicker } from '@winterop-com/sokkel-ui/SwatchPicker'
import { SKIES } from '../fixtures/photos'

/**
 * A foldable section of an inspector for one component of the thing it shows, such as a light or an
 * audio source: a chevron that folds it, a box that turns the component on and off, its icon and
 * title, and its menu. Open, folded and turned off, then an inspector of a lighthouse built from them.
 */
const meta: Meta = { title: 'Patterns/Component section', parameters: { frame: 'column' } }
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

function Row({ id, label, value }: { id: string; label: string; value: string }) {
    return (
        <InlineField id={id} label={label} size="sm">
            <Input id={id} defaultValue={value} />
        </InlineField>
    )
}

function AudioSource({ prefix, open, enabled }: { prefix: string; open?: boolean; enabled?: boolean }) {
    return (
        <ComponentSection
            title="Audio source"
            icon={<AudioLines aria-hidden />}
            defaultOpen={open}
            defaultEnabled={enabled ?? true}
            menu={MENU}
        >
            <InlineField id={`${prefix}-clip`} label="Clip" size="sm">
                <ReferenceField
                    id={`${prefix}-clip`}
                    accept={['audio']}
                    options={CLIPS}
                    defaultValue={CLIPS[0]}
                    renderIcon={() => <AudioLines aria-hidden />}
                />
            </InlineField>
            <Row id={`${prefix}-interval`} label="Interval" value="30" />
        </ComponentSection>
    )
}

/** Open: the header over the component's rows. A press on the header folds it; the box and the menu keep their own presses. */
export const Open: StoryObj = { render: () => <AudioSource prefix="open" /> }

/** Folded: only the header shows. */
export const Folded: StoryObj = { render: () => <AudioSource prefix="folded" open={false} /> }

/** Turned off by its box: the title muted and the body dimmed, still there to edit. */
export const Off: StoryObj = { render: () => <AudioSource prefix="off" enabled={false} /> }

function Lighthouse() {
    const [lit, setLit] = useState(true)
    return (
        <Inspector title="Lighthouse" code="lighthouse" resizable={false}>
            <ComponentSection title="Transform" icon={<Move3d aria-hidden />} menu={MENU}>
                <Row id="lh-position" label="Position" value="12.4, 0, -3.75" />
                <Row id="lh-rotation" label="Rotation" value="0, 35, 0" />
            </ComponentSection>
            <ComponentSection
                title={lit ? 'Beam light' : 'Beam light (off)'}
                icon={<Lightbulb aria-hidden />}
                enabled={lit}
                onEnabledChange={setLit}
                menu={MENU}
            >
                <Row id="lh-range" label="Range" value="140" />
                <Row id="lh-intensity" label="Intensity" value="2.4" />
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
 * An inspector for a scene's lighthouse built from component sections: its transform, a light
 * turned on and off from outside, the foghorn's audio source, and the sky. The light's section
 * says its state in its title as the box turns it.
 */
export const InInspector: StoryObj = { name: 'In an inspector', render: () => <Lighthouse /> }
