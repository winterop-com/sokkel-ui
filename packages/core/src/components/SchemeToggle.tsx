import { Moon, Sun } from 'lucide-react'

import { useScheme } from '../hooks/use-scheme'
import type { ResolvedScheme, Scheme } from '../lib/appearance'
import { useWords, type WordsPart } from '../lib/words'
import { IconButton } from './IconButton'

/** The words a scheme toggle says. */
export interface SchemeToggleWords {
    toLight: string
    toDark: string
}

export const SCHEME_TOGGLE_WORDS: SchemeToggleWords = {
    toLight: 'Switch to light',
    toDark: 'Switch to dark',
}

/** Where a catalog holds a scheme toggle's words. */
export const SCHEME_TOGGLE_PART: WordsPart<SchemeToggleWords> = { id: 'schemeToggle', words: SCHEME_TOGGLE_WORDS }

export interface SchemeToggleProps {
    /** The scheme shown, when the app holds it; left out, the toggle follows `useScheme`. */
    scheme?: ResolvedScheme
    /** Hears the scheme a press chooses, the other one. */
    onSchemeChange?: (scheme: ResolvedScheme) => void
    /** The scheme `useScheme` starts from until one is chosen, when the toggle holds it (the same one given to `useAppearance`). */
    fallback?: Scheme
    words?: Partial<SchemeToggleWords>
}

function Face({
    scheme,
    onSchemeChange,
    words: given,
}: {
    scheme: ResolvedScheme
    onSchemeChange?: (scheme: ResolvedScheme) => void
    words?: Partial<SchemeToggleWords>
}) {
    const words = useWords(SCHEME_TOGGLE_PART, given)
    const dark = scheme === 'dark'
    return (
        <IconButton label={dark ? words.toLight : words.toDark} side="bottom" onClick={() => onSchemeChange?.(dark ? 'light' : 'dark')}>
            {dark ? <Moon aria-hidden /> : <Sun aria-hidden />}
        </IconButton>
    )
}

function Kept({ fallback, onSchemeChange, words }: Omit<SchemeToggleProps, 'scheme'>) {
    const { resolved, setScheme } = useScheme(fallback)
    return (
        <Face
            scheme={resolved}
            words={words}
            onSchemeChange={(next) => {
                setScheme(next)
                onSchemeChange?.(next)
            }}
        />
    )
}

/**
 * The light and dark switch for a top bar: the icon shows the scheme in use, and the name and
 * tooltip say what a press does. Left to itself it is wired to `useScheme`: it shows the scheme the
 * document wears, and a press chooses the other one and keeps it; until pressed the scheme follows
 * the system, or `fallback` when given. With `scheme` the app holds it, and `onSchemeChange` hears
 * the one a press chooses.
 */
export function SchemeToggle({ scheme, onSchemeChange, fallback, words }: SchemeToggleProps) {
    if (scheme !== undefined) return <Face scheme={scheme} onSchemeChange={onSchemeChange} words={words} />
    return <Kept fallback={fallback} onSchemeChange={onSchemeChange} words={words} />
}
