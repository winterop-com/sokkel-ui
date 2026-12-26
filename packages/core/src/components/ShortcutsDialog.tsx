'use client'

import { useMemo } from 'react'

import { useRegisteredShortcuts } from '../hooks/use-shortcuts'
import { shortcutGroups, type ShortcutGroup } from '../lib/shortcut-groups'
import { KeyCaps } from './KeyCaps'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { useWords } from '../lib/words'
import { SHORTCUTS_DIALOG_PART } from './ShortcutsDialog.shared'

export { SHORTCUTS_DIALOG_PART, SHORTCUTS_DIALOG_WORDS, applePlatform } from './ShortcutsDialog.shared'

export type { Shortcut, ShortcutGroup } from '../lib/shortcut-groups'

/** The words of the shortcuts dialog. */
export interface ShortcutsDialogWords {
    title: string
    /** The heading above the bound keys without a group. */
    general: string
    /** The word between the two keys of a sequence, as in G then D. */
    /** The word between the keys of a sequence. The default is "then". */
    sequence?: string
}

const NONE: readonly ShortcutGroup[] = []

export interface ShortcutsDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    /** Shortcuts that the app itself handles, in the list after the bound ones. */
    groups?: readonly ShortcutGroup[]
    words?: Partial<ShortcutsDialogWords>
}

/**
 * Every keyboard shortcut, in groups, with its keys shown as key caps. The dialog first lists the keys
 * with a label from `useShortcuts` (in the nearest `Shell`, or on the page), in the form for this device.
 * After them are the `groups` for keys that the app itself handles. Groups with the same title become one
 * group.
 *
 * The id and the keys together identify a shortcut. If an app's shortcut has the id of a bound one but
 * other keys, the dialog lists both. If the id and the keys are the same, it lists one, in the app's
 * words. A sequence shows as its first keys, the word `sequence` (then), and its second keys. With
 * `shortcuts`, `Shell` has this dialog, and `?` and the account menu open it.
 */
export function ShortcutsDialog({ open, onOpenChange, groups = NONE, words: given }: ShortcutsDialogProps) {
    const words = useWords(SHORTCUTS_DIALOG_PART, given)
    const registered = useRegisteredShortcuts()
    const shown = useMemo(() => shortcutGroups(registered, groups, words.general), [registered, groups, words.general])
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="md:max-w-md">
                <DialogHeader>
                    <DialogTitle>{words.title}</DialogTitle>
                </DialogHeader>
                <div className="flex max-h-[60svh] flex-col gap-4 overflow-y-auto">
                    {shown.map((group) => (
                        <section key={group.title} className="flex flex-col gap-1.5">
                            <h3 className="text-xs font-medium text-muted-foreground">{group.title}</h3>
                            <dl className="flex flex-col gap-1.5">
                                {group.shortcuts.map((shortcut) => (
                                    <div
                                        key={`${shortcut.id} ${shortcut.keys.join(' ')} ${(shortcut.next ?? []).join(' ')}`}
                                        className="flex items-center justify-between gap-4"
                                    >
                                        <dt className="text-sm">{shortcut.action}</dt>
                                        <dd className="flex shrink-0 items-center">
                                            <KeyCaps names={shortcut.keys} next={shortcut.next} words={{ sequence: words.sequence }} />
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    )
}
