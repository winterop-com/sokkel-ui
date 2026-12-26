'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Whether the line limit or an ellipsis cuts the text of an element. The hook measures again each
 * time the size of the element changes. Give the returned ref to the element. When the flag is
 * true, show the full text, as a `title`.
 */
export function useClamped<T extends HTMLElement>(): [(node: T | null) => void, boolean] {
    const [clamped, setClamped] = useState(false)
    const observer = useRef<ResizeObserver | null>(null)
    const ref = useCallback((node: T | null) => {
        observer.current?.disconnect()
        observer.current = null
        if (node === null) return
        const measure = () => setClamped(node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1)
        measure()
        if (typeof ResizeObserver === 'undefined') return
        observer.current = new ResizeObserver(measure)
        observer.current.observe(node)
    }, [])
    useEffect(() => () => observer.current?.disconnect(), [])
    return [ref, clamped]
}
