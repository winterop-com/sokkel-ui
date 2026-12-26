'use client'

import { ChevronDown, Hash, Lock, Plus } from 'lucide-react'
import { useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { stepTo } from '../lib/reorder'
import type { ChannelOrderPress } from './channel-order'
import { DragPartsContext } from './drag-parts'
import type { RailDrop } from './Rail'
import type { KindColor } from '../lib/kind'
import { useWords } from '../lib/words'
import { Count } from './Count'
import { Link } from './Link'
import { PersonAvatar, PresenceDot, type Presence } from './PersonAvatar'
import { usePanelSize } from '../hooks/use-panel-size'
import { ResizeHandle } from './ResizeHandle'
import { SearchField } from './SearchField'
import { CHANNEL_LIST_PART } from './ChannelList.shared'

export { CHANNEL_LIST_MESSAGES, CHANNEL_LIST_PART, CHANNEL_LIST_WORDS } from './ChannelList.shared'

export type { Presence } from './PersonAvatar'

/** One entry in the list: a channel, or a conversation with people. */
export interface ChannelEntry {
    id: string
    /** The name of a channel without the `#`, or the people in a conversation. */
    label: string
    kind: 'channel' | 'private' | 'direct'
    /** For `direct`: the person, as a small round avatar with their initials. The default name is the label. */
    person?: { name?: string; initials?: string; color?: KindColor; image?: string }
    /** For `direct`: the app's own picture or initials, in a small square. It replaces the avatar from `person`. */
    avatar?: ReactNode
    /** For `direct`: whether the other person is present, as a dot at the corner of the avatar. */
    presence?: Presence
    /** Has unread messages. The entry then has the foreground weight. */
    unread?: boolean
    /** The number of messages that name the user or go only to the user. */
    mentions?: number
    /** Muted: never bold, and always faint. */
    muted?: boolean
    href?: string
    /**
     * Makes the entry a drop target for things that the user drags on the page, such as a file onto
     * a conversation. It says which things the entry takes, and what to do on a drop. It works
     * inside a `RailDrops`, as for a rail entry. The row has a ring while a thing that it takes is
     * over it.
     */
    drop?: RailDrop
}

/** A place above the sections, such as threads or saved messages, with a count of its new items. */
export interface ChannelPlace {
    id: string
    label: string
    icon: ReactNode
    count?: number
}

export interface ChannelSection {
    id: string
    title: string
    /**
     * Shows before the title, such as a star for the starred entries. The fold chevron replaces it
     * while the pointer is on the head or the section is folded.
     */
    icon?: ReactNode
    entries: readonly ChannelEntry[]
    /** Adds a button at the end of the section, for a new channel or message. */
    onAdd?: () => void
    /**
     * Lets the user put the entries of the section in order, such as the pinned or the starred ones.
     * The user drags an entry to a new place, or moves the focused one with Alt (Option) and the up
     * and down arrows. `from` is the old place of the entry. Both places are among `entries`.
     */
    onMove?: (from: number, to: number) => void
}

export interface ChannelListWords {
    add: (section: string) => string
    collapse: (section: string) => string
    mentions: (count: number) => string
    presence: Record<Presence, string>
    /** The placeholder and the name of the find field. */
    find: string
    clear: string
    /** The text when nothing matches the text in the find field. */
    nothing: string
    resize: string
    /** The announcement after a move of an entry from the keyboard. The new place counts from 1. */
    moved: (entry: string, place: number, count: number) => string
}

const ROW =
    'flex h-(--density-channel-row) w-full items-center gap-2 rounded-md px-2 text-left text-sm outline-none focus-visible:ring-focus focus-visible:ring-ring/50'

/** The open row's wash, with the avatar ring following the ground under it. */
const OPEN = 'bg-accent font-medium text-accent-foreground [--avatar-ring:var(--color-accent)]'
const HOVER = 'hover:bg-hover'

export interface ChannelListProps {
    sections: readonly ChannelSection[]
    places?: readonly ChannelPlace[]
    active?: string
    onSelect?: (id: string) => void
    /** The name of the workspace, or a menu that changes it. Its head aligns with the shell's top bar. */
    title?: ReactNode
    /** Buttons at the end of the head, such as one for a new message. */
    actions?: ReactNode
    /** The app's own content above the sections and below the head. */
    header?: ReactNode
    /** Shows the find field below the header. */
    find?: boolean
    /** The text in the find field, when the app controls it with `onQueryChange`. */
    query?: string
    onQueryChange?: (query: string) => void
    /** The ids of the folded sections, when the app controls them with `onFoldedChange`. */
    folded?: readonly string[]
    /** The sections that are folded at the start, when the list controls the folds itself. */
    defaultFolded?: readonly string[]
    onFoldedChange?: (folded: string[]) => void
    /** The width in pixels, when the app controls it with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether the user can drag the right edge to resize the list. */
    resizable?: boolean
    minSize?: number
    maxSize?: number
    /**
     * The width in pixels at the start, and after a double click on the edge. Without it, the class
     * sets the width, and a controlled size returns to 256.
     */
    defaultSize?: number
    className?: string
    words?: Partial<ChannelListWords>
}

/**
 * The channels and conversations of a chat, in sections that fold. Each section can have its own
 * icon. A channel has `#`, or a lock when it is private. A conversation has a small round picture of
 * the person, and a dot for the person's presence. An entry with unread messages has the foreground
 * weight, an entry that names the user has a count, and a muted entry is faint.
 *
 * The open entry has a light ground. `places` come first, above the sections: threads, activity,
 * saved messages.
 *
 * With `find`, a field at the top filters every section to the entries whose name contains the typed
 * text. This includes folded sections. A folded section still shows its open entry and the entries
 * that name the user.
 *
 * Inside a `RailDrops`, an entry with a `drop` is a drop target for things from the page, such as a
 * file onto a conversation.
 *
 * A section with `onMove` is in the user's own order. The user drags an entry to a new place, and a
 * finger must first hold it for a moment. Alt (Option) with the up and down arrows moves the focused
 * entry, and the focus follows it. The drag engine loads only for a list with such a section.
 *
 * The user drags the right edge to resize the list, as with the left edge of `SidePanel`. A double
 * click on the edge restores the width. By default, the list controls its own width. It starts at
 * `defaultSize`, or at the width from the caller's class. With `size` and `onSizeChange`, the app
 * controls the width, and `resizable={false}` keeps it fixed. In the shell's drawer on a narrow
 * window, there is no edge to drag.
 */
export function ChannelList({
    sections,
    places,
    active,
    onSelect,
    title,
    actions,
    header,
    find = false,
    query: heldQuery,
    onQueryChange,
    folded: heldFolded,
    defaultFolded = [],
    onFoldedChange,
    size,
    onSizeChange,
    resizable = true,
    minSize = 200,
    maxSize = 480,
    defaultSize,
    className,
    words: given,
}: ChannelListProps) {
    const list = useRef<HTMLElement>(null)
    const held = usePanelSize({ size, onSizeChange, rest: defaultSize, fallback: 256, min: minSize, max: maxSize })
    const words = useWords(CHANNEL_LIST_PART, given)
    const [ownFolded, setOwnFolded] = useState<readonly string[]>(defaultFolded)
    const [ownQuery, setOwnQuery] = useState('')
    const folds = heldFolded ?? ownFolded
    const query = heldQuery ?? ownQuery
    const needle = query.trim().toLowerCase()
    const setQuery = (next: string) => {
        if (heldQuery === undefined) setOwnQuery(next)
        onQueryChange?.(next)
    }
    const toggle = (id: string) => {
        const next = folds.includes(id) ? folds.filter((other) => other !== id) : [...folds, id]
        if (heldFolded === undefined) setOwnFolded(next)
        onFoldedChange?.(next)
    }
    const orderLayer = useChannelOrder(sections.some((section) => section.onMove !== undefined))
    const [said, setSaid] = useState('')
    const refocus = useRef<string | null>(null)
    useLayoutEffect(() => {
        if (refocus.current === null) return
        list.current?.querySelector<HTMLElement>(`[data-entry="${CSS.escape(refocus.current)}"]`)?.focus()
        refocus.current = null
    })
    /** Moves the focused entry a place with Alt and an arrow, the focus following it. */
    const stepKeys = (section: ChannelSection, entry: ChannelEntry) => (event: KeyboardEvent<HTMLElement>) => {
        if (section.onMove === undefined || !event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
        event.preventDefault()
        const from = section.entries.findIndex((each) => each.id === entry.id)
        const to = stepTo(from, event.key === 'ArrowUp' ? -1 : 1, section.entries.length)
        if (from === -1 || to === undefined) return
        refocus.current = entry.id
        section.onMove(from, to)
        setSaid(words.moved(entry.label, to + 1, section.entries.length))
    }
    const shownSections = sections
        .map((section) => {
            const open = !folds.includes(section.id)
            const entries =
                needle !== ''
                    ? section.entries.filter((entry) => entry.label.toLowerCase().includes(needle))
                    : open
                      ? section.entries
                      : section.entries.filter((entry) => entry.id === active || (entry.mentions ?? 0) > 0)
            return { section, open: open || needle !== '', entries }
        })
        .filter(({ entries }) => needle === '' || entries.length > 0)
    return (
        <>
            <nav
                ref={list}
                className={cn(
                    'flex min-h-0 shrink-0 flex-col bg-sidebar text-sidebar-foreground [--avatar-ring:var(--color-sidebar)]',
                    className,
                )}
                style={held.style === undefined ? undefined : { width: held.style }}
            >
                {(title !== undefined || actions !== undefined) && (
                    <div className="flex h-shell-top shrink-0 items-center gap-2 border-b border-border-strong pr-2 pl-3">
                        <div className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</div>
                        {actions !== undefined && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
                    </div>
                )}
                {header}
                {find && (
                    <div className="shrink-0 px-2 pt-2">
                        <SearchField
                            value={query}
                            onValueChange={setQuery}
                            placeholder={words.find}
                            shortcut={false}
                            words={{ clear: words.clear }}
                        />
                    </div>
                )}
                <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
                    {needle === '' && places !== undefined && places.length > 0 && (
                        <ul className="mb-2 flex flex-col gap-px border-b border-border pb-2">
                            {places.map((place) => (
                                <li key={place.id}>
                                    <button
                                        type="button"
                                        aria-current={place.id === active ? 'page' : undefined}
                                        onClick={() => onSelect?.(place.id)}
                                        className={cn(
                                            ROW,
                                            '[&_svg]:size-4',
                                            place.id === active ? OPEN : cn(HOVER, 'text-muted-foreground hover:text-foreground'),
                                        )}
                                    >
                                        <span className="flex size-5 shrink-0 items-center justify-center">{place.icon}</span>
                                        <span className="min-w-0 flex-1 truncate">{place.label}</span>
                                        {(place.count ?? 0) > 0 && <span className="text-xs font-medium tabular-nums">{place.count}</span>}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {needle !== '' && shownSections.length === 0 && (
                        <p className="px-2 py-1.5 text-sm text-muted-foreground">{words.nothing}</p>
                    )}
                    {shownSections.map(({ section, open, entries }) => (
                        <section key={section.id} className="mb-2">
                            <div className="group/section flex items-center gap-1">
                                <button
                                    type="button"
                                    aria-expanded={open}
                                    aria-label={words.collapse(section.title)}
                                    onClick={() => toggle(section.id)}
                                    className={cn(ROW, 'min-w-0 flex-1 font-medium text-muted-foreground hover:text-foreground')}
                                >
                                    <span className="flex size-5 shrink-0 items-center justify-center [&_svg]:size-4">
                                        {section.icon !== undefined && open && (
                                            <span className="flex group-focus-within/section:hidden group-hover/section:hidden" aria-hidden>
                                                {section.icon}
                                            </span>
                                        )}
                                        <ChevronDown
                                            className={cn(
                                                'shrink-0 transition-transform',
                                                !open && '-rotate-90',
                                                section.icon !== undefined &&
                                                    open &&
                                                    'hidden group-focus-within/section:block group-hover/section:block',
                                            )}
                                            aria-hidden
                                        />
                                    </span>
                                    <span className="truncate">{section.title}</span>
                                </button>
                                {section.onAdd !== undefined && (
                                    <button
                                        type="button"
                                        aria-label={words.add(section.title)}
                                        title={words.add(section.title)}
                                        onClick={section.onAdd}
                                        className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 outline-none group-hover/section:opacity-100 hover:bg-hover hover:text-foreground focus-visible:opacity-100 focus-visible:ring-focus focus-visible:ring-ring/50"
                                    >
                                        <Plus className="size-3.5" aria-hidden />
                                    </button>
                                )}
                            </div>
                            {section.onMove !== undefined && orderLayer !== undefined && needle === '' && open ? (
                                <orderLayer.ChannelOrder
                                    ids={entries.map((entry) => entry.id)}
                                    label={(id) => entries.find((entry) => entry.id === id)?.label ?? id}
                                    onMove={section.onMove}
                                >
                                    <ul className="flex flex-col gap-px">
                                        {entries.map((entry) => (
                                            <orderLayer.ChannelOrderItem key={entry.id} id={entry.id}>
                                                {(drag) => (
                                                    <Entry
                                                        entry={entry}
                                                        active={entry.id === active}
                                                        onSelect={onSelect}
                                                        onKeyDown={stepKeys(section, entry)}
                                                        drag={drag}
                                                        words={words}
                                                    />
                                                )}
                                            </orderLayer.ChannelOrderItem>
                                        ))}
                                    </ul>
                                </orderLayer.ChannelOrder>
                            ) : (
                                <ul className="flex flex-col gap-px">
                                    {entries.map((entry) => (
                                        <li key={entry.id}>
                                            <Entry
                                                entry={entry}
                                                active={entry.id === active}
                                                onSelect={onSelect}
                                                onKeyDown={
                                                    section.onMove === undefined || needle !== '' || !open
                                                        ? undefined
                                                        : stepKeys(section, entry)
                                                }
                                                words={words}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    ))}
                    <span aria-live="polite" className="sr-only">
                        {said}
                    </span>
                </div>
            </nav>
            {resizable && held.changeable && (
                <ResizeHandle
                    target={list}
                    size={held.size}
                    onSize={held.set}
                    onReset={held.reset}
                    min={minSize}
                    max={maxSize}
                    label={words.resize}
                />
            )}
        </>
    )
}

function Mark({ entry, words }: { entry: ChannelEntry; words: ChannelListWords }) {
    if (entry.kind === 'private') return <Lock className="size-3.5 shrink-0" aria-hidden />
    if (entry.kind === 'channel') return <Hash className="size-3.5 shrink-0" aria-hidden />
    if (entry.avatar === undefined)
        return (
            <PersonAvatar
                name={entry.person?.name ?? entry.label}
                initials={entry.person?.initials}
                color={entry.person?.color}
                image={entry.person?.image}
                size="xs"
                presence={entry.presence}
                words={{ presence: words.presence }}
            />
        )
    return (
        <span className="relative flex size-5 shrink-0 items-center justify-center">
            <span className="flex size-5 items-center justify-center overflow-hidden rounded-md bg-muted text-2xs font-medium">
                {entry.avatar}
            </span>
            {entry.presence !== undefined && (
                <PresenceDot presence={entry.presence} label={words.presence[entry.presence]} className="absolute -right-0.5 -bottom-0.5" />
            )}
        </span>
    )
}

function Entry({
    entry,
    active,
    onSelect,
    onKeyDown,
    drag,
    words,
}: {
    entry: ChannelEntry
    active: boolean
    onSelect?: (id: string) => void
    onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void
    /** The row's drag, in a section in the reader's order. */
    drag?: ChannelOrderPress
    words: ChannelListWords
}) {
    const muted = entry.muted === true
    const loud = entry.unread === true && !muted
    const body = (
        <>
            <span className="flex size-5 shrink-0 items-center justify-center">
                <Mark entry={entry} words={words} />
            </span>
            <span className="min-w-0 flex-1 truncate">{entry.label}</span>
            {(entry.mentions ?? 0) > 0 && <Count value={entry.mentions ?? 0} label={words.mentions(entry.mentions ?? 0)} />}
        </>
    )
    const className = cn(
        ROW,
        active ? OPEN : HOVER,
        !active && (muted ? 'text-faint/70' : loud ? 'font-semibold text-foreground' : 'text-muted-foreground'),
        drag !== undefined && 'touch-manipulation select-none',
    )
    const own = { 'data-entry': entry.id, onKeyDown, ...drag?.press }
    const DropRow = useContext(DragPartsContext).railRow
    if (entry.drop !== undefined && DropRow !== undefined)
        return (
            <DropRow label={entry.label} drop={entry.drop}>
                <Entry
                    entry={{ ...entry, drop: undefined }}
                    active={active}
                    onSelect={onSelect}
                    onKeyDown={onKeyDown}
                    drag={drag}
                    words={words}
                />
            </DropRow>
        )
    if (entry.href !== undefined)
        return (
            <Link
                {...own}
                href={entry.href}
                aria-current={active ? 'page' : undefined}
                className={className}
                onClick={() => onSelect?.(entry.id)}
            >
                {body}
            </Link>
        )
    return (
        <button
            {...own}
            type="button"
            aria-current={active ? 'page' : undefined}
            className={className}
            onClick={() => onSelect?.(entry.id)}
        >
            {body}
        </button>
    )
}

type ChannelOrderLayer = typeof import('./channel-order')
let channelOrder: ChannelOrderLayer | undefined
let channelOrderLoad: Promise<ChannelOrderLayer> | undefined

/** The sections' drag layer, fetched the first time a list that orders a section is drawn. */
function useChannelOrder(wanted: boolean): ChannelOrderLayer | undefined {
    const [loaded, setLoaded] = useState(channelOrder)
    useEffect(() => {
        if (!wanted || loaded !== undefined) return
        let live = true
        channelOrderLoad ??= import('./channel-order').then(
            (module) => (channelOrder = module),
            (error: unknown) => {
                channelOrderLoad = undefined
                throw error
            },
        )
        channelOrderLoad.then(
            (module) => {
                if (live) setLoaded(module)
            },
            () => undefined,
        )
        return () => {
            live = false
        }
    }, [wanted, loaded])
    return wanted ? (loaded ?? channelOrder) : undefined
}
