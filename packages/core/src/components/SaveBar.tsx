'use client'

import { useWords } from '../lib/words'
import { FormBar } from './FormBar'
import { Button } from './ui/button'
import { SAVE_BAR_PART } from './SaveBar.shared'

export { SAVE_BAR_MESSAGES, SAVE_BAR_PART, SAVE_BAR_WORDS } from './SaveBar.shared'

export interface SaveBarWords {
    unsaved: (count: number) => string
    discard: string
    save: string
    saving: string
}

export interface SaveBarProps {
    /** The number of unsaved edits. */
    count: number
    onSave: () => void
    onDiscard: () => void
    busy?: boolean
    /** The side padding of the bar: the inset of a page, or that of a panel for a sheet or a side panel. */
    inset?: 'page' | 'panel'
    className?: string
    words?: Partial<SaveBarWords>
}

/**
 * The bar at the foot of a page while the page has unsaved edits. The number of edits is at the
 * left, and Discard and Save are at the right. It is a `FormBar`: make it the last child of the
 * page's scrolling content, and it stays at the bottom edge. Without changes it shows nothing, so
 * that the page keeps its full height.
 */
export function SaveBar({ count, onSave, onDiscard, busy = false, inset = 'page', className, words: given }: SaveBarProps) {
    const words = useWords(SAVE_BAR_PART, given)
    if (count === 0) return null
    return (
        <FormBar
            inset={inset}
            className={className}
            note={
                <>
                    <span className="size-2 shrink-0 rounded-full bg-warning" aria-hidden />
                    <span className="truncate text-foreground">{words.unsaved(count)}</span>
                </>
            }
        >
            <Button size="sm" variant="ghost" disabled={busy} onClick={onDiscard}>
                {words.discard}
            </Button>
            <Button size="sm" disabled={busy} onClick={onSave}>
                {busy ? words.saving : words.save}
            </Button>
        </FormBar>
    )
}
