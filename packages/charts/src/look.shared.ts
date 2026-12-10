import type { ChartLook, TooltipRow } from './look'

/** The tokens series take in order when they name no color of their own. */
export const SERIES_ORDER = ['chart-2', 'chart-3', 'chart-4', 'kind-teal', 'kind-pink', 'kind-green', 'kind-blue', 'chart-5'] as const

/** A color token and the percent it is drawn opaque at, read from `name` or `name/45`. */
export function tokenAlpha(token: string): { name: string; alpha: number } {
    const at = token.lastIndexOf('/')
    if (at === -1) return { name: token, alpha: 1 }
    const percent = Number(token.slice(at + 1))
    return { name: token.slice(0, at), alpha: Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) / 100 : 1 }
}

/** A color token as CSS, such as a legend's swatch takes: `name/45` is the token at 45% opacity. */
export function tokenColor(token: string): string {
    const { name, alpha } = tokenAlpha(token)
    return alpha === 1 ? `var(--${name})` : `color-mix(in oklab, var(--${name}) ${String(Math.round(alpha * 100))}%, transparent)`
}

export function readKey(scope: HTMLElement | null = null): string {
    const root = document.documentElement
    const page = `${root.className}|${root.getAttribute('data-theme') ?? ''}|${root.getAttribute('style') ?? ''}`
    if (scope === null) return page
    const dark = scope.closest('.dark') !== null ? 'dark' : 'light'
    return `${page}|${scope.getAttribute('data-theme-scope') ?? ''}|${dark}|${scope.className}|${scope.getAttribute('style') ?? ''}`
}

/** The hidden element colors are resolved on, kept in the page so a lookup restyles it alone, not the page around it. */
let probe: HTMLSpanElement | undefined

function probeElement(): HTMLSpanElement {
    if (probe?.isConnected !== true) {
        probe = document.createElement('span')
        probe.style.display = 'none'
        probe.setAttribute('aria-hidden', 'true')
        document.body.append(probe)
    }
    return probe
}

/** A CSS color as the browser computes it: in the page's theme, or inside a theme scope for its tokens. */
function computedColor(css: string, scope: HTMLElement | null): string {
    if (scope === null || !scope.isConnected) {
        const element = probeElement()
        element.style.color = css
        return getComputedStyle(element).color
    }
    // Held in the scope only while it is read, so no element of the app's gains a child it does not know.
    const holder = document.createElement('span')
    holder.style.display = 'none'
    holder.style.color = css
    scope.append(holder)
    try {
        return getComputedStyle(holder).color
    } finally {
        holder.remove()
    }
}

