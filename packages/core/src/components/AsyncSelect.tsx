'use client'

import { Combobox } from '@base-ui/react'
import { Check, ChevronsUpDown, Plus, RotateCw, Search, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject, type UIEvent } from 'react'

import { useBusyRelease } from '../hooks/use-busy-release'
import { cn } from '../lib/cn'
import { WAIT_SHOWN } from '../lib/durations'
import { INVALID_EDGE, ISSUE_WITHIN_EDGE } from '../lib/issue-edge'
import { useWords } from '../lib/words'
import { Spinner } from './ui/spinner'
import {
    ASYNC_SELECT_PART,
    NO_ANSWER,
    createGate,
    filterLocal,
    nearEnd,
    noteOf,
    offersCreate,
    pageOf,
    waitsForFirst,
    wantsMore,
    withCreated,
    withPage,
} from './AsyncSelect.shared'

export {
    ASYNC_SELECT_MESSAGES,
    ASYNC_SELECT_PART,
    ASYNC_SELECT_WORDS,
    NO_ANSWER,
    createGate,
    filterLocal,
    nearEnd,
    noteOf,
    offersCreate,
    pageOf,
    waitsForFirst,
    wantsMore,
    withCreated,
    withPage,
} from './AsyncSelect.shared'

export interface AsyncSelectWords {
    placeholder: string
    search: string
    loading: string
    empty: string
    /** Tells the user to type, when no request goes out before a minimum number of characters. */
    typeMore: (characters: number) => string
    failed: string
    retry: string
    /** The line below the list while the next page loads. */
    loadingMore: string
    /** The row that makes an option from the typed text. */
    create: (text: string) => string
    /** The text when the app could not make the option. */
    createFailed: string
    /** The remove button of a chosen value, when there are several values. */
    remove: (label: string) => string
}

/** Where the next page of options starts, in the terms of the app's loader: a page number, an offset or a token. */
export type AsyncCursor = string | number

/** One page of options, and where the next page starts. */
export interface AsyncPage<T> {
    items: readonly T[]
    /** Goes back to `load` for the next page. There is none on the last page. */
    next?: AsyncCursor | null
}

/**
 * Returns the options for a query: all of them, or a page and the start of the next one. `cursor` is
 * absent for the first page. The signal aborts when a newer query replaces this one.
 */
export type AsyncLoad<T> = (query: string, signal: AbortSignal, cursor?: AsyncCursor) => Promise<readonly T[] | AsyncPage<T>>

/** The state of the options for a query: the loaded options, the start of the next page, and what loads or failed. */
export interface AsyncAnswer<T> {
    items: readonly T[]
    next: AsyncCursor | undefined
    /** What loads now: the first page, the next one, or nothing. */
    loading: 'first' | 'more' | null
    /** What failed and why. */
    failed: { at: 'first' | 'more'; reason: string } | null
    /** Whether the answer for the first page has arrived. */
    answered: boolean
}

const said = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason))

/** The row that makes an option of the typed text. */
class Creation {
    constructor(readonly text: string) {}
}

interface AsyncSelectBase<T> {
    id?: string
    itemKey: (item: T) => string
    itemLabel: (item: T) => string
    /** Draws an option in the list. Without it, the list shows only the label. */
    renderItem?: (item: T) => ReactNode
    /**
     * A second word for an option, such as its code, in the code face. In the list it is beside the
     * label, or below it where the list is narrow. It also shows beside the chosen value.
     */
    itemDetail?: (item: T) => ReactNode
    /** A mark before the label of an option, such as the icon of its kind. It shows in the list, in the chosen value and in its chip. */
    itemMark?: (item: T) => ReactNode
    /** A figure at the end of the option, such as its number of rows. */
    itemMeta?: (item: T) => ReactNode
    /** Puts `itemMeta` in the code face, for a code at the end of the row and not a figure. */
    monoMeta?: boolean
    /** Also shows `itemMeta` at the end of the chosen value, in a select with one value. */
    metaInValue?: boolean
    /**
     * Puts the labels of the options in the code face, for names that are codes. This applies to the
     * list, the chosen value and its chips.
     */
    mono?: boolean
    /** Shows the value and accepts no input. No list opens, and a chip has no remove button. */
    disabled?: boolean
    /** Shows the value and can have the focus, but accepts no change. No list opens, and a chip has no remove button. */
    readOnly?: boolean
    /**
     * Makes an option from the typed text. Give it when the app allows new options. The list then
     * ends in a row that offers the new option, while no option has that name. The select chooses
     * the option after the app makes it.
     */
    onCreate?: (text: string) => T | Promise<T>
    /** The pause in typing before a load, in milliseconds. */
    debounce?: number
    /** The minimum number of characters before a load. */
    minQuery?: number
    defaultOpen?: boolean
    defaultQuery?: string
    invalid?: boolean
    className?: string
    words?: Partial<AsyncSelectWords>
}

