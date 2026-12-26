'use client'

import { Bookmark, ChevronDown, Pencil, Plus, Save, Trash2 } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { returnFocusOnKeyboard } from '../lib/focus'
import { viewChanges, type ListViewState, type ViewChange } from '../lib/list-views'
import { ConfirmDialog } from './DialogShell'
import { TextField } from './TextField'
import { Button } from './ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Popover, PopoverContent } from './ui/popover'
import { SAVED_VIEWS_PART } from './SavedViews.shared'

export { SAVED_VIEWS_MESSAGES, SAVED_VIEWS_PART, SAVED_VIEWS_WORDS } from './SavedViews.shared'

export type { ListViewState, ViewChange }

/** The setup of a listing with a name: its filters, sort and columns. */
export interface SavedView {
    id: string
    name: string
    state: ListViewState
    /** A view of the app, such as All. The user can select it and save it as a new view, but cannot change, rename or delete it. */
    locked?: boolean
}

export interface SavedViewsWords {
    /** The heading above the views in the menu. */
    views: string
    /** The text of the trigger while the listing uses no view. */
    none: string
    /** The text beside the name of the selected view while the listing is different from it. */
    changed: string
    /** Saves the current setup of the listing in the selected view. */
    save: string
    /** Saves the current setup of the listing as a new view, and asks for its name. */
    saveNew: string
    rename: string
    delete: string
    /** Returns the listing to the setup of the selected view. */
    reset: string
    /** The name field. */
    name: string
    /** The submit button of the name form, for a new view and for a rename. */
    create: string
    renameDone: string
    cancel: string
    /** Why a name is refused. */
    nameTaken: string
    deleteQuestion: (name: string) => string
    deleteDetail: string
}

export interface SavedViewsProps {
    views: readonly SavedView[]
    /** The id of the selected view. Null while the listing uses no view. */
    value: string | null
    /**
     * Called when the user selects a view in the menu, or presses Reset for the selected view. The
     * app sets the listing to the state of the view.
     */
    onValueChange: (view: SavedView) => void
    /** The current setup of the listing. The menu compares it with the selected view. */
    current: ListViewState
    /** The column ids of the table, so that the menu compares a column order as the table shows it. */
    columns?: readonly string[]
    /** Saves the current setup of the listing in the selected view. The app keeps `view`, which has the new state. */
    onSave?: (view: SavedView) => void
    /** Saves the current setup of the listing as a new view with `name`. The app adds the view and selects it. */
    onSaveNew?: (name: string, state: ListViewState) => void
    onRename?: (view: SavedView, name: string) => void
    onDelete?: (view: SavedView) => void
    /** Opens the menu of views at the start. */
    defaultOpen?: boolean
    words?: Partial<SavedViewsWords>
    className?: string
}

/**
 * The saved views of a listing. The menu shows the name of the selected view and lists the other
 * views. It can also save the current setup as a new view, and rename or delete the selected view.
 *
 * While the listing is different from the selected view, the trigger shows this, and Reset and Save
 * are beside it. `viewChanges` compares the filters, the sort and the columns. Reset returns to the
 * setup of the view. Save keeps the current setup in the view. If the view belongs to the app, Save
 * asks for the name of a new view.
 *
 * The app keeps the views. The menu takes `views`, reports changes through its callbacks, and
 * stores nothing itself. It asks for a name in a popover under the trigger, and asks the user to
 * confirm before it deletes a view.
 */
