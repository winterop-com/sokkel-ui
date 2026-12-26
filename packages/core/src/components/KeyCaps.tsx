'use client'

import { cn } from '../lib/cn'
import { bindingKeys, type KeyChord } from '../lib/keys'
import { useWords } from '../lib/words'
import { SHORTCUTS_DIALOG_PART } from './ShortcutsDialog.shared'
import { Kbd, KbdGroup } from './ui/kbd'

export interface KeyCapsWords {
    /** Between the two presses of a sequence, as G then D. */
    sequence?: string
}

export interface KeyCapsProps {
    /** The keys of one press by the names the app gives, one cap each: `['⌥', 'Space']`. */
    names?: readonly string[]
    /** With `names`, the names of a sequence's second press. */
    next?: readonly string[]
    /**
     * In place of `names`: a shortcut as `useShortcuts` binds it, named as this device's keyboard
     * writes its keys: `{ key: 'k', mod: true }`, or a sequence, `{ key: 'g', next: 'd' }`.
     */
    keys?: KeyChord & { next?: string | KeyChord }
    /** Classes for the row; its ink is what the word between two presses wears. */
    className?: string
    words?: Partial<KeyCapsWords>
}

/**
 * The keys to press, each as a small cap: the keys of one press side by side, and the two presses of
 * a sequence with the word `sequence` (then) between them. For a row of a list, a foot that says
 * what a key does, a tooltip or a help page. Give the keys' own `names`, or a shortcut's `keys`,
 * which are written ⌘ on a Mac and Ctrl elsewhere.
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