export interface AsyncSelectOneProps<T> extends AsyncSelectBase<T> {
    multiple?: false
    value: T | null
    onValueChange: (value: T | null) => void
    /**
     * Draws the closed select as an icon button with the name `label`, in place of the field. Use it
     * for a part that shows the chosen value itself, such as `ReferenceField`.
     */
    pickButton?: { icon: ReactNode; label: string }
    /** The element that the list opens under and takes its minimum width from. The default is the field, or the pick button. */
    anchor?: RefObject<HTMLElement | null>
}

export interface AsyncSelectManyProps<T> extends AsyncSelectBase<T> {
    /** Lets the user choose several values. Each one is a chip in the field with its own remove button. */
    multiple: true
    value: readonly T[]
    onValueChange: (value: T[]) => void
}

/** The source of the options: a search that the app answers, or a list that the component holds. */
export type AsyncSelectSource<T> =
    | {
          /** Returns the options for a query, or a page of them. A scroll near the end of the list loads the next page. */
          load: AsyncLoad<T>
          items?: never
          filter?: never
      }
    | {
          load?: never
          /**
           * All the options. The component filters them immediately while the user types, with no
           * pause, no load and no line that says Searching.
           */
          items: readonly T[]
          /**
           * Whether an option matches the query. By default, an option matches when it contains
           * every typed word in its label, or in its detail when that is text.
           */
          filter?: (item: T, query: string) => boolean
      }

export type AsyncSelectProps<T> = (AsyncSelectOneProps<T> | AsyncSelectManyProps<T>) & AsyncSelectSource<T>

/**
 * A select with options from a search. After a pause in typing, the text goes to `load`. The select
 * ignores older answers and aborts a request that is still in progress. The last options stay in the
 * list during the next load. If a load fails, the list says so and lets the user try again.
 *
 * With one value, it looks like a select, and its popover holds the search box. With `multiple`, the
 * chosen values are chips in the field, each with its remove button, and Backspace removes the last
 * chip. The user then types the search in the field itself, and the list stays open while the user
 * picks values.
 *
 * A loader can return one page at a time (`{ items, next }`). A scroll near the end of the list then
 * loads the next page, and the line below the list says so. With `onCreate`, the end of the list
 * offers a new option when no option has the typed name.
 *
 * With `items` in place of `load`, it is a searchable select over a list that it holds. The typed
 * text filters the options immediately, by `filter` or by every word in the label or text detail of
 * an option. There is no pause, no load and no line that says Searching.
 *
 * - `itemMeta` puts a quiet figure at the end of a row, or a code with `monoMeta`. With
 *   `metaInValue`, it also shows at the end of the chosen value.
 * - `mono` puts labels that are codes in the code face, also in the chips.
 * - `disabled` and `readOnly` show the value without a list or remove buttons.
 *
 * The list is as wide as its longest row. Its minimum is the width of the field, and its maximum is
 * the width of the window minus a margin. Escape closes the list and has no effect outside it, so a
 * dialog around the field stays open.
 *
 * With one value, `pickButton` draws the closed select as an icon button, for a part that shows the
 * chosen value itself. `anchor` opens the list under that part.
 */
