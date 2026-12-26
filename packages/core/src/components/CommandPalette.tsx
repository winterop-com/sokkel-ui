'use client'

import { ArrowRight, ChevronRight, SearchIcon, type LucideIcon } from 'lucide-react'
import { type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { useBusyRelease } from '../hooks/use-busy-release'
import { letsGo } from '../hooks/use-busy-release.shared'
import { useSearch } from '../hooks/use-search'
import { useShortcuts } from '../hooks/use-shortcuts'
import { activeRow, filterCommands, mergeCommands, runCommand, termScore } from '../lib/commands'
import { BUSY_RELEASE } from '../lib/durations'
import { composing, keyLabels } from '../lib/keys'
import { cn } from '../lib/utils'
import { searchWait, type SearchGroup, type SearchResult, type SearchSource } from '../lib/search'
import { useWords } from '../lib/words'
import { KeyCaps } from './KeyCaps'
import { ProblemLine } from './ProseText'
import { SearchResultBody, type SearchDetailTone } from './Search'
import { Button } from './ui/button'
import { CommandInput as SearchInput } from './ui/cmdk'
import { commandScore } from './ui/cmdk.shared'
import { Spinner } from './ui/spinner'

export { usePaletteShortcut } from '../hooks/use-palette-shortcut'
import {
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
} from './ui/command'
import { COMMAND_PALETTE_PART, PALETTE_SEARCH_PART } from './CommandPalette.shared'

export {
    COMMAND_PALETTE_PART,
    COMMAND_PALETTE_WORDS,
    PALETTE_SEARCH_MESSAGES,
    PALETTE_SEARCH_PART,
    PALETTE_SEARCH_WORDS,
} from './CommandPalette.shared'

/** One thing that the palette can do: go to a place, run an action or open a record. */
export interface PaletteCommand {
    id: string
    label: string
    icon?: LucideIcon
    /** A quiet fact after the label, in words: what the place contains, or where it leads. */
    hint?: string
    /** A code after the label, in the code face, such as the id of a record or a job. */
    code?: string
    /**
     * A quiet summary at the end of the row, in the code face. Examples are a count, a size or the time of
     * the last run. It is for a fact that does not need a second line. It aligns to the right where the row
     * has space. On a phone it goes below the label. A row of two lines shows it at its end, in the place of
     * the hint.
     */
    meta?: string
    /**
     * Puts `meta` in a status ink in place of the quiet one. For example, use critical for a summary that
     * says that something is missing.
     */
    metaTone?: PaletteTone
    /** Puts the label in the code face, for a command whose name is a code and not words. */
    mono?: boolean
    /**
     * The keys that run the command outside the palette, at the end of the row, as `keyLabels` writes them.
     * `bindingKeys` from `lib/keys` gives them from the binding that runs the command, together with `next`.
     */
    keys?: readonly string[]
    /** The keys of the second press in a sequence. They show after `keys`, with the word `sequence` between them: G then D. */
    next?: readonly string[]
    /** More words that find the command, in addition to its label. They never show. */
    keywords?: readonly string[]
    /**
     * A second line below the label, such as who made it, where it is or its state. The search also finds the
     * words of a text. For a node, such as a line with a status dot, only `keywords` find the command.
     */
    detail?: ReactNode
    /**
     * Puts the second line, or the hint of a row with one line, in a status ink, such as critical for a
     * failed run. Thus the palette can be a chooser whose rows show their state.
     */
    tone?: PaletteTone
    /**
     * A picture at the start of the row in the place of the icon. It is the address of an image, or a node
     * that fills the box, such as a drawn cover. With it or a `detail`, the row is two lines tall.
     */
    artwork?: ReactNode
    /** Makes the artwork round, as for a person's picture. */
    round?: boolean
    /**
     * Shows the command dim and never runs it, so that the app can keep it in the list. Words give the
     * reason, in the place of the hint.
     */
    disabled?: boolean | string
    /**
     * The word in the foot for the action of this row (Open, Switch, Run), beside Enter while the row is
     * active. The default is the `verb` of its group, and then the word `open` of the palette.
     */
    verb?: string
    /**
     * The type of the row, at its end (Page, Form, Receipt), so that the user can tell the items of a mixed
     * group apart. The row leaves it out where the `kind` of its group is the same.
     */
    kind?: string
    /**
     * Runs the command. If it returns a promise, the palette stays open and the row is busy until the promise
     * settles. When the promise is fulfilled, the palette closes. When it is rejected, the palette stays open
     * and shows the reason in a line above its foot. Thus the user sees a refused choice at the place where
     * they made it.
     *
     * The palette gives the command a signal (`PaletteRun`). It aborts the signal when it stops waiting
     * before the promise settles. An app that runs the command itself can leave the signal out.
     */
    onSelect: (run?: PaletteRun) => void | Promise<unknown>
    /**
     * A second action beside the one for Enter, which Tab runs while the row is active, such as a next step
     * with the result. The palette stays open, and its foot shows the verb beside Tab. On a row without it,
     * Tab moves the focus.
     */
    tab?: PaletteTab
}

/** The action of Tab on the active row of a palette. */
export interface PaletteTab {
    verb: string
    run: () => void
}

/** One step in the trail of a palette: what the user chose before this list. */
export interface PaletteStep {
    label: string
    icon?: LucideIcon
}

/** What a palette command gets when it runs. */
export interface PaletteRun {
    /**
     * Aborted when the palette stops waiting before the promise of the command settles. This occurs on Stop
     * waiting, on Escape after `busyRelease`, or when the palette closes or unmounts. The palette itself
     * stops no work, so a command that can stop must listen to this signal. The palette is closed by then, so
     * the app must show how the work ended (a toast).
     */
    signal: AbortSignal
}

/** The status inks for the second line or the hint of a command. */
export type PaletteTone = SearchDetailTone

const TONE_INK: Record<PaletteTone, string> = {
    critical: 'text-critical-ink',
    warning: 'text-warning-ink',
    good: 'text-good-ink',
    info: 'text-info-ink',
}

/** Commands below a heading: Go to, Create, Recent. */
export interface PaletteGroup {
    title: string
    commands: readonly PaletteCommand[]
    /**
     * The position of the group among the others, with the lowest first. The default is 0. Groups of equal
     * rank keep their order. In a `Shell`, the groups of a screen (`useCommands`) then come before those of
     * the app. Groups with the same title show as one.
     */
    rank?: number
    /** The word in the foot for every row of the group that has no `verb` of its own. */
    verb?: string
    /** The type of every row in the group. A row with the same `kind` does not show it again. */
    kind?: string
}

/**
 * The app's own search in the palette. The results for the query show below the commands, in groups by kind,
 * as `Search` shows them. Thus one box finds the commands and the content of the app.
 */
export interface PaletteSearch {
    search: SearchSource
    /** Opens a result that the person chose. The palette closes first. */
    onOpen: (result: SearchResult, group: SearchGroup) => void
    /** Goes to the full results page for the query. With it, the list ends in a row that goes there. The palette closes first. */
    onSeeAll?: (query: string) => void
    /** The minimum number of characters before the search runs. */
    minQuery?: number
    /** The pause in typing before the search runs again, in milliseconds. */
    debounce?: number
    words?: Partial<PaletteSearchWords>
}

/** The words of the search in the palette. */
export interface PaletteSearchWords {
    searching: string
    /** The text when the search failed, from the message that the app's search threw or rejected with. */
    failed: (reason: string) => string
    /** The row that runs a failed search again. */
    retry: string
    /** The row that goes to the full results page for the query. */
    seeAll: (query: string) => string
}

/**
 * How the palette matches its commands to the typed text.
 *
 * - `fuzzy` finds a command by the typed letters in their order, with the best match first.
 * - `terms` needs every typed word in the label, keywords, hint, code, second line or group title of the
 *   command. A label that starts with the typed text is first. Then come a label that contains it, a label
 *   that contains every word, and the others.
 * - A function gives each command a score. A score of 0 leaves the command out, and a higher score comes
 *   first.
 * - `given` does not match or sort. The app does both, for example by habit or with its own search.
 *
 * With the first three, each group shows its best command first. The groups are in the order of their best
 * commands, and equal groups keep the given order.
 */
export type PaletteFilter = 'fuzzy' | 'terms' | 'given' | ((command: PaletteCommand, query: string, group: string) => number)

/** The words of the command palette. */
export interface CommandPaletteWords {
    placeholder: string
    empty: string
    title: string
    /** The button that closes the palette on a touch screen, where there is no Escape key. */
    close: string
    /** The word in the foot before the key that runs the active row, when the row and its group have no `verb`. */
    open: string
    /** The word in the foot before the keys that open and close the palette. */
    palette: string
    /** The word between the two presses of a key sequence, such as G then D. The default is "then". */
    sequence?: string
    /** The name of the spinner in a row whose command runs. */
    running: string
    /** The text when a command is refused without a message of its own. */
    refused: string
    /** The row that closes the palette after a command runs longer than `busyRelease`. The command then settles on its own. */
    stopWaiting: string
}

/** The strip along the foot of the palette, with the app's mark and name at its start and the keys at its end. */
export interface PaletteFoot {
    /** The app's mark, at the size of an icon. */
    mark?: ReactNode
    /** The app's name beside its mark. */
    name?: string
    /**
     * The keys that open the palette, as `keyLabels` writes them. The default is ⌘K or Ctrl K. With `inPage`
     * there is no default, because no key opens the palette unless the app adds one.
     */
    keys?: readonly string[]
    /** The app's own keys and their actions, before the verb of the active row. */
    hints?: readonly PaletteHint[]
}

/** One of the app's own keys in the foot of the palette: its action, and the key as `keyLabels` writes it. */
export interface PaletteHint {
    label: string
    keys: readonly string[]
}

/** A group's title, inset as its rows are, from the palette's row tokens. */
const GROUP = '**:[[cmdk-group-heading]]:px-(--palette-row-inset-x)'

/** A row's room at its ends and over and under its text, from the palette's row tokens. */
const ROW = 'px-(--palette-row-inset-x) py-(--palette-row-inset-y)'

/** A row's quiet words take the highlight's ink while it is the active row, as every list of choices does. */
const QUIET = 'text-muted-foreground group-data-selected/command-item:text-accent-foreground'

/** The width of the palette from `md` up, with the same names as the widths of a dialog. The default is `sm`. */
export type PaletteWidth = 'sm' | 'md' | 'lg'

const WIDTH: Record<PaletteWidth, string> = { sm: 'md:max-w-sm', md: 'md:max-w-lg', lg: 'md:max-w-2xl' }

export interface CommandPaletteProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    groups: readonly PaletteGroup[]
    /** The app's search. Its results show below the commands. */
    search?: PaletteSearch
    /** The text in the search, when the app controls it with `onQueryChange`. */
    query?: string
    /** The text in the search each time the palette opens. */
    defaultQuery?: string
    /** Called when the text in the search changes, also when Escape clears it. */
    onQueryChange?: (query: string) => void
    /** The id of the command that is active until the user moves. The default is the first one. */
    defaultActive?: string
    /**
     * Called with the id of the active command or of the active search result. The palette calls it at the
     * start, and when the active row changes by a key, the pointer or the query. The id is undefined when no
     * row is active. Use it, for example, to preview a theme or to show the content of a row.
     */
    onActiveChange?: (id: string | undefined) => void
    /**
     * Draws the palette in the page, for the window of a launcher. It fills its space, with no box, shade or
     * edge, and the search is the head of the page. A choice closes nothing, because the command itself
     * decides what happens to the window.
     *
     * Escape first clears the search, then goes one step back in the `trail` (`onBack`), then asks to close
     * (`onOpenChange`). Ctrl+N and Ctrl+P also move the active row. The app gets Mod+K and every other key
     * that the palette does not use.
     */
    inPage?: boolean
    /** What the user chose before this list, from first to last. Each step is a chip above the list. */
    trail?: readonly PaletteStep[]
    /** The result of the trail up to now, below it: a line of text or a picture. */
    trailDetail?: ReactNode
    /**
     * Called on Backspace in an empty search. With `inPage`, Escape in an empty search with a trail also
     * calls it. The app must remove one step.
     */
    onBack?: () => void
    /**
     * With `inPage`, called with the height in px that shows every row of the palette. Use it for a window
     * that grows and shrinks with its content.
     */
    onHeight?: (height: number) => void
    /** With `inPage`, shows only the search, for a launcher that shows no row until the user asks for one. */
    folded?: boolean
    /** Called with `false` while `folded`, when an arrow, Enter or Tab asks for the rest. The key does nothing else. */
    onFoldedChange?: (folded: boolean) => void
    /** The app's mark in the place of the search icon, at the size of an icon. */
    mark?: ReactNode
    /** The app works on the request. A spinner replaces the mark. */
    working?: boolean
    /** How the palette matches the commands to the typed text. The default is `fuzzy`. */
    filter?: PaletteFilter
    /**
     * A strip at the foot of the palette with the app's mark and name and the keys: Enter to open the active
     * row, and the keys that open the palette. A touch screen has no keys, so it shows the Close button
     * there.
     */
    foot?: PaletteFoot
    /** The width from `md` up. The default is `sm`. Use `md` or `lg` for a chooser whose rows contain more text. */
    width?: PaletteWidth
    /**
     * A line above the search that tells what the user chooses, for a palette that is a chooser. A screen
     * reader reads it as the description of the dialog, in place of the placeholder.
     */
    description?: string
    /** Lets the label, hint and code of each row wrap onto more lines. Without it, they end in an ellipsis. */
    wrap?: boolean
    /**
     * How long, in ms, the palette waits for a command. After this time, a Stop waiting row appears and
     * Escape works again. The default is 5000, from the `busy-release` token.
     */
    busyRelease?: number
    /** Classes for the box of the dialog. */
    className?: string
    words?: Partial<CommandPaletteWords>
}

