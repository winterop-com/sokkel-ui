'use client'

import { GripVertical } from 'lucide-react'
import { useEffect, useId, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import type { DragData, DragHandleProps } from './DragDrop'
import { IconButton, type IconButtonProps } from './IconButton'

export { DRAG_GROUP, GRIP_ON_HOVER } from './DragSource.shared'

export type DragGripProps = Omit<IconButtonProps, 'children'> & {
    /** The handlers from `useDragItem`'s `handle`, or a sortable item's. */
    handle: DragHandleProps
}

/** The grip that drags a thing: a quiet button with the grip icon, named for the thing that it moves. */
export function DragGrip({ handle, className, ...props }: DragGripProps) {
    const { ref, ...rest } = handle
    return (
        <IconButton {...props} {...(rest as object)} ref={ref} className={cn('cursor-grab touch-none active:cursor-grabbing', className)}>
            <GripVertical aria-hidden />
        </IconButton>
    )
}

/** The props from `DragSource` that a draggable thing spreads on itself. */
export interface DragSourceState {
    /** The ref for the element that drags. It is undefined while the element does not drag. */
    ref?: (element: HTMLElement | null) => void
    /** The press and touch handlers to spread on the element that drags as one piece. */
    press: Pick<DragHandleProps, 'onPointerDown' | 'onTouchStart'>
    /** The props for `DragSourceGrip`, the grip that picks the thing up from the keyboard. It is undefined until the engine is loaded. */
    grip?: DragHandleProps
    /** Whether a person drags it now, so that you can fade it in its place. */
    dragging: boolean
    /** Whether it can drag: it has a `drag` and is inside a `DragDrop`. */
    enabled: boolean
}

const IDLE: DragSourceState = { press: {}, dragging: false, enabled: false }

export interface DragSourceProps {
    /**
     * The data of the thing, which a target uses to decide if it takes it. Without it, nothing
     * drags and the drag engine is never loaded.
     */
    drag?: DragData
    /** Draws the thing, with the props that make it drag. */
    children: (source: DragSourceState) => ReactNode
}

/**
 * A thing that a person can drag to a target elsewhere on the page, such as a message to a folder
 * in the rail. It drags as one piece when a mouse moves a few pixels or a finger holds still for a
 * moment. From the keyboard, a person picks it up with its `DragSourceGrip`. The arrow keys move it
 * to a target, and Space or Enter drops it.
 *
 * It drags inside a `DragDrop` that the app draws around it and the targets, such as `RailDrops`.
 * The engine loads the first time that a source with a `drag` is drawn. Thus a part that drags
 * nothing never loads it.
 */
export function DragSource({ drag, children }: DragSourceProps) {
    const id = useId()
    const layer = useDragSourceLayer(drag !== undefined)
    if (drag === undefined) return children(IDLE)
    if (layer === undefined) return children({ ...IDLE, enabled: true })
    return (
        <layer.DragSourceItem id={`drag-source:${id}`} drag={drag}>
            {children}
        </layer.DragSourceItem>
    )
}

export type DragSourceGripProps = Omit<DragGripProps, 'handle'> & {
    source: DragSourceState
}

/** The grip of a `DragSource`. It looks the same before the engine is loaded. It draws nothing for a source that does not drag. */
export function DragSourceGrip({ source, ...props }: DragSourceGripProps) {
    if (!source.enabled) return null
    return <DragGrip data-no-drag={source.grip === undefined || undefined} {...props} handle={source.grip ?? {}} />
}

type DragSourceLayer = typeof import('./drag-source-layer')
let dragSourceLayer: DragSourceLayer | undefined
let dragSourceLoad: Promise<DragSourceLayer> | undefined

/** The drag engine's side of a `DragSource`, fetched the first time one is drawn with a drag. */
function useDragSourceLayer(wanted: boolean): DragSourceLayer | undefined {
    const [loaded, setLoaded] = useState(dragSourceLayer)
    useEffect(() => {
        if (!wanted || loaded !== undefined) return
        let live = true
        dragSourceLoad ??= import('./drag-source-layer').then(
            (module) => (dragSourceLayer = module),
            (error: unknown) => {
                dragSourceLoad = undefined
                throw error
            },
        )
        dragSourceLoad.then(
            (module) => {
                if (live) setLoaded(module)
            },
            () => undefined,
        )
        return () => {
            live = false
        }
    }, [wanted, loaded])
    return wanted ? (loaded ?? dragSourceLayer) : undefined
}
