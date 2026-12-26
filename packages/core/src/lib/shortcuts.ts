import { isApple, keyName, textEntry, type KeyChord, type KeyTarget } from './keys'
import { overlaysOpen, topOverlay } from './overlay'

/**
 * A key that a screen handles while it is mounted: the chord, its action, and where it works.
 *
 * - A letter matches in upper and lower case, and `shift` tells whether the user holds Shift.
 * - A character that is not a letter (`?`, `/`, `*`, `{`) matches as itself, with any Shift, Alt or
 *   AltGr that the layout needs. Thus `?` works on a Norwegian keyboard as on an American one.
 * - Sometimes the Option key (on a Mac) or a non-Latin layout changes a letter key into another
 *   character. A chord with a letter then matches by the place of the key.
 */
export interface KeyBinding extends KeyChord {
    id: string
    /** The action of the key, for the shortcuts dialog. A binding without it is not in the dialog. */
    label?: string
    /** The heading for the binding in the dialog. The default is "General". */
    group?: string
    /**
     * The binding works only while the focus is inside an element with this name in
     * `data-shortcut-scope`, such as a list or an editor. There, it comes before the same chord
     * outside the scope.
     */
    scope?: string
    /**
     * The binding also works while the user types in a field, for a chord such as ⌘K or ⌘S. `true` is
     * for every field. `'inputs'` is for inputs, text areas and selects, but not for an editable
     * region such as a code editor, which keeps its own keys. A function decides for each field.
     */
    inFields?: FieldReach
    /** The binding also works while a dialog, a menu or an overlay is open over the page. */
    inDialogs?: boolean
    /** The binding runs again while the user holds the key, such as for steps through a list. */
    repeat?: boolean
    /** The binding stays in the list but does not run. */
    disabled?: boolean
    /**
     * Makes the binding a sequence: `key`, and then this key within a second, such as G then D to go
     * to a place. A sequence never works while the user types in a field, whatever the value of
     * `inFields`.
     *
     * Escape, any other key, and the end of the time cancel a first key that waits. A binding with
     * only that first key then runs, except after Escape.
     */
    next?: string | KeyChord
    run: (event: KeyboardEvent) => void
}

/** The fields in which a binding works while the user types: none, all, inputs only, or those that a function picks. */
export type FieldReach = boolean | 'inputs' | ((field: Element) => boolean)

/** The second key of a sequence as a chord, or undefined for a single-key binding. */
export function secondKey(binding: Pick<KeyBinding, 'next'>): KeyChord | undefined {
    return typeof binding.next === 'string' ? { key: binding.next } : binding.next
}

/** One key press, reduced to what a binding is matched against. */
export interface KeyPress {
    /** What the press typed, or the named key: `KeyboardEvent.key`. */
    key: string
    /** The key's place on the keyboard: `KeyboardEvent.code`. */
    code?: string
    ctrlKey: boolean
    metaKey: boolean
    altKey: boolean
    shiftKey: boolean
    /** Whether AltGr is held, which Windows reports as Ctrl and Alt together. */
    altGraph?: boolean
    /** Whether the key is held down and repeating. */
    repeat?: boolean
    /** Whether the press belongs to an input method composing a character. */
    composing?: boolean
}

/** A keyboard event as a key press. */
export function keyPress(event: KeyboardEvent): KeyPress {
    return {
        key: event.key,
        code: event.code,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        altGraph: typeof event.getModifierState === 'function' && event.getModifierState('AltGraph'),
        repeat: event.repeat,
        composing: event.isComposing || event.keyCode === 229,
    }
}

const LATIN = /^[a-z]$/i

/** One character, not a named key or Space. */
function character(key: string): boolean {
    return key !== ' ' && [...key].length === 1
}

function letter(key: string): boolean {
    return character(key) && key.toLowerCase() !== key.toUpperCase()
}

/**
 * Whether a press is a chord, by the character it typed. `apple` says whether `mod` is ⌘ (on a Mac)
 * or Ctrl (elsewhere); the other one held refuses the press, save Ctrl on a Mac for a chord that
 * takes it too (`alsoCtrl`).
 */
