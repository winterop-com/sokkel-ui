import { writeCount } from '../../lib/numbers'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { DashboardArrangeWords } from './DashboardArrange'

export const DASHBOARD_ARRANGE_WORDS: DashboardArrangeWords = {
    move: (panel) => `Move ${panel}`,
    size: (panel) => `Size of ${panel}`,
    remove: (panel) => `Remove ${panel}`,
    configure: (panel) => `Configure ${panel}`,
    spans: { sixth: 'Sixth', quarter: 'Quarter', third: 'Third', half: 'Half', 'two-thirds': 'Two thirds', full: 'Full width' },
    palette: 'Widgets',
    add: (widget) => `Add ${widget}`,
    end: 'Drop here to add at the end',
    moved: (panel, place, count) => `${panel} moved to ${writeCount(place)} of ${writeCount(count)}`,
}

/** Where a catalog holds a dashboard arrangement's words, and the arguments its phrases name. */
export const DASHBOARD_ARRANGE_PART: WordsPart<DashboardArrangeWords> = {
    id: 'dashboardArrange',
    words: DASHBOARD_ARRANGE_WORDS,
    args: { move: 'panel', size: 'panel', remove: 'panel', configure: 'panel', add: 'widget', moved: 'panel place count' },
}

/** A dashboard arrangement's phrases as ICU messages in English, for the catalog. */
export const DASHBOARD_ARRANGE_MESSAGES: WordMessages<DashboardArrangeWords> = {
    move: 'Move {panel}',
    size: 'Size of {panel}',
    remove: 'Remove {panel}',
    configure: 'Configure {panel}',
    add: 'Add {widget}',
    moved: '{panel} moved to {place} of {count}',
}

/**
 * Where an item lands among `ids` after a drop before or after the panel `over`, or at the end for
 * null. For a moved panel (`moved`), this is its place in the list without that panel. For a new
 * panel, it is the place in the full list. The result is undefined when a panel lands in its old
 * place.
 */
export function arrangedIndex(
    ids: readonly string[],
    moved: string | null,
    over: string | null,
    part: 'before' | 'after',
): number | undefined {
    const others = moved === null ? ids : ids.filter((id) => id !== moved)
    const at = over === null ? others.length : others.indexOf(over) + (part === 'after' ? 1 : 0)
    if (over !== null && others.indexOf(over) === -1) return undefined
    if (moved !== null && ids.indexOf(moved) === at) return undefined
    return at
}
