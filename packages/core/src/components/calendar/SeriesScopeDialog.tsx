'use client'

import { useState } from 'react'

import { useWords } from '../../lib/words'
import { ChoiceList } from '../ChoiceList'
import { DialogShell } from '../DialogShell'
import { SERIES_SCOPE_DIALOG_PART } from './SeriesScopeDialog.shared'

export { SERIES_SCOPE_DIALOG_MESSAGES, SERIES_SCOPE_DIALOG_PART, SERIES_SCOPE_DIALOG_WORDS } from './SeriesScopeDialog.shared'

/** The times of a repeating event that a change applies to: the one, that one and those after it, or all of them. */
export type SeriesScope = 'this' | 'following' | 'all'

/** What the user does to the event: a change of its times or details, or a delete. */
export type SeriesAction = 'change' | 'delete'

export interface SeriesScopeDialogWords {
    /** The title of the dialog, with the name of the event. */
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
    /** The title of the event, for the question. */
    event: string
    /** The scopes that the user can choose, in this order. The default is all three. */
    scopes?: readonly SeriesScope[]
    /** The scope that is chosen when the dialog opens. The default is the first one in the list. */
    defaultScope?: SeriesScope
    /** Called with the chosen scope after the user confirms the change or the delete. */
    onSelect: (scope: SeriesScope) => void
    words?: Partial<SeriesScopeDialogWords>
}

/**
 * The question before a change to a repeating event: which of its times does the change apply to?
 * The choices are this event, this and the following ones, or all of them. A short dialog names the
 * event and lists the `scopes`, with the first one chosen. The user confirms with Save, or for a
 * delete with Delete in the critical tone.
 *
 * Enter on a choice confirms a change, but never a delete. A delete needs a press on Delete. Cancel
 * or Escape makes no change. The app makes the change with the scope that it gets.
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
