'use client'

import { useMemo, useRef, type MouseEvent, type PointerEvent } from 'react'

import { clampNumber } from '../lib/numbers'
import { SCRUB_SLOP, scrubbed, scrubBy, type ScrubOptions } from './use-scrub.shared'

export { SCRUB_HANDLE, SCRUB_SLOP, scrubbed, scrubBy, type ScrubOptions } from './use-scrub.shared'

/** The props that make an element a scrub handle: spread them on a label or a tag. */
export interface ScrubHandleProps {
    onPointerDown: (event: PointerEvent<HTMLElement>) => void
    onPointerMove: (event: PointerEvent<HTMLElement>) => void
    onPointerUp: (event: PointerEvent<HTMLElement>) => void
    onPointerCancel: (event: PointerEvent<HTMLElement>) => void
    onClickCapture: (event: MouseEvent<HTMLElement>) => void
    'data-scrub': ''
}

export interface UseScrubOptions extends Omit<ScrubOptions, 'fine'> {
    /** The value the drag starts from; none starts from 0, kept within the bounds. */
    value: number | null
    /** Called with each value the drag reaches, once per change. */
    onScrub: (value: number) => void
    /** No handle: the field cannot be changed. */
    disabled?: boolean
}

/**
 * Turns a drag across an element into a number, as a label in a 3D tool's inspector does: each
 * pixel to the right adds `step` and each to the left takes it away, a tenth of it while Shift is
 * held, on the grid of steps from `min` and kept within the bounds. The drag starts once the pointer
 * has moved a few pixels, so a click stays a click; the click that ends a drag is swallowed. Gives
 * the handle's props, the same object for as long as `disabled` holds, or undefined when disabled.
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
