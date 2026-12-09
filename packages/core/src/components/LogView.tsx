'use client'

import { ArrowDown, Bug, CircleX, Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { literalRanges } from '../lib/search'
import { Highlight } from './Highlight'
import { TextLink } from './TextLink'
import { SearchField } from './SearchField'
import { Button } from './ui/button'
import { LOG_LEVELS, LOG_VIEW_PART, levelCounts, shownLines } from './LogView.shared'

export {
    LOG_LEVELS,
    LOG_VIEW_MESSAGES,
    LOG_VIEW_PART,
    LOG_VIEW_WORDS,
    levelCounts,
    shownLines,
    type LogLineFilter,
    type ShownLogLine,
} from './LogView.shared'

export type LogLevel = 'debug' | 'info' | 'warning' | 'error'

/** One line of a log. */
export interface LogLine {
    /** When it was written, already formatted: `14:02:11.204`. */
    at?: string
    level?: LogLevel
    /** Where it came from: a step, a service, a logger. */
    source?: string
    /** False keeps this line's source plain where `onSource` makes the others buttons. */
    sourceLink?: boolean
    /** A mark before the text, such as the fan-out item the line belongs to. */
    item?: string
    text: string
    /** Extras after the text in muted ink: `key=value` pairs, or one string as it is. */
    fields?: string | Readonly<Record<string, string | number | boolean>>
}

const LEVEL: Record<LogLevel, string> = {
    debug: 'text-terminal-faint',
    info: 'text-terminal-muted',
    warning: 'text-terminal-warning',
    error: 'text-terminal-critical',
}

/** A bar toggle while it is on. */
const PRESSED = 'aria-pressed:bg-muted aria-pressed:text-foreground'

/** A level toggle's icon and ink. */
const LEVEL_TOGGLE: Record<LogLevel, { icon: LucideIcon; ink: string }> = {
    debug: { icon: Bug, ink: 'text-muted-foreground' },
    info: { icon: Info, ink: 'text-info-ink' },
    warning: { icon: TriangleAlert, ink: 'text-warning-ink' },
    error: { icon: CircleX, ink: 'text-critical-ink' },
}

/** The words a log says, each with an English default. */
export interface LogViewWords {
    /** Said while the log has no lines. */
    empty: string
    /** The button that scrolls back to the newest line once the reader has scrolled away from it. */
    jump: string
    /** The bar's button that empties the log, with `onClear`. */
    clear: string
    /** The bar's toggle that folds repeated lines into one. */
    collapse: string
    /** The bar's search field, its hint and its name. */
    filter: string
    /** Said while the log has lines but the levels and the filter leave none. */
    noMatch: string
    /** What the level toggles are, as a group, for a screen reader. */
    levels: string
    /** Each level's toggle, before its count. */
    level: Record<LogLevel, string>
    /** A folded line's count, for a screen reader: how many times it was written. */
    repeated: (count: number) => string
}

/** A line's extras as written: `key=value` pairs joined by spaces. */
function fieldsText(fields: NonNullable<LogLine['fields']>): string {
    return typeof fields === 'string'
        ? fields
        : Object.entries(fields)
              .map(([key, value]) => `${key}=${String(value)}`)
              .join(' ')
}

export interface LogViewProps {
    lines: readonly LogLine[]
    follow?: boolean
    wrap?: boolean
    /** The search: its matches are marked, and with `filter` the lines that miss it are hidden. Held from outside with `onQueryChange`. */
    query?: string
    /** The search the log starts with when `query` is not given. */
    defaultQuery?: string
    /** Hears the search as it is typed in the bar's field, which shows given this or `defaultQuery`. */
    onQueryChange?: (query: string) => void
    /** Hides the lines whose text misses `query`, in place of marking the matches among every line. */
    filter?: boolean
    /** The levels shown, every one by default; a line of another is hidden. Held from outside with `onLevelsChange`. */
    levels?: readonly LogLevel[]
    /** The levels shown at the start when `levels` is not given. */
    defaultLevels?: readonly LogLevel[]
    /** Hears the levels shown as a toggle turns one on or off; the toggles, each with its count, show given this or `defaultLevels`. */
    onLevelsChange?: (levels: LogLevel[]) => void
    /** Folds every repeat of a line (its level, source, item and text) into its first, with a count. Held from outside with `onCollapseChange`. */
    collapse?: boolean
    /** Whether repeats start folded when `collapse` is not given. */
    defaultCollapse?: boolean
    /** Hears the bar's Collapse toggle, which shows given this or `defaultCollapse`. */
    onCollapseChange?: (collapse: boolean) => void
    /** Empties the log from a Clear button in the bar: the app drops its lines. */
    onClear?: () => void
    numbered?: boolean
    /** Rounds the log's corners; off for a log set edge to edge. */
    framed?: boolean
    /** Makes each line's source a button that hands it here, as a step's name opens that step. */
    onSource?: (source: string, line: LogLine) => void
    /** What the log shows while it has no lines, in place of `words.empty`. */
    empty?: ReactNode
    /** Called as a following log is left by the reader scrolling up, and as it is caught up again. */
    onFollowChange?: (following: boolean) => void
    className?: string
    words?: Partial<LogViewWords>
}

/**
 * A log on the terminal ground: time, level, source and text in columns, levels inked, lines
 * numbered. `follow` keeps the newest line in view as lines arrive, until the reader scrolls up;
 * `query` marks its matches. Long lines wrap when `wrap` is set and scroll sideways otherwise;
 * wrapped in a narrow log, as on a phone, a line's time, level and source stand over its text.
 * It is set in the terminal face, `--typeface-terminal`, whose Nerd Font icons a line can carry.
 * `framed={false}` drops its rounded corners, for a log set edge to edge in a dock or a panel.
 * `onSource` makes each line's source a button, so a step's name opens that step, save a line
 * with `sourceLink: false`. With no lines it says `words.empty`, or shows `empty` in its place. A
 * following log the reader scrolls up from shows `words.jump`, which brings the newest line back;
 * `onFollowChange` tells the app as it is left and caught up. A line's `item` marks the text, and its
 * `fields` follow it in muted ink. Every line keeps the columns any line has, so they stay aligned.
 *
 * As a console, a bar over the log holds what the app lets the reader change: a Clear button
 * (`onClear`), a Collapse toggle that folds repeats into one line with a count (`collapse`), a
 * search field (`query`) that with `filter` hides the lines that miss it, and a toggle for each level
 * with how many lines it holds (`levels`). Each shows once its handler or its `default` is given.
 * On a phone each level toggle is a finger wide, so its hit area stays inside the bar even where a
 * framed log stands flush against a pane's edge.
 */
export function LogView({
    lines,
    follow = false,
    wrap = false,
    query: heldQuery,
    defaultQuery,
    onQueryChange,
    filter = false,
    levels: heldLevels,
    defaultLevels,
    onLevelsChange,
    collapse: heldCollapse,
    defaultCollapse,
    onCollapseChange,
    onClear,
    numbered = true,
    framed = true,
    onSource,
    empty,
    onFollowChange,
    className,
    words: given,
}: LogViewProps) {
    const words = useWords(LOG_VIEW_PART, given)
    const [ownQuery, setOwnQuery] = useState(defaultQuery ?? '')
    const query = heldQuery ?? ownQuery
    const changeQuery = (next: string) => {
        if (heldQuery === undefined) setOwnQuery(next)
        onQueryChange?.(next)
    }
    const [ownLevels, setOwnLevels] = useState<readonly LogLevel[]>(defaultLevels ?? LOG_LEVELS)
    const levels = heldLevels ?? ownLevels
    const toggleLevel = (level: LogLevel, on: boolean) => {
        const next = LOG_LEVELS.filter((each) => (each === level ? on : levels.includes(each)))
        if (heldLevels === undefined) setOwnLevels(next)
        onLevelsChange?.(next)
    }
    const [ownCollapse, setOwnCollapse] = useState(defaultCollapse ?? false)
    const collapse = heldCollapse ?? ownCollapse
    const changeCollapse = (next: boolean) => {
        if (heldCollapse === undefined) setOwnCollapse(next)
        onCollapseChange?.(next)
    }
    const shown = useMemo(() => shownLines(lines, { levels, query, filter, collapse }), [lines, levels, query, filter, collapse])
    const counts = useMemo(() => levelCounts(lines), [lines])
    const bar = {
        clear: onClear !== undefined,
        collapse: onCollapseChange !== undefined || defaultCollapse !== undefined,
        search: onQueryChange !== undefined || defaultQuery !== undefined,
        levels: onLevelsChange !== undefined || defaultLevels !== undefined,
    }
    // Debug lines are rare in a console: their toggle shows only while there are some, or while it hides them.
    const toggled = LOG_LEVELS.filter((level) => level !== 'debug' || counts.debug > 0 || !levels.includes('debug'))
    const scroller = useRef<HTMLDivElement>(null)
    const pinned = useRef(true)
    const [away, setAway] = useState(false)
    const told = useRef(onFollowChange)
    told.current = onFollowChange
    useEffect(() => {
        const element = scroller.current
        if (element === null) return
        // Lines that no longer fill the box (a filter took some away) leave nothing to be away from.
        if (!pinned.current && element.scrollHeight - element.clientHeight < 8) {
            pinned.current = true
            if (follow) {
                setAway(false)
                told.current?.(true)
            }
        }
        if (follow && pinned.current) element.scrollTop = element.scrollHeight
    }, [follow, shown])
    const columns = {
        at: lines.some((line) => line.at !== undefined),
        level: lines.some((line) => line.level !== undefined),
        source: lines.some((line) => line.source !== undefined),
    }
    const toEnd = () => {
        const element = scroller.current
        if (element === null) return
        element.scrollTop = element.scrollHeight
        pinned.current = true
        setAway(false)
        told.current?.(true)
    }
    return (
        <div className={cn('relative flex min-h-0 flex-col', className)}>
            {(bar.clear || bar.collapse || bar.search || bar.levels) && (
                <div data-slot="log-bar" className={cn('flex flex-wrap items-center gap-1.5 pb-1.5', !framed && 'px-2 pt-1.5')}>
                    {bar.clear && (
                        <Button variant="outline" size="xs" onClick={onClear}>
                            {words.clear}
                        </Button>
                    )}
                    {bar.collapse && (
                        <Button
                            variant="outline"
                            size="xs"
                            aria-pressed={collapse}
                            onClick={() => changeCollapse(!collapse)}
                            className={PRESSED}
                        >
                            {words.collapse}
                        </Button>
                    )}
                    <span className="flex-1" />
                    {bar.search && (
                        <SearchField
                            value={query}
                            onValueChange={changeQuery}
                            placeholder={words.filter}
                            shortcut={false}
                            className="h-(--density-control-sm) w-44 max-w-full text-xs"
                        />
                    )}
                    {bar.levels && (
                        <div role="group" aria-label={words.levels} className="flex items-center gap-0.5">
                            {toggled.map((level) => {
                                const { icon: Icon, ink } = LEVEL_TOGGLE[level]
                                return (
                                    <Button
                                        key={level}
                                        variant="ghost"
                                        size="xs"
                                        data-level={level}
                                        aria-pressed={levels.includes(level)}
                                        onClick={() => toggleLevel(level, !levels.includes(level))}
                                        className={cn('gap-1 px-1.5 tabular-nums max-md:min-w-finger', PRESSED)}
                                    >
                                        <Icon aria-hidden className={cn(levels.includes(level) ? ink : 'text-faint')} />
                                        <span className="sr-only">{words.level[level]}</span>
                                        {counts[level].toLocaleString()}
                                    </Button>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}
            <div
                ref={scroller}
                tabIndex={0}
                onScroll={(event) => {
                    const element = event.currentTarget
                    const atEnd = element.scrollHeight - element.scrollTop - element.clientHeight < 8
                    if (atEnd === pinned.current) return
                    pinned.current = atEnd
                    if (follow) {
                        setAway(!atEnd)
                        told.current?.(atEnd)
                    }
                }}
                className={cn(
                    'min-h-0 flex-1 overflow-auto bg-terminal py-2 font-mono text-xs leading-5 text-terminal-foreground outline-none [--typeface-mono:var(--typeface-terminal)] focus-visible:ring-focus focus-visible:ring-ring',
                    framed && 'rounded-surface',
                    wrap && '@container',
                )}
            >
                {lines.length === 0 && <div className="px-3 text-terminal-muted">{empty ?? words.empty}</div>}
                {lines.length > 0 && shown.length === 0 && <div className="px-3 text-terminal-muted">{words.noMatch}</div>}
                {/* Wrapped in a narrow log, each line's time, level and source fold onto a line of their own over its text. */}
                <table className={cn('border-separate border-spacing-0', wrap ? 'w-full @max-lg:block' : 'min-w-full')}>
                    <tbody className={cn(wrap && '@max-lg:block')}>
                        {shown.map(({ line, index, count }) => (
                            <tr
                                key={index}
                                data-slot="log-line"
                                data-level={line.level}
                                className={cn(
                                    'align-top hover:bg-terminal-bar [&>td:first-child]:pl-3',
                                    wrap && '@max-lg:flex @max-lg:flex-wrap @max-lg:pb-1',
                                )}
                            >
                                {numbered && (
                                    <td
                                        data-slot="log-number"
                                        className="w-10 pr-3 pl-3 text-right text-terminal-faint tabular-nums select-none"
                                    >
                                        {index + 1}
                                    </td>
                                )}
                                {columns.at && (
                                    <td data-slot="log-at" className="pr-3 whitespace-nowrap text-terminal-muted tabular-nums">
                                        {line.at}
                                    </td>
                                )}
                                {columns.level && (
                                    <td
                                        data-slot="log-level"
                                        className={cn(
                                            'w-14 pr-3 whitespace-nowrap uppercase',
                                            line.level !== undefined && LEVEL[line.level],
                                        )}
                                    >
                                        {line.level === 'warning' ? 'warn' : line.level}
                                    </td>
                                )}
                                {columns.source && (
                                    <td data-slot="log-source" className="pr-3 whitespace-nowrap text-terminal-accent">
                                        {line.source === undefined ? null : onSource === undefined || line.sourceLink === false ? (
                                            line.source
                                        ) : (
                                            <TextLink variant="quiet" onPress={() => onSource(line.source as string, line)}>
                                                {line.source}
                                            </TextLink>
                                        )}
                                    </td>
                                )}
                                <td
                                    data-slot="log-text"
                                    className={cn(
                                        'w-full pr-3',
                                        wrap ? '[overflow-wrap:anywhere] whitespace-pre-wrap @max-lg:basis-full' : 'whitespace-pre',
                                        wrap && (numbered ? '@max-lg:pl-10' : '@max-lg:pl-3'),
                                        line.level === 'error' && 'text-terminal-critical',
                                    )}
                                >
                                    {line.item !== undefined && (
                                        <span data-slot="log-item" className="mr-2 text-terminal-accent">
                                            [{line.item}]
                                        </span>
                                    )}
                                    <Highlight text={line.text} ranges={literalRanges(line.text, query)} tone="terminal" />
                                    {line.fields !== undefined && (
                                        <span data-slot="log-fields" className="ml-2 text-terminal-faint">
                                            {fieldsText(line.fields)}
                                        </span>
                                    )}
                                    {count > 1 && (
                                        <span
                                            data-slot="log-count"
                                            role="img"
                                            aria-label={words.repeated(count)}
                                            className="ml-2 rounded-full bg-terminal-bar px-1.5 text-terminal-muted tabular-nums"
                                        >
                                            {count.toLocaleString()}
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {follow && away && (
                <button
                    type="button"
                    onClick={toEnd}
                    className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-terminal-bar px-3 py-1 font-sans text-xs text-terminal-foreground shadow-pop outline-none hover:bg-terminal-muted/30 focus-visible:ring-focus focus-visible:ring-ring"
                >
                    <ArrowDown className="size-3.5" aria-hidden />
                    {words.jump}
                </button>
            )}
        </div>
    )
}
