'use client'

import { useState } from 'react'

import { useWords } from '../../lib/words'
import { ChoiceList } from '../ChoiceList'
import { DialogShell } from '../DialogShell'
import { SERIES_SCOPE_DIALOG_PART } from './SeriesScopeDialog.shared'

export { SERIES_SCOPE_DIALOG_MESSAGES, SERIES_SCOPE_DIALOG_PART, SERIES_SCOPE_DIALOG_WORDS } from './SeriesScopeDialog.shared'

/** Which of a repeating event's times a change reaches: the one, it and those after it, or every one. */
export type SeriesScope = 'this' | 'following' | 'all'

/** What is being done to the event: its times or details changed, or it deleted. */
export type SeriesAction = 'change' | 'delete'

export interface SeriesScopeDialogWords {
    /** The dialog's title, naming the event. */
    title: (action: SeriesAction, event: string) => string
    question: string
    this: string
    following: string
    all: string
    change: string
    delete: string
}

const SCOPES: readonly SeriesScope[] = ['this', 'following', 'all']

export interface SeriesScopeDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    action: SeriesAction
    /** The event's title, named in the question. */
    event: string
    /** The scopes offered, in this order; all three by default. */
    scopes?: readonly SeriesScope[]
    /** The scope chosen when it opens: the first offered by default. */
    defaultScope?: SeriesScope
    /** Hears the scope chosen once the change or the delete is confirmed. */
    onSelect: (scope: SeriesScope) => void
    words?: Partial<SeriesScopeDialogWords>
}

/**
 * The question a change to a repeating event asks before it is made: does it reach this event, this
 * and the following ones, or all of them. A short dialog names the event, lists the `scopes`
 * offered with the first chosen, and confirms with Save, or with Delete in the critical tone for a
 * delete; Enter on a choice confirms a change, never a delete, which takes a press on Delete. Cancel
 * or Escape makes no change. The app makes the change with the scope it hears.
 */
export function SeriesScopeDialog({
    open,
    onOpenChange,
    action,
    event,
    scopes = SCOPES,
    defaultScope,
    onSelect,
    words: given,
}: SeriesScopeDialogProps) {
    const words = useWords(SERIES_SCOPE_DIALOG_PART, given)
    const [scope, setScope] = useState<SeriesScope>(defaultScope ?? scopes[0] ?? 'this')
    return (
        <DialogShell
            open={open}
            onOpenChange={onOpenChange}
            width="sm"
            phone="fit"
            title={words.title(action, event)}
            description={words.question}
            confirm={{
                label: action === 'delete' ? words.delete : words.change,
                destructive: action === 'delete',
                onConfirm: () => onSelect(scope),
            }}
        >
            {/* Enter on a choice confirms a change, as Save does; a delete waits for a press on Delete. */}
            <div
                onKeyDown={(press) => {
                    if (action !== 'change' || press.key !== 'Enter' || press.nativeEvent.isComposing) return
                    press.preventDefault()
                    onSelect(scope)
                }}
            >
                <ChoiceList<SeriesScope>
                    label={words.question}
                    value={scope}
                    onValueChange={setScope}
                    options={scopes.map((value) => ({ value, label: words[value] }))}
                />
            </div>
        </DialogShell>
    )
}
