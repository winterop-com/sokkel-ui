// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { Board, BoardDrop, BoardItem, type BoardMove } from './Board'
import { BoardColumn } from './BoardColumn'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

// happy-dom lays nothing out, so each zone and card is given the box a board would draw: zones 220
// wide side by side, cards 40 tall 10 apart, and each zone's end a strip under its last card.
const ZONE_LEFT: Record<string, number> = { queued: 0, running: 240, done: 480 }

function boxOf(element: Element): DOMRect {
    const html = element as HTMLElement
    const zone = html.closest<HTMLElement>('[data-board-drop]')
    const left = ZONE_LEFT[zone?.dataset.boardDrop ?? ''] ?? 0
    if (html.dataset.boardColumn !== undefined) return new DOMRect(ZONE_LEFT[html.dataset.boardColumn] ?? 0, 0, 220, 340)
    if (html.dataset.boardDrop !== undefined) return new DOMRect(left, 0, 220, 300)
    if (zone === null) {
        // The copy that follows a drag stands where the engine places it, transform left out.
        let fixed: HTMLElement | null = html
        while (fixed !== null && fixed.style.position !== 'fixed') fixed = fixed.parentElement
        if (fixed === null) return new DOMRect(0, 0, 0, 0)
        const { left, top, width, height } = fixed.style
        return new DOMRect(parseFloat(left), parseFloat(top), parseFloat(width), parseFloat(height))
    }
    const cards = [...zone.querySelectorAll('[data-board-card]')]
    const card = html.closest('[data-board-card]')
    if (card !== null) return new DOMRect(left + 10, 10 + 50 * cards.indexOf(card), 200, 40)
    // The zone's end.
    return new DOMRect(left + 10, 10 + 50 * cards.length, 200, 10)
}

const original = Element.prototype.getBoundingClientRect
let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    Element.prototype.getBoundingClientRect = function (this: Element) {
        return boxOf(this)
    }
})

afterAll(() => {
    Element.prototype.getBoundingClientRect = original
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
})

async function mount(element: ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    await act(async () => made.render(element))
    await settle()
    return host
}

async function settle() {
    for (let round = 0; round < 3; round++) await act(async () => new Promise((done) => setTimeout(done, 10)))
}

/** A key pressed on what has the focus, or on the page while a drag listens to it. */
async function press(target: EventTarget, code: string) {
    const key = code === 'Space' ? ' ' : code
    await act(async () => {
        target.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true, cancelable: true }))
    })
    await settle()
}

const card = (at: HTMLElement, id: string) => at.querySelector<HTMLElement>(`[data-board-card="${id}"]`) as HTMLElement

interface Lanes {
    queued: string[]
    running: string[]
    done?: string[]
}

function board(
    lanes: Lanes,
    props: { onMove?: (move: BoardMove) => void; canDrop?: (move: BoardMove) => boolean; locked?: string[] } = {},
) {
    return (
        <Board onMove={props.onMove} canDrop={props.canDrop}>
            {Object.entries(lanes).map(([zone, cards]: [string, string[]]) => (
                <BoardDrop key={zone} id={zone} locked={props.locked?.includes(zone)}>
                    {cards.map((id) => (
                        <BoardItem key={id} id={id} label={id} tabIndex={0}>
                            {id}
                        </BoardItem>
                    ))}
                </BoardDrop>
            ))}
        </Board>
    )
}

/** Picks a card up from the keyboard, carries it by the arrows given and lets it go with `end`. */
async function carry(at: HTMLElement, id: string, arrows: string[], end = 'Space') {
    const held = card(at, id)
    held.focus()
    await press(held, 'Space')
    for (const arrow of arrows) await press(document, arrow)
    await press(document, end)
}

