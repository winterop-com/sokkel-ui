import type { Meta, StoryObj } from '@storybook/react-vite'
import { AudioLines, Box, FileCode, Image } from 'lucide-react'
import type { ReactNode } from 'react'

import { AssetGrid, type AssetItem } from '@winterop-com/sokkel-ui/AssetGrid'
import { Chip } from '@winterop-com/sokkel-ui/Chip'
import { DragDrop } from '@winterop-com/sokkel-ui/DragDrop'
import { DragSource, DragSourceGrip } from '@winterop-com/sokkel-ui/DragSource'
import { FileTypeIcon, type FileKind } from '@winterop-com/sokkel-ui/FileList'
import { InlineField } from '@winterop-com/sokkel-ui/InlineField'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { NumberField } from '@winterop-com/sokkel-ui/NumberField'
import { PropertyGroup, PropertyRow } from '@winterop-com/sokkel-ui/PropertyRow'
import { ReferenceField, type Reference } from '@winterop-com/sokkel-ui/ReferenceField'

/**
 * A field that points at one object or asset of a scene: its icon and name, a button that clears
 * it, a pick button that opens a search list, and a drop of an asset dragged onto it. Each story
 * answers from a fixed list, so it renders the same every time.
 */
const meta: Meta = { title: 'Patterns/Forms/Reference field', parameters: { frame: 'column' } }
export default meta

const ASSETS: Reference[] = [
    { id: 'beam-cookie', label: 'beam_cookie', kind: 'texture' },
    { id: 'wood-albedo', label: 'wood_albedo', kind: 'texture' },
    { id: 'foghorn', label: 'foghorn', kind: 'audio' },
    { id: 'gulls', label: 'gulls', kind: 'audio' },
    { id: 'beam', label: 'beam.lua', kind: 'script' },
    { id: 'skiff', label: 'Skiff', kind: 'prefab' },
    { id: 'trawler', label: 'Trawler', kind: 'prefab' },
    { id: 'buoy', label: 'Buoy', kind: 'prefab' },
]

const ICONS: Record<string, ReactNode> = {
    texture: <Image aria-hidden />,
    audio: <AudioLines aria-hidden />,
    script: <FileCode aria-hidden />,
    prefab: <Box aria-hidden />,
}

const iconOf = (reference: Reference) => (reference.kind === undefined ? undefined : ICONS[reference.kind])

/** Points at nothing yet: the pick button opens the textures to choose from. */
export const Empty: StoryObj = {
    render: () => (
        <InlineField id="cookie-empty" label="Cookie" size="sm">
            <ReferenceField id="cookie-empty" accept={['texture']} options={ASSETS} renderIcon={iconOf} />
        </InlineField>
    ),
}

/** Points at a texture: its icon and name, a button that clears it, and the pick button. */
export const Chosen: StoryObj = {
    render: () => (
        <InlineField id="cookie-chosen" label="Cookie" size="sm">
            <ReferenceField id="cookie-chosen" accept={['texture']} options={ASSETS} defaultValue={ASSETS[0]} renderIcon={iconOf} />
        </InlineField>
    ),
}

/**
 * `size`: `md` in a form, `sm` and `xs` in an inspector's rows, each beside a number of the same
 * size, so the fields of one row stand at one height.
 */
export const Sizes: StoryObj = {
    render: () => (
        <Stack gap="lg" className="max-w-sm">
            <InlineField id="sizes-md" label="Cookie">
                <ReferenceField id="sizes-md" accept={['texture']} options={ASSETS} defaultValue={ASSETS[0]} renderIcon={iconOf} />
            </InlineField>
            <PropertyGroup>
                <PropertyRow label="Clip" htmlFor="sizes-sm">
                    <ReferenceField
                        id="sizes-sm"
                        size="sm"
                        accept={['audio']}
                        options={ASSETS}
                        defaultValue={ASSETS[2]}
                        renderIcon={iconOf}
                    />
                </PropertyRow>
                <PropertyRow label="Volume" htmlFor="sizes-sm-volume">
                    <NumberField id="sizes-sm-volume" label="Volume" bare scrub size="sm" min={0} max={1} step={0.01} defaultValue={0.8} />
                </PropertyRow>
            </PropertyGroup>
            <PropertyGroup>
                <PropertyRow label="Script" htmlFor="sizes-xs" size="xs">
                    <ReferenceField
                        id="sizes-xs"
                        size="xs"
                        accept={['script']}
                        options={ASSETS}
                        defaultValue={ASSETS[4]}
                        renderIcon={iconOf}
                    />
                </PropertyRow>
                <PropertyRow label="Tick" htmlFor="sizes-xs-tick" size="xs">
                    <NumberField id="sizes-xs-tick" label="Tick" bare scrub size="xs" min={0} suffix="s" step={0.1} defaultValue={0.5} />
                </PropertyRow>
            </PropertyGroup>
        </Stack>
    ),
}

