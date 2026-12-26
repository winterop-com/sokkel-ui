'use client'

import { cn } from '../lib/cn'
import { bindingKeys, type KeyChord } from '../lib/keys'
import { useWords } from '../lib/words'
import { SHORTCUTS_DIALOG_PART } from './ShortcutsDialog.shared'
import { Kbd, KbdGroup } from './ui/kbd'

export interface KeyCapsWords {
    /** The word between the two presses of a sequence, as in G then D. */
    sequence?: string
}

export interface KeyCapsProps {
    /** The keys of one press, by the names that the app gives, with one cap for each: `['⌥', 'Space']`. */
    names?: readonly string[]
    /** With `names`, the names of a sequence's second press. */
    next?: readonly string[]
    /**
     * Use it in place of `names`. It is a shortcut as `useShortcuts` binds it, with the key names
     * of the keyboard of this device: `{ key: 'k', mod: true }`, or a sequence,
     * `{ key: 'g', next: 'd' }`.
     */
    keys?: KeyChord & { next?: string | KeyChord }
    /** Classes for the row. The word between two presses has the row's ink. */
    className?: string
    words?: Partial<KeyCapsWords>
}

/**
 * The keys to press, each as a small cap. The keys of one press are side by side. The word
 * `sequence` ("then") is between the two presses of a sequence. Use it in a row of a list, a foot
 * that explains a key, a tooltip or a help page. Give the keys' own `names`, or a shortcut's
 * `keys`, which show ⌘ on a Mac and Ctrl on other systems.
 */
export function KeyCaps({ names, next, keys, className, words }: KeyCapsProps) {
    const say = useWords(SHORTCUTS_DIALOG_PART, words)
    const labels = keys === undefined ? { keys: names ?? [], next } : bindingKeys(keys)
    if (labels.keys.length === 0) return null
    return (
        <span
            data-slot="key-caps"
            className={cn('inline-flex shrink-0 items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground', className)}
        >
            <Press names={labels.keys} />
            {labels.next !== undefined && (
                <>
                    <span>{say.sequence}</span>
                    <Press names={labels.next} />
                </>
            )}
        </span>
    )
}

/** The keys of one press, held together. */
function Press({ names }: { names: readonly string[] }) {
    return (
        <KbdGroup>
            {names.map((name, index) => (
                <Kbd key={`${String(index)}-${name}`}>{name}</Kbd>
            ))}
        </KbdGroup>
    )
}
