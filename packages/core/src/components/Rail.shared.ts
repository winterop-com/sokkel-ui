import type { WordMessages, WordsPart } from '../lib/words'
import type { RailEntry, RailGroup, RailState, RailView, RailWords, RailSize } from './Rail'

/**
 * What the rail draws between its head and its foot: the places' icons while collapsed, since a
 * body has no icon form, else the body when it has one and shows it, else the places.
 */
export function railShows(state: RailState, view: RailView): 'icons' | RailView {
    if (state.collapsed) return 'icons'
    return state.body && view === 'body' ? 'body' : 'places'
}

/**
 * The view a rail holding its own goes to as its state changes: back to the body when a body is
 * given anew or the rail collapses, so a page that brings a body and an expanded rail both show it.
 */
export function railViewAfter(view: RailView, before: RailState, now: RailState): RailView {
    if ((now.body && !before.body) || (now.collapsed && !before.collapsed)) return 'body'
    return view
}

/** The rail's own words in English; a rail with words of its own starts from these. */
export const RAIL_WORDS: RailWords = {
    collapse: 'Collapse the navigation',
    expand: 'Expand the navigation',
    resize: 'Resize the navigation',
    unread: 'Unread',
    places: 'All places',
    actions: (item) => `Actions for ${item}`,
}

/** Where a catalog holds a rail's words, and the arguments its phrases name. */
export const RAIL_PART: WordsPart<RailWords> = { id: 'rail', words: RAIL_WORDS, args: { actions: 'item' } }

/** A rail's phrases as ICU messages in English, for the catalog. */
export const RAIL_MESSAGES: WordMessages<RailWords> = {
    actions: 'Actions for {item}',
}

/**
 * The rail's widths: 240 at the start, 200 to 360 by its edge. An app that keeps the width itself
 * (`size` with `onSizeChange`, stored per reader) starts from `RAIL_SIZE.default`.
 */
export const RAIL_SIZE: Readonly<RailSize> = { default: 240, min: 200, max: 360 }

/**
 * The unfolded parents once the place shown has moved: each parent reached now that was not
 * before is added, unless already unfolded; the list itself when nothing is added.
 */
export function unfoldReached(unfolded: string[], before: readonly string[], now: readonly string[]): string[] {
    const added = now.filter((id) => !before.includes(id) && !unfolded.includes(id))
    return added.length === 0 ? unfolded : [...unfolded, ...added]
}

/** The rail's first places a phone's tab bar holds: the top entries with an icon that lead somewhere or press, at most `count`. */
export function railTabs(groups: readonly RailGroup[], count: number): RailEntry[] {
    return groups
        .flatMap((group) => group.entries)
        .filter((entry) => entry.icon !== undefined && (entry.href !== undefined || entry.onSelect !== undefined))
        .slice(0, Math.max(0, Math.round(count)))
}

/** Whether an entry is the place shown, or a parent holding it. */
export const placeShown = (entry: RailEntry): boolean =>
    entry.active === true || entry.entries?.some((child) => child.active === true) === true

/** Whether two sets of the rail's groups draw the same places: the same entries with the same faces, links, presses and marks. */
export function samePlaces(a: readonly RailGroup[], b: readonly RailGroup[]): boolean {
    const entries = (groups: readonly RailGroup[]) => groups.flatMap((group) => group.entries)
    const left = entries(a)
    const right = entries(b)
    return (
        left.length === right.length &&
        left.every((one, index) => {
            const other = right[index]
            return (
                one.id === other.id &&
                one.label === other.label &&
                one.icon === other.icon &&
                one.href === other.href &&
                one.onSelect === other.onSelect &&
                one.count === other.count &&
                one.unread === other.unread &&
                one.dot === other.dot &&
                placeShown(one) === placeShown(other) &&
                (one.active === true) === (other.active === true)
            )
        })
    )
}
