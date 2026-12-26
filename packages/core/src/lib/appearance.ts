import { forgetStored, readStored as load, writeStored as save } from './stored'
import { THEME_LIST } from './theme-list'

/** Light, dark, or the scheme of the system. */
export type Scheme = 'light' | 'dark' | 'system'

/** The scheme of the document, with `system` resolved to light or dark. */
export type ResolvedScheme = 'light' | 'dark'

/** One choice in a theme picker: its value, its label, and a short note beside the label. */
export interface ThemeOption {
    value: string
    label: string
    /** A short note after the label, such as where the theme comes from. */
    note?: string
    /** A line below the label that describes the look of the choice, as for a theme. */
    description?: string
    /** Draws a swatch of the theme beside its name. This is only possible for a theme that has a `data-theme-scope`. */
    swatch?: boolean
}

/** The full look of an app: the theme, the scheme, the density, the text size, the corners, the typeface and the motion. */
export interface ThemeSettings {
    theme: string
    scheme: Scheme
    density: string
    /** The size of the text: `small`, `normal`, `large` (the theme's own sizes) or `larger`. The default is normal. */
    textSize?: string
    corners: string
    typeface: string
    /** Whether things slide and fade: as the system requests, always, or never. */
    motion?: 'system' | 'on' | 'off'
}

/**
 * A typeface that can replace that of the theme. It has a sans and a mono font together, and the x-height of the mono
 * font where the two differ.
 */
export interface Face {
    label: string
    sans: string
    mono: string
    monoX?: string
    monoXSmall?: string
}

/** Every theme in the tokens, with tidevann first. Each one shows its swatch. */
export const THEMES: readonly ThemeOption[] = THEME_LIST.map((theme) => ({ ...theme, swatch: true }))

/** The corner radii that the user can choose in place of those of the theme. */
export const CORNERS: readonly ThemeOption[] = [
    { value: 'theme', label: "Theme's corners" },
    { value: '0px', label: 'Square' },
    { value: '3px', label: '3px' },
    { value: '4px', label: '4px' },
    { value: '5px', label: '5px' },
    { value: '6px', label: '6px' },
    { value: '8px', label: '8px' },
    { value: '10px', label: '10px' },
]

/**
 * The typefaces that the user can choose in place of that of the theme, by the value of `typeface`. The fonts of Geist
 * are optional peers, and the library does not load them. An app that offers this list must install and import
 * `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`, or leave `geist` out.
 */
export const FACES: Readonly<Record<string, Face>> = {
    geist: {
        label: 'Geist and Geist Mono',
        sans: "'Geist Variable', system-ui, sans-serif",
        mono: "'Geist Mono Variable', ui-monospace, monospace",
        // Mono at the default's share of Geist's x-height (0.530), as 0.45 and 0.49 are of Plex Sans's 0.516.
        monoX: '0.462',
        monoXSmall: '0.503',
    },
    system: {
        label: 'System',
        sans: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
        mono: "ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace",
    },
}

/** The typefaces as options for a picker, with that of the theme first. */
export const TYPEFACES: readonly ThemeOption[] = [
    { value: 'theme', label: "Theme's typeface" },
    ...Object.entries(FACES).map(([value, face]) => ({ value, label: face.label })),
]

/** The base theme, which `<html>` wears without a `data-theme`. */
const BASE_THEME = 'tidevann'

/** The text size before the user chooses one: body text of 14px from the md breakpoint up. */
export const DEFAULT_TEXT_SIZE = 'normal'

/** The look before the user chooses: tidevann, the base theme, with the scheme and the motion of the system. */
export const DEFAULT_APPEARANCE: Readonly<ThemeSettings> = {
    theme: BASE_THEME,
    scheme: 'system',
    density: 'regular',
    textSize: DEFAULT_TEXT_SIZE,
    corners: 'theme',
    typeface: 'theme',
    motion: 'system',
}

/** The `localStorage` key for the chosen scheme. Without a value there, the scheme follows the system. */
export const SCHEME_KEY = 'sokkel-ui-scheme'

/** The `localStorage` key for the rest of the look, as JSON. */
export const APPEARANCE_KEY = 'sokkel-ui-appearance'

/** The `version` of the stored look. Version 1 names the text sizes small, normal, large and larger. */
export const APPEARANCE_VERSION = 1

/** A text size kept without a `version`, under its earlier name, and the name it has now. */
const EARLIER_TEXT_SIZES: Readonly<Record<string, string>> = { smaller: 'small', small: 'normal', regular: 'large', large: 'larger' }