/** Resolves a CSS color expression to hex by painting it on a one-pixel canvas, in the scope `where` gives. */
function makeHex(where: () => HTMLElement | null): (css: string) => string {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const cache = new Map<string, string>()
    return (css) => {
        const known = cache.get(css)
        if (known !== undefined) return known
        if (context === null) return '#888888'
        const computed = computedColor(css, where())
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = computed
        context.fillRect(0, 0, 1, 1)
        const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
        // A color with an alpha of its own, as an app's override may give a token, keeps it.
        const hex = `#${(a < 255 ? [r, g, b, a] : [r, g, b]).map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
        cache.set(css, hex)
        return hex
    }
}

/** The looks last read, by key, which every chart in the same theme shares until its key changes. */
const looks = new Map<string, ChartLook>()

/** The scope each look resolves its colors in: the last one mounted with its key, as the first may since have gone. */
const scopes = new Map<string, HTMLElement | null>()

/**
 * Resolves the chart look against the document as it is styled, or inside a theme scope, once per
 * key: each color it resolves forces a style pass, so charts mounting together share one look
 * rather than each reading its own.
 */
export function readLook(key = readKey(), scope: HTMLElement | null = null): ChartLook {
    if (scope?.isConnected === true || !scopes.has(key)) scopes.set(key, scope)
    const known = looks.get(key)
    if (known !== undefined) return known
    const hex = makeHex(() => scopes.get(key) ?? null)
    const style = getComputedStyle(scope?.isConnected === true ? scope : document.documentElement)
    const token = (name: string) => {
        const { name: base, alpha } = tokenAlpha(name)
        const solid = hex(`var(--${base})`)
        return alpha === 1 ? solid : withAlpha(solid, alpha)
    }
    const mix = (css: string, percent: number, base = 'var(--card)') => hex(`color-mix(in oklab, ${css} ${percent}%, ${base})`)
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const pixels = (name: string, fallback: number) => {
        const value = style.getPropertyValue(`--${name}`).trim()
        const number = Number.parseFloat(value)
        if (Number.isNaN(number)) return fallback
        return value.endsWith('rem') ? number * rem : number
    }
    const look: ChartLook = {
        key,
        dark: (scope ?? document.documentElement).closest('.dark') !== null,
        font: style.getPropertyValue('--typeface-sans').trim() || 'sans-serif',
        mono: style.getPropertyValue('--typeface-mono').trim() || 'monospace',
        foreground: token('foreground'),
        muted: token('muted-foreground'),
        faint: token('faint'),
        border: token('border'),
        grid: mix('var(--border)', 65),
        card: token('card'),
        popover: token('popover'),
        size: {
            label: pixels('chart-text-size', 12),
            small: pixels('chart-text-size-small', 11),
            body: pixels('text-xs', 13),
            stat: pixels('chart-stat-size', 24),
            statSmall: pixels('chart-stat-size-small', 18),
        },
        weight: { medium: pixels('font-weight-medium', 450), semibold: pixels('font-weight-semibold', 500) },
        corner: Math.max(0, pixels('radius', 4.5) * 0.4),
        series: SERIES_ORDER.map(token),
        token,
        mix,
        ramp: (name, steps = 6) =>
            Array.from({ length: steps }, (_, index) => mix(tokenColor(name), Math.round(12 + (88 * index) / Math.max(1, steps - 1)))),
    }
    // A page wears a few themes at most; past that the oldest look is let go.
    if (looks.size >= 16) {
        const oldest = looks.keys().next().value as string
        looks.delete(oldest)
        scopes.delete(oldest)
    }
    looks.set(key, look)
    return look
}

/** A hex color with an alpha, times the alpha it already has where it is written `#rrggbbaa`. */
export const withAlpha = (hex: string, alpha: number) => {
    const own = hex.length === 9 ? Number.parseInt(hex.slice(7), 16) / 255 : 1
    return `${hex.slice(0, 7)}${Math.round(alpha * own * 255)
        .toString(16)
        .padStart(2, '0')}`
}

const escape = (text: string) =>
    text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char] ?? char)

/** Tooltip markup in the library's tokens, for the chart's HTML tooltip: its box wears every popup's look (the core's `lib/popup`). */
export function tooltipMarkup(title: string, rows: readonly TooltipRow[]): string {
    const lines = rows
        .map(
            (row) =>
                `<div class="flex items-center gap-2">${row.color === undefined ? '' : `<span class="size-2.5 shrink-0 rounded-mini" style="background:${row.color}"></span>`}<span class="text-muted-foreground">${escape(row.label)}</span><span class="ml-auto pl-4 font-mono font-medium tabular-nums text-popover-foreground">${escape(row.value)}</span></div>`,
        )
        .join('')
    return `<div class="grid min-w-36 gap-1 rounded-surface border border-border-strong bg-popover px-2.5 py-1.5 font-sans text-xs text-popover-foreground shadow-pop">${title === '' ? '' : `<div class="font-medium">${escape(title)}</div>`}${lines}</div>`
}

/** About how wide a line of text is drawn at this size, in pixels: wide letters, narrow marks and the rest. */
export function textWidth(text: string, size: number): number {
    let ems = 0
    for (const char of text) ems += /[mwMW%]/.test(char) ? 0.88 : /[\s.,:;'il|/!³²]/.test(char) ? 0.32 : 0.6
    return ems * size
}
