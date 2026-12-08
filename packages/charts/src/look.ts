'use client'

import { useEffect, useMemo, useState, type RefObject } from 'react'
import { readKey, readLook } from './look.shared'

export { SERIES_ORDER, readLook, textWidth, tokenAlpha, tokenColor, tooltipMarkup, withAlpha } from './look.shared'

/**
 * The current theme's colors and typeface, resolved to hex for a renderer that takes no CSS.
 * `token` resolves any color token by name, with an alpha where it is written `name/45`, `mix` blends two CSS colors, and `ramp` steps from the
 * card to a token, for a sequential scale.
 */
export interface ChartLook {
    /** Changes whenever the scheme, theme or a token override changes. */
    key: string
    dark: boolean
    font: string
    mono: string
    foreground: string
    muted: string
    faint: string
    border: string
    grid: string
    card: string
    popover: string
    /**
     * Text sizes in pixels, read from the size tokens: axis and legend labels, axis names, titles and
     * tooltips, a figure in a chart's middle, and that figure in a small chart, such as a gauge on a phone.
     */
    size: { label: number; small: number; body: number; stat: number; statSmall: number }
    /** Font weights read from the weight tokens: medium for the chart's text, semibold for a figure or an emphasized label. */
    weight: { medium: number; semibold: number }
    /** A mark's corner in pixels, such as a bar's top or a heatmap's cell: a share of the radius token, so a square theme draws square marks. */
    corner: number
    /** The categorical colors in order. */
    series: string[]
    token: (name: string) => string
    mix: (css: string, percent: number, base?: string) => string
    ramp: (name: string, steps?: number) => string[]
}

/** The nearest element around this one that wears a theme of its own, or null where the page's theme holds. */
const scopeOf = (element: Element | null): HTMLElement | null => element?.closest<HTMLElement>('[data-theme-scope]') ?? null

const WATCHED = ['class', 'data-theme', 'data-theme-scope', 'style']

/**
 * A key that changes whenever the scheme, theme or inline token overrides change: the document's,
 * and those of the `data-theme-scope` around the element, where there is one.
 */
function useLookKey(element: RefObject<HTMLElement | null>): { key: string; scope: HTMLElement | null } {
    // Read in the effect, so a server, with no document, renders the chart's box alone.
    const [held, setHeld] = useState({ key: '', scope: null as HTMLElement | null })
    useEffect(() => {
        const scope = scopeOf(element.current)
        const update = () =>
            setHeld((last) => {
                const key = readKey(scope)
                return last.key === key && last.scope === scope ? last : { key, scope }
            })
        update()
        const observer = new MutationObserver(update)
        observer.observe(document.documentElement, { attributes: true, attributeFilter: WATCHED })
        if (scope !== null) observer.observe(scope, { attributes: true, attributeFilter: WATCHED })
        return () => observer.disconnect()
    }, [element])
    return held
}

/**
 * The chart look for the element, read in the `data-theme-scope` around it where there is one, and
 * read again when the scheme, the theme or a token override changes, once fonts have loaded.
 */
export function useChartLook(element: RefObject<HTMLElement | null>): ChartLook | null {
    const { key, scope } = useLookKey(element)
    const [fonts, setFonts] = useState(false)
    useEffect(() => {
        let live = true
        void document.fonts.ready.then(() => live && setFonts(true))
        return () => {
            live = false
        }
    }, [])
    return useMemo(() => (fonts ? readLook(key, scope) : null), [fonts, key, scope])
}

/** One row of a chart tooltip. */
export interface TooltipRow {
    label: string
    value: string
    color?: string
}
