'use client'

import { Moon, Sun } from 'lucide-react'

import { useScheme } from '../hooks/use-scheme'
import type { ResolvedScheme, Scheme } from '../lib/appearance'
import { useWords } from '../lib/words'
import { IconButton } from './IconButton'
import { SCHEME_TOGGLE_PART } from './SchemeToggle.shared'

export { SCHEME_TOGGLE_PART, SCHEME_TOGGLE_WORDS } from './SchemeToggle.shared'

/** The words of a scheme toggle. */
export interface SchemeToggleWords {
    toLight: string
    toDark: string
}

export interface SchemeToggleProps {
    /** The shown scheme, when the app controls it. Without it, the toggle follows `useScheme`. */
    scheme?: ResolvedScheme
    /** Called with the scheme that a press selects, which is the other one. */
    onSchemeChange?: (scheme: ResolvedScheme) => void
    /**
     * The scheme that `useScheme` starts from until the user selects one, when the toggle keeps the
     * scheme. Give the same one as to `useAppearance`.
     */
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
 * The light and dark switch for a top bar. The icon shows the current scheme, and the name and
 * tooltip tell what a press does. By default it uses `useScheme`: it shows the scheme of the
 * document, and a press selects the other one and keeps it. Until the first press, the scheme
 * follows the system, or `fallback` if there is one. With `scheme`, the app controls it, and
 * `onSchemeChange` gets the scheme that a press selects.
 */
export function SchemeToggle({ scheme, onSchemeChange, fallback, words }: SchemeToggleProps) {
    if (scheme !== undefined) return <Face scheme={scheme} onSchemeChange={onSchemeChange} words={words} />
    return <Kept fallback={fallback} onSchemeChange={onSchemeChange} words={words} />
}
