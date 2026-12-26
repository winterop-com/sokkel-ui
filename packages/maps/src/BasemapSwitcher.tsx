'use client'

import { Layers } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { SwatchPicker } from '@winterop-com/sokkel-ui/SwatchPicker'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import type { Basemap } from './basemap'
import { useOptionalMapContext } from './context'
import { BASEMAP_PART } from './BasemapSwitcher.shared'

export { BASEMAP_PART, BASEMAP_WORDS } from './BasemapSwitcher.shared'

/** The words of a basemap choice. `label` names the button, its menu and the gallery. */
export interface BasemapWords {
    label: string
}

export interface BasemapPreviewProps {
    basemap: Basemap
    className?: string
}

type PreviewLoader = () => Promise<string>

/** Each preview fetched so far, by the function that fetches it. */
const fetched = new WeakMap<PreviewLoader, string>()

/** The address of a basemap's preview: given, fetched, or undefined while it is fetched or when it fails. */
function usePreview(preview: Basemap['preview']): string | undefined {
    const known = typeof preview === 'function' ? fetched.get(preview) : preview
    const [loaded, setLoaded] = useState<{ from: PreviewLoader; src: string } | null>(null)
    useEffect(() => {
        if (typeof preview !== 'function' || fetched.has(preview)) return
        let live = true
        preview().then(
            (src) => {
                fetched.set(preview, src)
                if (live) setLoaded({ from: preview, src })
            },
            () => undefined,
        )
        return () => {
            live = false
        }
    }, [preview])
    return known ?? (loaded !== null && loaded.from === preview ? loaded.src : undefined)
}

/** The preview image of a basemap. It is a muted tile while the image loads, and the card color for a basemap without tiles. */
export function BasemapPreview({ basemap, className }: BasemapPreviewProps) {
    const src = usePreview(basemap.preview)
    if (basemap.preview !== undefined && src === undefined) {
        return <span aria-hidden className={cn('block shrink-0 rounded-mini bg-muted ring-1 ring-foreground/15', className)} />
    }
    if (src === undefined) {
        return (
            <span
                aria-hidden
                className={cn(
                    'block shrink-0 rounded-mini bg-card bg-[radial-gradient(var(--border-strong)_1px,transparent_1px)] bg-size-[6px_6px] ring-1 ring-foreground/15',
                    className,
                )}
            />
        )
    }
    return (
        <img
            src={src}
            alt=""
            draggable={false}
            className={cn('block shrink-0 rounded-mini object-cover ring-1 ring-foreground/15', className)}
        />
    )
}

export interface BasemapSwitcherProps {
    basemaps: readonly Basemap[]
    /** The id of the current basemap. */
    value: string
    onValueChange: (id: string) => void
    words?: Partial<BasemapWords>
    defaultOpen?: boolean
    className?: string
}

/**
 * A button that opens the choice of basemap, with one entry and a preview for each basemap. In a map, its
 * menu opens in the map's own frame, so it also shows in full screen.
 */
export function BasemapSwitcher({ basemaps, value, onValueChange, words: given, defaultOpen = false, className }: BasemapSwitcherProps) {
    const { label } = useWords(BASEMAP_PART, given)
    const map = useOptionalMapContext()
    return (
        <DropdownMenu defaultOpen={defaultOpen}>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="outline"
                        size="sm"
                        square
                        aria-label={label}
                        title={label}
                        className={cn('bg-card text-foreground shadow-surface hover:bg-hover dark:bg-card', className)}
                    />
                }
            >
                <Layers />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="left" align="start" container={map?.scope} className="w-52">
                <DropdownMenuGroup>
                    <DropdownMenuLabel>{label}</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={value} onValueChange={(next: string) => onValueChange(next)}>
                        {basemaps.map((basemap) => (
                            <DropdownMenuRadioItem key={basemap.id} value={basemap.id} className="gap-2.5 py-1.5">
                                <BasemapPreview basemap={basemap} className="h-8 w-11" />
                                {basemap.name}
                            </DropdownMenuRadioItem>
                        ))}
                    </DropdownMenuRadioGroup>
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export interface BasemapGalleryProps {
    basemaps: readonly Basemap[]
    value: string
    onValueChange: (id: string) => void
    words?: Partial<BasemapWords>
    className?: string
}

/**
 * All basemaps as preview tiles with their names, for a choice in a panel and not behind a button. The
 * current basemap has a ring. It is a `SwatchPicker` with three tiles in a row, so the arrow keys move
 * between the basemaps and choose one.
 */
export function BasemapGallery({ basemaps, value, onValueChange, words: given, className }: BasemapGalleryProps) {
    const { label } = useWords(BASEMAP_PART, given)
    return (
        <SwatchPicker
            label={label}
            size="sm"
            value={value}
            onValueChange={onValueChange}
            options={basemaps.map((basemap) => ({
                value: basemap.id,
                label: basemap.name,
                image: <BasemapPreview basemap={basemap} className="size-full rounded-none ring-0" />,
            }))}
            className={cn('grid-cols-3', className)}
        />
    )
}
