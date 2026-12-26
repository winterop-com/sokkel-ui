/** Whether the command key of a platform is ⌘ and not Ctrl. */
export function applePlatform(userAgent: string): boolean {
    return /Mac|iPhone|iPad|iPod/.test(userAgent)
}

/** Whether this device is from Apple, where ⌘ replaces Ctrl. It is false where this is not known. */
export function isApple(): boolean {
    if (typeof navigator === 'undefined') return false
    const data = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
    return applePlatform(`${data?.platform ?? ''} ${navigator.platform ?? ''} ${navigator.userAgent ?? ''}`)
}

/**
 * A key and the modifiers that the user holds with it. `key` is the character that the key types, as
 * in `KeyboardEvent.key` (`k`, `?`, `/`, `ø`), or a named key (`Enter`, `Escape`, `ArrowLeft`,
 * `Space`). Thus a chord works on any keyboard layout. `mod` is the command key: ⌘ on a Mac, Ctrl on
 * other systems.
 */
export interface KeyChord {
    key: string
    mod?: boolean
    /**
     * With `mod`, Ctrl also works in place of ⌘ on a Mac. An example is Ctrl K for the palette, for a
     * user who knows other platforms. On other systems, `mod` is already Ctrl. The label is still ⌘.
     */
    alsoCtrl?: boolean
    shift?: boolean
    alt?: boolean
}

// One name for both, or a Mac's and another device's.
const NAMED: Readonly<Record<string, string | readonly [apple: string, other: string]>> = {
    ' ': 'Space',
    Escape: 'Esc',
    Enter: ['↩', 'Enter'],
    Backspace: ['⌫', 'Backspace'],
    Delete: ['⌦', 'Del'],
    Tab: ['⇥', 'Tab'],
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    PageUp: 'PgUp',
    PageDown: 'PgDn',
}

/** The name of a key as in `KeyboardEvent.key`, from the other names that a binding can use. */
export function keyName(key: string): string {
    if (key === 'Space' || key === 'Spacebar') return ' '
    if (key === 'Esc') return 'Escape'
    return key
}

/**
 * The keys of a chord as this device writes them. There is one label for each key, in the order in
 * which the user holds them: `['⌥', '⇧', '⌘', 'K']` on a Mac, `['Ctrl', 'Alt', 'Shift', 'K']` on
 * other systems. A letter is a capital, a character such as `?` is itself, and a named key has its
 * short name or arrow.
 */
export function keyLabels(chord: KeyChord, apple: boolean = isApple()): string[] {
    const key = keyName(chord.key)
    const named = NAMED[key]
    const last =
        named === undefined ? (key.length === 1 ? key.toUpperCase() : key) : typeof named === 'string' ? named : named[apple ? 0 : 1]
    const held = apple
        ? [chord.alt && '⌥', chord.shift && '⇧', chord.mod && '⌘']
        : [chord.mod && 'Ctrl', chord.alt && 'Alt', chord.shift && 'Shift']
    return [...held.filter((label): label is string => typeof label === 'string'), last]
}

/**
 * The labels for the keys of a binding: those of its first press, and those of its second press when
 * it is a sequence.
 */
export interface KeyLabels {
    keys: string[]
    /** The keys of the second press in a sequence, after the user releases `keys`. */
    next?: string[]
}

/**
 * The keys of a binding as this device writes them. The second press of a sequence (`next`, as in
 * `KeyBinding`) is separate, as in the shortcuts dialog and in a row of the palette. To show the keys
 * of a `PaletteCommand` that a binding runs, use `{ ...bindingKeys(binding) }` on it.
 */
export function bindingKeys(binding: KeyChord & { next?: string | KeyChord }, apple: boolean = isApple()): KeyLabels {
    const labels: KeyLabels = { keys: keyLabels(binding, apple) }
    if (binding.next !== undefined) labels.next = keyLabels(typeof binding.next === 'string' ? { key: binding.next } : binding.next, apple)
    return labels
}

/**
 * The text for a shortcut with the command key on this device: `⌘K` on a Mac, `Ctrl K` on other
 * systems. It matches the keys of `usePaletteShortcut`.
 */
export function shortcutLabel(key: string, apple: boolean = isApple()): string {
    return keyLabels({ key, mod: true }, apple).join(apple ? '' : ' ')
}

/** The input types a person types text into; a checkbox, a button or a range takes no letters. */
const TEXT_INPUTS = new Set([
    '',
    'text',
    'search',
    'email',
    'password',
    'url',
    'tel',
    'number',
    'date',
    'datetime-local',
    'month',
    'time',
    'week',
])

/** The parts of an element that the key functions read, so that they also work outside a page. */
export interface KeyTarget {
    tagName?: string
    isContentEditable?: boolean
    getAttribute?: (name: string) => string | null
    parentElement?: KeyTarget | null
}

/** Whether a user can type or choose a value in an element: a text input, a text area, a select or an editable region. */
export function textEntry(element: KeyTarget): boolean {
    const tag = (element.tagName ?? '').toUpperCase()
    if (tag === 'TEXTAREA' || tag === 'SELECT') return true
    if (tag === 'INPUT') return TEXT_INPUTS.has((element.getAttribute?.('type') ?? '').toLowerCase())
    if (element.isContentEditable === true) return true
    const editable = element.getAttribute?.('contenteditable')
    if (editable !== null && editable !== undefined && editable !== 'false') return true
    const role = element.getAttribute?.('role')
    return role === 'textbox' || role === 'searchbox' || role === 'combobox'
}

/** Whether a key press goes into a field where the user types. A shortcut with a single key must not run there. */
export function typing(target: EventTarget | null): boolean {
    const element = target as KeyTarget | null
    return element !== null && typeof element === 'object' && textEntry(element)
}

/**
 * The parts of a key event that `composing` reads: the fields of a DOM event, or those of a React
 * event with its `nativeEvent`.
 */
export interface ComposingPress {
    isComposing?: boolean
    keyCode?: number
    nativeEvent?: { isComposing?: boolean; keyCode?: number }
}

/**
 * Whether the user types on a touch screen (a coarse pointer and no hover). There, Enter in a
 * composer breaks the line, and only the send button sends. On the server it is false.
 */
export function touchTyping(): boolean {
    try {
        return globalThis.matchMedia?.('(pointer: coarse) and (hover: none)').matches === true
    } catch {
        return false
    }
}

/**
 * Whether a key press belongs to an input method that still composes a character. Enter then picks
 * the character, and does not send or save. In Safari, the Enter that completes a composition comes
 * after `compositionend`, with `isComposing` false but `keyCode` 229. Thus the function reads both.
 */
export function composing(event: ComposingPress): boolean {
    const native = event.nativeEvent
    return event.isComposing === true || event.keyCode === 229 || native?.isComposing === true || native?.keyCode === 229
}
