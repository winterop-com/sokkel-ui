'use client'

import { Search } from 'lucide-react'
import { useEffect, useId, useState, type KeyboardEvent } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { composing } from '@winterop-com/sokkel-ui/lib/keys'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { BlockRow } from './BlockPalette'
import { groupBlocks, type BlockGroup, type PipelineBlock } from './blocks'
import { GroupLabel } from '@winterop-com/sokkel-ui/GroupLabel'
import { Input } from '@winterop-com/sokkel-ui/primitives/input'
import { BLOCK_PICKER_PART } from './BlockPicker.shared'

export { BLOCK_PICKER_PART, BLOCK_PICKER_WORDS } from './BlockPicker.shared'

/** The words of a block picker. */
export interface BlockPickerWords {
    /** The name of the search field. */
    search: string
    /** The text in the empty search field. The default is the name of the search field. */
    placeholder?: string
    /** The name of the list. */
    list: string
    /** The text when no block matches the search. */
    none: string
    /** The text when no block fits in the place of the new step. */
    nothing: string
    /** The text while the blocks load. */
    loading: string
}

const WIDTH = { md: 'w-64', lg: 'w-80', xl: 'w-96' } as const

export interface BlockPickerProps {
    blocks: readonly PipelineBlock[]
    groups: readonly BlockGroup[]
    onSelect: (block: PipelineBlock) => void
    /** Called with false when the user closes the picker. */
    onOpenChange?: (open: boolean) => void
    /** The place of the new step, as text above the search: "After validate". */
    title?: string
    /** Whether the blocks still load. The picker then shows this, and Enter chooses nothing. */
    loading?: boolean
    /** Shows the description of each block on its own line below the title. */
    showDescription?: boolean
    /**
     * The width of the picker: `md` (16rem, the default), `lg` (20rem) or `xl` (24rem). Use a larger width
     * for a longer placeholder or for descriptions. Above a canvas, the picker is never wider than the
     * canvas.
     */
    width?: 'md' | 'lg' | 'xl'
    words?: Partial<BlockPickerWords>
    className?: string
}

/**
 * A searchable list of blocks, from which the user chooses one for a new step. The step can go after a step,
 * between two steps, or at the end of a connection.
 *
 * The search gets the focus. The arrow keys move through the list, and Enter chooses a block. Escape clears
 * the search, or closes the picker when the search is empty. Give the picker only the blocks that fit in the
 * place of the new step. To open it on a canvas, put it in a `GraphOverlay`.
 */
export function BlockPicker({
    blocks,
    groups,
    onSelect,
    onOpenChange,
    title,
    loading = false,
    showDescription = false,
    width = 'md',
    words: given,
    className,
}: BlockPickerProps) {
    const words = useWords(BLOCK_PICKER_PART, given)
    const [query, setQuery] = useState('')
    const [active, setActive] = useState(0)
    const listed = loading ? [] : groupBlocks(blocks, groups, query)
    const flat = listed.flatMap((entry) => entry.blocks)
    const at = Math.min(active, Math.max(0, flat.length - 1))
    const base = useId()
    const optionId = (index: number) => `${base}-o${String(index)}`
    // The focus stays in the search, so the list is scrolled to the active block for it.
    useEffect(() => {
        document.getElementById(`${base}-o${String(at)}`)?.scrollIntoView({ block: 'nearest' })
    }, [base, at])

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        // A key that ends a word being composed, as in Japanese, is the input method's.
        if (composing(event)) return
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            if (flat.length === 0) return
            const step = event.key === 'ArrowDown' ? 1 : -1
            setActive((at + step + flat.length) % flat.length)
        } else if (event.key === 'Enter') {
            event.preventDefault()
            const block = flat[at]
            if (block !== undefined) onSelect(block)
        } else if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            if (query !== '') {
                setQuery('')
                setActive(0)
            } else onOpenChange?.(false)
        }
    }

    let index = -1
    return (
        <div
            data-slot="block-picker"
            className={cn(
                'flex max-h-[min(20rem,var(--graph-overlay-room,20rem))] max-w-[var(--graph-overlay-width,none)] flex-col overflow-hidden rounded-control border border-border bg-popover text-popover-foreground shadow-pop',
                WIDTH[width],
                className,
            )}
        >
            {title !== undefined && <p className="shrink-0 truncate px-3 pt-2.5 text-xs font-medium text-muted-foreground">{title}</p>}
            <label className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2">
                <Search className="size-4 shrink-0 text-faint" aria-hidden />
                <Input
                    bare
                    autoFocus
                    role="combobox"
                    aria-expanded
                    aria-controls={`${base}-list`}
                    aria-activedescendant={flat.length > 0 ? optionId(at) : undefined}
                    aria-label={words.search}
                    placeholder={words.placeholder ?? words.search}
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value)
                        setActive(0)
                    }}
                    onKeyDown={onKeyDown}
                    className="min-w-0 flex-1 text-sm placeholder:text-faint"
                />
            </label>
            <div id={`${base}-list`} role="listbox" aria-label={words.list} className="min-h-0 flex-1 overflow-y-auto p-1">
                {flat.length === 0 && (
                    <p role={loading ? 'status' : undefined} className="px-2 py-5 text-center text-sm text-muted-foreground">
                        {loading ? words.loading : blocks.length === 0 ? words.nothing : words.none}
                    </p>
                )}
                {listed.map(({ group, blocks: inGroup }) => (
                    <div key={group.id} role="group" aria-label={group.label}>
                        <GroupLabel className="px-2 pt-1.5 pb-0.5">{group.label}</GroupLabel>
                        {inGroup.map((block) => {
                            index += 1
                            const mine = index
                            return (
                                <div
                                    key={block.kind}
                                    id={optionId(mine)}
                                    role="option"
                                    aria-selected={mine === at}
                                    title={showDescription ? undefined : block.description}
                                    onPointerMove={() => setActive(mine)}
                                    onClick={() => onSelect(block)}
                                    className={cn('cursor-pointer rounded-chip px-1.5 py-1', mine === at && 'bg-muted')}
                                >
                                    <BlockRow block={block} active={mine === at} showDescription={showDescription} />
                                </div>
                            )
                        })}
                    </div>
                ))}
            </div>
        </div>
    )
}
