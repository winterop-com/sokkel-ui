import type { Meta, StoryObj } from '@storybook/react-vite'

import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { SwatchPicker, type SwatchOption } from '@winterop-com/sokkel-ui/SwatchPicker'
import { SKIES } from '../fixtures/photos'

/**
 * One of a few pictures to choose: here a scene's sky. The chosen tile is ringed, and the arrow
 * keys move between the tiles and choose, as in any radio group. Each picture is drawn as SVG data,
 * so it renders the same every time.
 */
const meta: Meta = { title: 'Primitives/Inputs/Swatch picker', parameters: { frame: 'column' } }
export default meta

const SKY_OPTIONS: SwatchOption[] = [
    { value: 'dusk', label: 'Dusk', image: SKIES.dusk },
    { value: 'clear', label: 'Clear', image: SKIES.clear },
    { value: 'overcast', label: 'Overcast', image: SKIES.overcast },
    { value: 'night', label: 'Night', image: SKIES.night },
    { value: 'fog', label: 'Fog', image: SKIES.fog },
]

/** The skies at the ordinary size, dusk chosen; a press or the arrow keys choose another. */
export const Skies: StoryObj = {
    render: () => <SwatchPicker label="Sky" options={SKY_OPTIONS} defaultValue="dusk" />,
}

/** A sphere in a shading mode, drawn in the theme's inks so it follows light and dark. */
function Sphere({ mode }: { mode: 'lit' | 'flat' | 'wire' }) {
    return (
        <svg viewBox="0 0 64 48" aria-hidden className="block size-full bg-muted">
            {mode === 'wire' ? (
                <g className="fill-none stroke-foreground" strokeWidth={1}>
                    <circle cx={32} cy={24} r={16} />
                    <ellipse cx={32} cy={24} rx={16} ry={6} />
                    <ellipse cx={32} cy={24} rx={6} ry={16} />
                </g>
            ) : (
                <>
                    <circle cx={32} cy={24} r={16} className="fill-primary" />
                    {mode === 'lit' && <circle cx={26} cy={18} r={6} className="fill-primary-foreground opacity-40" />}
                </>
            )}
        </svg>
    )
}

/** Pictures drawn as nodes rather than addresses: a viewport's shading, each a sphere in the theme's inks. */
export const Drawn: StoryObj = {
    render: () => (
        <SwatchPicker
            label="Shading"
            defaultValue="lit"
            options={[
                { value: 'lit', label: 'Lit', image: <Sphere mode="lit" /> },
                { value: 'unlit', label: 'Unlit', image: <Sphere mode="flat" /> },
                { value: 'wireframe', label: 'Wireframe', image: <Sphere mode="wire" /> },
            ]}
        />
    ),
}

/** The three sizes, small, medium and large: each tile at least 64, 88 and 128 wide, sharing the row's rest. */
export const Sizes: StoryObj = {
    render: () => (
        <Stack gap="xl">
            <SwatchPicker label="Sky" size="sm" options={SKY_OPTIONS} defaultValue="night" />
            <SwatchPicker label="Sky" options={SKY_OPTIONS} defaultValue="night" />
            <SwatchPicker label="Sky" size="lg" options={SKY_OPTIONS} defaultValue="night" />
        </Stack>
    ),
}

/** Shut: the choice shows, dimmed, and takes no press. */
export const Disabled: StoryObj = {
    render: () => <SwatchPicker label="Sky" options={SKY_OPTIONS} defaultValue="clear" disabled />,
}
