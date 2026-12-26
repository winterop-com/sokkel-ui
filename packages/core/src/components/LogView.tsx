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
    /** The time when it was written, already formatted: `14:02:11.204`. */
    at?: string
    level?: LogLevel
    /** The source of the line, such as a step, a service or a logger. */
    source?: string
    /** With `false`, this line's source stays plain text when `onSource` makes the others buttons. */
    sourceLink?: boolean
    /** A mark before the text, such as the fan-out item of the line. */
    item?: string
    text: string
    /** Extra data after the text in muted ink: `key=value` pairs, or one string shown as given. */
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

/** The words of a log, each with an English default. */
export interface LogViewWords {
    /** The text while the log has no lines. */
    empty: string
    /** The button that scrolls back to the newest line after the reader has scrolled away from it. */
    jump: string
    /** The button in the bar that empties the log, with `onClear`. */
    clear: string
    /** The toggle in the bar that folds repeated lines into one. */
    collapse: string
    /** The bar's search field: its placeholder and its name. */
    filter: string
    /** The text while the log has lines, but the levels and the filter hide all of them. */
    noMatch: string
    /** The name of the group of level toggles, for a screen reader. */
    levels: string
    /** Each level's toggle, before its count. */
    level: Record<LogLevel, string>
    /** The count of a folded line, for a screen reader: the number of times that it was written. */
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
    /**
     * The search, when the app controls it with `onQueryChange`. The log marks the matches. With
     * `filter`, it hides the lines that do not match.
     */
    query?: string
    /** The search the log starts with when `query` is not given. */
    defaultQuery?: string
    /** Called with the search during typing in the bar's field. The field shows when this or `defaultQuery` is given. */
    onQueryChange?: (query: string) => void
    /** Hides the lines whose text does not match `query`. Without it, all lines show and the matches have marks. */
    filter?: boolean
    /**
     * The shown levels, when the app controls them with `onLevelsChange`. The default is all
     * levels. The log hides a line with another level.
     */
    levels?: readonly LogLevel[]
    /** The levels shown at the start when `levels` is not given. */
    defaultLevels?: readonly LogLevel[]
    /**
     * Called with the shown levels when a toggle turns one on or off. The toggles, each with its
     * count, show when this or `defaultLevels` is given.
     */
    onLevelsChange?: (levels: LogLevel[]) => void
    /**
     * Folds each repeat of a line (with the same level, source, item and text) into the first one,
     * with a count. The app controls it with `onCollapseChange`.
     */
    collapse?: boolean
    /** Whether repeats start folded when `collapse` is not given. */
    defaultCollapse?: boolean
    /** Called when a person presses the bar's Collapse toggle. The toggle shows when this or `defaultCollapse` is given. */
    onCollapseChange?: (collapse: boolean) => void
    /** Empties the log, from a Clear button in the bar. The app must remove its lines. */
    onClear?: () => void
    numbered?: boolean
    /** Makes the log's corners round. Turn it off for a log that goes edge to edge. */
    framed?: boolean
    /** Makes the source of each line a button that calls this with the source. For example, a step's name can open that step. */
    onSource?: (source: string, line: LogLine) => void
    /** The content of the log while it has no lines, in place of `words.empty`. */
    empty?: ReactNode
    /** Called when the reader scrolls up and the log stops following, and when it follows again. */
    onFollowChange?: (following: boolean) => void
    className?: string
    words?: Partial<LogViewWords>
}

/**
 * A log on the terminal background, with the time, level, source and text in columns. The levels
 * have colors, and the lines have numbers. Every line has the same columns, if any line uses them,
 * so that they stay aligned. A line's `item` is a mark before the text, and its `fields` are after
 * the text in muted ink. With no lines, the log shows `words.empty`, or `empty` in its place.
 *
 * `follow` keeps the newest line in view when lines arrive, until the reader scrolls up. The log
 * then shows `words.jump`, which goes back to the newest line. `onFollowChange` tells the app when
 * the log stops following and when it follows again. `query` marks its matches.
 *
 * Long lines wrap with `wrap`, and otherwise scroll sideways. When lines wrap in a narrow log, as
 * on a phone, the time, level and source of a line are above its text. The log uses the terminal
 * face, `--typeface-terminal`, and a line can contain its Nerd Font icons.
 *
 * `framed={false}` removes the round corners, for a log that goes edge to edge in a dock or a
 * panel. `onSource` makes the source of each line a button, so that a step's name can open that
 * step. A line with `sourceLink: false` keeps plain text.
 *
 * A bar above the log, as in a console, has the controls that the app gives to the reader:
 * - A Clear button (`onClear`).
 * - A Collapse toggle that folds repeats into one line with a count (`collapse`).
 * - A search field (`query`). With `filter`, it hides the lines that do not match.
 * - A toggle for each level, with its number of lines (`levels`).
 *
 * Each control shows when its handler or its `default` prop is given. On a phone, each level toggle
 * is as wide as a touch target. Thus its hit area stays inside the bar, also when a framed log
 * touches the edge of a pane.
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
