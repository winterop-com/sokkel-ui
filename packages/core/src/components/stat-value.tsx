'use client'

import { useLayoutEffect, useReducer, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'

export interface StatValueProps {
    value: ReactNode
    /** The classes every step shares. */
    base: string
    /** The type steps to try, largest first; the first the value fits in at its own width is drawn. */
    steps: readonly string[]
    /** The classes drawn before the value is measured, such as on the server: a guess by the room alone. */
    guess: string
}

/** The value's drawn width, to the subpixel, however wide its box is. */
function widthOf(element: HTMLElement): number {
    const range = document.createRange()
    range.selectNodeContents(element)
    return range.getBoundingClientRect().width
}

/**
 * A stat's value on one line, at the largest step of the type scale its own width fits in the room
 * its row gives it. It measures the value in each step, so a long figure in a narrow tile steps down
 * where a short one keeps its size, and it measures again when the room, the value or the fonts
 * change. Only where even the last step is too wide does it wrap, and then at its spaces alone.
 */
export function StatValue({ value, base, steps, guess }: StatValueProps) {
    const ref = useRef<HTMLSpanElement>(null)
    // The step drawn: null until measured, then an index into steps.
    const [step, setStep] = useState<number | null>(null)
    const [wraps, setWraps] = useState(false)
    // Counts the row's width changes and the fonts' loads, each a reason to measure again.
    const [changes, changed] = useReducer((count: number) => count + 1, 0)
    // What the last fit was made for, so a render that changes none of it measures nothing.
    const last = useRef('')

    useLayoutEffect(() => {
        const span = ref.current
        const row = span?.parentElement
        if (span === null || row === null || row === undefined) return
        const room = row.getBoundingClientRect().width
        const key = `${String(room)}|${String(changes)}|${span.textContent}|${steps.join(' ')}`
        if (key === last.current) return
        last.current = key
        const drawn = span.className
        let found = steps.length - 1
        let fits = false
        for (const [index, one] of steps.entries()) {
            span.className = cn(base, 'whitespace-nowrap', one)
            if (widthOf(span) <= room + 0.5) {
                found = index
                fits = true
                break
            }
        }
        span.className = drawn
        setStep(found)
        setWraps(!fits)
    })

    useLayoutEffect(() => {
        const row = ref.current?.parentElement
        if (row === null || row === undefined || typeof ResizeObserver === 'undefined') return
        let width = row.getBoundingClientRect().width
        const observer = new ResizeObserver(() => {
            const next = row.getBoundingClientRect().width
            if (next === width) return
            width = next
            changed()
        })
        observer.observe(row)
        return () => observer.disconnect()
    }, [])

    useLayoutEffect(() => {
        const faces = typeof document === 'undefined' ? undefined : document.fonts
        if (faces === undefined) return
        let live = true
        const loaded = () => {
            if (live) changed()
        }
        faces.addEventListener('loadingdone', loaded)
        void faces.ready.then(loaded)
        return () => {
            live = false
            faces.removeEventListener('loadingdone', loaded)
        }
    }, [])

    return (
        <span
            ref={ref}
            data-slot="stat-value"
            className={cn(base, wraps ? 'text-balance' : 'whitespace-nowrap', step === null ? guess : steps[step])}
        >
            {value}
        </span>
    )
}