describe("a board's card carried from the keyboard", () => {
    const lanes: Lanes = { queued: ['nightly-export', 'sync-inventory', 'rebuild-index'], running: ['send-digest'] }

    it('moves down its own column past the next card, naming the card it now stands before', async () => {
        const onMove = vi.fn()
        const at = await mount(board(lanes, { onMove }))
        await carry(at, 'nightly-export', ['ArrowDown'])
        expect(onMove).toHaveBeenCalledWith({
            card: 'nightly-export',
            from: 'queued',
            to: 'queued',
            before: 'rebuild-index',
            index: 1,
        })
    })

    it('moves to the end of its column, before nothing, at the last place', async () => {
        const onMove = vi.fn()
        const at = await mount(board(lanes, { onMove }))
        await carry(at, 'nightly-export', ['ArrowDown', 'ArrowDown'])
        expect(onMove).toHaveBeenLastCalledWith({ card: 'nightly-export', from: 'queued', to: 'queued', before: null, index: 2 })
    })

    it('moves across to the next column, landing before the card in line with it', async () => {
        const onMove = vi.fn()
        const at = await mount(board(lanes, { onMove }))
        await carry(at, 'nightly-export', ['ArrowRight'])
        expect(onMove).toHaveBeenCalledWith({ card: 'nightly-export', from: 'queued', to: 'running', before: 'send-digest', index: 0 })
    })

    it('reaches an empty column, landing at its end', async () => {
        const onMove = vi.fn()
        const at = await mount(board({ queued: ['nightly-export'], running: [] }, { onMove }))
        await carry(at, 'nightly-export', ['ArrowRight'])
        expect(onMove).toHaveBeenCalledWith({ card: 'nightly-export', from: 'queued', to: 'running', before: null, index: 0 })
    })

    it('says no move when let go where it was, or once Escape cancels', async () => {
        const onMove = vi.fn()
        const at = await mount(board(lanes, { onMove }))
        await carry(at, 'nightly-export', [])
        await carry(at, 'nightly-export', ['ArrowDown'], 'Escape')
        expect(onMove).not.toHaveBeenCalled()
        expect(at.querySelector('[data-board-dragging]')).toBeNull()
    })

    it('goes back from a place canDrop refuses, and asks canDrop the move it would make', async () => {
        const onMove = vi.fn()
        const canDrop = vi.fn((move: BoardMove) => move.to !== 'running')
        const at = await mount(board(lanes, { onMove, canDrop }))
        await carry(at, 'nightly-export', ['ArrowRight'])
        expect(onMove).not.toHaveBeenCalled()
        expect(canDrop).toHaveBeenCalledWith(expect.objectContaining({ card: 'nightly-export', from: 'queued', to: 'running' }))
    })

    it('takes no card into a locked zone, and gives none from it', async () => {
        const onMove = vi.fn()
        const at = await mount(board(lanes, { onMove, locked: ['running'] }))
        await carry(at, 'nightly-export', ['ArrowRight'])
        await carry(at, 'send-digest', ['ArrowLeft'])
        expect(onMove).not.toHaveBeenCalled()
    })

    it('marks the card held and the board as dragging until it is let go', async () => {
        const at = await mount(board(lanes))
        const held = card(at, 'sync-inventory')
        held.focus()
        await press(held, 'Space')
        expect(at.querySelector('[data-board-dragging]')).not.toBeNull()
        expect(card(at, 'sync-inventory').dataset.dragging).toBe('true')
        await press(document, 'Escape')
        expect(at.querySelector('[data-board-dragging]')).toBeNull()
        expect(card(at, 'sync-inventory').dataset.dragging).toBeUndefined()
    })
})

describe("a board's column carried from the keyboard", () => {
    const columns = (onColumnMove: (from: number, to: number) => void, locked: string[] = []) => (
        <Board onColumnMove={onColumnMove}>
            {['queued', 'running', 'done'].map((id) => (
                <BoardColumn key={id} id={id} title={id} count={0} locked={locked.includes(id)} />
            ))}
        </Board>
    )
    const grip = (at: HTMLElement, id: string) =>
        at.querySelector<HTMLElement>(`[data-board-column="${id}"] button[aria-label="Move ${id}"]`) as HTMLElement

    it('moves beside the next column, counted in the order drawn', async () => {
        const onColumnMove = vi.fn()
        const at = await mount(columns(onColumnMove))
        await act(async () => grip(at, 'queued').focus())
        await press(grip(at, 'queued'), 'Space')
        await press(document, 'ArrowRight')
        await press(document, 'Space')
        expect(onColumnMove).toHaveBeenCalledWith(0, 1)
    })

    it('never crosses a locked column, and a locked column has no grip', async () => {
        const onColumnMove = vi.fn()
        const at = await mount(columns(onColumnMove, ['running']))
        expect(grip(at, 'running')).toBeNull()
        await act(async () => grip(at, 'done').focus())
        await press(grip(at, 'done'), 'Space')
        await press(document, 'ArrowLeft')
        await press(document, 'ArrowLeft')
        await press(document, 'Space')
        expect(onColumnMove).not.toHaveBeenCalled()
    })
})
