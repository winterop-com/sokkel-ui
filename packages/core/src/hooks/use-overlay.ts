'use client'

import { useEffect, useRef, type RefObject } from 'react'

import { inertOutside, openOverlay } from '../lib/overlay'

/** The options for an overlay while it is open. */
export interface OverlayOptions {
    /** Called on Escape while this overlay is on top. Without it, Escape does nothing. */
    onClose?: () => void
    /** Whether the focus goes back to its earlier place when the overlay closes. On by default. */
    restoreFocus?: boolean
    /** Whether everything on the page outside the overlay is inert while it is open. On by default. */
    inert?: boolean
}

/**
 * Gives an app's own overlay the behavior of a dialog while `open`. Examples are a drawer, a
 * full-screen view, or a sheet without a dialog.
 *
 * - The rest of the page is inert, so the keyboard and the pointer cannot reach it.
 * - The focus moves into the overlay, unless it is already there. The overlay gets `tabIndex={-1}`
 *   when it has none.
 * - Escape calls `onClose` when this overlay is on top.
 * - When the overlay closes, the focus goes back to its earlier element, if that is still on the
 *   page.
 * - The keys from `useShortcuts` do nothing during this time, unless a binding is set to work over
 *   dialogs.
 *
 * Returns the ref for the outermost element of the overlay.
 */
export function useOverlay<T extends HTMLElement = HTMLDivElement>(
    open: boolean,
    { onClose, restoreFocus = true, inert = true }: OverlayOptions = {},
): RefObject<T | null> {
    const ref = useRef<T | null>(null)
    const close = useRef(onClose)
    useEffect(() => {
        close.current = onClose
    })
    useEffect(() => {
        if (!open) return undefined
        const element = ref.current
        const layer = openOverlay(element)
        const opener =
            document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null
        const undo = inert && element !== null ? inertOutside(element) : undefined
        if (element !== null && !element.contains(document.activeElement)) {
            if (!element.hasAttribute('tabindex')) element.tabIndex = -1
            element.focus({ preventScroll: true })
        }
        const escape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || event.defaultPrevented || !layer.top() || close.current === undefined) return
            // A popup opened from inside the overlay (a menu, a dialog) closes first, on its own.
            const target = event.target
            if (element !== null && target instanceof Node && target !== document.body && !element.contains(target)) return
            event.preventDefault()
            close.current()
        }
        document.addEventListener('keydown', escape)
        return () => {
            document.removeEventListener('keydown', escape)
            layer.close()
            // Back after the inert goes: focus on an inert element is refused.
            undo?.()
            if (restoreFocus && opener?.isConnected === true) opener.focus({ preventScroll: true })
        }
    }, [open, inert, restoreFocus])
    return ref
}
