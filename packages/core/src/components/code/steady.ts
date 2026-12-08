'use client'
import { useState } from 'react'

export { editedHere, fromValue, sameLanguage, sameMarks, sameWords } from './steady.shared'

/** The value as given, or the one kept from before while `same` says nothing changed. */
export function useSteady<T>(value: T, same: (kept: T, given: T) => boolean): T {
    const [kept, setKept] = useState(value)
    if (kept === value || same(kept, value)) return kept
    setKept(value)
    return value
}