export function SavedViews({
    views,
    value,
    onValueChange,
    current,
    columns,
    onSave,
    onSaveNew,
    onRename,
    onDelete,
    defaultOpen = false,
    words: given,
    className,
}: SavedViewsProps) {
    const words = useWords(SAVED_VIEWS_PART, given)
    const nameId = useId()
    const trigger = useRef<HTMLButtonElement>(null)
    const asking = useRef(false)
    const [naming, setNaming] = useState<'new' | 'rename' | null>(null)
    const [name, setName] = useState('')
    const [deleting, setDeleting] = useState(false)
    const chosen = views.find((view) => view.id === value)
    const changed = chosen !== undefined && viewChanges(chosen.state, current, columns).length > 0
    const own = chosen !== undefined && chosen.locked !== true
    const canSave = own && onSave !== undefined
    const canRename = own && onRename !== undefined
    const canDelete = own && onDelete !== undefined

    const ask = (kind: 'new' | 'rename') => {
        asking.current = true
        setName(kind === 'rename' ? (chosen?.name ?? '') : '')
        setNaming(kind)
    }
    const save = () => {
        if (chosen !== undefined) onSave?.({ ...chosen, state: current })
    }
    const trimmed = name.trim()
    const taken = views.some(
        (view) =>
            view.name.trim().toLocaleLowerCase('en-US') === trimmed.toLocaleLowerCase('en-US') &&
            view !== (naming === 'rename' ? chosen : undefined),
    )
    const submit = (event: FormEvent) => {
        event.preventDefault()
        if (trimmed === '' || taken) return
        if (naming === 'new') onSaveNew?.(trimmed, current)
        else if (naming === 'rename' && chosen !== undefined) onRename?.(chosen, trimmed)
        setNaming(null)
    }

    return (
        <div data-slot="saved-views" className={cn('flex min-w-0 flex-wrap items-center gap-2', className)}>
            <DropdownMenu
                defaultOpen={defaultOpen}
                onOpenChange={(open) => {
                    if (open) asking.current = false
                }}
            >
                <DropdownMenuTrigger ref={trigger} render={<Button variant="outline" className="max-w-full min-w-0 justify-start" />}>
                    <Bookmark aria-hidden className="text-muted-foreground" />
                    <span className="min-w-0 truncate">{chosen?.name ?? words.none}</span>
                    {changed && <span className="shrink-0 font-normal text-muted-foreground">{words.changed}</span>}
                    <ChevronDown aria-hidden className="text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-64" finalFocus={(type) => !asking.current && returnFocusOnKeyboard(type)}>
                    {views.length > 0 && (
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>{words.views}</DropdownMenuLabel>
                            <DropdownMenuRadioGroup
                                value={value ?? ''}
                                onValueChange={(id: string) => {
                                    const view = views.find((one) => one.id === id)
                                    if (view !== undefined) onValueChange(view)
                                }}
                            >
                                {views.map((view) => (
                                    <DropdownMenuRadioItem key={view.id} value={view.id} label={view.name} closeOnClick>
                                        <span className="min-w-0 truncate">{view.name}</span>
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                        </DropdownMenuGroup>
                    )}
                    {(canSave || onSaveNew !== undefined || canRename || canDelete) && views.length > 0 && <DropdownMenuSeparator />}
                    {canSave && (
                        <DropdownMenuItem disabled={!changed} onClick={save}>
                            <Save aria-hidden />
                            {words.save}
                        </DropdownMenuItem>
                    )}
                    {onSaveNew !== undefined && (
                        <DropdownMenuItem onClick={() => ask('new')}>
                            <Plus aria-hidden />
                            {words.saveNew}
                        </DropdownMenuItem>
                    )}
                    {canRename && (
                        <DropdownMenuItem onClick={() => ask('rename')}>
                            <Pencil aria-hidden />
                            {words.rename}
                        </DropdownMenuItem>
                    )}
                    {canDelete && (
                        <DropdownMenuItem
                            variant="destructive"
                            onClick={() => {
                                asking.current = true
                                setDeleting(true)
                            }}
                        >
                            <Trash2 aria-hidden />
                            {words.delete}
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
            {changed && (
                <>
                    <Button variant="ghost" className="text-muted-foreground" onClick={() => onValueChange(chosen)}>
                        {words.reset}
                    </Button>
                    {(canSave || (chosen.locked === true && onSaveNew !== undefined)) && (
                        <Button variant="secondary" onClick={() => (canSave ? save() : ask('new'))}>
                            {canSave ? words.save : words.saveNew}
                        </Button>
                    )}
                </>
            )}
            <Popover open={naming !== null} onOpenChange={(open) => !open && setNaming(null)}>
                <PopoverContent anchor={trigger} align="start" className="w-72 max-w-(--available-width)">
                    <form onSubmit={submit} className="flex flex-col gap-3">
                        <TextField
                            id={nameId}
                            label={words.name}
                            value={name}
                            onValueChange={setName}
                            autoFocus
                            autoComplete="off"
                            error={trimmed !== '' && taken ? words.nameTaken : null}
                        />
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="ghost" onClick={() => setNaming(null)}>
                                {words.cancel}
                            </Button>
                            <Button type="submit" disabled={trimmed === '' || taken}>
                                {naming === 'rename' ? words.renameDone : words.create}
                            </Button>
                        </div>
                    </form>
                </PopoverContent>
            </Popover>
            {chosen !== undefined && (
                <ConfirmDialog
                    open={deleting}
                    onOpenChange={setDeleting}
                    question={words.deleteQuestion(chosen.name)}
                    detail={words.deleteDetail}
                    confirm={{
                        label: words.delete,
                        destructive: true,
                        onConfirm: () => {
                            setDeleting(false)
                            onDelete?.(chosen)
                        },
                    }}
                    words={{ cancel: words.cancel }}
                />
            )}
        </div>
    )
}
