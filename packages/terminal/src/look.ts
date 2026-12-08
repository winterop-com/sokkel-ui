'use client'

import type { ITheme } from '@xterm/xterm'
import { useEffect, useState } from 'react'

export { TERMINAL_COLORS, readTerminalLook } from './look.shared'

/** The terminal's colors and type, read from the tokens where the terminal stands. */
export interface TerminalLook {
    theme: ITheme
    fontFamily: string
    fontSize: number
    /** The weight bold text is drawn in: the bold the core ships for the terminal face, so bold is never synthesized wider than its cell. */
    fontWeightBold: 700
    /** The line's height as a share of the glyph's height, as xterm takes it. */
    lineHeight: number
}

function readKey(): string {
    const root = document.documentElement
    return `${root.className}|${root.getAttribute('data-theme') ?? ''}|${root.getAttribute('style') ?? ''}`
}

/** A key that changes whenever the document's scheme, theme, typeface or token overrides change. */
export function useLookKey(): string {
    const [key, setKey] = useState(readKey)
    useEffect(() => {
        const observer = new MutationObserver(() => setKey(readKey()))
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] })
        return () => observer.disconnect()
    }, [])
    return key
}
