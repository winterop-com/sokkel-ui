import type { WordMessages, WordsPart } from '../lib/words'
import type { RailEntry, RailGroup, RailState, RailView, RailWords, RailSize } from './Rail'

/**
 * What the rail draws between its head and its foot. While it is collapsed, it draws the icons of
 * the places, because a body has no icon form. Otherwise, it draws the body when there is one and
 * the view shows it, or else the places.
 */
export function railShows(state: RailState, view: RailView): 'icons' | RailView {
    if (state.collapsed) return 'icons'
    return state.body && view === 'body' ? 'body' : 'places'
}

/**
 * The next view of a rail that keeps its own view, when its state changes. It goes back to the body
 * when the rail gets a new body or collapses. Thus after a page adds a body, or after the rail
 * expands again, the body shows.
 */
export function railViewAfter(view: RailView, before: RailState, now: RailState): RailView {
    if ((now.body && !before.body) || (now.collapsed && !before.collapsed)) return 'body'
    return view
}

/** The rail's own words in English. A rail that has its own words starts from these. */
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
 * The rail's widths in pixels: 240 at the start (264 in a desktop window that has the system's
 * buttons over the rail), and 200 to 360 with a drag of its edge. An app
 * that keeps the width itself (`size` with `onSizeChange`, stored for each reader) starts from
 * `RAIL_SIZE.default`.
 */
export const RAIL_SIZE: Readonly<RailSize> = { default: 240, desktop: 264, min: 200, max: 360 }

/**
 * The unfolded parents after the shown place has changed. The function adds each parent that is
 * reached now and was not reached before, unless it is already unfolded. If it adds nothing, it
 * returns the same list.
 */
export function unfoldReached(unfolded: string[], before: readonly string[], now: readonly string[]): string[] {
    const added = now.filter((id) => !before.includes(id) && !unfolded.includes(id))
    return added.length === 0 ? unfolded : [...unfolded, ...added]
}

/** The rail's first places for a phone's tab bar. They are the top entries that have an icon and an `href` or `onSelect`, up to `count`. */
export function railTabs(groups: readonly RailGroup[], count: number): RailEntry[] {
    return groups
        .flatMap((group) => group.entries)
        .filter((entry) => entry.icon !== undefined && (entry.href !== undefined || entry.onSelect !== undefined))
        .slice(0, Math.max(0, Math.round(count)))
}

/** Whether an entry is the shown place, or a parent that contains it. */
export const placeShown = (entry: RailEntry): boolean =>
    entry.active === true || entry.entries?.some((child) => child.active === true) === true

/** Whether two sets of the rail's groups draw the same places, with the same entries, looks, links, presses and marks. */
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
