'use client'

import { ArrowRight, RotateCw } from 'lucide-react'
import { useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { useWords } from '../lib/words'
import { useSearch } from '../hooks/use-search'
import { cn } from '../lib/cn'
import { composing } from '../lib/keys'
import { queryRanges, searchEntries, searchKey, searchWait, type SearchGroup, type SearchResult, type SearchSource } from '../lib/search'
import { GroupLabel } from './GroupLabel'
import { Highlight } from './Highlight'
import { SearchField } from './SearchField'
import { ShellPaletteOpen } from './shell-context'
import { Popover, PopoverContent } from './ui/popover'
import { Spinner } from './ui/spinner'
import { SEARCH_PART } from './Search.shared'

export { SEARCH_MESSAGES, SEARCH_PART, SEARCH_WORDS } from './Search.shared'

export type { SearchGroup, SearchResult, SearchSource } from '../lib/search'

export interface SearchWords {
    placeholder: string
    /** The name of the list of results for a screen reader. */
    results: string
    searching: string
    /** The text when nothing matches the query. */
    empty: (query: string) => string
    /** The text when the search fails. It gets the message of the error from the app's search. */
    failed: (reason: string) => string
    /** The button that tries a failed search again. */
    retry: string
    /** The number of characters that a search needs. It shows when the user types a shorter text. */
    tooShort: (minQuery: number) => string
    /** The link to the results page for the query. */
    seeAll: (query: string) => string
    clear: string
}

/** A row of the list a person can choose: a result, Retry, or the way to the results page, highlighted as every list of choices is. */
const OPTION =
    'group/search-option flex cursor-default items-center rounded-md px-2 py-1.5 text-sm select-none aria-selected:bg-accent aria-selected:text-accent-foreground'

/** A quiet ink in a row takes the highlight's own while its row is the active one: in the search's list or the palette's. */
const ON_ACTIVE = 'group-aria-selected/search-option:text-accent-foreground group-data-selected/command-item:text-accent-foreground'

const THUMB = {
    sm: 'size-8',
    md: 'size-10',
} as const

/** The status colors for the line under the title of a result. */
export type SearchDetailTone = 'critical' | 'warning' | 'good' | 'info'

const DETAIL_INK: Record<SearchDetailTone, string> = {
    critical: 'text-critical-ink',
    warning: 'text-warning-ink',
    good: 'text-good-ink',
    info: 'text-info-ink',
}

export interface SearchResultBodyProps {
    result: SearchResult
    /** The words to mark in the title and in the line under it. The result's own `matches` replace them. */
    query: string
    size?: keyof typeof THUMB
    /** The line under the title in place of the result's `detail`, such as a node with its own mark. */
    second?: ReactNode
    /** Shows the line under the title in a status color and not in the muted color. */
    detailTone?: SearchDetailTone
    /** Shows the muted fact at the end in a status color and not in the muted color. */
    metaTone?: SearchDetailTone
    /** Shows the title in the code face, for a result whose name is a code. */
    mono?: boolean
    /** Lets the title and the line under it wrap onto more lines, and not end in an ellipsis. */
    wrap?: boolean
    className?: string
}

/**
 * The content of one result in a row. It has the thumbnail or icon, the title with the words of the
 * query marked, and the line under it. A muted fact is at the end. The caller draws the row around it
 * (an option in a list, a link on a results page, an item in a palette).
 */
export function SearchResultBody({
    result,
    query,
    size = 'sm',
    second,
    detailTone,
    metaTone,
    mono = false,
    wrap = false,
    className,
}: SearchResultBodyProps) {
    const ink = detailTone === undefined ? cn('text-muted-foreground', ON_ACTIVE) : DETAIL_INK[detailTone]
    const line = wrap ? 'block break-words' : 'block truncate'
    const Icon = result.icon
    return (
        <span className={cn('flex min-w-0 flex-1 items-center gap-2.5', className)}>
            {result.artwork !== undefined && result.artwork !== null ? (
                <span
                    aria-hidden
                    className={cn(
                        'flex shrink-0 overflow-hidden bg-muted',
                        THUMB[size],
                        result.round === true ? 'rounded-full' : 'rounded-md',
                    )}
                >
                    {result.artwork}
                </span>
            ) : result.thumbnail !== undefined ? (
                <img
                    src={result.thumbnail}
                    alt=""
                    className={cn('shrink-0 bg-muted object-cover', THUMB[size], result.round === true ? 'rounded-full' : 'rounded-md')}
                />
            ) : (
                Icon !== undefined && (
                    <span
                        className={cn(
                            'flex shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground',
                            THUMB[size],
                            result.round === true && 'rounded-full',
                        )}
                    >
                        <Icon className="size-4" aria-hidden />
                    </span>
                )
            )}
            <span className="flex min-w-0 flex-1 flex-col">
                <Highlight
                    className={cn(line, size === 'md' && 'font-medium', mono && 'font-mono text-xs')}
                    text={result.title}
                    ranges={result.matches ?? queryRanges(result.title, query)}
                />
                {second !== undefined && second !== null ? (
                    <span className={cn(line, 'text-xs', ink)}>{second}</span>
                ) : (
                    result.detail !== undefined && (
                        <Highlight
                            className={cn(line, 'text-xs', ink)}
                            text={result.detail}
                            ranges={result.matches === undefined ? queryRanges(result.detail, query) : []}
                        />
                    )
                )}
            </span>
            {result.meta !== undefined && (
                <span
                    className={cn(
                        'shrink-0 text-xs',
                        metaTone === undefined ? cn('text-muted-foreground', ON_ACTIVE) : DETAIL_INK[metaTone],
                    )}
                >
                    {result.meta}
                </span>
            )}
        </span>
    )
}

export interface SearchPreviewProps {
    title: ReactNode
    detail?: ReactNode
    /** The address of a picture across the top of the pane. */
    picture?: string
    children?: ReactNode
    className?: string
}

/**
 * The content of the preview pane beside the results of a search, for one result. It shows the
 * picture across the pane, the title and the line under it. Below these is the app's own content,
 * such as a `DescriptionList` of facts.
 */
export function SearchPreview({ title, detail, picture, children, className }: SearchPreviewProps) {
    return (
        <div className={cn('flex min-w-0 flex-col gap-3', className)}>
            {picture !== undefined && <img src={picture} alt="" className="aspect-video w-full rounded-md bg-muted object-cover" />}
            <div className="flex min-w-0 flex-col gap-0.5">
                <p className="truncate font-medium">{title}</p>
                {detail !== undefined && <p className="text-xs text-muted-foreground">{detail}</p>}
            </div>
            {children}
        </div>
    )
}

export interface SearchGroupHeadingProps {
    group: SearchGroup
    className?: string
}

/** The heading of a group. It shows the number of matches when there are more than the list shows. */
export function SearchGroupHeading({ group, className }: SearchGroupHeadingProps) {
    const total = group.total ?? group.results.length
    return (
        <GroupLabel as="div" className={cn('flex items-baseline justify-between gap-2', className)}>
            <span className="truncate">{group.title}</span>
            {total > group.results.length && <span className="tabular-nums">{total}</span>}
        </GroupLabel>
    )
}

export interface SearchProps {
    search: SearchSource
    /** Opens a result that the user selects. The list then closes. */
    onOpen: (result: SearchResult, group: SearchGroup) => void
    /** Opens the full results page for the query. With it, the list has a link to that page at its end. */
    onSeeAll?: (query: string) => void
    /** The content of the pane beside the list for the highlighted result, where the popover has space. Null shows no pane. */
    renderPreview?: (result: SearchResult, group: SearchGroup) => ReactNode
    /** The text in the field, when the app controls it with `onQueryChange`. Otherwise the field keeps it, from `defaultQuery`. */
    query?: string
    onQueryChange?: (query: string) => void
    defaultQuery?: string
    /** Whether the results are open, when the app controls it with `onOpenChange`. Otherwise the field keeps it, from `defaultOpen`. */
    open?: boolean
    onOpenChange?: (open: boolean) => void
    defaultOpen?: boolean
    /** The time without typing, in milliseconds, before the search runs again. */
    debounce?: number
    /** The number of characters that the search needs before it runs. */
    minQuery?: number
    /** Whether `/` moves the focus to the field. Use it for only one field on a page. */
    shortcut?: boolean
    /**
     * The element that contains the results. The default is the body of the page. Give the element
     * that the search is over, such as a map. The results then also show in its full screen, and stay
     * inside it.
     */
    container?: HTMLElement | null
    className?: string
    words?: Partial<SearchWords>
}

/**
 * The search of a page, built on `SearchField`. While the user types, it calls the app's `search`,
 * and the results open in a popover under the field, in groups by kind. Each result has its thumbnail
 * or icon, its title with the words of the query marked, and a line under it. Where the popover has
 * space, a pane beside the list shows a preview of the highlighted result from `renderPreview`.
 *
 * The list opens when the user types, presses the field or presses the down arrow key. It does not
 * open on focus alone, so it stays closed when a dialog or the palette closes and returns the focus.
 * The arrow keys move through the results, and Enter opens the highlighted one through `onOpen`.
 * Escape closes the list, and a second Escape clears the field.
 *
 * With `onSeeAll`, the list ends in a link to the full results page, and Enter also opens it when no
 * result is highlighted. Inside a `Shell`, ⌘K or Ctrl+K opens the command palette over the results,
 * which then close.
 *
 * The app does the search. It answers at once or with a promise, and the component never downloads
 * data. The component asks for the first query at once, and for each change after a pause in typing.
 *
 * Results belong to their query. While the next answer loads, the last results stay in place and the
 * user cannot select them. They dim after the wait is longer than `wait-shown` (300 ms). If there are
 * no last results, the list shows then that it is searching. An answer that comes sooner shows
 * neither.
 *
 * A failed search shows a message (`words.failed`) with a Retry option in place of any earlier
 * results. Enter selects Retry as it selects a result.
 */
export function Search({
    search,
    onOpen,
    onSeeAll,
    renderPreview,
    query: given,
    onQueryChange,
    defaultQuery = '',
    open: openGiven,
    onOpenChange,
    defaultOpen = false,
    debounce,
    minQuery = 1,
    shortcut = true,
    container,
    className,
    words: wordsGiven,
}: SearchProps) {
    const words = useWords(SEARCH_PART, wordsGiven)
    const [queryHeld, setQueryHeld] = useState(defaultQuery)
    const query = given ?? queryHeld
    const setQuery = (next: string) => {
        if (given === undefined) setQueryHeld(next)
        onQueryChange?.(next)
    }
    const [openHeld, setOpenHeld] = useState(defaultOpen)
    const open = openGiven ?? openHeld
    const setOpen = (next: boolean) => {
        if (openGiven === undefined) setOpenHeld(next)
        onOpenChange?.(next)
    }

    // The shell's palette opens in the results' place, so they close as it opens.
    const paletteOpen = useContext(ShellPaletteOpen)
    useEffect(() => {
        if (paletteOpen && open) setOpen(false)
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- only the palette's opening closes the results
    }, [paletteOpen])

    const anchor = useRef<HTMLDivElement | null>(null)
    const popup = useRef<HTMLDivElement | null>(null)
    const id = useId()
    const listId = `${id}-results`
    const optionId = (index: number) => `${id}-option-${String(index)}`

    const answer = useSearch(search, query, { debounce, minQuery, enabled: open })
    // An earlier query's results stay while the next answer comes, out of reach at once and dimmed once the wait is slow.
    const { stale, searching, dimmed } = searchWait(answer, answer.slow)
    const failed = answer.state === 'failed'
    const listed = answer.groups.filter((group) => group.results.length > 0)
    const entries = stale ? [] : searchEntries(listed)
    const trimmed = query.trim()
    const seeAll = onSeeAll !== undefined && trimmed !== ''
    // The options before the way to the results page: the results, or Retry after a failure.
    const lead = failed ? 1 : entries.length
    const count = lead + (seeAll ? 1 : 0)

    // The highlight starts on the first result of each answer, so Enter opens the top match.
    const [highlight, setHighlight] = useState<{ groups: readonly SearchGroup[]; index: number }>({ groups: answer.groups, index: 0 })
    const highlighted = highlight.groups === answer.groups ? Math.min(highlight.index, count - 1) : count > 0 ? 0 : -1
    const move = (index: number) => setHighlight({ groups: answer.groups, index })

    const shown = open && trimmed.length >= minQuery
    const short = open && trimmed.length > 0 && !shown

    useEffect(() => {
        if (!shown || highlighted < 0) return
        document.getElementById(optionId(highlighted))?.scrollIntoView({ block: 'nearest' })
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- the id is stable for the component's life
    }, [shown, highlighted])

    const choose = (index: number) => {
        const entry = entries.at(index)
        if (failed && index === 0) answer.retry()
        else if (index < entries.length && entry !== undefined) {
            setOpen(false)
            onOpen(entry.result, entry.group)
        } else if (seeAll) {
            setOpen(false)
            onSeeAll(trimmed)
        }
    }

    const previewed = entries.at(highlighted >= 0 && highlighted < entries.length ? highlighted : 0)
    const preview = renderPreview !== undefined && previewed !== undefined ? renderPreview(previewed.result, previewed.group) : null
    const hasPreview = preview !== null && preview !== undefined

    return (
        <Popover
            open={shown || short}
            onOpenChange={(next, details) => {
                if (next) return
                const target = details.event?.target
                if (details.reason === 'outside-press' && target instanceof Node && anchor.current?.contains(target)) return
                setOpen(false)
            }}
        >
            <div ref={anchor} data-slot="search" className={cn('min-w-0', className)}>
                <SearchField
                    value={query}
                    onValueChange={(next) => {
                        setQuery(next)
                        setOpen(true)
                    }}
                    placeholder={words.placeholder}
                    shortcut={shortcut}
                    words={{ clear: words.clear }}
                    inputProps={{
                        role: 'combobox',
                        autoComplete: 'off',
                        'aria-autocomplete': 'list',
                        'aria-expanded': shown,
                        'aria-controls': shown ? listId : undefined,
                        'aria-activedescendant': shown && highlighted >= 0 ? optionId(highlighted) : undefined,
                        // Focus alone opens nothing, as focus a closing dialog gives back must not reopen the list.
                        onClick: () => setOpen(true),
                        onBlur: (event) => {
                            if (event.relatedTarget instanceof Node && popup.current?.contains(event.relatedTarget)) return
                            setOpen(false)
                        },
                        onKeyDown: (event) => {
                            if (composing(event)) return
                            const action = searchKey(event.key, highlighted, count, shown)
                            if (action === null) {
                                if (!shown && event.key === 'ArrowDown') setOpen(true)
                                return
                            }
                            event.preventDefault()
                            if (action.type === 'close') setOpen(false)
                            else if (action.type === 'move') move(action.index)
                            else choose(action.index)
                        },
                    }}
                />
            </div>
            <PopoverContent
                ref={popup}
                anchor={anchor}
                container={container}
                align="start"
                sideOffset={6}
                initialFocus={false}
                finalFocus={false}
                data-slot="search-results"
                className={cn(
                    '@container max-h-[min(30rem,var(--available-height))] min-w-(--anchor-width) gap-0 overflow-hidden p-0',
                    renderPreview === undefined ? 'w-[min(32rem,calc(100vw-2rem))]' : 'w-[min(46rem,calc(100vw-2rem))]',
                )}
            >
                {short ? (
                    <p role="status" className="px-3 py-2.5 text-sm text-muted-foreground">
                        {words.tooShort(minQuery)}
                    </p>
                ) : (
                    <div className="flex min-h-0 flex-1">
                        {/* A listbox holds only options and groups, so what the search says is before the list. */}
                        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                            {failed ? (
                                <p role="alert" className="px-3.5 pt-3.5 pb-1 text-sm text-muted-foreground">
                                    {words.failed(answer.reason)}
                                </p>
                            ) : (
                                listed.length === 0 && (
                                    <div className="flex items-center justify-center gap-2 px-4.5 py-7.5 text-sm text-muted-foreground">
                                        {answer.state === 'done' ? (
                                            words.empty(trimmed)
                                        ) : (
                                            // Until the wait is slow the line keeps its room unseen, so the list does not jump.
                                            <span className={cn('flex items-center gap-2', !searching && 'invisible')}>
                                                <Spinner className="text-faint" />
                                                {words.searching}
                                            </span>
                                        )}
                                    </div>
                                )
                            )}
                            <div
                                id={listId}
                                role="listbox"
                                aria-label={words.results}
                                aria-busy={stale}
                                // The way to the results page is an option too, drawn under the list so that it stays in view.
                                aria-owns={seeAll ? optionId(lead) : undefined}
                                className={cn(
                                    'flex min-w-0 scroll-fade-b flex-col gap-1 overflow-y-auto',
                                    failed ? 'px-1.5 pt-1 pb-1.5' : listed.length > 0 && 'min-h-0 flex-auto p-1.5',
                                )}
                            >
                                {listed.map((group) => (
                                    <div
                                        key={group.kind}
                                        role="group"
                                        aria-label={group.title}
                                        inert={stale}
                                        // Dimmed only once an answer is slow, so a quick one never flickers.
                                        className={cn('flex flex-col transition-opacity', dimmed && 'opacity-50')}
                                    >
                                        <SearchGroupHeading group={group} className="px-2 pt-1.5 pb-1" />
                                        {group.results.map((result) => {
                                            const index = entries.findIndex((entry) => entry.result === result)
                                            return (
                                                <div
                                                    key={result.id}
                                                    id={stale ? undefined : optionId(index)}
                                                    role="option"
                                                    aria-selected={!stale && index === highlighted}
                                                    className={OPTION}
                                                    onMouseDown={(event) => event.preventDefault()}
                                                    onMouseMove={() => {
                                                        if (index !== highlighted) move(index)
                                                    }}
                                                    onClick={() => choose(index)}
                                                >
                                                    <SearchResultBody result={result} query={trimmed} />
                                                </div>
                                            )
                                        })}
                                    </div>
                                ))}
                                {failed && (
                                    <div
                                        id={optionId(0)}
                                        role="option"
                                        aria-selected={highlighted === 0}
                                        className={cn(OPTION, 'gap-2.5')}
                                        onMouseDown={(event) => event.preventDefault()}
                                        onMouseMove={() => {
                                            if (highlighted !== 0) move(0)
                                        }}
                                        onClick={() => choose(0)}
                                    >
                                        <RotateCw className={cn('size-4 text-muted-foreground', ON_ACTIVE)} aria-hidden />
                                        {words.retry}
                                    </div>
                                )}
                            </div>
                        </div>
                        {hasPreview && (
                            <aside className="hidden w-[45%] shrink-0 overflow-y-auto border-l border-border p-3 @xl:block">
                                {preview}
                            </aside>
                        )}
                    </div>
                )}
                {seeAll && !short && (
                    <div className="border-t border-border p-1.5">
                        <div
                            id={optionId(lead)}
                            role="option"
                            aria-selected={highlighted === lead}
                            className="flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground select-none aria-selected:bg-accent aria-selected:text-accent-foreground"
                            onMouseDown={(event) => event.preventDefault()}
                            onMouseMove={() => {
                                if (highlighted !== lead) move(lead)
                            }}
                            onClick={() => choose(lead)}
                        >
                            <span className="min-w-0 flex-1 truncate">{words.seeAll(trimmed)}</span>
                            {dimmed && <Spinner className="text-faint" />}
                            <ArrowRight className="size-4 shrink-0" aria-hidden />
                        </div>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    )
}
