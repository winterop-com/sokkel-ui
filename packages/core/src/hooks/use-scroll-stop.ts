'use client'

import { useEffect, useState } from 'react'

/** What Tab stops at, near enough: one of these in a scroller, and the keyboard can already scroll it. */
const STOPS =
    'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex^="-"])'

/** How long the content settles before the scroller is read again, in milliseconds. */
const SETTLE = 200

/**
 * The tab index of a scroller: 0 when it scrolls and nothing in it takes the focus, otherwise
 * `undefined`. Without a stop of its own, the keyboard cannot scroll such a page.
 */
export function useScrollStop(node: HTMLElement | null): 0 | undefined {
    const [stop, setStop] = useState(false)
    useEffect(() => {
        if (node === null) return
        // Read last, because only the sizes make the browser lay out the page.
        const scrolls = () => node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1
        // It keeps the stop while it has the focus: without a tab index it would lose the focus.
        const read = () => setStop((now) => (now && node === document.activeElement) || (node.querySelector(STOPS) === null && scrolls()))
        read()
        let timer: ReturnType<typeof setTimeout> | undefined
        const later = () => {
            if (timer !== undefined) return
            timer = setTimeout(() => {
                timer = undefined
                read()
            }, SETTLE)
        }
        const content = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(later)
        content?.observe(node, { childList: true, subtree: true, characterData: true })
        const size = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(later)
        size?.observe(node)
        // A picture that loads makes the content taller, and changes no element.
        node.addEventListener('load', later, true)
        node.addEventListener('blur', later)
        return () => {
            clearTimeout(timer)
            node.removeEventListener('load', later, true)
            node.removeEventListener('blur', later)
            content?.disconnect()
            size?.disconnect()
        }
    }, [node])
    return stop ? 0 : undefined
}
