'use client'

import { createContext, useContext, useId, useMemo } from 'react'

import { DragDrop, DragGrip, useDragItem, type DragData, type DragHandleProps } from '@winterop-com/sokkel-ui/DragDrop'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { TrackList, type Track, type TrackListProps, type TrackListWords, type TrackRowProps } from './TrackList'
import { DRAGGABLE_TRACK_LIST_PART } from './DraggableTrackList.shared'

export { DRAGGABLE_TRACK_LIST_MESSAGES, DRAGGABLE_TRACK_LIST_PART, DRAGGABLE_TRACK_LIST_WORDS } from './DraggableTrackList.shared'

export type { Track } from './TrackList'

/** The words of a draggable list in addition to those of a track list, each with an English default. */
export interface DraggableTrackListWords extends TrackListWords {
    /** The name of the grip, which tells what a drag from it, or from the keyboard, moves. */
    drag: (title: string) => string
}

export interface DraggableTrackListProps extends Omit<TrackListProps, 'words' | 'row'> {
    /**
     * The kind of the rows for a target elsewhere on the page, such as a playlist in the rail that `accepts`
     * this kind. The value of each row's drag is its `Track`.
     */
    kind: string
    words?: Partial<DraggableTrackListWords>
}

interface RowScope {
    /** The list's own mark, so the same track in two lists on a page drags as two things. */
    list: string
    kind: string
    words: Pick<DraggableTrackListWords, 'drag'>
}

const ScopeContext = createContext<RowScope | null>(null)
const HandleContext = createContext<DragHandleProps | null>(null)

const titleOf = (track: Track | undefined) => (typeof track?.title === 'string' ? track.title : '')

/** A row that drags as a whole by a mouse or a finger, its grip carrying it from the keyboard. */
function DragRow({ track, index: _index, className, ...props }: TrackRowProps) {
    const scope = useContext(ScopeContext)
    const data = useMemo<DragData>(() => ({ kind: scope?.kind ?? '', label: titleOf(track), value: track, compact: true }), [scope, track])
    const { ref, handle, dragging } = useDragItem({ id: `${scope?.list ?? ''}\u0000${track.id}`, data })
    return (
        <HandleContext.Provider value={handle}>
            <li
                {...props}
                ref={(element) => {
                    ref(element)
                    const given = props.ref
                    if (typeof given === 'function') given(element)
                    else if (given != null) given.current = element
                }}
                onPointerDown={handle.onPointerDown}
                onTouchStart={handle.onTouchStart}
                className={cn(className, dragging && 'opacity-40')}
            />
        </HandleContext.Provider>
    )
}

function RowGrip({ title }: { title: string }) {
    const handle = useContext(HandleContext)
    const own = useWords(DRAGGABLE_TRACK_LIST_PART)
    const words = useContext(ScopeContext)?.words ?? own
    if (handle === null) return null
    // A narrow list folds the grip away for the title's room; a phone's targets wait in a drawer, and a finger drags the row itself.
    return <DragGrip handle={handle} label={words.drag(title)} className="@max-md:hidden" />
}

/**
 * A track list whose rows the user can drag to other places on the page, such as a song to a playlist in the
 * rail. The list keeps its own order.
 *
 * It is a `TrackList` whose rows drag as one piece. A drag starts when a mouse moves a few pixels, or when a
 * finger holds still for a moment. A small card with the title follows the pointer. With the keyboard, the
 * grip at the end of a row picks up the row. The arrow keys then move it to a target, and Space or Enter
 * drops it. A press still plays the row.
 *
 * Each drag has the given `kind` and contains the `Track` of the row. The target belongs to the app, and must
 * be in the same `DragDrop`, which the app puts around the page.
 */
export function DraggableTrackList({ kind, actions, words: given, ...list }: DraggableTrackListProps) {
    const words = useWords(DRAGGABLE_TRACK_LIST_PART, given)
    const mark = useId()
    const scope: RowScope = {
        list: mark,
        kind,
        words,
    }
    return (
        <DragDrop>
            <ScopeContext.Provider value={scope}>
                <TrackList
                    {...list}
                    words={given}
                    row={DragRow}
                    actions={(track) => (
                        <>
                            {actions?.(track)}
                            <RowGrip title={titleOf(track)} />
                        </>
                    )}
                />
            </ScopeContext.Provider>
        </DragDrop>
    )
}
