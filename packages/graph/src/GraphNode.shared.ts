import type { Measure } from './measure'
import type { GraphNodeData, NodeWidthBounds, GraphNodeItem } from './GraphNode'

/** A duration in milliseconds as a short English text. */
export function formatDuration(ms: number): string {
    if (ms < 1000) return `${String(Math.round(ms))} ms`
    const seconds = ms / 1000
    if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)} s`
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${String(minutes)}m ${String(Math.round(seconds % 60))}s`
    return `${String(Math.floor(minutes / 60))}h ${String(minutes % 60)}m`
}

/** The minimum and maximum width of a node box. An ellipsis cuts words that need more than the maximum. */
export const NODE_MIN_WIDTH = 96

export const NODE_MAX_WIDTH = 280

/** The height of a node box, with its code line and without it. */
export const NODE_HEIGHT = 44

export const NODE_HEIGHT_SHORT = 30

/** How tall one line of a fan-out's chips or its summary is, with the gap above it. */
const STRIP_LINE = 18

/** The widest a fan-out's chips widen a box before they wrap. */
const STRIP_ROOM = 240

/** The gap between two chips, and inside one between its parts. */
const CHIP_GAP = 8

const CHIP_INNER = 4

/** A chip's status dot. */
const CHIP_DOT = 6

/** The duration a box with a state keeps room for, so it does not widen when its step ends. */
const DURATION_ROOM = '59m 59s'

/** A node box's padding and border across, and the room a dot, a glyph and a gap take. */
const CHROME = 22

const GAP = 6

/**
 * The gap on the code line between its words and the item at its end (a duration, a count). It gives the
 * number for the measurement and the class for the line, so that the two are the same.
 */
export const LINE_GAP = { px: 8, className: 'gap-2' } as const

const DOT = 8

const GLYPH = 12

/** The room an issue mark takes. */
const MARK = 20

/** The gap between a count's glyph and its words. */
const COUNT_GAP = 2

/** A badge's padding across, both sides of its `px-1.5`. */
const BADGE_PAD = 12

/** The extra padding across a round box. */
const ROUND_PAD = 8

/** The words on the two lines of a node box. */
export function linesOf(data: GraphNodeData): { title: string; named: boolean; line: string; duration: string | null } {
    const named = data.name !== undefined && data.name !== ''
    const line = [named ? data.code : undefined, data.kind].filter((part) => part !== undefined && part !== '').join(' · ')
    const duration = data.duration_ms === undefined ? null : (data.formatDuration ?? formatDuration)(data.duration_ms)
    return { title: named ? (data.name as string) : data.code, named, line, duration }
}

/**
 * The size of a node box, so that no word is cut before the box has its maximum width. Each measured text is
 * rounded up to a full pixel before the sum of a line. Thus the line is never a fraction narrower than the
 * browser draws it.
 */
export function graphNodeSize(
    data: GraphNodeData,
    exact: Measure,
    { min = NODE_MIN_WIDTH, max = NODE_MAX_WIDTH }: NodeWidthBounds = {},
): { width: number; height: number } {
    const measure: Measure = (text, font) => Math.ceil(exact(text, font))
    const { title, named, line, duration } = linesOf(data)
    const counted = data.count === undefined ? 0 : GAP + countWidth(data, measure)
    const onLine = data.countPlacement === 'line'
    const head =
        (data.icon === undefined ? 0 : GLYPH + GAP) +
        measure(title, named ? 'title' : 'title-mono') +
        (data.status === undefined && data.reserveStatus !== true ? 0 : GAP + DOT) +
        (hasIssues(data) || data.reserveIssue === true ? GAP + MARK - 4 : 0) +
        badgeRoom(data, measure)
    const said = Math.max(
        line === '' ? 0 : measure(line, 'small-mono'),
        ...(data.reserve ?? []).map((words) => measure(words, 'small-mono')),
    )
    // A box with a state keeps room for a duration, so its step ending does not widen it.
    const timed = duration !== null || data.status !== undefined || data.reserveStatus === true
    const ends = [
        ...(timed ? [Math.max(duration === null ? 0 : measure(duration, 'small-mono'), measure(DURATION_ROOM, 'small-mono'))] : []),
        ...(onLine && data.count !== undefined ? [countWidth(data, measure)] : []),
    ]
    const foot = said + (ends.length === 0 ? 0 : LINE_GAP.px + ends.reduce((sum, each) => sum + each, 0) + GAP * (ends.length - 1))
    const chips = (data.items ?? []).map((item) => chipWidth(item, measure))
    const strip = data.itemsSummary !== undefined ? measure(data.itemsSummary, 'small') : Math.min(STRIP_ROOM, rowWidth(chips))
    const widest = Math.max(head + (onLine ? 0 : counted), foot, strip, ...chips)
    const pad = CHROME + (data.shape === 'round' ? ROUND_PAD : 0)
    const width = Math.min(Math.max(min, max), Math.max(min, Math.ceil(widest + pad)))
    const lines = data.itemsSummary !== undefined ? 1 : chips.length === 0 ? 0 : wrappedLines(chips, width - pad)
    const twoLines = line !== '' || timed || (data.reserve ?? []).length > 0 || (onLine && data.count !== undefined)
    return { width, height: (twoLines ? NODE_HEIGHT : NODE_HEIGHT_SHORT) + lines * STRIP_LINE }
}

/** How wide a box's count is drawn, with its glyph. */
function countWidth(data: GraphNodeData, measure: Measure): number {
    return (data.countIcon === undefined ? 0 : GLYPH + COUNT_GAP) + measure(data.count ?? '', 'small-mono')
}

/** The room a box's badge takes, or the widest it may come to wear. */
function badgeRoom(data: GraphNodeData, measure: Measure): number {
    const words = [...(data.badge === undefined ? [] : [data.badge.label]), ...(data.reserveBadges ?? [])]
    return words.length === 0 ? 0 : GAP + BADGE_PAD + Math.max(...words.map((each) => measure(each, 'small')))
}

/** How wide one chip of a fan-out is drawn: its dot, its label in the code face, and its note. */
function chipWidth(item: GraphNodeItem, measure: Measure): number {
    const notes = [item.note, item.reserve].filter((words): words is string => words !== undefined)
    const note = notes.length === 0 ? 0 : CHIP_INNER + Math.max(...notes.map((words) => measure(words, 'small')))
    return CHIP_DOT + CHIP_INNER + measure(item.label, 'small-mono') + note
}

/** How wide a row of chips is, side by side. */
function rowWidth(chips: readonly number[]): number {
    return chips.reduce((sum, chip, index) => sum + chip + (index === 0 ? 0 : CHIP_GAP), 0)
}

/** How many lines chips wrap onto across a width. */
function wrappedLines(chips: readonly number[], room: number): number {
    let lines = 1
    let used = 0
    for (const chip of chips) {
        const next = used === 0 ? chip : used + CHIP_GAP + chip
        if (used > 0 && next > room) {
            lines += 1
            used = chip
        } else used = next
    }
    return lines
}

function hasIssues(data: GraphNodeData): boolean {
    return data.issues !== undefined && data.issues.length > 0
}
