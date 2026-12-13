'use client'

import { useLayoutEffect, useRef, useState } from 'react'

import { rowsThatFit } from './use-fit-rows.shared'

export { rowsThatFit } from './use-fit-rows.shared'

/** What `useFitRows` answers: the room to measure, how many rows to draw, and how many it leaves out. */
export interface FitRows<T extends HTMLElement> {
    /** Set on the room the rows stand in: its height is what they fit. */
    ref: (element: T | null) => void
    /** How many rows to draw, from the first. */
    shown: number
    /** How many it leaves out, with the app's `more`: said in a last line when above zero. */
    hidden: number
    /** Every row and the last line are drawn to be measured, before the screen is painted. */
    measuring: boolean
}

/**
 * Draws only the rows that fit a room's height, as a board on a wall that never scrolls: the room
 * carries `ref`, each row `data-fit-row`, and the line saying how many more `data-fit-more`. On each
 * change of the room's height or of `rows` it draws every row and the line once, measures them before
 * the screen is painted, and keeps as many as fit above the line. Off (`enabled` false) it draws them all.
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