const DARK_QUERY = '(prefers-color-scheme: dark)'

/** The parts of `<html>` that hold the look. The root element of the document has them all. */
export interface AppearanceRoot {
    classList: { toggle(name: string, force?: boolean): unknown }
    setAttribute(name: string, value: string): void
    removeAttribute(name: string): void
    style: { setProperty(name: string, value: string): void; removeProperty(name: string): unknown }
}

/** Whether the system requests a dark scheme. It is false where this is not known. */
export function systemDark(): boolean {
    try {
        return typeof globalThis.matchMedia === 'function' && globalThis.matchMedia(DARK_QUERY).matches
    } catch {
        return false
    }
}

/** The scheme of the document: the chosen one, or that of the system for `system`. */
export function resolveScheme(scheme: Scheme, dark: boolean = systemDark()): ResolvedScheme {
    if (scheme === 'system') return dark ? 'dark' : 'light'
    return scheme
}

function rootElement(): AppearanceRoot | undefined {
    return typeof document === 'undefined' ? undefined : document.documentElement
}

/** The media query for the reduced-motion setting of the system. */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** Whether the system requests reduced motion. It is false where this is not known. */
export function systemReducedMotion(): boolean {
    try {
        return typeof globalThis.matchMedia === 'function' && globalThis.matchMedia(REDUCED_MOTION_QUERY).matches
    } catch {
        return false
    }
}

/**
 * Whether motion is reduced, by the same rule as `motion.css`. The `data-motion` of the look on `<html>` comes first
 * (`off` reduces motion, `on` keeps it). Without it, the setting of the system applies.
 */
export function motionReduced(attribute: string | null | undefined, system: boolean): boolean {
    if (attribute === 'off') return true
    if (attribute === 'on') return false
    return system
}

/**
 * Runs `change` with every transition on the page held off, when `root` is the page's own `<html>`:
 * a color that eases would otherwise fade into the new look a frame behind the page around it.
 */
function withoutTransitions(root: AppearanceRoot, change: () => void): void {
    if (typeof document === 'undefined' || root !== document.documentElement || document.head === null) {
        change()
        return
    }
    const hold = document.createElement('style')
    hold.textContent = '*,*::before,*::after{transition:none!important}'
    document.head.appendChild(hold)
    change()
    // Reading a computed style makes the browser draw the new look with the hold in place.
    void globalThis.getComputedStyle(document.body ?? document.documentElement).opacity
    setTimeout(() => hold.remove(), 1)
}

/** Whether `root` wears the dark scheme and which theme it wears now, where it can tell. */
function wornOn(root: AppearanceRoot): { dark?: boolean; theme?: string | null } {
    const element = root as unknown as Partial<Element>
    return { dark: element.classList?.contains?.('dark'), theme: element.getAttribute?.('data-theme') }
}

/** Puts `.dark` on `<html>` for the dark scheme and removes it for the light one. The change has no transition. */
export function applyScheme(resolved: ResolvedScheme, root: AppearanceRoot | undefined = rootElement()): void {
    if (root === undefined) return
    const dark = resolved === 'dark'
    const wear = () => root.classList.toggle('dark', dark)
    if (wornOn(root).dark === dark) wear()
    else withoutTransitions(root, wear)
}

/**
 * Writes the full look on `<html>`:
 *
 * - `.dark` for the scheme, with that of the system for `system`
 * - `data-theme`, except for tidevann, the base theme
 * - `data-density` and `data-text-size`
 * - `data-motion`, except for the setting of the system
 * - `--radius`, except for the corners of the theme
 * - the variables of the typeface, except for that of the theme
 *
 * It clears each one that it does not set, so nothing of the earlier look stays.
 */