/**
 * The command palette: one search for all the actions of an app, in groups. Each row has its icon, a hint in
 * words or a code, and the keys that run it directly. The two presses of a sequence have the word `sequence`
 * between them, as in the shortcuts dialog. Mod+K closes an open palette, and opens a closed one in a `Shell`
 * or with `usePaletteShortcut`.
 *
 * **Running a command.** A choice runs the row and closes the palette. If `onSelect` returns a promise, the
 * palette stays open and the row is busy until the promise settles. When the promise is fulfilled, the
 * palette closes. When it is rejected, the reason shows below the rows (`words.refused` when the rejection
 * has no message).
 *
 * While the command runs, nothing closes the palette: not Escape, a press outside, its Close button or Mod+K.
 * It also ignores another choice. After `busyRelease` (5 seconds), a Stop waiting row appears. This row,
 * Escape and the Close button then close the palette. The command settles on its own, and the palette does
 * not show its result, also when it is a rejection.
 *
 * **Rows.**
 *
 * - `meta` is a quiet summary at the end of a row, in the code face, such as a count or a time. On a phone it
 *   goes below the label. `metaTone` puts it in a status ink, such as critical when something is missing.
 * - A row with a `detail` or `artwork` is two lines tall, as for a record from a search. It has a picture, or
 *   its icon on a tile, at its start, and its hint or code at its end. The second line can be a node.
 * - `tone` puts the second line, or the hint of a row with one line, in a status ink. Thus the palette can be
 *   a separate chooser whose rows show their state.
 * - `kind` (Page, Form, Receipt) is at the end of a row, unless the `kind` of its group is the same.
 * - A `disabled` command cannot run now. It is dim, the arrows skip it, and its hint gives the reason.
 *
 * The groups are in the order of their `rank`, with one group for each title. The first row becomes active
 * when the rows change and the active one is gone, also when search results arrive. Thus Enter opens it
 * without an arrow key first.
 *
 * **Search.** `filter` sets how the commands match: by their letters (`fuzzy`), by every typed word
 * (`terms`), or by the app's own score. With `search`, the app's own results for the query follow the
 * commands. Each result has its thumbnail, artwork or icon, with the words of the query marked.
 *
 * The results of an earlier query stay until the new ones arrive, but the user cannot choose them. After
 * `wait-shown` (300 ms), they are dim and the arrows skip them. If there are none, the palette then says that
 * it searches. An answer that comes sooner shows neither. A failed search says so above a Retry row. While
 * the search shows its wait or its failure, the palette never says that no command matches.
 *
 * **Foot.** `foot` adds a strip with the app's mark and the keys. The verb beside Enter follows the active
 * row (`verb` on a row or its group: Open, Switch, Run). A touch screen has no Escape key, so it has a Close
 * button at the foot.
 *
 * **Separate chooser.** The palette takes a `width`, a `description` above the search, and `wrap` for rows
 * whose words must show in full. `mono` puts a label that is a code in the code face. On one line, the hint
 * gets shorter first, then the code, and the label last.
 *
 * **In the page.** With `inPage`, the palette is the full page of a launcher's window. The app sorts the list
 * (`filter` `given`), and the `tab` of a row continues with the result where Enter ends there. `trail` shows
 * the earlier choices, `folded` shows only the search, and `onHeight` gives the window its height.
 */