export function AsyncSelect<T>(props: AsyncSelectProps<T>) {
    const {
        id,
        load,
        items: local,
        filter: matches,
        itemKey,
        itemLabel,
        renderItem,
        itemDetail,
        itemMark,
        itemMeta,
        monoMeta = false,
        metaInValue = false,
        mono = false,
        disabled = false,
        readOnly = false,
        onCreate,
        debounce = 250,
        minQuery = 0,
        defaultOpen = false,
        defaultQuery = '',
        invalid = false,
        className,
        words: given,
    } = props
    const words = useWords(ASYNC_SELECT_PART, given)
    const [open, setOpen] = useState(defaultOpen)
    const [query, setQuery] = useState(defaultQuery)
    const [answer, setAnswer] = useState<AsyncAnswer<T>>(NO_ANSWER)
    const [attempt, setAttempt] = useState(0)
    const [creating, setCreating] = useState<'busy' | 'failed' | null>(null)
    const loadRef = useRef(load)
    const answerRef = useRef(answer)
    const asked = useRef('')
    const more = useRef<AbortController | null>(null)
    const listRef = useRef<HTMLDivElement | null>(null)
    const inputRef = useRef<HTMLInputElement | null>(null)
    const anchorRef = useRef<HTMLDivElement | null>(null)
    const [gate] = useState(createGate)
    // The values chosen now, so an option made meanwhile joins them rather than those at its press.
    const chosenRef = useRef<readonly T[]>(props.multiple === true ? props.value : [])
    useLayoutEffect(() => {
        if (props.multiple === true) chosenRef.current = props.value
    })
    useEffect(() => {
        loadRef.current = load
    }, [load])
    useLayoutEffect(() => {
        answerRef.current = answer
    }, [answer])

    const short = query.trim().length < minQuery
    const held = local !== undefined

    useEffect(() => {
        const run = loadRef.current
        if (!open || short || run === undefined) return
        const controller = new AbortController()
        const timer = setTimeout(
            () => {
                more.current?.abort()
                asked.current = query.trim()
                setAnswer((last) => ({ ...last, loading: 'first', failed: null }))
                // A load that throws at once fails like one that rejects later.
                Promise.resolve()
                    .then(() => run(query.trim(), controller.signal))
                    .then(
                        (page) => {
                            if (!controller.signal.aborted) setAnswer((last) => withPage(last, pageOf(page), 'first', itemKey))
                        },
                        (reason: unknown) => {
                            if (controller.signal.aborted) return
                            setAnswer((last) => ({ ...last, loading: null, failed: { at: 'first', reason: said(reason) } }))
                        },
                    )
            },
            attempt === 0 ? debounce : 0,
        )
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- the key is read as a page lands; a new key function must not search again
    }, [open, query, short, debounce, attempt, held])

    const loadMore = () => {
        const now = answerRef.current
        const run = loadRef.current
        if (!wantsMore(now) || now.next === undefined || run === undefined) return
        const controller = new AbortController()
        more.current?.abort()
        more.current = controller
        const cursor = now.next
        setAnswer((last) => ({ ...last, loading: 'more', failed: null }))
        // A load that throws at once fails like one that rejects later.
        Promise.resolve()
            .then(() => run(asked.current, controller.signal, cursor))
            .then(
                (page) => {
                    if (!controller.signal.aborted) setAnswer((last) => withPage(last, pageOf(page), 'more', itemKey))
                },
                (reason: unknown) => {
                    if (controller.signal.aborted) return
                    setAnswer((last) => ({ ...last, loading: null, failed: { at: 'more', reason: said(reason) } }))
                },
            )
    }

    // A page too short to scroll asks for the next at once, so a long list is never stuck at its first page.
    useEffect(() => {
        const list = listRef.current
        if (open && list !== null && wantsMore(answer) && nearEnd(list)) loadMore()
    })

    const known: AsyncAnswer<T> =
        local === undefined
            ? answer
            : {
                  ...NO_ANSWER,
                  answered: true,
                  items:
                      matches === undefined
                          ? filterLocal(local, query, itemLabel, itemDetail)
                          : local.filter((item) => matches(item, query.trim())),
              }
    const options = short || !known.answered ? [] : known.items
    const offered =
        onCreate !== undefined && !short && known.answered && known.loading !== 'first' && offersCreate(query, options, itemLabel)
    const items: (T | Creation)[] = offered ? [...options, new Creation(query.trim())] : [...options]
    const keyOf = (item: T | Creation) => (item instanceof Creation ? `create:${item.text}` : itemKey(item))
    const labelOf = (item: T | Creation) => (item instanceof Creation ? item.text : itemLabel(item))

    /**
     * Makes the typed option through the app and hands it on with whether nothing was picked
     * meanwhile, or says it could not. A press while one is being made does nothing.
     */
    const create = (text: string, then: (made: T, unpicked: boolean) => void) => {
        if (onCreate === undefined) return
        const ticket = gate.start()
        if (ticket === null) return
        setCreating('busy')
        Promise.resolve()
            .then(() => onCreate(text))
            .then(
                (made) => {
                    setCreating(null)
                    setQuery('')
                    then(made, gate.finish(ticket))
                },
                () => {
                    gate.fail()
                    setCreating('failed')
                },
            )
    }

    const retry = () => {
        if (answer.failed?.at === 'more') {
            setAnswer((last) => ({ ...last, failed: null }))
            loadMore()
        } else setAttempt((count) => count + 1)
    }

    const list = (
        <Combobox.List
            ref={listRef}
            onScroll={(event: UIEvent<HTMLDivElement>) => {
                if (nearEnd(event.currentTarget)) loadMore()
            }}
            className="max-h-80 overflow-y-auto overscroll-contain p-1 empty:hidden"
        >
            {(item: T | Creation) => (
                <Combobox.Item
                    key={keyOf(item)}
                    value={item}
                    className="group/option relative flex min-h-(--density-control) w-full cursor-default items-center gap-2 rounded-md py-0.5 pr-8 pl-2 text-sm outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground pointer-coarse:min-h-finger"
                >
                    {item instanceof Creation ? (
                        <>
                            <Plus
                                className="size-4 shrink-0 text-muted-foreground group-data-highlighted/option:text-accent-foreground"
                                aria-hidden
                            />
                            <span className="min-w-0 flex-1 truncate">{words.create(item.text)}</span>
                        </>
                    ) : (
                        <>
                            {renderItem !== undefined ? (
                                <span className="min-w-0 flex-1">{renderItem(item)}</span>
                            ) : (
                                <>
                                    {itemMark !== undefined && <Mark>{itemMark(item)}</Mark>}
                                    <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                                        <span className={cn('min-w-0 truncate', mono && 'font-mono')}>{itemLabel(item)}</span>
                                        {itemDetail !== undefined && (
                                            <span className="min-w-0 truncate font-mono text-xs text-muted-foreground group-data-highlighted/option:text-accent-foreground">
                                                {itemDetail(item)}
                                            </span>
                                        )}
                                    </span>
                                    {itemMeta !== undefined && <Meta mono={monoMeta}>{itemMeta(item)}</Meta>}
                                </>
                            )}
                            <Combobox.ItemIndicator className="absolute right-2 flex size-4 items-center justify-center">
                                <Check className="size-4" aria-hidden />
                            </Combobox.ItemIndicator>
                        </>
                    )}
                </Combobox.Item>
            )}
        </Combobox.List>
    )
    // The wait for a query's options shows once it has run `wait-shown`, timed from the first moment
    // without an answer across keys typed meanwhile, so an answer that comes sooner draws no wait.
    const slow = useBusyRelease(open && waitsForFirst(known, short), WAIT_SHOWN)
    const line = (
        <Note
            note={noteOf(known, { short, empty: items.length === 0, creating, slow })}
            minQuery={minQuery}
            words={words}
            onRetry={retry}
        />
    )
    // The line under an empty list is the combobox's own `Empty`, so Escape there closes the list
    // and stops; without it Base UI lets the key on to a dialog around the field, which then closes.
    const note = (
        <>
            <Combobox.Empty className="empty:hidden">{line}</Combobox.Empty>
            <Combobox.Status className="empty:hidden">{items.length > 0 && line}</Combobox.Status>
        </>
    )
    // As wide as its longest row, never narrower than the field nor wider than the window.
    const popup =
        'flex max-h-(--available-height) w-max max-w-[calc(100vw-2rem)] min-w-[max(var(--anchor-width),--spacing(72))] origin-(--transform-origin) flex-col overflow-hidden rounded-surface border border-border-strong bg-popover text-popover-foreground shadow-pop'
    const locked = disabled || readOnly
    const spinning = (slow && known.loading === 'first') || creating === 'busy'

    const shared = {
        items,
        filter: null,
        autoHighlight: true,
        inputValue: query,
        onInputValueChange: (next: string) => {
            setQuery(next)
            setAttempt(0)
            setCreating(null)
        },
        open,
        disabled,
        readOnly,
        itemToStringLabel: (item: unknown) => labelOf(item as T | Creation),
        isItemEqualToValue: (item: unknown, other: unknown) => keyOf(item as T | Creation) === keyOf(other as T | Creation),
    }

    if (props.multiple === true) {
        const chosen = props.value
        const onChange = props.onValueChange
        return (
            <Combobox.Root
                {...shared}
                multiple
                openOnInputClick
                value={[...chosen]}
                onValueChange={(next, details) => {
                    // Escape in a shut field would drop every chosen value at once; each chip's remove button and Backspace take them one by one.
                    if (details.reason === 'escape-key') return details.cancel()
                    const picked = next as (T | Creation)[]
                    const made = picked.find((item): item is Creation => item instanceof Creation)
                    const kept = picked.filter((item): item is T => !(item instanceof Creation))
                    if (made === undefined) {
                        gate.pick()
                        return onChange(kept)
                    }
                    create(made.text, (option) => onChange(withCreated(chosenRef.current, option, itemKey)))
                }}
                onOpenChange={(next, details) => {
                    // Picking keeps the list open, so several values are picked in a row.
                    if (!next && details.reason === 'item-press') return details.cancel()
                    setOpen(next)
                }}
            >
                <Combobox.InputGroup
                    ref={anchorRef}
                    aria-invalid={invalid || undefined}
                    className={cn(
                        'flex min-h-(--density-control) w-full min-w-0 flex-wrap items-center gap-1 rounded-control border border-input bg-field py-0.5 pr-1 pl-1 text-sm focus-within:border-ring focus-within:ring-1 focus-within:ring-ring max-md:min-h-finger',
                        invalid && ISSUE_WITHIN_EDGE.critical,
                        disabled && 'cursor-not-allowed bg-input/50 opacity-disabled',
                        className,
                    )}
                >
                    <Combobox.Chips className="contents">
                        {chosen.map((item) => (
                            <Combobox.Chip
                                key={itemKey(item)}
                                // A chip has no value to change, so read-only says nothing on it; the input says it.
                                aria-readonly={undefined}
                                aria-label={itemLabel(item)}
                                className={cn(
                                    'flex h-(--density-control-xs) max-w-full min-w-0 items-center gap-0.5 rounded-sm bg-muted pl-2 outline-none focus-within:bg-accent data-highlighted:bg-accent',
                                    locked ? 'pr-2' : 'pr-0.5',
                                )}
                            >
                                {itemMark !== undefined && <Mark>{itemMark(item)}</Mark>}
                                <span className={cn('min-w-0 truncate', mono && 'font-mono text-xs')}>{itemLabel(item)}</span>
                                {!locked && (
                                    <Combobox.ChipRemove
                                        aria-label={words.remove(itemLabel(item))}
                                        className="flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-hover hover:text-foreground"
                                    >
                                        <X className="size-3.5" aria-hidden />
                                    </Combobox.ChipRemove>
                                )}
                            </Combobox.Chip>
                        ))}
                        {/* Inside the chips, so Backspace in the empty field takes the last of them. */}
                        <Combobox.Input
                            id={id}
                            ref={inputRef}
                            placeholder={chosen.length === 0 ? words.placeholder : undefined}
                            aria-label={chosen.length === 0 ? undefined : words.search}
                            className={cn(
                                'h-(--density-control-xs) flex-1 bg-transparent px-1.5 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm',
                                locked && chosen.length > 0 ? 'w-0 min-w-0' : 'min-w-24',
                            )}
                        />
                    </Combobox.Chips>
                    {spinning && <Spinner className="size-3.5 shrink-0 text-muted-foreground" />}
                    {!locked && (
                        <Combobox.Trigger
                            aria-label={words.search}
                            className="flex size-(--density-control-xs) shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-hover"
                        >
                            <ChevronsUpDown className="size-4" aria-hidden />
                        </Combobox.Trigger>
                    )}
                </Combobox.InputGroup>
                <Combobox.Portal>
                    <Combobox.Positioner anchor={anchorRef} side="bottom" align="start" sideOffset={6} className="isolate z-popover">
                        <Combobox.Popup initialFocus={false} className={popup}>
                            {list}
                            {note}
                        </Combobox.Popup>
                    </Combobox.Positioner>
                </Combobox.Portal>
            </Combobox.Root>
        )
    }

    const value = props.value
    const onChange = props.onValueChange
    const pick = props.pickButton
    return (
        <Combobox.Root
            {...shared}
            value={value}
            onValueChange={(next) => {
                const picked = next as T | Creation | null
                if (picked instanceof Creation) return create(picked.text, (option, unpicked) => unpicked && onChange(option))
                gate.pick()
                onChange(picked)
            }}
            onOpenChange={setOpen}
        >
            {pick !== undefined ? (
                <Combobox.Trigger
                    id={id}
                    aria-label={pick.label}
                    title={pick.label}
                    className={cn(
                        'flex size-(--density-control-xs) shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:opacity-disabled [&_svg]:size-3.5',
                        className,
                    )}
                >
                    {pick.icon}
                </Combobox.Trigger>
            ) : (
                <Combobox.Trigger
                    id={id}
                    aria-invalid={invalid || undefined}
                    className={cn(
                        'flex h-(--density-control) w-full min-w-0 items-center gap-2 rounded-control border border-input bg-field px-2.5 text-left text-sm outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring max-md:min-h-finger',
                        INVALID_EDGE,
                        disabled && 'cursor-not-allowed bg-input/50 opacity-disabled',
                        className,
                    )}
                >
                    {value === null ? (
                        <span className="min-w-0 flex-1 truncate text-muted-foreground">{words.placeholder}</span>
                    ) : (
                        <span className="flex min-w-0 flex-1 items-center gap-2">
                            {itemMark !== undefined && <Mark>{itemMark(value)}</Mark>}
                            <span className={cn('min-w-0 shrink truncate', mono && 'font-mono')}>{itemLabel(value)}</span>
                            {itemDetail !== undefined && (
                                <span className="min-w-0 shrink-[2] truncate font-mono text-xs text-muted-foreground">
                                    {itemDetail(value)}
                                </span>
                            )}
                            {metaInValue && itemMeta !== undefined && (
                                <Meta mono={monoMeta} className="ml-auto">
                                    {itemMeta(value)}
                                </Meta>
                            )}
                        </span>
                    )}
                    {!locked && <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                </Combobox.Trigger>
            )}
            <Combobox.Portal>
                <Combobox.Positioner anchor={props.anchor} side="bottom" align="start" sideOffset={6} className="isolate z-popover">
                    <Combobox.Popup initialFocus={inputRef} className={popup}>
                        <div className="flex items-center gap-2 border-b border-border px-2.5">
                            <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                            <Combobox.Input
                                ref={inputRef}
                                placeholder={words.search}
                                aria-label={words.search}
                                className="h-9 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground max-md:min-h-finger md:text-sm"
                            />
                            {spinning && <Spinner className="size-3.5 text-muted-foreground" />}
                        </div>
                        {list}
                        {note}
                    </Combobox.Popup>
                </Combobox.Positioner>
            </Combobox.Portal>
        </Combobox.Root>
    )
}

/** An option's mark before its label, an icon sized as the rest of the field's. */
function Mark({ children }: { children: ReactNode }) {
    return (
        <span className="flex shrink-0 items-center text-muted-foreground group-data-highlighted/option:text-accent-foreground [&_svg]:size-4">
            {children}
        </span>
    )
}

/** A quiet figure or code at a row's end. */
function Meta({ mono, className, children }: { mono: boolean; className?: string; children: ReactNode }) {
    return (
        <span
            className={cn(
                'shrink-0 text-xs text-muted-foreground group-data-highlighted/option:text-accent-foreground',
                mono ? 'font-mono' : 'tabular-nums',
                className,
            )}
        >
            {children}
        </span>
    )
}

/** The line under the list (`noteOf`): what to type, that a search runs, that nothing matched, that more load, or that it failed. */
function Note({
    note,
    minQuery,
    words,
    onRetry,
}: {
    note: ReturnType<typeof noteOf>
    minQuery: number
    words: AsyncSelectWords
    onRetry: () => void
}) {
    const line = 'flex min-h-9 items-center gap-2 px-3 py-2 text-sm text-muted-foreground'
    if (note === 'typeMore') return <p className={line}>{words.typeMore(minQuery)}</p>
    if (note === 'createFailed') return <p className={cn(line, 'border-t border-border text-critical')}>{words.createFailed}</p>
    if (note === 'failed')
        return (
            <div className={cn(line, 'border-t border-border')}>
                <span className="min-w-0 flex-1 text-critical">{words.failed}</span>
                <button
                    type="button"
                    onClick={onRetry}
                    className="flex shrink-0 items-center gap-1 rounded-sm text-xs text-foreground hover:underline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                >
                    <RotateCw className="size-3.5" aria-hidden />
                    {words.retry}
                </button>
            </div>
        )
    if (note === 'loadingMore')
        return (
            <p className={cn(line, 'border-t border-border')}>
                <Spinner className="size-3.5" />
                {words.loadingMore}
            </p>
        )
    // Until the wait is slow the Searching line keeps its room unseen, so the list does not jump when it shows.
    if (note === 'searching' || note === 'waiting') return <p className={cn(line, note === 'waiting' && 'invisible')}>{words.loading}</p>
    if (note === 'empty') return <p className={line}>{words.empty}</p>
    return null
}