/** Shut: the texture shows, dimmed, with no clear button and the pick button off, and takes no drop. */
export const Disabled: StoryObj = {
    render: () => (
        <InlineField id="cookie-disabled" label="Cookie" size="sm">
            <ReferenceField
                id="cookie-disabled"
                accept={['texture']}
                options={ASSETS}
                defaultValue={ASSETS[0]}
                renderIcon={iconOf}
                disabled
            />
        </InlineField>
    ),
}

/** Invalid: a required reference left empty, drawn in the invalid ink until it points at something. */
export const Invalid: StoryObj = {
    render: () => (
        <InlineField id="clip-invalid" label="Clip" size="sm">
            <ReferenceField id="clip-invalid" accept={['audio']} options={ASSETS} renderIcon={iconOf} invalid />
        </InlineField>
    ),
}

/** The things to point at come from a search the app answers, a page at a time, here from the fixed list. */
export const Search: StoryObj = {
    render: () => (
        <InlineField id="target-search" label="Target" size="sm">
            <ReferenceField
                id="target-search"
                accept={['prefab']}
                loadOptions={(query) => Promise.resolve(ASSETS.filter((asset) => asset.label.toLowerCase().includes(query.toLowerCase())))}
                defaultValue={ASSETS[6]}
                renderIcon={iconOf}
            />
        </InlineField>
    ),
}

/** An asset that drags by a press anywhere on it, or from the keyboard by its grip. */
function Asset({ asset }: { asset: Reference }) {
    return (
        <DragSource drag={{ kind: 'asset', label: asset.label, value: { row: asset }, compact: true }}>
            {(source) => (
                <li ref={source.ref} {...source.press}>
                    <Row gap="3xs">
                        <DragSourceGrip source={source} label={`Drag ${asset.label}`} size="xs" />
                        <Chip tone="outline" icon={iconOf(asset)}>
                            {asset.label}
                        </Chip>
                    </Row>
                </li>
            )}
        </DragSource>
    )
}

/**
 * Inside a `DragDrop`, a field takes an asset dropped on it: drag `wood_albedo` onto the cookie or
 * `gulls` onto the clip. A field takes only the kinds it accepts, so a sound passes over the cookie
 * without marking it.
 */
export const Drop: StoryObj = {
    render: () => (
        <DragDrop>
            <Stack gap="lg">
                <Row as="ul" wrap>
                    {ASSETS.slice(0, 5).map((asset) => (
                        <Asset key={asset.id} asset={asset} />
                    ))}
                </Row>
                <Stack gap="sm">
                    <InlineField id="cookie-drop" label="Cookie" size="sm">
                        <ReferenceField
                            id="cookie-drop"
                            accept={['texture']}
                            options={ASSETS}
                            defaultValue={ASSETS[0]}
                            renderIcon={iconOf}
                        />
                    </InlineField>
                    <InlineField id="clip-drop" label="Clip" size="sm">
                        <ReferenceField id="clip-drop" accept={['audio']} options={ASSETS} renderIcon={iconOf} />
                    </InlineField>
                </Stack>
            </Stack>
        </DragDrop>
    ),
}

const HARBOR_ASSETS: AssetItem[] = [
    { id: 'foghorn', name: 'foghorn', kind: 'audio' },
    { id: 'gulls', name: 'gulls', kind: 'audio' },
    { id: 'beam', name: 'beam.lua', kind: 'script' },
    { id: 'skiff', name: 'Skiff', kind: 'prefab' },
    { id: 'trawler', name: 'Trawler', kind: 'prefab' },
    { id: 'planks', name: 'Planks', kind: 'material' },
]

const kindIcon = (reference: Reference) => <FileTypeIcon kind={(reference.kind ?? 'other') as FileKind} />

/**
 * A tile of an asset grid dropped onto a field: drag `gulls` onto the clip or `Skiff` onto the
 * target. The grid's tiles carry their asset as their row, which the field reads; each field takes
 * only its own kind.
 */
export const FromAssetGrid: StoryObj = {
    name: 'From an asset grid',
    render: () => (
        <DragDrop>
            <Stack gap="lg">
                <AssetGrid label="Harbor" items={HARBOR_ASSETS} draggable tileSize={76} />
                <Stack gap="sm">
                    <InlineField id="clip-grid" label="Clip" size="sm">
                        <ReferenceField
                            id="clip-grid"
                            accept={['audio']}
                            defaultValue={{ id: 'foghorn', label: 'foghorn', kind: 'audio' }}
                            renderIcon={kindIcon}
                        />
                    </InlineField>
                    <InlineField id="target-grid" label="Target" size="sm">
                        <ReferenceField id="target-grid" accept={['prefab']} renderIcon={kindIcon} />
                    </InlineField>
                </Stack>
            </Stack>
        </DragDrop>
    ),
}