export function applyAppearance(settings: ThemeSettings, root: AppearanceRoot | undefined = rootElement()): void {
    if (root === undefined) return
    const dark = resolveScheme(settings.scheme) === 'dark'
    const theme = settings.theme === BASE_THEME ? null : settings.theme
    const recolor = () => {
        root.classList.toggle('dark', dark)
        if (theme === null) root.removeAttribute('data-theme')
        else root.setAttribute('data-theme', theme)
    }
    const worn = wornOn(root)
    if (worn.dark === dark && worn.theme === theme) recolor()
    else withoutTransitions(root, recolor)
    root.setAttribute('data-density', settings.density)
    if (settings.textSize === undefined) root.removeAttribute('data-text-size')
    else root.setAttribute('data-text-size', settings.textSize)
    if (settings.motion === undefined || settings.motion === 'system') root.removeAttribute('data-motion')
    else root.setAttribute('data-motion', settings.motion)
    if (settings.corners === 'theme') root.style.removeProperty('--radius')
    else root.style.setProperty('--radius', settings.corners)
    const face = Object.hasOwn(FACES, settings.typeface) ? FACES[settings.typeface] : undefined
    const faceProps: [string, string | undefined][] = [
        ['--typeface-sans', face?.sans],
        ['--typeface-mono', face?.mono],
        ['--mono-x-height', face?.monoX],
        ['--mono-x-height-small', face?.monoXSmall],
    ]
    for (const [name, value] of faceProps) {
        if (value === undefined) root.style.removeProperty(name)
        else root.style.setProperty(name, value)
    }
}

const listeners = new Set<() => void>()

function notify(): void {
    for (const listener of listeners) listener()
}

/**
 * A place for the look that replaces `localStorage`, for a page that stores its settings elsewhere. Examples are the
 * storage of a browser extension or the settings file of a desktop shell. Each key holds text.
 */
export interface AppearanceStorage {
    /** Returns the text under `key`, or null or undefined where there is none. It can return a promise. */
    read: (key: string) => string | null | undefined | PromiseLike<string | null | undefined>
    /** Stores `value` under `key`. If it returns a promise, the library does not wait for it. */
    write: (key: string, value: string) => unknown
    /**
     * Follows a change of the look from another place, such as another window of the app or another page of the
     * extension. Call `change` with the key and its new text (null after a removal). Return the function that stops it.
     */
    subscribe?: (change: (key: string, value: string | null) => void) => () => void
}

let storage: AppearanceStorage | undefined
let stopStorage: (() => void) | undefined
/** How often each key was written here, so a read answered after a later choice is not taken. */
const writes = new Map<string, number>()

function isKey(key: string): boolean {
    return key === SCHEME_KEY || key === APPEARANCE_KEY
}

/** Takes text from the app's storage as the last known, kept beside it for `appearanceScript`, and tells the followers. */
function take(key: string, value: string | null): void {
    if (load(key) === value) return
    save(key, value)
    notify()
}

/** Asks the app's storage for a key, taking the answer unless the key was chosen again meanwhile. */
function fetchKept(from: AppearanceStorage, key: string): void {
    const asked = writes.get(key) ?? 0
    const answer = (value: string | null | undefined) => {
        if (storage === from && (writes.get(key) ?? 0) === asked) take(key, value ?? null)
    }
    try {
        const value = from.read(key)
        if (value !== null && typeof value === 'object' && typeof value.then === 'function') value.then(answer, () => undefined)
        else answer(value as string | null | undefined)
    } catch {
        // The last known look stands.
    }
}

/** Keeps a chosen value: in the last known copy at once, and in the app's storage when it gave one. */
function keep(key: string, value: string): void {
    save(key, value)
    writes.set(key, (writes.get(key) ?? 0) + 1)
    if (storage === undefined) return
    try {
        const kept = storage.write(key, value)
        if (kept !== null && typeof kept === 'object' && typeof (kept as PromiseLike<unknown>).then === 'function') {
            ;(kept as PromiseLike<unknown>).then(undefined, () => undefined)
        }
    } catch {
        // The choice holds for this page.
    }
}

/**
 * Stores the look in the app's own storage in place of `localStorage` from now on, for every `useAppearance`,
 * `useScheme` and `SchemeToggle`. With undefined, only `localStorage` is used again. Call it one time before the first
 * render of the app, as for `setStoredPrefix`.
 *
 * The storage can answer later, as that of a browser extension or a desktop shell does. Until then, the look is the
 * last known one, or the defaults when none is known. When the answer arrives, the stored look applies immediately.
 *
 * The last known look is a copy in `localStorage`, or in memory when the browser refuses that. The library writes it
 * after every choice and every answer. `appearanceScript` reads this copy before the page draws. Thus a page that
 * stores its look elsewhere also starts with that look. With `subscribe`, a change from another place applies here when
 * it arrives.
 */
export function setAppearanceStorage(next: AppearanceStorage | undefined): void {
    stopStorage?.()
    stopStorage = undefined
    storage = next
    if (next === undefined) return
    fetchKept(next, SCHEME_KEY)
    fetchKept(next, APPEARANCE_KEY)
    stopStorage = next.subscribe?.((key, value) => {
        if (isKey(key) && storage === next) take(key, value)
    })
}

