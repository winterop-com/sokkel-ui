'use client'

import { useEffect, useMemo, useState, type RefObject } from 'react'

import { useDragSize } from '../hooks/use-drag-size'
import { cn } from '../lib/cn'

export interface ResizeHandleProps {
    /** The element whose size the drag sets. */
    target: RefObject<HTMLElement | null>
    /** The size in pixels. If it is not known, as for a panel with a CSS length, the handle uses the rendered size of the target. */
    size?: number
    onSize: (size: number) => void
    min: number
    max: number
    /** The size that a double click or Enter returns to. */
    reset?: number
    /** Called instead of the return to `reset`. */
    onReset?: () => void
    axis?: 'x' | 'y'
    /** 1 when a drag away from the origin makes the panel larger (the right edge of a left panel), otherwise -1. */
    grows?: 1 | -1
    /**
     * Whether the drag sets the target's own width or height as it moves. Set it to false when the
     * size applies to another element, such as a column of a grid. With true, the target's own style
     * must have the size that `onSize` gets. A reset that clears this style then also clears the
     * size that the drag wrote.
     */
    follow?: boolean
    label: string
    /**
     * Makes the edge the control that expands a collapsed panel. A drag outward of a few pixels
     * calls it, and then continues to size the panel under the pointer. Enter, Space or the arrow
     * key that makes the panel larger also call it. The edge has no size value while the panel is
     * collapsed.
     */
    onExpand?: () => void
    /**
     * Lets the edge fold the panel. If the size under the pointer goes below `foldBelow` in a drag,
     * the target gets `data-folding` as a preview. A release there calls this, and the size goes
     * back to its value at the start of the drag. When the panel is at `min`, a new press of the
     * arrow key that makes the panel smaller also calls it. The repeats of a held key stop at `min`.
     */
    onFold?: () => void
    /** The size under the pointer below which a drag folds the panel. The default is half of `min`. */
    foldBelow?: number
    className?: string
}

/**
 * The edge that resizes a panel. A person can drag it with a pointer. The arrow keys move it by 16px
 * for each press, and Home and End move it to its limits. A double click or Enter returns it to
 * `reset`. It shows a line in the accent color during hover, focus or a drag, and nothing at other
 * times. It does not show inside an element with `data-overlay`, such as the drawer and the panel
 * sheet of the shell.
 *
 * With `onExpand`, it is the edge of a collapsed panel, and a drag outward or a key expands the
 * panel. With `onFold`, a drag far below `min`, or one more step from the keyboard, folds the panel.
 */
export function ResizeHandle({
    target,
    size,
    onSize,
    min,
    max,
    reset,
    onReset,
    axis = 'x',
    grows = 1,
    follow = true,
    label,
    onExpand,
    onFold,
    foldBelow = min / 2,
    className,
}: ResizeHandleProps) {
    const clamp = (value: number) => Math.round(Math.min(max, Math.max(min, value)))
    const now = () => {
        if (size !== undefined && onExpand === undefined) return size
        const element = target.current
        return element === null ? min : axis === 'x' ? element.offsetWidth : element.offsetHeight
    }
    const fold = useMemo(() => (onFold === undefined ? undefined : { below: foldBelow, onFold }), [onFold, foldBelow])
    const { dragging, begin } = useDragSize(axis, now, grows, onSize, clamp, target, follow, onExpand, fold)
    // Without a size of the app's own, a screen reader hears the size drawn: a focusable separator needs its value.
    const [drawn, setDrawn] = useState<number>()
    const read = () => setDrawn(clamp(now()))
    useEffect(() => {
        if (size === undefined && onExpand === undefined) read()
        // Only a size that comes or goes changes who gives it; the focus reads it again.
        // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, [size === undefined, onExpand === undefined])
    const step = (by: number) => onSize(clamp(now() + by))
    const restore = () => {
        if (onReset !== undefined) onReset()
        else if (reset !== undefined) onSize(clamp(reset))
    }
    const keys = axis === 'x' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowDown', 'ArrowUp']
    const [forward, back] = grows === 1 ? keys : keys.reverse()
    return (
        <div
            // The edge of a collapsed panel has no size, and a press expands the panel: it is a button.
            role={onExpand === undefined ? 'separator' : 'button'}
            aria-orientation={onExpand !== undefined ? undefined : axis === 'x' ? 'vertical' : 'horizontal'}
            aria-label={label}
            aria-valuenow={onExpand === undefined ? (size ?? drawn) : undefined}
            aria-valuemin={onExpand === undefined ? min : undefined}
            aria-valuemax={onExpand === undefined ? max : undefined}
            tabIndex={0}
            data-dragging={dragging || undefined}
            onFocus={size === undefined ? read : undefined}
            onPointerDown={begin}
            onDoubleClick={onExpand === undefined ? restore : undefined}
            // A screen reader presses a button with a click that no pointer made; a pointer's press only starts a drag.
            onClick={onExpand === undefined ? undefined : (event) => event.detail === 0 && onExpand()}
            onKeyDown={(event) => {
                if (onExpand !== undefined) {
                    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== forward) return
                    event.preventDefault()
                    onExpand()
                    return
                }
                if (event.key === forward) step(16)
                else if (event.key === back && onFold !== undefined && now() <= min) {
                    if (!event.repeat) onFold()
                } else if (event.key === back) step(-16)
                else if (event.key === 'Home') onSize(min)
                else if (event.key === 'End') onSize(max)
                else if (event.key === 'Enter' && (onReset !== undefined || reset !== undefined)) restore()
                else return
                event.preventDefault()
            }}
            className={cn(
                'group/handle relative z-10 shrink-0 touch-none outline-none in-data-overlay:hidden',
                axis === 'x' ? '-mx-1 w-2 cursor-col-resize' : '-my-1 h-2 cursor-row-resize',
                className,
            )}
        >
            <span
                aria-hidden
                className={cn(
                    'absolute bg-primary opacity-0 transition-opacity group-hover/handle:opacity-100 group-focus-visible/handle:opacity-100 group-data-dragging/handle:opacity-100',
                    axis === 'x' ? 'inset-y-0 left-1/2 w-0.5 -translate-x-1/2' : 'inset-x-0 top-1/2 h-0.5 -translate-y-1/2',
                )}
            />
        </div>
    )
}
