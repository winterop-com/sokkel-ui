'use client'

import { useMemo, useRef, type MouseEvent, type PointerEvent } from 'react'

import { clampNumber } from '../lib/numbers'
import { SCRUB_SLOP, scrubbed, scrubBy, type ScrubOptions } from './use-scrub.shared'

export { SCRUB_HANDLE, SCRUB_SLOP, scrubbed, scrubBy, type ScrubOptions } from './use-scrub.shared'

/** The props that make an element a scrub handle. Spread them on a label or a tag. */
export interface ScrubHandleProps {
    onPointerDown: (event: PointerEvent<HTMLElement>) => void
    onPointerMove: (event: PointerEvent<HTMLElement>) => void
    onPointerUp: (event: PointerEvent<HTMLElement>) => void
    onPointerCancel: (event: PointerEvent<HTMLElement>) => void
    onClickCapture: (event: MouseEvent<HTMLElement>) => void
    'data-scrub': ''
}

export interface UseScrubOptions extends Omit<ScrubOptions, 'fine'> {
    /** The value at the start of the drag. Null starts from 0, inside the bounds. */
    value: number | null
    /** Called with each value of the drag, one time for each change. */
    onScrub: (value: number) => void
    /** Removes the handle, for a field that the user cannot change. */
    disabled?: boolean
}

/**
 * Changes a number with a drag on an element, as on a label in the inspector of a 3D tool. Each
 * pixel to the right adds `step`, and each pixel to the left subtracts it. While the user holds
 * Shift, the change is a tenth of that. The value is on the grid of steps from `min` and stays
 * inside the bounds.
 *
 * The drag starts after the pointer moves a few pixels, so a click stays a click. The click at the
 * end of a drag has no effect. The hook returns the props of the handle, or undefined when disabled.
 * The object stays the same while `disabled` does not change.
 */
export function useScrub({ value, step = 1, min, max, onScrub, disabled = false }: UseScrubOptions): ScrubHandleProps | undefined {
    const latest = useRef({ value, step, min, max, onScrub })
    latest.current = { value, step, min, max, onScrub }
    const drag = useRef<{ x: number; at: number; last: number; moving: boolean; moved: boolean } | null>(null)
    return useMemo(() => {
        if (disabled) return undefined
        const end = (event: PointerEvent<HTMLElement>) => {
            if (drag.current === null) return
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
            drag.current.moving = false
        }
        return {
            'data-scrub': '',
            onPointerDown: (event) => {
                if (event.button !== 0 || !event.isPrimary) return
                const { value: from, min: low, max: high } = latest.current
                const at = clampNumber(from ?? 0, low, high)
                drag.current = { x: event.clientX, at, last: at, moving: true, moved: false }
                event.currentTarget.setPointerCapture(event.pointerId)
            },
            onPointerMove: (event) => {
                const held = drag.current
                if (held?.moving !== true) return
                const pixels = event.clientX - held.x
                if (!held.moved && Math.abs(pixels) < SCRUB_SLOP) return
                held.moved = true
                held.x = event.clientX
                const { step: unit, min: low, max: high, onScrub: tell } = latest.current
                const options = { step: unit, min: low, max: high, fine: event.shiftKey }
                held.at = scrubBy(held.at, pixels, options)
                const next = scrubbed(held.at, options)
                if (next === held.last) return
                held.last = next
                tell(next)
            },
            onPointerUp: end,
            onPointerCancel: end,
            onClickCapture: (event) => {
                if (drag.current?.moved !== true) return
                drag.current = null
                event.preventDefault()
                event.stopPropagation()
            },
        } satisfies ScrubHandleProps
    }, [disabled])
}
