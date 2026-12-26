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

/** One thing the palette can do: go somewhere, run an action, open a record. */
export interface PaletteCommand {
    id: string
    label: string
    icon?: LucideIcon
    /** A quiet fact after the label, in words: what the place holds, where it leads. */
    hint?: string
    /** An addressable code after the label, in the code face, such as a record's or a job's id. */
    code?: string
    /**
     * A quiet summary at the row's end, in the code face and set to the right where the row has
     * room, such as a count, a size or when it last ran: a fact that need not become a second line.
     * On a phone it folds under the label; a two-line row draws it at its end in the hint's place.
     */
    meta?: string
    /** Sets `meta` in a status ink in place of the quiet one: a summary saying something is missing, critical. */
    metaTone?: PaletteTone
    /** Sets the label in the code face, for a command named by a code rather than words. */
    mono?: boolean
    /**
     * The keys that run it outside the palette, shown at the row's end, as `keyLabels` writes them;
     * `bindingKeys` from `lib/keys` gives them, `next` with them, from the binding that runs it.
     */
    keys?: readonly string[]
    /** The keys of a sequence's second press, drawn after `keys` with the word `sequence` between: G then D. */
    next?: readonly string[]
    /** More words it is found by, beyond its label; never drawn. */
    keywords?: readonly string[]
    /**
     * A second line under the label, such as who made it, where it lives or the state it is in. Text
     * is found by its words too; a node, such as a line with a status dot, is found by `keywords` alone.
     */
    detail?: ReactNode
    /**
     * Sets the second line, or the hint of a one-line row, in a status ink: a failed run's line
     * critical, so the palette can stand as a chooser whose rows say their state.
     */
    tone?: PaletteTone
    /**
     * A picture at the row's start in the icon's place: an image's address, or a node that fills
     * the box, such as a drawn cover. With it or a `detail` the row is two lines tall.
     */
    artwork?: ReactNode
    /** Draws the artwork round, as a person's picture. */
    round?: boolean
    /** Lists the command dimmed and never runs it, so a list need not be built around it; words say why, in the hint's place. */
    disabled?: boolean | string
    /**
     * The foot's word for what choosing this row does (Open, Switch, Run), said beside Enter while
     * the row is chosen; its group's `verb`, then the palette's `open` word, when not given.
     */
    verb?: string
    /**
     * What the row is, said at its end (Page, Form, Receipt), so a group of mixed things tells them
     * apart; left out where its group's `kind` already says it.
     */
    kind?: string
    /**
     * Runs the command. A promise keeps the palette open, the row busy, until it settles: once it
     * is fulfilled the palette closes, and a rejection keeps it open with why in a line over its
     * foot, so a choice the app refuses is said where it was made. The palette hands it a signal
     * it aborts when it lets the command go before it settles (`PaletteRun`); an app running the
     * command itself may leave it out.
     */
    onSelect: (run?: PaletteRun) => void | Promise<unknown>
    /**
     * A second action beside Enter's, run by Tab while the row is active, such as going on with what
     * was found: the palette stays open, and its foot says the verb beside Tab. On a row without one
     * Tab moves the focus.
     */
    tab?: PaletteTab
}

/** What Tab does on a palette's active row. */
export interface PaletteTab {
    verb: string
    run: () => void
}

/** One step of a palette's trail: what was chosen before this list. */
export interface PaletteStep {
    label: string
    icon?: LucideIcon
}

/** What a palette command is handed when it runs. */
export interface PaletteRun {
    /**
     * Aborted when the palette lets the command go before its promise settles: Stop waiting, or
     * Escape once it has run `busyRelease`, or the palette closing or going away. The palette
     * stops nothing itself, so a command that can stop its work listens here, and since the
     * palette has closed by then, the app says how the work ended (a toast).
     */
    signal: AbortSignal
}

/** The status inks a command's second line or hint can take. */
export type PaletteTone = SearchDetailTone

const TONE_INK: Record<PaletteTone, string> = {
    critical: 'text-critical-ink',
    warning: 'text-warning-ink',
    good: 'text-good-ink',
    info: 'text-info-ink',
}

/** Commands under a heading: Go to, Create, Recent. */
export interface PaletteGroup {
    title: string
    commands: readonly PaletteCommand[]
    /**
     * Where the group stands among the others: lower first, 0 when not given. At equal rank the
     * groups keep their order, and in a `Shell` a screen's groups (`useCommands`) come before the
     * app's own. Groups of one title are listed as one.
     */
    rank?: number
    /** The foot's word for every row of the group that names no `verb` of its own. */
    verb?: string
    /** What every row of the group is; a row of this `kind` does not say it again. */
    kind?: string
}

/**
 * The app's own search in the palette: what it finds for the query is listed under the commands,
 * grouped by kind as `Search` lists it, so one box finds both what to do and what there is.
 */