export function matchesChord(chord: KeyChord, press: KeyPress, apple: boolean): boolean {
    const want = keyName(chord.key)
    const got = keyName(press.key)
    const symbol = character(want) && !letter(want)
    let { ctrlKey, altKey } = press
    // AltGr, which a layout needs for a character such as `{` and Windows reports as Ctrl and Alt.
    if (symbol && ((press.altGraph === true && ctrlKey && altKey) || (ctrlKey && altKey && !press.metaKey))) {
        ctrlKey = false
        altKey = false
    }
    // On a Mac a chord that takes Ctrl too is held by either one, never by both.
    const either = apple && chord.mod === true && chord.alsoCtrl === true && press.metaKey !== ctrlKey
    const command = apple ? press.metaKey || either : ctrlKey
    const other = apple ? ctrlKey && !either : press.metaKey
    if (command !== (chord.mod === true) || other) return false
    if (symbol) return got === want
    if ((chord.alt === true) !== altKey || (chord.shift === true) !== press.shiftKey) return false
    if (letter(want)) {
        if (got.toLowerCase() === want.toLowerCase()) return true
        // Option on a Mac, or a non-Latin layout, made another character on the letter's key.
        return LATIN.test(want) && !LATIN.test(got) && press.code === `Key${want.toUpperCase()}`
    }
    return got.toLowerCase() === want.toLowerCase()
}

/** Where a press lands, reduced to what decides whether a binding is heard there. */
export interface PressPlace {
    /** Focus is in something that takes this key itself: a field being typed in, a slider's arrows, a button's Space. */
    field: boolean
    /** A dialog, a menu or an overlay is open over the page. */
    dialog: boolean
    /** The `data-shortcut-scope` names around the focus, innermost first. */
    scopes: readonly string[]
    /** The field is an input, a text area or a select, not an editable region. */
    input?: boolean
    /** The focused element, for a binding that picks the fields it is heard in. */
    target?: KeyTarget | null
}

const INPUT_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])
const ARROW_ROLES = new Set([
    'slider',
    'spinbutton',
    'separator',
    'radiogroup',
    'radio',
    'tab',
    'tablist',
    'listbox',
    'option',
    'menu',
    'menubar',
    'menuitem',
    'menuitemcheckbox',
    'menuitemradio',
    'grid',
    'gridcell',
    'row',
    'tree',
    'treegrid',
    'treeitem',
])
const PRESSABLE_TAGS = new Set(['BUTTON', 'A', 'SUMMARY'])
const PRESSABLE_ROLES = new Set([
    'button',
    'link',
    'checkbox',
    'switch',
    'radio',
    'tab',
    'option',
    'menuitem',
    'menuitemcheckbox',
    'menuitemradio',
    'treeitem',
])
const PRESSABLE_INPUTS = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'color', 'image'])
const LAYER_ROLES = new Set(['dialog', 'alertdialog', 'menu', 'listbox'])

function pressable(element: KeyTarget): boolean {
    const tag = (element.tagName ?? '').toUpperCase()
    if (PRESSABLE_TAGS.has(tag)) return true
    if (tag === 'INPUT' && PRESSABLE_INPUTS.has((element.getAttribute?.('type') ?? '').toLowerCase())) return true
    return PRESSABLE_ROLES.has(element.getAttribute?.('role') ?? '')
}

/**
 * Where a press of `key` lands, read from the focused element and those around it: whether it takes
 * the key itself, whether it is in a dialog or a menu, and the shortcut scopes around it.
 * `overlaid` says an overlay of the app's own is open, wherever focus is.
 */