/**
 * Calls `listener` when the stored look changes: here, in another tab, or through the scheme of the system. Returns the
 * function that stops it.
 */
export function subscribeAppearance(listener: () => void): () => void {
    listeners.add(listener)
    const onStorage = (event: StorageEvent) => {
        if (event.key !== null && event.key !== SCHEME_KEY && event.key !== APPEARANCE_KEY) return
        forgetStored(event.key)
        listener()
    }
    globalThis.addEventListener?.('storage', onStorage)
    let query: MediaQueryList | undefined
    try {
        query = globalThis.matchMedia?.(DARK_QUERY)
    } catch {
        query = undefined
    }
    query?.addEventListener?.('change', listener)
    return () => {
        listeners.delete(listener)
        globalThis.removeEventListener?.('storage', onStorage)
        query?.removeEventListener?.('change', listener)
    }
}

const SCHEMES: readonly Scheme[] = ['light', 'dark', 'system']

/** The stored scheme that the user chose, or null before a choice. */
export function readStoredScheme(): Scheme | null {
    const stored = load(SCHEME_KEY)
    return SCHEMES.find((scheme) => scheme === stored) ?? null
}

/** Stores the chosen scheme, in the app's storage if there is one, and tells every listener. */
export function storeScheme(scheme: Scheme): void {
    keep(SCHEME_KEY, scheme)
    notify()
}

/** The stored look as JSON, or null. It is the raw text, so that a caller can compare two reads. */
export function readStoredAppearanceText(): string | null {
    return load(APPEARANCE_KEY)
}

/** The look in the stored JSON, without its scheme and without anything that cannot be read. */
export function parseAppearance(text: string | null): Partial<Omit<ThemeSettings, 'scheme'>> {
    if (text === null) return {}
    let value: unknown
    try {
        value = JSON.parse(text)
    } catch {
        return {}
    }
    if (typeof value !== 'object' || value === null) return {}
    const record = value as Record<string, unknown>
    const out: Partial<Omit<ThemeSettings, 'scheme'>> = {}
    for (const key of ['theme', 'density', 'textSize', 'corners', 'typeface'] as const) {
        const field = record[key]
        if (typeof field === 'string') out[key] = field
    }
    if (record.motion === 'system' || record.motion === 'on' || record.motion === 'off') out.motion = record.motion
    if (record.version !== APPEARANCE_VERSION && out.textSize !== undefined && Object.hasOwn(EARLIER_TEXT_SIZES, out.textSize)) {
        out.textSize = EARLIER_TEXT_SIZES[out.textSize]
    }
    return out
}

/** Stores the full look, with the scheme under its own key, in the app's storage if there is one. It then tells every listener. */
export function storeAppearance(settings: ThemeSettings): void {
    const { scheme, ...rest } = settings
    keep(APPEARANCE_KEY, JSON.stringify({ ...rest, version: APPEARANCE_VERSION }))
    keep(SCHEME_KEY, scheme)
    notify()
}

/** The parts of the look that an app offers, when it offers less than the library has. */
export interface AppearanceOffer {
    /**
     * The themes that the app offers. If the stored theme is not one of them, the default theme applies when it is in
     * the list, or else the first theme.
     */
    themes?: readonly string[]
}

/** Returns `theme`, or the theme that replaces it in an app that offers only `themes`. */
export function offeredTheme(theme: string, defaults: Partial<ThemeSettings>, themes: readonly string[] | undefined): string {
    if (themes === undefined || themes.length === 0 || themes.includes(theme)) return theme
    return defaults.theme !== undefined && themes.includes(defaults.theme) ? defaults.theme : themes[0]
}

/**
 * The stored look. For a missing part, `defaults` apply, and then the defaults of the library. The scheme follows the
 * system until the user chooses one.
 */
export function readAppearance(defaults: Partial<ThemeSettings> = {}, offer: AppearanceOffer = {}): ThemeSettings {
    const look = { ...DEFAULT_APPEARANCE, ...defaults, ...parseAppearance(readStoredAppearanceText()) }
    return {
        ...look,
        theme: offeredTheme(look.theme, defaults, offer.themes),
        scheme: readStoredScheme() ?? defaults.scheme ?? 'system',
    }
}

/** JSON that cannot close the script element it is written into. */
function scriptJson(value: unknown): string {
    return JSON.stringify(value).replaceAll('<', '\\u003c')
}

