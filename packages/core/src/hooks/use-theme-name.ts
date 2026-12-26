'use client'

import { useEffect, useState } from 'react'

/** The theme `<html>` names in `data-theme`, or `tidevann`, the base theme, without one. */
function read(): string {
    if (typeof document === 'undefined') return 'tidevann'
    return document.documentElement.getAttribute('data-theme') ?? 'tidevann'
}

/**
 * The theme of the document, by the name for `data-theme-scope`. The value follows the changes. An
 * element can show the same theme in its dark scheme, whatever the scheme of the page. To do this,
 * set its `data-theme-scope` to this name, and put it inside an element with the `.dark` class.
 */
export function useThemeName(): string {
    const [name, setName] = useState(read)
    useEffect(() => {
        const observer = new MutationObserver(() => setName(read()))
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
        setName(read())
        return () => observer.disconnect()
    }, [])
    return name
}
