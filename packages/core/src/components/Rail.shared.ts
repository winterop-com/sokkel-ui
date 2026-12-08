import type { WordsPart } from '../lib/words'
import type { RailState, RailView, RailWords, RailSize } from './Rail'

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
}

/** Where a catalog holds a rail's words. */
export const RAIL_PART: WordsPart<RailWords> = { id: 'rail', words: RAIL_WORDS }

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