/**
 * The one script both `appearanceScript` and `appearanceScriptFile` are, with the app's defaults
 * read from the expression `defaults`: the look kept in `localStorage` over the defaults over the
 * library's, the scheme following the system until one is chosen, worn as `applyAppearance` wears it.
 */
function scriptWith(defaults: string): string {
    const { scheme: _scheme, ...base } = DEFAULT_APPEARANCE
    return [
        '(function(){try{',
        `var r=document.documentElement,l=window.localStorage,o=${defaults}||{},`,
        `p=JSON.parse(l.getItem(${scriptJson(APPEARANCE_KEY)})||'{}')||{},a=Object.assign(${scriptJson(base)},o,p),`,
        `m=${scriptJson(EARLIER_TEXT_SIZES)},`,
        `s=l.getItem(${scriptJson(SCHEME_KEY)})||o.scheme||'system',`,
        "k=typeof o.themes==='string'?o.themes.split(/\\s+/).filter(Boolean):o.themes,",
        `f=${scriptJson(FACES)},`,
        `d=s==='dark'||(s!=='light'&&window.matchMedia(${scriptJson(DARK_QUERY)}).matches);`,
        'if(k&&k.length&&k.indexOf(a.theme)<0)a.theme=o.theme&&k.indexOf(o.theme)>=0?o.theme:k[0];',
        "r.classList.toggle('dark',d);",
        `if(typeof a.theme==='string'&&a.theme!==${scriptJson(BASE_THEME)})r.setAttribute('data-theme',a.theme);`,
        "if(typeof a.density==='string')r.setAttribute('data-density',a.density);",
        `if(p.version!==${APPEARANCE_VERSION}&&typeof p.textSize==='string'&&Object.prototype.hasOwnProperty.call(m,p.textSize))a.textSize=m[p.textSize];`,
        "if(typeof a.textSize==='string')r.setAttribute('data-text-size',a.textSize);",
        "if(a.motion==='on'||a.motion==='off')r.setAttribute('data-motion',a.motion);",
        "if(typeof a.corners==='string'&&a.corners!=='theme')r.style.setProperty('--radius',a.corners);",
        'var t=Object.prototype.hasOwnProperty.call(f,a.typeface)?f[a.typeface]:null;',
        "if(t){r.style.setProperty('--typeface-sans',t.sans);r.style.setProperty('--typeface-mono',t.mono);",
        "if(t.monoX)r.style.setProperty('--mono-x-height',t.monoX);",
        "if(t.monoXSmall)r.style.setProperty('--mono-x-height-small',t.monoXSmall)}",
        '}catch(e){}})()',
    ].join('')
}

/**
 * A script for `<head>` that runs before the page draws and writes the stored look on `<html>`, as `applyAppearance`
 * does. Thus the page never shows the wrong scheme first.
 *
 * Give it the same `defaults` and the same `offer` as `useAppearance`. The script only sets values, so `<html>` must
 * have none of them at the start. It reads the look from `localStorage`, where `setAppearanceStorage` also keeps the
 * last known copy.
 *
 * A page that refuses inline script (the pages of a browser extension, a strict Content Security Policy) loads the same
 * script from a file. It is `appearanceScriptFile`, and the core package contains the built file as
 * `@winterop-com/sokkel-ui/appearance.js`.
 */
export function appearanceScript(defaults: Partial<ThemeSettings> = {}, offer: AppearanceOffer = {}): string {
    return scriptWith(scriptJson(offer.themes === undefined ? defaults : { ...defaults, themes: offer.themes }))
}

/**
 * The text of `appearanceScript` as a file that a page loads with `<script src>`, for a page that refuses inline
 * script. The core package contains the built file as `@winterop-com/sokkel-ui/appearance.js`. An app copies it beside
 * its pages, or gets a URL for it from its bundler.
 *
 * It is a classic script and not a module. Load it first in `<head>` without `async` or `defer`, so that it runs before
 * the page draws. It reads the defaults of `useAppearance` from its own data attributes:
 * `<script src="appearance.js" data-theme="paper" data-scheme="dark"></script>`. The others are `data-density`,
 * `data-text-size`, `data-corners`, `data-typeface` and `data-motion`. `data-themes="amber paper contrast"` names the
 * themes that the app offers, as `themes` of `useAppearance` does.
 */
export function appearanceScriptFile(): string {
    return scriptWith('(document.currentScript||{}).dataset')
}
