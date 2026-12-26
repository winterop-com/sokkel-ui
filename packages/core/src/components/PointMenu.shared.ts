import type { MenuPoint, MenuBox } from './PointMenu'

/** A point on the screen as a box with no size, so that a menu can open beside it. */
export function pointAnchor(at: MenuPoint): { getBoundingClientRect: () => MenuBox } {
    const box = { x: at.x, y: at.y, width: 0, height: 0, top: at.y, left: at.x, right: at.x, bottom: at.y }
    return { getBoundingClientRect: () => box }
}

/**
 * Where a right-click opens a menu: at the pointer. An event from the menu key has no point, so the
 * menu opens at the bottom-left corner of the event's element.
 */
export function menuPoint(event: { clientX: number; clientY: number; currentTarget?: unknown }): MenuPoint {
    const target = event.currentTarget as { getBoundingClientRect?: () => MenuBox } | null | undefined
    if (event.clientX === 0 && event.clientY === 0 && typeof target?.getBoundingClientRect === 'function') {
        const box = target.getBoundingClientRect()
        return { x: box.left, y: box.bottom }
    }
    return { x: event.clientX, y: event.clientY }
}
