'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import { filterRows, type Filter } from '../lib/filters'
import {
    TRACK_AFFILIATIONS,
    TRACK_COLORS,
    TRACK_KINDS,
    TRACK_NAMES_PART,
    type TrackAffiliation,
    type TrackKind,
    type TrackNameWords,
} from '../lib/tracks'
import { useWords } from '../lib/words'
import { DataTable, type DataColumn, type DataReveal, type DataSort, type DataTableWords } from './DataTable'
import { Dot } from './Dot'
import { FilterBar, type FilterBarProps } from './FilterBar'
import type { FreshnessThresholds, FreshnessTime, FreshnessWords } from './Freshness'
import { TrackCard, type TrackCardWords, type TrackState } from './TrackCard'
import { TRACK_ROSTER_PART, trackFilterFields } from './TrackRoster.shared'

export { TRACK_ROSTER_PART, TRACK_ROSTER_WORDS, trackFilterFields } from './TrackRoster.shared'

export type { TrackAffiliation, TrackKind } from '../lib/tracks'
export type { TrackState } from './TrackCard'

/** One track in the list of the roster: the content of its card. */
export interface TrackRosterItem {
    id: string
    name: string
    /** The id of the track in the code face after the name. By default, the roster shows `id` when it is different from the name. */
    code?: string
    kind: TrackKind
    affiliation: TrackAffiliation
    heading?: number
    thumbnail?: string | ReactNode
    states?: readonly TrackState[]
    detail?: ReactNode
    updatedAt?: FreshnessTime | null
}

export interface TrackRosterWords {
    /** The placeholder of the search field. */
    search: string
    /** The filter field and sort choice for the affiliation. */
    affiliation: string
    /** The filter field and sort choice for the kind. */
    kind: string
    /** The filter field for the states. */
    state: string
    /** The sort choice for the name. */
    name: string
    /** The sort choice for the freshness, with the most recent first. */
    freshest: string
    /** The text when there are no tracks, or when the search and filters match none. */
    empty: string
}

function timeOf(time: FreshnessTime | null | undefined): number {
    if (time === null || time === undefined) return -Infinity
    const ms = time instanceof Date ? time.getTime() : typeof time === 'number' ? time : Date.parse(time)
    return Number.isNaN(ms) ? -Infinity : ms
}

export interface TrackRosterProps {
    tracks: readonly TrackRosterItem[]
    /** The id of the selected track. It shows as selected, and scrolls into view when the app changes it, as after a press on the map. */
    selected?: string | null
    /** Called with the track that the user presses in the list. */
    onSelect?: (id: string) => void
    /** Makes the affiliation of each card a menu. Called with the track and the selected affiliation. */
    onAffiliationChange?: (id: string, affiliation: TrackAffiliation) => void
    /** The time from which the freshness of every card counts. The default is the shared clock. */
    now?: FreshnessTime
    /** The limits at which the freshness of the cards becomes stale and lost. */
    freshness?: Partial<FreshnessThresholds>
    /** The filters, when the app controls them. Otherwise the roster keeps them itself, from `defaultFilters`. */
    filters?: readonly Filter[]
    defaultFilters?: readonly Filter[]
    onFiltersChange?: (filters: Filter[]) => void
    /** The order, when the app controls it: by `name`, `affiliation`, `kind` or `updated`. The default is by name, A to Z. */
    sort?: DataSort | null
    defaultSort?: DataSort | null
    onSortChange?: (sort: DataSort | null) => void
    /** The folded affiliations, when the app controls them. */
    foldedGroups?: ReadonlySet<string>
    defaultFoldedGroups?: ReadonlySet<string>
    onFoldedGroupsChange?: (folded: ReadonlySet<string>) => void
    /** With false, the list has no frame, for a panel or a section that draws one. */
    framed?: boolean
    words?: Partial<TrackRosterWords & TrackNameWords & TrackCardWords & FreshnessWords>
    /** The words of the table, such as its count. */
    tableWords?: Partial<DataTableWords>
    /** The words of the filter bar. */
    filterWords?: FilterBarProps['words']
    className?: string
}

/**
 * The tracks of a console in one list. It is a `DataTable` list with `TrackCard` rows in groups by
 * affiliation, friend first. The head of each group shows its count and folds the group. The bar has
 * a search over the names and ids, and a `FilterBar` for the affiliation, the kind and the states.
 * It also has a sort menu (name, affiliation, kind, or the most recent first), because the list has
 * no column heads.
 *
 * The track in `selected` shows as selected, and a press selects a different one (`onSelect`). Thus
 * a map beside the list can share the selection. When the app selects a track, its group unfolds and
 * the track scrolls into view.
 */
