import type { WordsPart } from '../lib/words'
import { fitCount } from './TagChips.shared'
import type { ReactNode } from 'react'
import type { ToolbarWords, ToolbarItem, ToolbarEntry } from './Toolbar'

export const TOOLBAR_WORDS: ToolbarWords = {
    more: 'More',
    moreWays: 'More ways',
}

/** Where a catalog holds a toolbar's words. */
export const TOOLBAR_PART: WordsPart<ToolbarWords> = { id: 'toolbar', words: TOOLBAR_WORDS }

/**
 * The tools the row has room for, in order, and the rest for More: as many as fit `room` with the
 * gap between each two, keeping room for More whenever any are left out.
 */
export function toolbarSplit<T>(
    items: readonly T[],
    widths: readonly number[],
    room: number,
    gap: number,
    moreWidth: number,
): { inline: T[]; overflow: T[] } {
    const count = fitCount(widths.slice(0, items.length), room, gap, moreWidth)
    return { inline: items.slice(0, count), overflow: items.slice(count) }
}

/** A reason that says something, as `reason` props are read across the library. */
export function said(reason: ReactNode): boolean {
    return reason !== undefined && reason !== null && reason !== false
}

/** What More lists for a tool: its own entry, then its related ways in order, all shut with it. */
export function toolbarEntries(item: ToolbarItem): ToolbarEntry[] {
    const shut = said(item.reason) || item.disabled === true
    const own: ToolbarEntry = {
        key: item.id,
        label: item.label,
        icon: item.icon,
        note: said(item.reason) ? item.reason : undefined,
        onSelect: item.onSelect,
        shut,
        destructive: item.destructive === true,
        pressed: item.pressed,
        inset: false,
    }
    const ways = (item.more ?? []).map((way, index): ToolbarEntry => ({
        key: `${item.id}-${String(index)}`,
        label: way.label,
        icon: way.icon,
        note: way.description,
        onSelect: way.onSelect,
        shut: shut || way.disabled === true,
        destructive: way.destructive === true,
        inset: item.icon !== undefined && way.icon === undefined,
    }))
    return [own, ...ways]
}
