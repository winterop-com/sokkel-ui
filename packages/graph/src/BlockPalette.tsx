'use client'

import { Box } from 'lucide-react'
import { useState, type DragEvent } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { blockBadge, GRAPH_DRAG_TYPE, groupBlocks, type BlockGroup, type PipelineBlock } from './blocks'
import { Chip } from '@winterop-com/sokkel-ui/Chip'
import { GroupLabel } from '@winterop-com/sokkel-ui/GroupLabel'
import { BLOCK_PALETTE_PART } from './BlockPalette.shared'

export { BLOCK_PALETTE_PART, BLOCK_PALETTE_WORDS } from './BlockPalette.shared'

/** The words of a palette. */
export interface BlockPaletteWords {
    /** The accessible name of the palette. */
    label: string
    search: string
    /** The text when no block matches the search. */
    none: string
    /** The line below the list, which tells how to use a block. */
    hint: string
    clear: string
}

export interface BlockRowProps {
    block: PipelineBlock
    active?: boolean
    /** Shows the description on its own line below the title, in place of the kind. */
    showDescription?: boolean
}

/**
 * One block as a row. The row shows the icon, the title and the badge at the end. The title is the name, or
 * the kind in the code face when there is no name. Below a name, the row shows the kind, or the description
 * with `showDescription`.
 */
export function BlockRow({ block, active = false, showDescription = false }: BlockRowProps) {
    const Icon = block.icon ?? Box
    const named = block.name !== undefined && block.name !== ''
    const described = showDescription && block.description !== undefined && block.description !== ''
    const badge = blockBadge(block)
    return (
        <span className="flex min-w-0 items-center gap-2.5">
            <span
                className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-control border border-border bg-background text-muted-foreground',
                    active && 'border-border-strong text-foreground',
                )}
                aria-hidden
            >
                <Icon className="size-3.5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
                <span className={cn('truncate text-sm leading-5', !named && 'font-mono')}>{named ? block.name : block.kind}</span>
                {described ? (
                    <span className="line-clamp-2 text-xs leading-4 text-muted-foreground">{block.description}</span>
                ) : (
                    named && <span className="truncate font-mono text-xs leading-4 text-muted-foreground">{block.kind}</span>
                )}
            </span>
            {badge !== null && (
                <Chip tone={badge.tone} hue={badge.hue} title={badge.title} className="self-start">
                    {badge.label}
                </Chip>
            )}
        </span>
    )
}

export interface BlockPaletteProps {
    blocks: readonly PipelineBlock[]
    groups: readonly BlockGroup[]
    /** Called with a block on a click. */
    onSelect?: (block: PipelineBlock) => void
    /** The text of the search, when the app controls it. */
    query?: string
    onQueryChange?: (query: string) => void
    words?: Partial<BlockPaletteWords>
    className?: string
}

/**
 * The blocks for a pipeline, listed in their groups below a search. The user can drag a block to a canvas
 * whose `editing` has `onDropItem`. The drag contains the block's kind under `GRAPH_DRAG_TYPE`. A click
 * chooses the block. The palette fills its column, and its list scrolls.
 */
export function BlockPalette({ blocks, groups, onSelect, query: held, onQueryChange, words: given, className }: BlockPaletteProps) {
    const words = useWords(BLOCK_PALETTE_PART, given)
    const [own, setOwn] = useState('')
    const query = held ?? own
    const setQuery = (next: string) => {
        if (held === undefined) setOwn(next)
        onQueryChange?.(next)
    }
    const listed = groupBlocks(blocks, groups, query)

    const onDragStart = (block: PipelineBlock) => (event: DragEvent<HTMLButtonElement>) => {
        event.dataTransfer.setData(GRAPH_DRAG_TYPE, block.kind)
        event.dataTransfer.setData('text/plain', block.kind)
        event.dataTransfer.effectAllowed = 'copy'
    }

    return (
        <nav
            aria-label={words.label}
            data-slot="block-palette"
            className={cn('flex min-h-0 flex-col overflow-hidden rounded-surface border border-border bg-card', className)}
        >
            <div className="shrink-0 border-b border-border p-2">
                <SearchField
                    value={query}
                    onValueChange={setQuery}
                    placeholder={words.search}
                    shortcut={false}
                    words={{ clear: words.clear }}
                />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
                {listed.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted-foreground">{words.none}</p>}
                {listed.map(({ group, blocks: inGroup }) => (
                    <section key={group.id} aria-label={group.label} className="pb-1.5">
                        <GroupLabel as="h3" className="px-2 pt-2 pb-1">
                            {group.label}
                        </GroupLabel>
                        <ul className="flex flex-col">
                            {inGroup.map((block) => (
                                <li key={block.kind}>
                                    <button
                                        type="button"
                                        draggable
                                        onDragStart={onDragStart(block)}
                                        onClick={() => onSelect?.(block)}
                                        title={block.description}
                                        className="flex w-full cursor-grab items-center rounded-control px-1.5 py-1 text-left outline-none hover:bg-hover focus-visible:outline-focus focus-visible:-outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid active:cursor-grabbing"
                                    >
                                        <BlockRow block={block} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
            <p className="shrink-0 border-t border-border px-3 py-2 text-xs text-muted-foreground">{words.hint}</p>
        </nav>
    )
}