export function pressPlace(target: unknown, key: string, overlaid = false): PressPlace {
    const name = keyName(key)
    const scopes: string[] = []
    let dialog = overlaid
    let field = false
    let input = false
    let node = typeof target === 'object' && target !== null && 'tagName' in target ? (target as KeyTarget) : null
    const focused = node
    if (focused !== null) {
        const tag = (focused.tagName ?? '').toUpperCase()
        const range = tag === 'INPUT' && (focused.getAttribute?.('type') ?? '').toLowerCase() === 'range'
        const typed = textEntry(focused)
        input = typed && INPUT_TAGS.has(tag)
        field = typed || (range && ARROWS.has(name)) || ((name === ' ' || name === 'Enter') && pressable(focused))
    }
    while (node !== null) {
        const role = node.getAttribute?.('role') ?? ''
        if (!field && ARROWS.has(name) && ARROW_ROLES.has(role)) field = true
        if (LAYER_ROLES.has(role) || node.getAttribute?.('aria-modal') === 'true') dialog = true
        const scope = node.getAttribute?.('data-shortcut-scope')
        if (scope !== null && scope !== undefined && scope !== '') scopes.push(scope)
        node = node.parentElement ?? null
    }
    return { field, dialog, scopes, input, target: focused }
}

/** Whether a binding reaches into the field a press lands in. */
function reaches(reach: FieldReach | undefined, place: PressPlace): boolean {
    if (reach === true) return true
    if (reach === 'inputs') return place.input === true
    if (typeof reach === 'function') return place.target !== null && place.target !== undefined && reach(place.target as Element)
    return false
}

/**
 * Whether a binding is heard where a press lands: never while turned off or for a held key's
 * repeats unless it asks; only inside its scope; not in a field or under a dialog unless it asks,
 * or under a dialog when its scope holds the focus.
 */
export function heard(binding: KeyBinding, press: Pick<KeyPress, 'repeat'>, place: PressPlace): boolean {
    if (binding.disabled === true) return false
    if (press.repeat === true && binding.repeat !== true) return false
    const scoped = binding.scope !== undefined
    if (scoped && !place.scopes.includes(binding.scope as string)) return false
    if (place.field && (binding.next !== undefined || !reaches(binding.inFields, place))) return false
    if (place.dialog && binding.inDialogs !== true && !scoped) return false
    return true
}

/**
 * The binding a press calls, from bindings in the order they yield (the first before the rest):
 * one whose scope holds the focus before one bound outside it, the innermost scope first. `chord`
 * says which of a binding's keys the press is matched against, its own by default.
 */
export function pickBinding(
    bindings: readonly KeyBinding[],
    press: KeyPress,
    place: PressPlace,
    apple: boolean,
    chord: (binding: KeyBinding) => KeyChord | undefined = (binding) => binding,
): KeyBinding | undefined {
    let best: KeyBinding | undefined
    let bestDepth = Number.POSITIVE_INFINITY
    for (const binding of bindings) {
        const want = chord(binding)
        if (want === undefined || !matchesChord(want, press, apple) || !heard(binding, press, place)) continue
        const depth = binding.scope === undefined ? Number.POSITIVE_INFINITY : place.scopes.indexOf(binding.scope)
        if (best === undefined || depth < bestDepth) {
            best = binding
            bestDepth = depth
        }
    }
    return best
}

/**
 * What stands over the page while it is open: a dialog, an alert, a sheet, or a menu or a select's
 * list. Popups that stay in the page while closed are matched only while open, as a select's list
 * is kept once it has opened, marked `data-closed`; a toast is not one.
 */
const OPEN_LAYERS = [
    '[role="dialog"][data-open]:not([aria-modal="false"])',
    '[role="alertdialog"][data-open]:not([aria-modal="false"])',
    '[data-slot="dropdown-menu-content"]:not([data-closed])',
    '[data-slot="context-menu-content"]:not([data-closed])',
    '[data-slot="menubar-content"]:not([data-closed])',
    '[data-slot="select-content"]:not([data-closed])',
].join(', ')

/** Whether a dialog, a sheet or a menu is open in `doc`, wherever focus is. */
export function layerOpen(
    doc: Pick<Document, 'querySelector'> | undefined = typeof document === 'undefined' ? undefined : document,
): boolean {
    return doc !== undefined && doc.querySelector(OPEN_LAYERS) !== null
}

