import type { WordsPart, WordMessages } from '../../lib/words'
import type { BoardGripWords, BoardLaneWords } from './Board'

/**
 * Where a card held over another lands: before it, or before the card after it once it is past the
 * other's middle. `others` are the zone's cards in order without the one held.
 */
export function landingBefore(others: readonly string[], over: string, below: boolean): string | null {
    if (!below) return over
    const at = others.indexOf(over)
    return at === -1 ? null : (others[at + 1] ?? null)
}

/**
 * Where a column dragged beside another lands, as places among the columns in their order; undefined
 * where it would land where it was, or would cross a locked column, which keeps its place.
 */
export function columnLanding(
    order: readonly string[],
    locked: readonly string[],
    moved: string,
    at: string,
    side: 'before' | 'after',
): { from: number; to: number } | undefined {
    const from = order.indexOf(moved)
    const others = order.filter((id) => id !== moved)
    const beside = others.indexOf(at)
    if (from === -1 || beside === -1 || locked.includes(moved)) return undefined
    const to = beside + (side === 'after' ? 1 : 0)
    if (to === from) return undefined
    const crossed = from < to ? order.slice(from + 1, to + 1) : order.slice(to, from)
    return crossed.some((id) => locked.includes(id)) ? undefined : { from, to }
}

export const BOARD_GRIP_WORDS: BoardGripWords = { move: (card) => `Move ${card}` }

/** Where a catalog holds a board grip's words, and the arguments its phrases name. */
export const BOARD_GRIP_PART: WordsPart<BoardGripWords> = { id: 'boardGrip', words: BOARD_GRIP_WORDS, args: { move: 'card' } }

/** A board grip's phrases as ICU messages in English, for the catalog. */
export const BOARD_GRIP_MESSAGES: WordMessages<BoardGripWords> = { move: 'Move {card}' }

export const BOARD_LANE_WORDS: BoardLaneWords = {
    collapse: 'Fold the lane',
    expand: 'Unfold the lane',
}

/** Where a catalog holds a board lane's words. */
export const BOARD_LANE_PART: WordsPart<BoardLaneWords> = { id: 'boardLane', words: BOARD_LANE_WORDS }

/** How a board's columns stand on its height. */
export const BOARD_ALIGN = { stretch: 'items-stretch', start: 'items-start' } as const
export type BoardAlign = keyof typeof BOARD_ALIGN