export interface PaletteSearch {
    search: SearchSource
    /** Opens a result the person chose; the palette closes first. */
    onOpen: (result: SearchResult, group: SearchGroup) => void
    /** Goes to the full results page for the query; the list ends in a row to it when given. The palette closes first. */
    onSeeAll?: (query: string) => void
    /** Characters needed before the search is asked. */
    minQuery?: number
    /** Milliseconds of quiet typing before the search is asked again. */
    debounce?: number
    words?: Partial<PaletteSearchWords>
}

/** The words the palette's search says. */
export interface PaletteSearchWords {
    searching: string
    /** Says the search failed, given the message the app's search threw or rejected with. */
    failed: (reason: string) => string
    /** The row that asks a failed search again. */
    retry: string
    /** The row that goes to the full results page for the query. */
    seeAll: (query: string) => string
}

/**
 * How the palette matches its commands to what is typed. `fuzzy` finds a command by the letters
 * typed in their order, best match first. `terms` wants every word typed in the command's label,
 * keywords, hint, code, second line or group title, and lists a label starting with what is typed
 * first, then a label holding it, then a label holding every word, then the rest. A function scores
 * a command itself: 0 leaves it out, higher comes first. Whichever way, each group lists its best
 * first, and the groups go by their best command, ties in the order given. `given` neither matches
 * nor sorts: the app has done both, by habit or by a search of its own.
 */
export type PaletteFilter = 'fuzzy' | 'terms' | 'given' | ((command: PaletteCommand, query: string, group: string) => number)

/** The words the command palette says. */
export interface CommandPaletteWords {
    placeholder: string
    empty: string
    title: string
    /** The button that closes the palette on a touch screen, which has no Escape to press. */
    close: string
    /** The foot's word before the key that runs the chosen row, when neither the row nor its group names a `verb`. */
    open: string
    /** The foot's word before the keys that open and close the palette. */
    palette: string
    /** Between the two presses of a row's sequence, as G then D. */
    /** The word between the keys of a sequence; "then" when absent. */
    sequence?: string
    /** Names the spinner of a row whose command is running. */
    running: string
    /** Said where a command was refused with no words of its own. */
    refused: string
    /** The row that closes the palette once a command has run past `busyRelease`, letting it settle on its own. */
    stopWaiting: string
}

/** The strip along the palette's foot: the app's mark and name at its start, the keys at its end. */
export interface PaletteFoot {
    /** The app's mark, drawn at the size of an icon. */
    mark?: ReactNode
    /** The app's name beside its mark. */
    name?: string
    /**
     * The keys that open the palette, as `keyLabels` writes them; ⌘K or Ctrl K when not given, and
     * none with `inPage`, which nothing opens unless the app says what does.
     */
    keys?: readonly string[]
    /** The app's own keys and what they do, said before the active row's verb. */
    hints?: readonly PaletteHint[]
}

/** A key of the app's own that the palette's foot says: what it does, and the key as `keyLabels` writes it. */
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

/** How wide the palette is from `md` up, as a dialog's widths are: `sm` by default. */
export type PaletteWidth = 'sm' | 'md' | 'lg'

const WIDTH: Record<PaletteWidth, string> = { sm: 'md:max-w-sm', md: 'md:max-w-lg', lg: 'md:max-w-2xl' }

