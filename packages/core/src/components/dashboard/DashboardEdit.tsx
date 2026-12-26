'use client'

import { Check, Pencil, RotateCcw } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Button } from '../ui/button'
import type { DashboardLayoutItem } from './DashboardArrange'
import { useWords } from '../../lib/words'
import { DASHBOARD_EDIT_PART } from './DashboardEdit.shared'

export { DASHBOARD_EDIT_PART, DASHBOARD_EDIT_WORDS } from './DashboardEdit.shared'

/** The words of a dashboard's edit buttons, each with an English default. */
export interface DashboardEditWords {
    edit: string
    done: string
    cancel: string
    reset: string
    /** Why Reset is disabled while the layout is already the default. */
    isDefault: string
}

export interface DashboardEditOptions<T extends DashboardLayoutItem> {
    /** The saved layout. */
    layout: readonly T[]
    /** The layout that Reset restores. Without it there is no Reset. */
    defaultLayout?: readonly T[]
    /**
     * Saves the edited layout when the user presses Done. With a promise, the edited layout stays
     * on the screen until the promise settles.
     */
    onSave: (layout: T[]) => void | Promise<unknown>
    /** Whether two items have the same place and width. The default compares `id` and `span`. */
    same?: (left: T, right: T) => boolean
}

/** The edit mode of a dashboard: the layout to draw, and the actions of its buttons. */
export interface DashboardEdit<T extends DashboardLayoutItem> {
    editing: boolean
    /** The layout to draw: the draft during an edit, or else the saved one. */
    layout: T[]
    /** Applies a change to the layout, such as `onLayoutChange` from `DashboardArrange`. */
    change: (layout: T[]) => void
    edit: () => void
    /** Saves the draft, when there are changes, and leaves the edit mode. */
    done: () => void
    /** Discards the draft and leaves the edit mode. */
    cancel: () => void
    /** Puts the default layout in the draft, which Done then saves. It is undefined without a default. */
    reset: (() => void) | undefined
    /** Whether the draft is different from the saved layout. */
    changed: boolean
    /** Whether the layout on the screen is the default. */
    isDefault: boolean
}

const sameItem = (left: DashboardLayoutItem, right: DashboardLayoutItem) => left.id === right.id && left.span === right.span

/**
 * The edit mode for an arranged dashboard. During an edit, every move, new width, removal and
 * addition goes into a draft. Done saves the draft through `onSave`, Cancel discards it, and Reset
 * puts the default in it. Give its `layout` and `change` to `DashboardArrange`, and use
 * `DashboardEditActions` for the buttons.
 */
export function useDashboardEdit<T extends DashboardLayoutItem>({
    layout,
    defaultLayout,
    onSave,
    same = sameItem,
}: DashboardEditOptions<T>): DashboardEdit<T> {
    const [draft, setDraft] = useState<T[] | null>(null)
    // The layout last saved, drawn until the save settles, so Done never jumps back.
    const [held, setHeld] = useState<T[] | null>(null)
    const equal = (left: readonly T[], right: readonly T[]) =>
        left.length === right.length &&
        left.every((item, index) => {
            const other = right[index]
            return other !== undefined && same(item, other)
        })
    const kept = held ?? [...layout]
    const shown = draft ?? kept
    const done = () => {
        if (draft !== null && !equal(draft, kept)) {
            const saved = draft
            const result = onSave(saved)
            if (result instanceof Promise) {
                setHeld(saved)
                const clear = () => setHeld((now) => (now === saved ? null : now))
                result.then(clear, clear)
            }
        }
        setDraft(null)
    }
    return {
        editing: draft !== null,
        layout: shown,
        change: (next) => setDraft(next),
        edit: () => setDraft(kept),
        done,
        cancel: () => setDraft(null),
        reset: defaultLayout === undefined ? undefined : () => setDraft([...defaultLayout]),
        changed: draft !== null && !equal(draft, kept),
        isDefault: defaultLayout !== undefined && equal(shown, defaultLayout),
    }
}

export interface DashboardEditActionsProps<T extends DashboardLayoutItem> {
    /** The edit mode, from `useDashboardEdit`. */
    edit: DashboardEdit<T>
    size?: 'sm' | 'md'
    /** Content before Edit when there is no edit, such as the page's other actions. */
    children?: ReactNode
    /** The primary action of the page. It is after Edit when there is no edit, so it stays last. */
    primary?: ReactNode
    words?: Partial<DashboardEditWords>
}

/**
 * The edit buttons of a dashboard, for the header of its page. The button is Edit, and during an
 * edit the buttons are Reset, Cancel and Done. Reset is disabled while the layout is the default.
 * `children` and `primary` are the page's other actions, before and after Edit. They do not show
 * during an edit.
 */
export function DashboardEditActions<T extends DashboardLayoutItem>({
    edit,
    size = 'sm',
    children,
    primary,
    words: given,
}: DashboardEditActionsProps<T>) {
    const words = useWords(DASHBOARD_EDIT_PART, given)
    if (!edit.editing)
        return (
            <>
                {children}
                <Button variant="outline" size={size} onClick={edit.edit}>
                    <Pencil aria-hidden />
                    {words.edit}
                </Button>
                {primary}
            </>
        )
    return (
        <>
            {edit.reset !== undefined && (
                <Button variant="ghost" size={size} onClick={edit.reset} reason={edit.isDefault ? words.isDefault : undefined}>
                    <RotateCcw aria-hidden />
                    {words.reset}
                </Button>
            )}
            <Button variant="outline" size={size} onClick={edit.cancel}>
                {words.cancel}
            </Button>
            <Button size={size} onClick={edit.done}>
                <Check aria-hidden />
                {words.done}
            </Button>
        </>
    )
}
