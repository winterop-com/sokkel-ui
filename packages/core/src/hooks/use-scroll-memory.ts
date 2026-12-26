'use client'

import { useContext, useLayoutEffect, useRef, type RefObject } from 'react'

import { ShellScroller } from '../components/shell-context'
import { followScroll } from '../lib/scroll-memory'

/** The options for how `useScrollMemory` waits for the content. */
export interface ScrollMemoryOptions {
    /** Whether the scroller already has its content. The hook restores the place after that. On by default. */
    ready?: boolean
    /** How long the hook waits for the content to load, in milliseconds. The default is ten seconds. */
    wait?: number
}

/**
 * Keeps the position of a scroller under `key` for the session, and restores it when a screen with
 * the same key returns. Thus a user who goes back to a list finds the same place. A key without a
 * stored position starts at the top.
 *
 * The hook stores the position while the scroller moves, so it is correct also after the scroller
 * holds the next screen. It uses the session storage, so a reload finds the position. If the
 * browser refuses that storage, it uses memory.
 *
 * `ref` is the scroller. Without it, the scroller is the content of the `Shell` around the
 * component. While the content loads, the hook restores the position as the content grows. It stops
 * when it reaches the position, when the person scrolls, or when `wait` ends. Any change in the
 * content counts as growth, so this also works for a page of fixed height whose rows load later.
 *
 * `ready: false` holds the position until the rows are there. If `ready` becomes false again later,
 * such as when a search loads the rows again, the hook stores the position of that moment. Thus the
 * new rows start at the top, and not at the earlier position.
 */
export function useScrollMemory(key: string, ref?: RefObject<HTMLElement | null>, { ready = true, wait }: ScrollMemoryOptions = {}): void {
    const shell = useContext(ShellScroller)
    const shown = useRef<string | undefined>(undefined)
    useLayoutEffect(() => {
        const area = ref === undefined ? shell : ref.current
        if (area === null) return undefined
        const stop = followScroll(area, key, { ready, shown: shown.current === key, wait })
        if (ready) shown.current = key
        return stop
    }, [key, ref, shell, ready, wait])
}