export function CommandPalette({
    open,
    onOpenChange,
    groups,
    search,
    query: held,
    defaultQuery = '',
    onQueryChange,
    defaultActive,
    onActiveChange,
    inPage = false,
    trail = NO_STEPS,
    trailDetail,
    onBack,
    onHeight,
    folded: folds = false,
    onFoldedChange,
    mark,
    working = false,
    filter = 'fuzzy',
    foot,
    width = 'sm',
    description,
    wrap = false,
    busyRelease = BUSY_RELEASE,
    className,
    words: given,
}: CommandPaletteProps) {
    const words = useWords(COMMAND_PALETTE_PART, given)
    const merged = useMemo(() => mergeCommands(groups), [groups])
    const folded = inPage && folds
    const [typed, setTyped] = useState(defaultQuery)
    const query = held ?? typed
    // The row the app has active until the reader moves.
    const start = useMemo(() => {
        const command = merged.flatMap((group) => group.commands).find((one) => one.id === defaultActive)
        return command === undefined ? undefined : rowValue(command)
    }, [merged, defaultActive])
    // Each opening starts from `defaultQuery`, not from what was typed the last time it was open.
    const [shown, setShown] = useState(open)
    // The chosen row, held so the foot can say its verb; each opening starts at the first row, or the app's.
    const [chosen, setChosen] = useState(start ?? '')
    // The row whose command is running, and why the last one was refused; each opening starts with neither.
    const [busy, setBusy] = useState<string | undefined>(undefined)
    const [refusal, setRefusal] = useState<string | undefined>(undefined)
    // Counts the openings, so a command that settles after the palette closed or opened again is let go.
    const opening = useRef(0)
    if (open !== shown) {
        setShown(open)
        setBusy(undefined)
        setRefusal(undefined)
        if (open) {
            setTyped(defaultQuery)
            setChosen(start ?? '')
        }
    }
    // Whether the reader has moved since the palette opened or the query changed, and the active row last told.
    const moved = useRef(false)
    const told = useRef<{ id: string | undefined } | undefined>(undefined)
    useLayoutEffect(() => {
        opening.current += 1
        moved.current = false
        told.current = undefined
    }, [open])
    // A command the palette lets go of before it settles is told so through the signal it was handed.
    const letGo = useRef<(() => void) | undefined>(undefined)
    useEffect(() => {
        if (!open) letGo.current?.()
    }, [open])
    useEffect(() => () => letGo.current?.(), [])
    // A running command holds the palette open: Escape, a press outside, its Close and Mod+K leave it
    // be, until it has run `busyRelease`, when Stop waiting, Escape and the Close let it go.
    const released = useBusyRelease(busy !== undefined, busyRelease)
    const close = (next: boolean, details?: { reason: string }) => {
        if (!next && !letsGo(busy !== undefined, released, details?.reason)) return
        onOpenChange(next)
    }
    // Closing lets a running command go: nothing is cancelled, and its answer is not heard (`current`).
    const stopWaiting = () => {
        if (!inPage) return onOpenChange(false)
        // The page stays, so the command is let go of here.
        opening.current += 1
        letGo.current?.()
        setBusy(undefined)
    }
    useShortcuts(
        [
            {
                id: 'palette-close',
                key: 'k',
                mod: true,
                alsoCtrl: true,
                inFields: true,
                inDialogs: true,
                disabled: !open || inPage,
                run: () => close(false),
            },
        ],
        [open, inPage, busy, released, onOpenChange],
    )
    // In the page nothing closes: what was chosen says itself whether the window goes.
    const done = () => {
        if (!inPage) onOpenChange(false)
    }
    /** Runs a command: the palette closes at once, or once the promise it returns is fulfilled. */
    const run = (command: PaletteCommand) => {
        if (busy !== undefined) return
        setRefusal(undefined)
        const at = opening.current
        letGo.current = runCommand(command.onSelect, {
            done,
            busy: (pending) => setBusy(pending ? rowValue(command) : undefined),
            refused: (reason) => setRefusal(reason ?? words.refused),
            current: () => opening.current === at,
        })
    }
    const ask = (next: string) => {
        setTyped(next)
        setRefusal(undefined)
        moved.current = false
        if (next !== query) onQueryChange?.(next)
    }
    const score = filter === 'fuzzy' ? fuzzyScore : filter === 'terms' ? termScore : filter
    const listed = useMemo(() => (score === 'given' ? [...merged] : filterCommands(merged, query, score)), [merged, query, score])
    const answer = useSearch(search?.search, query, { enabled: open, minQuery: search?.minQuery, debounce: search?.debounce })
    const found = answer.groups.filter((group) => group.results.length > 0)
    // An earlier query's results stay while the next answer comes, out of reach at once, and dimmed and passed
    // over once the wait is slow; with none, the list says it is searching then. A quicker answer draws neither.
    const { stale, searching, dimmed } = searchWait(answer, answer.slow)
    const said = useWords(PALETTE_SEARCH_PART, search?.words)
    const trimmed = query.trim()
    // The row to the full results page stays in sight under the scrolling rows.
    const seeAll = search?.onSeeAll !== undefined && trimmed !== ''
    const active = useMemo(
        () =>
            merged
                .flatMap((group) => group.commands.map((command) => ({ ...command, verb: command.verb ?? group.verb })))
                .find((command) => rowValue(command) === chosen),
        [merged, chosen],
    )
    const verb = active?.verb ?? words.open
    // cmdk leaves rows it does not filter (the search's results) out of its own choosing, so a list of
    // results alone would have no active row for Enter: the first row drawn is chosen whenever the
    // chosen one is not drawn.
    const list = useRef<HTMLDivElement>(null)
    useLayoutEffect(() => {
        if (list.current === null) return
        const rows = Array.from(list.current?.querySelectorAll('[cmdk-item]:not([aria-disabled="true"])') ?? [], (row) =>
            row.getAttribute('data-value'),
        ).filter((value): value is string => value !== null)
        const next = !moved.current && start !== undefined && rows.includes(start) ? start : activeRow(chosen, rows)
        if (next !== chosen) setChosen(next)
        const id =
            merged.flatMap((group) => group.commands).find((command) => rowValue(command) === next)?.id ??
            found
                .flatMap((group) => group.results.map((result) => ({ id: result.id, value: resultValue(group, result) })))
                .find((one) => one.value === next)?.id
        if (told.current !== undefined && told.current.id === id) return
        told.current = { id }
        onActiveChange?.(id)
    })
    const page = useRef<HTMLDivElement>(null)
    const height = useRef<number | undefined>(undefined)
    const measure = () => {
        if (page.current === null || onHeight === undefined) return
        const next = standing(page.current)
        if (next === height.current) return
        height.current = next
        onHeight(next)
    }
    const measured = useRef(measure)
    useLayoutEffect(() => {
        measured.current = measure
        if (inPage) measure()
    })
    useEffect(() => {
        if (!inPage || page.current === null) return
        // What the rows hold can grow without a new drawing, such as a picture that arrives.
        const observer = new ResizeObserver(() => measured.current())
        for (const part of page.current.children) observer.observe(part.querySelector('[cmdk-list-sizer]') ?? part)
        return () => observer.disconnect()
    }, [inPage, open, folded])
    /** The keys the palette takes before its list does; one it has no use for goes on. */
    const pressed = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.defaultPrevented || composing(event)) return
        const plain = !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
        const moves =
            event.key === 'ArrowDown' || event.key === 'ArrowUp' || (inPage && event.ctrlKey && (event.key === 'n' || event.key === 'p'))
        if (folded && (moves || event.key === 'Enter' || (plain && event.key === 'Tab'))) {
            event.preventDefault()
            onFoldedChange?.(false)
        } else if (moves || event.key === 'Home' || event.key === 'End') {
            moved.current = true
        } else if (plain && event.key === 'Tab' && active?.tab !== undefined) {
            event.preventDefault()
            if (busy === undefined) active.tab.run()
        } else if (plain && event.key === 'Backspace' && query === '' && onBack !== undefined) {
            event.preventDefault()
            // Held down to empty the search, it stops there.
            if (!event.repeat) onBack()
        } else if (plain && event.key === 'Escape' && inPage) {
            event.preventDefault()
            event.stopPropagation()
            if (busy !== undefined) {
                if (released) stopWaiting()
            } else if (query !== '') ask('')
            else if (trail.length > 0 && onBack !== undefined) onBack()
            else onOpenChange(false)
        }
    }
    // A launcher's window is narrow with no phone about it: its rows are a finger tall under a finger only.
    const row = cn(ROW, inPage && 'rounded-lg max-md:min-h-0 max-md:pointer-coarse:min-h-finger')
    const rows = cn(GROUP, inPage && 'px-0')
    const lead = working ? <Spinner className={inPage ? 'size-5' : undefined} /> : mark
    // The search, the trail, the rows and the foot start on one line.
    const inset = inPage
        ? 'px-[calc(var(--palette-inset)+var(--palette-row-inset-x))]'
        : 'px-[calc(var(--palette-inset)+--spacing(1)+var(--palette-row-inset-x))]'
    // On a touch screen, which has no Escape.
    const shut = (
        <Button
            variant="ghost"
            size="sm"
            disabled={busy !== undefined && !released}
            onClick={() => close(false, { reason: 'close-press' })}
        >
            {words.close}
        </Button>
    )
    const palette = (
        <Command
            ref={page}
            shouldFilter={false}
            vimBindings={inPage ? 'np' : false}
            className={inPage ? 'rounded-none! p-0 [--palette-inset:--spacing(2)]' : 'p-(--palette-inset)'}
            value={chosen}
            onValueChange={setChosen}
            onKeyDown={pressed}
        >
            {description !== undefined && (
                <p
                    aria-hidden
                    className={cn(
                        'shrink-0 text-sm text-pretty text-muted-foreground',
                        inPage ? ['pt-3', inset] : 'px-(--palette-row-inset-x) pt-1 pb-2',
                    )}
                >
                    {description}
                </p>
            )}
            {inPage ? (
                <div className={cn('flex h-15 shrink-0 items-center gap-3', inset)}>
                    <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground *:[svg]:size-5">
                        {lead ?? <SearchIcon className="opacity-50" aria-hidden />}
                    </span>
                    <SearchInput
                        autoFocus
                        data-slot="command-input"
                        aria-expanded={!folded}
                        placeholder={words.placeholder}
                        value={query}
                        onValueChange={ask}
                        className="min-w-0 flex-1 self-stretch bg-transparent text-title font-normal outline-hidden placeholder:text-muted-foreground"
                    />
                </div>
            ) : (
                <CommandInput
                    icon={lead === undefined ? undefined : <span className="flex size-4 shrink-0 items-center justify-center">{lead}</span>}
                    placeholder={words.placeholder}
                    value={query}
                    onValueChange={ask}
                />
            )}
            {inPage && !folded && <div className="h-px shrink-0 bg-border" />}
            {!folded && (trail.length > 0 || (trailDetail !== undefined && trailDetail !== null)) && (
                <Trail steps={trail} detail={trailDetail} className={cn(inset, !inPage && '-mx-(--palette-inset)')} />
            )}
            {!folded && (
                <CommandList
                    ref={list}
                    onPointerMove={() => {
                        moved.current = true
                    }}
                    className={cn(
                        inPage ? 'max-h-none min-h-0 flex-1 px-(--palette-inset) py-1' : 'max-h-[min(24rem,60svh)]',
                        seeAll ? 'scroll-pb-12' : ['scroll-fade-b', !inPage && 'pb-1.5'],
                    )}
                >
                    {released && (
                        <CommandItem className={row} value="stop-waiting" forceMount onSelect={stopWaiting}>
                            <span className={cn('min-w-0 flex-1 truncate', QUIET)}>{words.stopWaiting}</span>
                        </CommandItem>
                    )}
                    {found.length === 0 && answer.state !== 'failed' && !searching && <CommandEmpty>{words.empty}</CommandEmpty>}
                    {listed.map((group, index) => (
                        <div key={group.title}>
                            {index > 0 && <CommandSeparator className="-mx-(--palette-inset)" />}
                            <CommandGroup heading={group.title === '' ? undefined : group.title} className={rows}>
                                {group.commands.map((command) => {
                                    const Icon = command.icon
                                    const hint = hintOf(command)
                                    const kind = command.kind === group.kind ? undefined : command.kind
                                    const running = busy === rowValue(command)
                                    const label = (
                                        // On one line the hint gives way first, then the code, and the label last.
                                        <span
                                            className={cn(
                                                'flex min-w-0 flex-1 items-baseline gap-x-2',
                                                wrap && 'flex-wrap [&>*]:break-words',
                                            )}
                                        >
                                            <span
                                                className={cn('min-w-0', !wrap && 'truncate', command.mono === true && 'font-mono text-xs')}
                                            >
                                                {command.label}
                                            </span>
                                            {hint !== undefined && (
                                                <span
                                                    className={cn(
                                                        'min-w-0 shrink-[4] text-xs',
                                                        !wrap && 'truncate',
                                                        command.tone === undefined ? QUIET : TONE_INK[command.tone],
                                                    )}
                                                >
                                                    {hint}
                                                </span>
                                            )}
                                            {command.code !== undefined && (
                                                <span className={cn('min-w-0 shrink-[2] font-mono text-xs', QUIET, !wrap && 'truncate')}>
                                                    {command.code}
                                                </span>
                                            )}
                                        </span>
                                    )
                                    return (
                                        <CommandItem
                                            key={command.id}
                                            className={row}
                                            value={rowValue(command)}
                                            keywords={findBy(command)}
                                            disabled={Boolean(command.disabled)}
                                            aria-busy={running || undefined}
                                            onSelect={() => run(command)}
                                        >
                                            {twoLines(command) ? (
                                                <SearchResultBody
                                                    result={asResult(command)}
                                                    query=""
                                                    second={typeof command.detail === 'string' ? undefined : command.detail}
                                                    detailTone={command.tone}
                                                    metaTone={metaToneOf(command)}
                                                    mono={command.mono}
                                                    wrap={wrap}
                                                />
                                            ) : (
                                                <>
                                                    {Icon !== undefined && <Icon className="text-muted-foreground" aria-hidden />}
                                                    {command.meta === undefined ? (
                                                        label
                                                    ) : (
                                                        // The summary stands at the row's end, and under the label on a phone.
                                                        <span className="flex min-w-0 flex-1 items-baseline gap-x-3 max-sm:flex-col max-sm:items-stretch">
                                                            {label}
                                                            <span
                                                                className={cn(
                                                                    'min-w-0 shrink-0 truncate font-mono text-xs tabular-nums max-sm:shrink',
                                                                    command.metaTone === undefined ? QUIET : TONE_INK[command.metaTone],
                                                                )}
                                                            >
                                                                {command.meta}
                                                            </span>
                                                        </span>
                                                    )}
                                                </>
                                            )}
                                            {running ? (
                                                <CommandShortcut className="flex shrink-0 items-center">
                                                    <Spinner aria-label={words.running} />
                                                </CommandShortcut>
                                            ) : (
                                                (kind !== undefined || command.keys !== undefined) && (
                                                    <CommandShortcut className="flex shrink-0 items-center gap-2">
                                                        {kind !== undefined && (
                                                            <span className="text-muted-foreground group-data-selected/command-item:text-accent-foreground">
                                                                {kind}
                                                            </span>
                                                        )}
                                                        {command.keys !== undefined && (
                                                            <KeyCaps
                                                                names={command.keys}
                                                                next={command.next}
                                                                words={{ sequence: words.sequence }}
                                                                className="text-inherit"
                                                            />
                                                        )}
                                                    </CommandShortcut>
                                                )
                                            )}
                                        </CommandItem>
                                    )
                                })}
                            </CommandGroup>
                        </div>
                    ))}
                    {search !== undefined &&
                        found.map((group) => (
                            <div key={`search-${group.kind}`}>
                                <CommandGroup heading={group.title} forceMount className={rows}>
                                    {group.results.map((result) => (
                                        <CommandItem
                                            key={result.id}
                                            className={row}
                                            value={resultValue(group, result)}
                                            forceMount
                                            disabled={dimmed}
                                            onSelect={() => {
                                                if (busy !== undefined || stale) return
                                                done()
                                                search.onOpen(result, group)
                                            }}
                                        >
                                            <SearchResultBody result={result} query={trimmed} />
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </div>
                        ))}
                    {(searching || answer.state === 'failed') && (
                        <div role="status" className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                            {answer.state === 'failed' ? (
                                said.failed(answer.reason)
                            ) : (
                                <>
                                    <Spinner className="text-faint" />
                                    {said.searching}
                                </>
                            )}
                        </div>
                    )}
                    {answer.state === 'failed' && (
                        <CommandItem className={row} value="search retry" forceMount onSelect={answer.retry}>
                            <SearchIcon className="text-muted-foreground" aria-hidden />
                            {said.retry}
                        </CommandItem>
                    )}
                    {seeAll && (
                        <CommandItem
                            className={cn(
                                row,
                                'sticky bottom-0 mt-1.5 bg-popover before:absolute before:inset-x-0 before:-top-1.5 before:h-1.5 before:border-b before:border-border before:bg-popover',
                            )}
                            value="search see-all"
                            forceMount
                            onSelect={() => {
                                if (busy !== undefined) return
                                done()
                                search.onSeeAll?.(trimmed)
                            }}
                        >
                            <span className={cn('min-w-0 flex-1 truncate', QUIET)}>{said.seeAll(trimmed)}</span>
                            <ArrowRight className="text-muted-foreground" aria-hidden />
                        </CommandItem>
                    )}
                </CommandList>
            )}
            {!folded && refusal !== undefined && (
                // Across the palette as the foot is, its words inset as the rows' are.
                <ProblemLine
                    className={cn(
                        'shrink-0 border-t border-border px-[calc(var(--palette-inset)+var(--palette-row-inset-x))] py-2',
                        !inPage && '-mx-(--palette-inset)',
                    )}
                >
                    {refusal}
                </ProblemLine>
            )}
            {foot === undefined ? (
                !inPage && <div className="hidden justify-end border-t border-border p-1.5 pointer-coarse:flex">{shut}</div>
            ) : folded ? null : (
                <div
                    className={cn(
                        'flex shrink-0 items-center gap-3 border-t border-border text-xs text-muted-foreground',
                        inPage ? ['h-10', inset] : '-mx-(--palette-inset) px-3 py-1.5',
                    )}
                >
                    {foot.mark !== undefined && <span className="flex size-4 shrink-0 items-center justify-center">{foot.mark}</span>}
                    {foot.name !== undefined && <span className="min-w-0 truncate">{foot.name}</span>}
                    <span className="ml-auto flex shrink-0 items-center gap-3 pointer-coarse:hidden">
                        {foot.hints?.map((hint) => (
                            <FootKeys key={hint.label} label={hint.label} keys={hint.keys} className="max-sm:hidden" />
                        ))}
                        {active?.tab !== undefined && <FootKeys label={active.tab.verb} keys={keyLabels({ key: 'Tab' })} />}
                        {(!inPage || chosen !== '') && <FootKeys label={verb} keys={keyLabels({ key: 'Enter' })} />}
                        {(!inPage || foot.keys !== undefined) && (
                            <FootKeys
                                label={words.palette}
                                keys={foot.keys ?? keyLabels({ key: 'k', mod: true })}
                                className="max-sm:hidden"
                            />
                        )}
                    </span>
                    {!inPage && <span className="ml-auto hidden pointer-coarse:flex">{shut}</span>}
                </div>
            )}
        </Command>
    )
    if (inPage) {
        return open ? (
            <div
                data-slot="command-palette"
                role="search"
                aria-label={words.title}
                className={cn('flex size-full min-h-0 flex-col', className)}
            >
                {palette}
            </div>
        ) : null
    }
    return (
        <CommandDialog
            open={open}
            onOpenChange={close}
            title={words.title}
            description={description ?? words.placeholder}
            className={cn(WIDTH[width], className)}
        >
            {palette}
        </CommandDialog>
    )
}

const NO_STEPS: readonly PaletteStep[] = []

/** What was chosen before a palette's list, a chip a step, and what it has come to, over a rule. */
function Trail({ steps, detail, className }: { steps: readonly PaletteStep[]; detail: ReactNode; className: string }) {
    return (
        <div
            data-slot="palette-trail"
            className={cn('flex shrink-0 flex-col gap-2 border-b border-border py-2.5 text-xs', className)}
            // Enter on a link or a button in the detail presses it, not the active row.
            onKeyDown={(event) => {
                if (event.key === 'Enter') event.stopPropagation()
            }}
        >
            {steps.length > 0 && (
                <ol className="flex flex-wrap items-center gap-1 text-muted-foreground">
                    {steps.map((step, index) => (
                        <li key={`${String(index)}-${step.label}`} className="flex min-w-0 items-center gap-1">
                            {index > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden />}
                            <span className="flex h-6 max-w-55 min-w-0 items-center gap-1.5 rounded-control bg-muted px-2">
                                {step.icon !== undefined && <step.icon className="size-3.5 shrink-0" aria-hidden />}
                                <span className="truncate">{step.label}</span>
                            </span>
                        </li>
                    ))}
                </ol>
            )}
            {detail !== undefined && detail !== null && <div className="min-w-0 overflow-hidden">{detail}</div>}
        </div>
    )
}

/** What a key does, said in a palette's foot. */
function FootKeys({ label, keys, className }: { label: string; keys: readonly string[]; className?: string }) {
    return (
        <span className={cn('flex shrink-0 items-center gap-1.5', className)}>
            {label}
            <KeyCaps names={keys} />
        </span>
    )
}

/** How tall a palette in the page would stand with every row in sight: its parts, the list by what it holds. */
function standing(page: HTMLElement): number {
    let height = 0
    for (const part of page.children) {
        const rows = part.querySelector(':scope > [cmdk-list-sizer]')
        // The list's own name, for a screen reader, takes no room.
        if (part.tagName === 'LABEL') continue
        if (rows === null) {
            height += part.getBoundingClientRect().height
            continue
        }
        const { paddingTop, paddingBottom } = getComputedStyle(part)
        height += rows.getBoundingClientRect().height + (parseFloat(paddingTop) || 0) + (parseFloat(paddingBottom) || 0)
    }
    return Math.ceil(height)
}

/** The fuzzy score of a command: its label and id, then its keywords and second line, by `commandScore`. */
function fuzzyScore(command: PaletteCommand, query: string): number {
    return commandScore(
        rowValue(command).trim(),
        query,
        findBy(command)?.map((word) => word.trim()),
    )
}

/** The value cmdk holds a command's row by, which the chosen row is known by. */
function rowValue(command: PaletteCommand): string {
    return `${command.label} ${command.id}`
}

/** The value a result of the app's search is held by. */
function resultValue(group: SearchGroup, result: SearchResult): string {
    return `search ${group.kind} ${result.id}`
}

/** Whether a command is drawn as a two-line row. */
function twoLines(command: PaletteCommand): boolean {
    return (command.detail !== undefined && command.detail !== null) || (command.artwork !== undefined && command.artwork !== null)
}

/** The words a command is found by beyond its label: its keywords and its second line. */
function findBy(command: PaletteCommand): string[] | undefined {
    const words = [...(command.keywords ?? []), ...(typeof command.detail === 'string' ? [command.detail] : [])]
    return words.length === 0 ? undefined : words
}

/** A command's quiet words after its label: why it cannot run now, or its hint. */
function hintOf(command: PaletteCommand): string | undefined {
    return typeof command.disabled === 'string' ? command.disabled : command.hint
}

/** The ink of a two-line row's quiet fact at its end: the `metaTone` where that fact is its `meta`. */
function metaToneOf(command: PaletteCommand): PaletteTone | undefined {
    return typeof command.disabled === 'string' || command.meta === undefined ? undefined : command.metaTone
}

/** A two-line command as the row a search result is drawn as, its hint or code the quiet fact at the end. */
function asResult(command: PaletteCommand): SearchResult {
    const picture = command.artwork
    return {
        id: command.id,
        title: command.label,
        detail: typeof command.detail === 'string' ? command.detail : undefined,
        meta: typeof command.disabled === 'string' ? command.disabled : (command.meta ?? command.hint ?? command.code),
        icon: command.icon,
        round: command.round,
        ...(typeof picture === 'string' ? { thumbnail: picture } : { artwork: picture }),
    }
}
