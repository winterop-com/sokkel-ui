'use client'

import { useLayoutEffect, useRef, useState } from 'react'

import { rowsThatFit } from './use-fit-rows.shared'

export { rowsThatFit } from './use-fit-rows.shared'

/** The result of `useFitRows`: the ref for the space, the number of rows to draw, and the number of hidden rows. */
export interface FitRows<T extends HTMLElement> {
    /** Set this on the element that holds the rows. Its height decides how many rows fit. */
    ref: (element: T | null) => void
    /** The number of rows to draw, from the first. */
    shown: number
    /** The number of hidden rows, which includes the app's `more`. When it is more than zero, show it in a last line. */
    hidden: number
    /**
     * Whether this render is for the measurement. It draws every row and the last line before the browser
     * paints the screen.
     */
    measuring: boolean
}

/**
 * Draws only the rows that fit in the height of a space, for a board on a wall that never scrolls. Set
 * `ref` on the space, `data-fit-row` on each row, and `data-fit-more` on the line that counts the hidden
 * rows.
 *
 * When the height or `rows` changes, the hook draws every row and the line one time and measures them
 * before the browser paints the screen. It then keeps the rows that fit above the line. With `enabled`
 * false, it draws all rows.
 */
export function useFitRows<T extends HTMLElement>(rows: readonly unknown[], enabled: boolean, more = 0): FitRows<T> {
    const [room, setRoom] = useState<T | null>(null)
    const [height, setHeight] = useState<number>()
    const [fit, setFit] = useState<{ rows: readonly unknown[]; height: number; more: number; shown: number }>()
    const observer = useRef<ResizeObserver>(undefined)
    useLayoutEffect(() => {
        if (!enabled || room === null) return undefined
        setHeight(room.clientHeight)
        if (typeof ResizeObserver === 'undefined') return undefined
        observer.current = new ResizeObserver(() => setHeight(room.clientHeight))
        observer.current.observe(room)
        return () => observer.current?.disconnect()
    }, [enabled, room])
    const settled = fit !== undefined && fit.rows === rows && fit.height === height && fit.more === more
    useLayoutEffect(() => {
        if (!enabled || room === null || height === undefined || settled) return
        const top = room.getBoundingClientRect().top + room.clientTop
        const bottoms = [...room.querySelectorAll<HTMLElement>('[data-fit-row]')].map((row) => row.getBoundingClientRect().bottom - top)
        const line = room.querySelector<HTMLElement>('[data-fit-more]')?.getBoundingClientRect().height ?? 0
        const usable = room.clientHeight - (Number.parseFloat(getComputedStyle(room).paddingBottom) || 0)
        setFit({ rows, height, more, shown: rowsThatFit(bottoms, usable, line, more) })
    })
    const shown = enabled && settled ? fit.shown : rows.length
    return { ref: setRoom, shown, hidden: rows.length - shown + Math.max(0, more), measuring: enabled && !settled }
}
