import type { ComponentType } from 'react'

import type { ChipHue, ChipTone } from '@winterop-com/sokkel-ui/Chip'

/** One kind of step for a pipeline, as a palette or a picker shows it. */
export interface PipelineBlock {
    /** The key of the block, in the code face. It is the kind of a step made from the block. */
    kind: string
    /** A title for people. The default title is the kind. */
    name?: string
    description?: string
    /** The id of the group that contains the block. */
    group: string
    icon?: ComponentType<{ className?: string }>
    /**
     * A short word at the end of the row, such as the type of block. A string shows in a neutral chip. An
     * object gives the label a tone or the hue of a category.
     */
    badge?: string | PipelineBlockBadge
    /** Other words by which a search finds the block. */
    keywords?: readonly string[]
}

/** The badge of a block in a tone or the hue of a category, as on a chip. */
export interface PipelineBlockBadge {
    label: string
    /** The default is neutral. */
    tone?: ChipTone
    /**
     * The hue of the block's category, from the chart palette or a kind color, in place of the tone. Use the
     * same hue for all blocks of one category.
     */
    hue?: ChipHue
    /** The text on hover over the badge. */
    title?: string
}

/** The badge of a block as a label, a tone and a title, or null when it has none. */
export function blockBadge(block: PipelineBlock): PipelineBlockBadge | null {
    const badge = typeof block.badge === 'string' ? { label: block.badge } : block.badge
    return badge === undefined || badge.label === '' ? null : badge
}

/** A heading above a list of blocks. The groups show in the given order. */
export interface BlockGroup {
    id: string
    label: string
}

/** The data type under which a drag contains the kind of a block, from a palette to a canvas. */
export const GRAPH_DRAG_TYPE = 'application/x-graph-item'

/** Whether a block matches the typed text. Every word must be in its kind, name, description, badge or keywords. */
export function blockMatches(block: PipelineBlock, query: string): boolean {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (words.length === 0) return true
    const text = [block.kind, block.name ?? '', block.description ?? '', blockBadge(block)?.label ?? '', ...(block.keywords ?? [])]
        .join(' ')
        .toLowerCase()
    return words.every((word) => text.includes(word))
}

/**
 * The blocks that match a query, in their groups and in the order of the groups. A group without a match is
 * not in the result.
 */
export function groupBlocks(
    blocks: readonly PipelineBlock[],
    groups: readonly BlockGroup[],
    query = '',
): { group: BlockGroup; blocks: PipelineBlock[] }[] {
    return groups
        .map((group) => ({ group, blocks: blocks.filter((block) => block.group === group.id && blockMatches(block, query)) }))
        .filter((entry) => entry.blocks.length > 0)
}
