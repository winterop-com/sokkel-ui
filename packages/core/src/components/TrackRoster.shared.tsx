import type { WordsPart } from '../lib/words'
import type { TrackState } from './TrackCard'
import { type TrackNameWords, TRACK_NAMES_PART, TRACK_KINDS, TRACK_AFFILIATIONS, TRACK_COLORS } from '../lib/tracks'
import type { FilterField } from './FilterBar'
import { Dot } from './Dot'
import { TrackGlyph } from './TrackGlyph'
import type { TrackRosterWords, TrackRosterItem } from './TrackRoster'

export const TRACK_ROSTER_WORDS: TrackRosterWords = {
    search: 'Search',
    affiliation: 'Affiliation',
    kind: 'Kind',
    state: 'State',
    name: 'Name',
    freshest: 'Last heard',
    empty: 'No tracks.',
}

/** Where a catalog holds a track roster's words. */
export const TRACK_ROSTER_PART: WordsPart<TrackRosterWords> = { id: 'trackRoster', words: TRACK_ROSTER_WORDS }

function stateLabel(state: TrackState): string {
    return typeof state === 'string' ? state : state.label
}

/** The fields a roster filters on: the affiliation, the kind and, when any track has one, the states. */
export function trackFilterFields(
    tracks: readonly TrackRosterItem[],
    words: TrackRosterWords & TrackNameWords = { ...TRACK_ROSTER_WORDS, ...TRACK_NAMES_PART.words },
): FilterField<TrackRosterItem>[] {
    const states = [...new Set(tracks.flatMap((track) => (track.states ?? []).map(stateLabel)))].sort()
    const kinds = TRACK_KINDS.filter((kind) => tracks.some((track) => track.kind === kind))
    return [
        {
            id: 'affiliation',
            label: words.affiliation,
            type: 'set',
            options: TRACK_AFFILIATIONS.map((affiliation) => ({
                value: affiliation,
                label: words[affiliation],
                icon: <Dot color={TRACK_COLORS[affiliation]} size="md" />,
            })),
            value: (track) => track.affiliation,
        },
        {
            id: 'kind',
            label: words.kind,
            type: 'set',
            options: kinds.map((kind) => ({ value: kind, label: words[kind], icon: <TrackGlyph kind={kind} size="sm" /> })),
            value: (track) => track.kind,
        },
        ...(states.length === 0
            ? []
            : [
                  {
                      id: 'state',
                      label: words.state,
                      type: 'set' as const,
                      options: states.map((state) => ({ value: state })),
                      value: (track: TrackRosterItem) => (track.states ?? []).map(stateLabel),
                  },
              ]),
    ]
}
