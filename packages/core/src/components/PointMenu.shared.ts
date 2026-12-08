import type { MenuPoint, MenuBox } from './PointMenu'

/** A point on the screen as the box of no size a menu opens beside. */
export function pointAnchor(at: MenuPoint): { getBoundingClientRect: () => MenuBox } {
    const box = { x: at.x, y: at.y, width: 0, height: 0, top: at.y, left: at.x, right: at.x, bottom: at.y }
    return { getBoundingClientRect: () => box }
}

/**
 * Where a right click opens a menu: the pointer, or for one from the menu key, which has no point,
 * the bottom-left corner of the element it was given to.
 */
export function menuPoint(event: { clientX: number; clientY: number; currentTarget?: unknown }): MenuPoint {
    const target = event.currentTarget as { getBoundingClientRect?: () => MenuBox } | null | undefined
    if (event.clientX === 0 && event.clientY === 0 && typeof target?.getBoundingClientRect === 'function') {
        const box = target.getBoundingClientRect()
        return { x: box.left, y: box.bottom }
    }
    return { x: event.clientX, y: event.clientY }
}
