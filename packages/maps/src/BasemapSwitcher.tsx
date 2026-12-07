import { Layers } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords, type WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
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

/** The words a basemap choice says: `label` names the button, its menu and the gallery. */
export interface BasemapWords {
    label: string
}

export const BASEMAP_WORDS: BasemapWords = { label: 'Basemap' }

/** Where a catalog holds a basemap choice's words. */
export const BASEMAP_PART: WordsPart<BasemapWords> = { id: 'basemap', words: BASEMAP_WORDS }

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

/** A basemap's preview image, a muted tile while it is fetched, or the card color for one without tiles. */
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
    /** The id of the basemap drawn. */
    value: string
    onValueChange: (id: string) => void
    words?: Partial<BasemapWords>
    defaultOpen?: boolean
    className?: string
}

/**
 * A button that opens the choice of basemap: one entry per basemap, each with its preview. Inside
 * a map its menu opens in the map's own frame, so it still shows while the map is full screen.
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
 * Every basemap as a preview tile with its name, the drawn one ringed: the choice laid out in a
 * panel rather than behind a button.
 */
export function BasemapGallery({ basemaps, value, onValueChange, words: given, className }: BasemapGalleryProps) {
    const { label } = useWords(BASEMAP_PART, given)
    return (
        <div role="radiogroup" aria-label={label} className={cn('grid grid-cols-3 gap-1.5', className)}>
            {basemaps.map((basemap) => {
                const chosen = basemap.id === value
                return (
                    <button
                        key={basemap.id}
                        type="button"
                        role="radio"
                        aria-checked={chosen}
                        onClick={() => onValueChange(basemap.id)}
                        className={cn(
                            'flex min-w-0 flex-col gap-1 rounded-md p-1 text-left text-2xs outline-none hover:bg-hover focus-visible:ring-focus focus-visible:ring-ring',
                            chosen ? 'font-medium text-foreground' : 'text-muted-foreground',
                        )}
                    >
                        <BasemapPreview basemap={basemap} className={cn('aspect-[4/3] w-full', chosen && 'ring-2 ring-primary')} />
                        <span className="truncate">{basemap.name}</span>
                    </button>
                )
            })}
        </div>
    )
}
