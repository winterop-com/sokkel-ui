'use client'

import { createContext } from 'react'

/** What an editor hands the typed field it draws, so the editor holds the text of the field and not only its value. */
export interface EditorDraftLink {
    /** The text the field starts on in place of its value: text that is not a value, such as the key that opened the editor. */
    text?: string
    /** Hears each text typed, picked or written again, with the value it reads as, or null for none. */
    onChange: (text: string, value: string | number | null) => void
}

/** Where an editor hands the typed field it draws its draft; null outside an editor. */
export const EditorDraft = createContext<EditorDraftLink | null>(null)
