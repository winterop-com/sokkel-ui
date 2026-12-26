'use client'

import { SortableGrip, SortableGroup, SortableItem } from '@winterop-com/sokkel-ui/Sortable'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { TrackList, type Track, type TrackListProps, type TrackListWords, type TrackRowProps } from './TrackList'
import { REORDERABLE_TRACK_LIST_PART } from './ReorderableTrackList.shared'

export { REORDERABLE_TRACK_LIST_MESSAGES, REORDERABLE_TRACK_LIST_PART, REORDERABLE_TRACK_LIST_WORDS } from './ReorderableTrackList.shared'

export type { Track } from './TrackList'

/** The words of a reorderable list in addition to those of a track list, each with an English default. */
export interface ReorderableTrackListWords extends TrackListWords {
    /** The name of the grip, which tells what a drag of it or the arrow keys move. */
    move: (title: string) => string
    /** The announcement for a screen reader after the keyboard moves a row. `place` is the new place, counted from 1. */
    moved: (title: string, place: number, count: number) => string
}

export interface ReorderableTrackListProps extends Omit<TrackListProps, 'words' | 'row' | 'windowed'> {
    /** Moves the track at `from` to `to`. Both are indexes in `tracks`. The list draws the order that the app gives. */
    onMove: (from: number, to: number) => void
    /**
     * The kind of the rows for a target outside the list, such as a playlist in the rail. Each drag contains
     * the `Track` of its row. Without a kind, the user can drop rows only in the list.
     */
    kind?: string
    words?: Partial<ReorderableTrackListWords>
}

const titleOf = (track: Track | undefined) => (typeof track?.title === 'string' ? track.title : '')

/** A row of the list as an item of its sortable group. */
function SortableRow({ track, index: _index, ...props }: TrackRowProps) {
    return <SortableItem {...props} as="li" id={track.id} />
}

/**
 * A track list that the user puts in a different order, such as a playlist or the next items of a queue. It
 * is a `TrackList` in which each row ends in a grip, after its own `actions`.
 *
 * A drag of the grip lifts a copy of the row, and the other rows move to show its new place. A finger must
 * first hold the grip for a moment. At the edges, the drag scrolls the box around the list. A drop calls
 * `onMove(from, to)`, and Escape puts the row back.
 *
 * When the grip has the focus, the up and down arrows move the row one place. The focus follows the row, and
 * a screen reader announces the new place. Space or Enter picks up the row to move it farther.
 *
 * The list shows no disc heads, because the user's own order has no discs. It draws every row, also in a long
 * list, so that the user can move a row past all others.
 */
export function ReorderableTrackList({ tracks, onMove, kind, actions, words: given, ...list }: ReorderableTrackListProps) {
    const words = useWords(REORDERABLE_TRACK_LIST_PART, given)
    const byId = new Map(tracks.map((track) => [track.id, track]))
    const flat = tracks.map((track) => (track.disc === undefined ? track : { ...track, disc: undefined }))
    return (
        <SortableGroup
            ids={tracks.map((track) => track.id)}
            onMove={onMove}
            kind={kind}
            label={(id) => titleOf(byId.get(id))}
            value={(id) => byId.get(id)}
            preview={(id) => {
                const track = byId.get(id)
                return track === undefined ? null : (
                    <TrackList
                        {...list}
                        tracks={[{ ...track, disc: undefined }]}
                        follow={false}
                        variant="plain"
                        words={given}
                        actions={() => <span aria-hidden className="size-7" />}
                    />
                )
            }}
            words={{ move: words.move, moved: words.moved }}
        >
            <TrackList
                {...list}
                tracks={flat}
                words={given}
                windowed={false}
                row={SortableRow}
                actions={(track) => (
                    <>
                        {actions?.(track)}
                        <SortableGrip />
                    </>
                )}
            />
        </SortableGroup>
    )
}