export interface CommandPaletteProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    groups: readonly PaletteGroup[]
    /** The app's search, whose results are listed under the commands. */
    search?: PaletteSearch
    /** What the search holds, held by the app, which hears each change through `onQueryChange`. */
    query?: string
    /** What the search holds each time the palette opens. */
    defaultQuery?: string
    /** Hears the words in the search as they change, Escape's emptying included. */
    onQueryChange?: (query: string) => void
    /** The command, by its id, that is active until the reader moves, in place of the first. */
    defaultActive?: string
    /**
     * Hears which command is active, by its id, at first and as it moves by key, pointer or query,
     * or which of the app's results, by its own; nothing where neither is: to try a theme on, or to
     * show what a row holds.
     */
    onActiveChange?: (id: string | undefined) => void
    /**
     * Draws the palette in the page, filling the room it is given, with no box, shade or edge: a
     * launcher's window. The search is the page's head. Choosing a row closes nothing, as the command
     * says itself what happens to the window. Escape empties the search, then goes a step back in the
     * `trail` (`onBack`), then asks to close (`onOpenChange`). Ctrl+N and Ctrl+P move the active row
     * too, and Mod+K, with every other key the palette has no use for, is the app's.
     */
    inPage?: boolean
    /** What was chosen before this list, first to last, a chip a step over it. */
    trail?: readonly PaletteStep[]
    /** What the trail has come to, under it: a line of text, a picture. */
    trailDetail?: ReactNode
    /** Backspace in an empty search, and with `inPage` Escape there while a trail stands: the app takes a step off. */
    onBack?: () => void
    /**
     * With `inPage`, hears how tall in px the palette would stand with every row in sight, for a window
     * that grows and shrinks with what it holds.
     */
    onHeight?: (height: number) => void
    /** With `inPage`, draws the search alone: a launcher that shows no row before it is asked for one. */
    folded?: boolean
    /** While `folded`, an arrow, Enter or Tab asks for the rest (`false`) and does nothing else. */
    onFoldedChange?: (folded: boolean) => void
    /** The app's mark in the search icon's place, drawn at the size of an icon. */
    mark?: ReactNode
    /** The app is at work on what was asked: a spinner stands in the mark's place. */
    working?: boolean
    /** How the commands are matched to what is typed; `fuzzy` when not given. */
    filter?: PaletteFilter
    /**
     * A strip at the palette's foot with the app's mark and name and the keys it answers: Enter to
     * open the chosen row and the keys that open the palette. A touch screen, which has no keys,
     * shows its Close button there instead.
     */
    foot?: PaletteFoot
    /** How wide it is from `md` up: `sm` by default, `md` or `lg` for a chooser whose rows say more. */
    width?: PaletteWidth
    /**
     * A line over the search saying what is being chosen, for a palette that stands as a chooser;
     * a screen reader reads it as the dialog's description, in place of the placeholder.
     */
    description?: string
    /** Lets each row's label, hint and code wrap onto more lines rather than end in an ellipsis. */
    wrap?: boolean
    /**
     * How long, in ms, a running command holds the palette before a Stop waiting row appears and
     * Escape lets the palette go again: the `busy-release` token's 5000 by default.
     */
    busyRelease?: number
    /** Classes for the dialog's box. */
    className?: string
    words?: Partial<CommandPaletteWords>
}

/**
 * The command palette: one search over everything an app can do, grouped, each row with its
 * icon, a hint in words or a code, and the keys that run it directly, a sequence's two presses with
 * the word `sequence` between them as the shortcuts dialog draws them. Choosing a row runs it and
 * closes the palette; a command whose `onSelect` answers a promise keeps it open, its row busy,
 * until the promise settles, closing once it is fulfilled and saying why under the rows when it is
 * rejected (`words.refused` where the refusal has no words of its own). While it runs nothing closes
 * the palette, neither Escape, a press outside, its Close nor Mod+K, and another choice is ignored;
 * once it has run `busyRelease` (5 seconds) a Stop waiting row appears, and it, Escape and the Close
 * let the palette go, the command left to settle on its own, its answer, a refusal included, unsaid.
 * Mod+K closes an open palette, as it opens a closed one in a `Shell` or with `usePaletteShortcut`. A row's `meta` is a quiet
 * summary in the code face at its end, folding under the label on a phone, so a fact such as a
 * count or a time need not become a second line; its `metaTone` sets it in a status ink, so a summary
 * saying something is missing reads critical. A row with a `detail` or `artwork` is two lines tall, a picture or its icon
 * on a tile at its start and its hint or code at its end, as a record found by a search is; the
 * second line may be a node, and a row's `tone` sets it, or a one-line row's hint, in a status ink,
 * so the palette serves as a standalone chooser whose rows say their state. The
 * groups are listed by their `rank`, one group to a title. With `search` the app's own results for
 * the query follow the commands, each with its thumbnail, artwork or icon and the query's words
 * marked; an earlier query's results stay, out of reach, until the query's own come, dimmed and
 * passed over once the wait has run `wait-shown` (300 ms), when with none listed the palette says it
 * is searching, so an answer that comes sooner draws neither. A failed search says so above a Retry
 * row, and while the search shows its wait or has failed the palette never says that no command
 * matches. On a touch screen, which has no Escape, a Close button stands at its foot. `filter`
 * chooses how the commands are matched: by their letters (`fuzzy`), by every word typed (`terms`),
 * or by the app's own score. `foot` adds a strip with the app's mark and the keys it answers, its
 * verb beside Enter following the chosen row (`verb` on a row or its group: Open, Switch, Run). A
 * row's `kind` (Page, Form, Receipt) ends it where its group's `kind` does not already say it. A
 * command that cannot run now is listed `disabled`, dimmed and passed over, with why in its hint.
 * The first row is active whenever the rows change and the active one is gone, the search's results
 * arriving on their own included, so Enter opens it without an arrow pressed first.
 *
 * As a standalone chooser it takes a `width`, a `description` over the search, and `wrap` for rows
 * whose words must be read whole; a row's `mono` sets a label that is a code in the code face. On
 * one line the hint gives way first, then the code, and the label last.
 *
 * With `inPage` it is the page itself, as the whole of a launcher's window: the app sorts what it
 * lists (`filter` `given`), a row's `tab` goes on with what was found where Enter ends there, `trail`
 * shows what was chosen before, `folded` leaves the search alone, and `onHeight` tells the window how
 * tall to stand.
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