/**
 * Whether an element is the list of results of a `Search`, or is inside one. The command palette can
 * open over this layer and replace it. If your app decides with `mayOpenPalette` of `Shell`, call
 * this function with the layer that it gets. Do not read the markup of the list.
 */
export function overSearch(element: Pick<Element, 'closest'> | null | undefined): boolean {
    return typeof element?.closest === 'function' && element.closest('[data-slot="search-results"]') !== null
}

/** The dialogs, sheets and menus open in `doc`, in the order they were opened. */
export function openLayers(
    doc: Pick<Document, 'querySelectorAll'> | undefined = typeof document === 'undefined' ? undefined : document,
): Element[] {
    return doc === undefined ? [] : Array.from(doc.querySelectorAll(OPEN_LAYERS))
}

/**
 * The layer standing on top of the page: the dialog, sheet or menu opened last in `doc`, or else the
 * overlay from `useOverlay` on top; null where nothing stands over the page.
 */
export function topLayer(doc?: Pick<Document, 'querySelectorAll'>): Element | null {
    return openLayers(doc).at(-1) ?? topOverlay()
}

/** The registry of the keys that screens bind, with the one listener that handles them. */
export interface ShortcutRegistryHandle {
    /**
     * Sets the bindings of one screen, and keeps the place of that screen among the others. Those
     * with `fallback` (the shell's own) are last in the list, and the bindings of every screen come
     * before them.
     */
    set: (key: string, bindings: readonly KeyBinding[], options?: { fallback?: boolean }) => void
    /** Removes the bindings of one screen. */
    remove: (key: string) => void
    /**
     * Every binding in the registry, in the order in which the screens first set them, with the
     * fallback ones last. The array stays the same until a binding changes.
     */
    bindings: () => readonly KeyBinding[]
    /** Calls `listener` on every change to the bindings. Returns the function that stops it. */
    subscribe: (listener: () => void) => () => void
    /** Runs the binding for a key press, if there is one, and returns whether one ran. */
    handle: (event: KeyboardEvent) => boolean
    /** Handles the key presses on a window (or any target) until the returned function is called. */
    listen: (target: Pick<Window, 'addEventListener' | 'removeEventListener'>) => () => void
    /**
     * Tells the registry whether a surface of the app itself is open: the shell's palette, its
     * shortcuts dialog, or a full-screen view. While one is open, the bindings do nothing, as below a
     * dialog.
     */
    surface: (name: string, open: boolean) => void
    /**
     * Whether something covers the page: an open surface, an overlay from `useOverlay`, or a dialog,
     * a sheet or a menu in the document. With `besidesSearch`, the list of results of a search does
     * not count, because the palette replaces it.
     */
    covered: (besidesSearch?: boolean) => boolean
}

interface Entry {
    key: string
    bindings: readonly KeyBinding[]
    fallback: boolean
}

/**
 * Whether the command palette may open now. `may` (`Shell`'s `mayOpenPalette`) decides when given,
 * asked with the layer on top; else the palette opens where nothing stands over the page, and where
 * a search's results are all that does, since the palette takes the search's place.
 */
export function paletteMayOpen(registry: Pick<ShortcutRegistryHandle, 'covered'>, may?: (over: Element | null) => boolean): boolean {
    return may === undefined ? !registry.covered(true) : may(topLayer())
}

/** Keys held with another one, which neither start nor break a sequence on their own. */
const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'AltGraph'])

/** How long a sequence waits for its second key, in milliseconds. */
export const SEQUENCE_TIMEOUT = 1000

/** A sequence's first key, pressed and waiting for its second. */
interface Pending {
    /** The sequences the first key started. */
    sequences: readonly KeyBinding[]
    /** The single-key binding on the same key, run if no second key comes. */
    alone: KeyBinding | undefined
    event: KeyboardEvent
    timer: ReturnType<typeof setTimeout>
}

