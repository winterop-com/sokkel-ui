'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import {
    TRACK_AFFILIATIONS,
    TRACK_COLORS,
    TRACK_NAMES_PART,
    type TrackAffiliation,
    type TrackKind,
    type TrackNameWords,
} from '../lib/tracks'
import { useWords } from '../lib/words'
import { Chip, type ChipTone } from './Chip'
import { Dot } from './Dot'
import { Freshness, type FreshnessThresholds, type FreshnessTime, type FreshnessWords } from './Freshness'
import { TrackGlyph } from './TrackGlyph'
import { TRACK_CARD_PART } from './TrackCard.shared'

export { TRACK_CARD_MESSAGES, TRACK_CARD_PART, TRACK_CARD_WORDS } from './TrackCard.shared'

export type { TrackAffiliation, TrackKind } from '../lib/tracks'

/** A state of a track, as a chip: a word, or a word in a tone ("Simulated", "Live" in good). */
export type TrackState = string | { label: string; tone?: ChipTone }

export interface TrackCardWords {
    /** The name of the affiliation chip when it opens a menu. It gets the name of the affiliation. */
    changeAffiliation: (affiliation: string) => string
}

export interface TrackCardProps {
    /** The name of the track. */
    name: string
    /** The id of the track, in the code face after the name. Leave it out where the name is the id. */
    code?: string
    kind: TrackKind
    affiliation: TrackAffiliation
    /** The direction in which the track moves, which turns its glyph. */
    heading?: number
    /** A picture of the track at the start of the card: the address of an image, or a node. */
    thumbnail?: string | ReactNode
    /** Chips for the states of the track, after its affiliation ("Simulated", "Live"). */
    states?: readonly TrackState[]
    /** One muted line about what the track does, such as its speed and heading. */
    detail?: ReactNode
    /** When the track last sent data. It shows as the freshness at the end of the head. Without it, there is no freshness. */
    updatedAt?: FreshnessTime | null
    /** The time from which the freshness counts. The default is the shared clock. */
    now?: FreshnessTime
    /** The limits at which the freshness becomes stale and lost. */
    freshness?: Partial<FreshnessThresholds>
    /** Makes the affiliation chip a menu of the affiliations. Called with the selected one. */
    onAffiliationChange?: (affiliation: TrackAffiliation) => void
    /** Makes the full card one control, with the same action as to select the track on a map. */
    onSelect?: () => void
    /** Shows the card as the selected one. */
    selected?: boolean
    /** With `false`, the card has no edge, background or padding, for a row of a list that draws its own. */
    framed?: boolean
    words?: Partial<TrackCardWords & TrackNameWords & FreshnessWords>
    className?: string
}

/**
 * One track in a compact card. It has the glyph of its kind, in the color of its affiliation and
 * turned to its heading, its name and its id. Its freshness is at the end of the head. Under them are
 * its affiliation as a chip (a menu of the affiliations with `onAffiliationChange`), its states as
 * chips, and a muted line of detail.
 *
 * A thumbnail can be at the start. With `onSelect`, the full card is a control, and its chips stay
 * separate controls. `framed={false}` removes the edge of the card for a row of a list, as in
 * `TrackRoster`.
 */
export function TrackCard({
    name,
    code,
    kind,
    affiliation,
    heading,
    thumbnail,
    states,
    detail,
    updatedAt,
    now,
    freshness,
    onAffiliationChange,
    onSelect,
    selected = false,
    framed = true,
    words: given,
    className,
}: TrackCardProps) {
    const own = useWords(TRACK_CARD_PART)
    const names = useWords(TRACK_NAMES_PART)
    const words = { ...own, ...names, ...given }
    const affiliationName = words[affiliation]
    const mark = <Dot color={TRACK_COLORS[affiliation]} size="md" />
    return (
        <article
            data-slot="track-card"
            data-selected={selected || undefined}
            data-affiliation={affiliation}
            className={cn(
                'relative flex min-w-0 gap-2.5 text-sm text-card-foreground',
                framed && 'rounded-surface border border-border bg-card p-2.5',
                framed && onSelect !== undefined && 'hover:bg-hover',
                framed && selected && 'border-primary ring-1 ring-primary',
                className,
            )}
        >
            {onSelect !== undefined && (
                <button
                    type="button"
                    aria-pressed={selected}
                    onClick={onSelect}
                    data-slot="track-card-cover"
                    className="absolute inset-0 z-0 cursor-pointer rounded-surface outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                >
                    <span className="sr-only">{name}</span>
                </button>
            )}
            {thumbnail !== undefined && (
                <div
                    data-slot="track-card-thumbnail"
                    className="pointer-events-none size-10 shrink-0 overflow-hidden rounded-control bg-muted [&>*]:size-full [&>img]:object-cover"
                >
                    {typeof thumbnail === 'string' ? <img src={thumbnail} alt="" /> : thumbnail}
                </div>
            )}
            <div className="pointer-events-none flex min-w-0 flex-1 flex-col gap-1">
                <div data-slot="track-card-head" className="flex min-w-0 items-center gap-2">
                    <TrackGlyph kind={kind} affiliation={affiliation} heading={heading} size="md" label words={words} />
                    <span className="min-w-0 truncate font-medium">{name}</span>
                    {code !== undefined && code !== name && (
                        <span className="min-w-0 shrink-[2] truncate font-mono text-xs text-muted-foreground">{code}</span>
                    )}
                    {updatedAt !== undefined && (
                        <Freshness at={updatedAt} now={now} thresholds={freshness} words={words} className="ms-auto ps-1" />
                    )}
                </div>
                <div data-slot="track-card-chips" className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="pointer-events-auto relative z-1 flex min-w-0">
                        <Chip
                            icon={mark}
                            menu={
                                onAffiliationChange === undefined
                                    ? undefined
                                    : TRACK_AFFILIATIONS.map((each) => ({
                                          label: words[each],
                                          icon: <Dot color={TRACK_COLORS[each]} size="md" />,
                                          onSelect: () => {
                                              if (each !== affiliation) onAffiliationChange(each)
                                          },
                                      }))
                            }
                            selectLabel={onAffiliationChange === undefined ? undefined : words.changeAffiliation(affiliationName)}
                        >
                            {affiliationName}
                        </Chip>
                    </span>
                    {states?.map((state) => {
                        const label = typeof state === 'string' ? state : state.label
                        return (
                            <Chip key={label} tone={typeof state === 'string' ? 'outline' : (state.tone ?? 'outline')}>
                                {label}
                            </Chip>
                        )
                    })}
                    {detail !== undefined && <span className="min-w-0 truncate text-xs text-muted-foreground tabular-nums">{detail}</span>}
                </div>
            </div>
        </article>
    )
}
