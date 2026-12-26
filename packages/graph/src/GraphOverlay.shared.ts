import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { GraphOverlayTarget, GraphNoticeWords } from './GraphOverlay'

/** The distance between an overlay and the edges of the canvas, and between an overlay and its anchor. */
export const MARGIN = 8

/** The least height an overlay's content is let have, however little room there is. */
const LEAST_ROOM = 120

/**
 * The position of an overlay of `size` beside `target` on a canvas of `canvas`, and the maximum height of its
 * content (`room`).
 *
 * - Beside a point, the overlay opens below and to the right. It changes to the other side when that side has
 *   the room.
 * - Beside a box, it opens below the box and aligns with its start. When there is no room below, it opens
 *   above the box.
 * - When neither side of the box has sufficient room, it opens on the side with more room. The height of the
 *   content is then limited to that room.
 */
export function placeOverlay(
    target: GraphOverlayTarget,
    size: { width: number; height: number },
    canvas: { width: number; height: number },
): { left: number; top: number; room: number } {
    const most = { left: canvas.width - MARGIN - size.width, top: canvas.height - MARGIN - size.height }
    const within = (value: number, highest: number) => Math.max(MARGIN, Math.min(value, highest))
    if (target.kind === 'center')
        return {
            left: within((canvas.width - size.width) / 2, most.left),
            top: within((canvas.height - size.height) / 2, most.top),
            room: Math.max(LEAST_ROOM, canvas.height - MARGIN * 2),
        }
    if (target.kind === 'point') {
        const { x, y } = target
        let left = x + MARGIN
        let top = y + MARGIN
        if (left + size.width > canvas.width - MARGIN) left = Math.max(MARGIN, Math.min(x - MARGIN - size.width, most.left))
        if (top + size.height > canvas.height - MARGIN) top = Math.max(MARGIN, Math.min(y - MARGIN - size.height, most.top))
        return { left, top, room: Math.max(LEAST_ROOM, canvas.height - MARGIN * 2) }
    }
    const below = Math.max(MARGIN, target.y + target.height + MARGIN)
    const above = Math.min(canvas.height - MARGIN, target.y - MARGIN)
    const roomBelow = canvas.height - MARGIN - below
    const roomAbove = above - MARGIN
    let left = target.x
    if (left + size.width > canvas.width - MARGIN) left = target.x + target.width - size.width
    left = within(left, most.left)
    let top: number
    if (size.height <= roomBelow || (size.height > roomAbove && roomBelow >= roomAbove)) top = below
    else top = Math.max(MARGIN, above - size.height)
    return { left, top, room: Math.max(LEAST_ROOM, roomBelow >= roomAbove ? roomBelow : roomAbove) }
}

export const GRAPH_NOTICE_WORDS: GraphNoticeWords = { close: 'Dismiss' }

/** Where a catalog holds a graph notice's words. */
export const GRAPH_NOTICE_PART: WordsPart<GraphNoticeWords> = { id: 'graphNotice', words: GRAPH_NOTICE_WORDS }