/**
 * A registry of key bindings. A later screen's binding yields before an earlier one's for the same
 * chord, since it is the screen just put in front; the fallback ones yield to all of them. A press
 * another handler has already taken (`defaultPrevented`) or an input method is composing is left
 * alone, and the binding that runs takes the press with `preventDefault`.
 *
 * A press that starts a sequence (a binding with `next`) is taken and waits `sequenceTimeout`
 * milliseconds for the second key. The second key runs the sequence; Escape drops the wait; any
 * other key, or the time running out, drops it too and runs the single-key binding on the first
 * key, if there is one, before the other key is heard as itself. So a key that starts no sequence
 * runs at once, and one that does runs only once it is clear no second key is coming.
 */
export function createShortcutRegistry({
    apple,
    sequenceTimeout = SEQUENCE_TIMEOUT,
}: { apple?: boolean; sequenceTimeout?: number } = {}): ShortcutRegistryHandle {
    let entries: Entry[] = []
    let listed: readonly KeyBinding[] = []
    let order: readonly KeyBinding[] = []
    const listeners = new Set<() => void>()
    const surfaces = new Set<string>()
    const covered = (besidesSearch = false) =>
        surfaces.size > 0 || overlaysOpen() || openLayers().some((layer) => !besidesSearch || !overSearch(layer))
    const changed = () => {
        const screens = entries.filter((entry) => !entry.fallback)
        const fallback = entries.filter((entry) => entry.fallback)
        listed = [...screens, ...fallback].flatMap((entry) => entry.bindings)
        order = [...screens.reverse(), ...fallback.reverse()].flatMap((entry) => entry.bindings)
        for (const listener of Array.from(listeners)) listener()
    }
    let pending: Pending | undefined
    const settle = (runAlone: boolean) => {
        const was = pending
        if (was === undefined) return
        pending = undefined
        clearTimeout(was.timer)
        if (runAlone) was.alone?.run(was.event)
    }
    const handle = (event: KeyboardEvent) => {
        if (event.defaultPrevented) return false
        const press = keyPress(event)
        if (press.composing === true || MODIFIERS.has(press.key)) return false
        const mac = apple ?? isApple()
        if (pending !== undefined) {
            if (press.repeat === true) return true
            if (keyName(press.key) === 'Escape') {
                settle(false)
                return false
            }
        }
        const place = pressPlace(event.target, press.key, covered())
        const sequence = pending && pickBinding(pending.sequences, press, place, mac, secondKey)
        settle(sequence === undefined)
        if (sequence !== undefined) {
            event.preventDefault()
            sequence.run(event)
            return true
        }
        const binding = pickBinding(order, press, place, mac, (one) => (one.next === undefined ? one : undefined))
        const sequences = order.filter((one) => one.next !== undefined && matchesChord(one, press, mac) && heard(one, press, place))
        if (sequences.length === 0 && binding === undefined) return false
        event.preventDefault()
        if (sequences.length > 0) pending = { sequences, alone: binding, event, timer: setTimeout(() => settle(true), sequenceTimeout) }
        else binding?.run(event)
        return true
    }
    const held = new Map<object, number>()
    return {
        set: (key, bindings, options = {}) => {
            const fallback = options.fallback === true
            const at = entries.findIndex((entry) => entry.key === key)
            if (at === -1) entries = [...entries, { key, bindings, fallback }]
            else if (entries[at].bindings === bindings && entries[at].fallback === fallback) return
            else entries = entries.map((entry, index) => (index === at ? { key, bindings, fallback } : entry))
            changed()
        },
        remove: (key) => {
            if (!entries.some((entry) => entry.key === key)) return
            entries = entries.filter((entry) => entry.key !== key)
            changed()
        },
        bindings: () => listed,
        subscribe: (listener) => {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
        handle,
        surface: (name, open) => {
            if (open) surfaces.add(name)
            else surfaces.delete(name)
        },
        covered,
        listen: (target) => {
            const count = held.get(target) ?? 0
            if (count === 0) target.addEventListener('keydown', handle)
            held.set(target, count + 1)
            return () => {
                const left = (held.get(target) ?? 1) - 1
                if (left > 0) held.set(target, left)
                else {
                    held.delete(target)
                    target.removeEventListener('keydown', handle)
                    settle(false)
                }
            }
        },
    }
}
