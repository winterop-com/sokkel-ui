'use client'

import { useState } from 'react'

/**
 * The size of a panel that a user can resize. With `size`, the caller controls it, and gets every
 * change in `onSizeChange`. If not, the panel keeps its own size, which is `rest` until the first
 * drag.
 *
 * `rest` is a number of pixels or a CSS length. A reset returns an uncontrolled panel to `rest`. It
 * returns a controlled panel to `rest` when that is a number, and to `fallback` if not. `style` is
 * the value for the width or height of the panel.
 */
export function usePanelSize({
    size,
    onSizeChange,
    rest,
    fallback,
    min,
    max,
}: {
    size: number | undefined
    onSizeChange: ((size: number) => void) | undefined
    rest: number | string | undefined
    fallback: number
    min: number
    max: number
}) {
    const [own, setOwn] = useState<number | undefined>(undefined)
    const held = size !== undefined
    const clamp = (value: number) => Math.round(Math.min(max, Math.max(min, value)))
    const current = held ? size : own
    return {
        /** The size in pixels. It is undefined while an uncontrolled panel is at a `rest` that is a CSS length. */
        size: current ?? (typeof rest === 'number' ? rest : undefined),
        style: current ?? rest,
        /** Whether a drag can change the size. It is false when the caller controls the size without a handler. */
        changeable: !held || onSizeChange !== undefined,
        set: (next: number) => {
            if (!held) setOwn(next)
            onSizeChange?.(next)
        },
        reset: () => {
            if (held) onSizeChange?.(clamp(typeof rest === 'number' ? rest : fallback))
            else {
                setOwn(undefined)
                if (typeof rest === 'number') onSizeChange?.(clamp(rest))
            }
        },
    }
}
