'use client'

import { useCallback, useEffect, useRef, type RefObject } from 'react'

/**
 * Keeps the keyboard in a strip of tabs when a key closes the tab that has the focus. Call the function
 * that it returns with the id of the tab before the app closes it. When that tab is gone, the shown tab
 * gets the focus. If something else has the focus then, such as a question of the app, the focus stays there.
 */
export function useFocusAfterClose(strip: RefObject<HTMLElement | null>, ids: readonly string[]): (id: string) => void {
    const closing = useRef<string | null>(null)
    useEffect(() => {
        if (closing.current === null || ids.includes(closing.current)) return
        closing.current = null
        const held = document.activeElement
        if (held !== null && held !== document.body) return
        const tabs = strip.current
        const next =
            tabs?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ?? tabs?.querySelector<HTMLElement>('[role="tab"]')
        next?.focus()
    })
    return useCallback((id: string) => {
        closing.current = id
    }, [])
}