export function TrackRoster({
    tracks,
    selected = null,
    onSelect,
    onAffiliationChange,
    now,
    freshness,
    filters: heldFilters,
    defaultFilters = [],
    onFiltersChange,
    sort,
    defaultSort = { column: 'name', direction: 'asc' },
    onSortChange,
    foldedGroups,
    defaultFoldedGroups,
    onFoldedGroupsChange,
    framed = true,
    words: given,
    tableWords,
    filterWords,
    className,
}: TrackRosterProps) {
    const own = useWords(TRACK_ROSTER_PART)
    const names = useWords(TRACK_NAMES_PART)
    const words = { ...own, ...names, ...given }
    const [ownFilters, setOwnFilters] = useState<readonly Filter[]>(defaultFilters)
    const filters = heldFilters ?? ownFilters
    const setFilters = (next: Filter[]) => {
        if (heldFilters === undefined) setOwnFilters(next)
        onFiltersChange?.(next)
    }
    const fields = trackFilterFields(tracks, words)
    const shown = filterRows(tracks, filters, fields)

    // A track picked from outside, such as on the map, unfolds its group and comes into view; one pressed here is in view already.
    const pressed = useRef<string | null>(null)
    const [reveal, setReveal] = useState<DataReveal | null>(null)
    useEffect(() => {
        if (selected === null || selected === pressed.current) return
        pressed.current = null
        setReveal({ key: selected, focus: false })
    }, [selected])

    const columns: DataColumn<TrackRosterItem>[] = [
        {
            id: 'name',
            header: words.name,
            width: 'minmax(0, 1fr)',
            minWidth: '12rem',
            hideable: false,
            resizable: false,
            sortValue: (track) => track.name.toLocaleLowerCase(),
            cell: (track) => (
                <TrackCard
                    framed={false}
                    name={track.name}
                    code={track.code ?? (track.id === track.name ? undefined : track.id)}
                    kind={track.kind}
                    affiliation={track.affiliation}
                    heading={track.heading}
                    thumbnail={track.thumbnail}
                    states={track.states}
                    detail={track.detail}
                    updatedAt={track.updatedAt}
                    now={now}
                    freshness={freshness}
                    onAffiliationChange={
                        onAffiliationChange === undefined ? undefined : (affiliation) => onAffiliationChange(track.id, affiliation)
                    }
                    words={words}
                    className="py-1.5"
                />
            ),
        },
        {
            id: 'affiliation',
            header: words.affiliation,
            width: '0px',
            hideable: false,
            sortValue: (track) => TRACK_AFFILIATIONS.indexOf(track.affiliation),
            cell: () => null,
        },
        {
            id: 'kind',
            header: words.kind,
            width: '0px',
            hideable: false,
            sortValue: (track) => TRACK_KINDS.indexOf(track.kind),
            cell: () => null,
        },
        {
            id: 'updated',
            header: words.freshest,
            width: '0px',
            hideable: false,
            sortValue: (track) => -timeOf(track.updatedAt),
            cell: () => null,
        },
    ]

    return (
        <DataTable
            variant="list"
            columns={columns}
            hiddenColumns={HIDDEN}
            reorderable={false}
            columnHeads={false}
            rows={shown}
            total={tracks.length === shown.length ? undefined : shown.length}
            rowKey={(track) => track.id}
            rowHeight="auto"
            stackBelow={false}
            minWidth="auto"
            resizable={false}
            searchBy={(track) => `${track.name} ${track.code ?? track.id}`}
            searchField={{ placeholder: words.search }}
            toolbar={<FilterBar fields={fields} filters={filters} onFiltersChange={setFilters} words={filterWords} />}
            sort={sort}
            defaultSort={defaultSort}
            onSortChange={onSortChange}
            groupBy="affiliation"
            groupOrder={TRACK_AFFILIATIONS}
            groupLabel={(key) => (
                <span className="flex items-center gap-2">
                    <Dot color={TRACK_COLORS[key as TrackAffiliation] ?? 'var(--faint)'} size="md" />
                    {words[key as TrackAffiliation] ?? key}
                </span>
            )}
            foldedGroups={foldedGroups}
            defaultFoldedGroups={defaultFoldedGroups}
            onFoldedGroupsChange={onFoldedGroupsChange}
            onOpen={(track) => {
                pressed.current = track.id
                onSelect?.(track.id)
            }}
            opened={(track) => track.id === selected}
            reveal={reveal}
            empty={words.empty}
            framed={framed}
            words={tableWords}
            className={className}
        />
    )
}

/** The columns only the sort menu reads. */
const HIDDEN: ReadonlySet<string> = new Set(['affiliation', 'kind', 'updated'])
