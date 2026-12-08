'use client'

/**
 * What `ReferenceField` takes drops with, loaded the first time one is drawn: the field as a target
 * on the engine, inside the `DragDrop` the app draws around it and the things dragged onto it.
 */
import type { ReactNode } from 'react'

import { DragDrop, useDropTarget, useInDragDrop, type DragData } from './DragDrop'
import { dragData, takes } from './DragDrop.shared'

/** Where a reference field stands as a target: its element, and the thing it takes while one is over it. */
export interface ReferenceDropState {
    ref?: (element: HTMLElement | null) => void
    over: DragData | null
}

export interface ReferenceDropProps {
    id: string
    data: DragData
    disabled?: boolean
    onDrop: (drag: DragData) => void
    children: (target: ReferenceDropState) => ReactNode
}

/** The field as a drop target; outside a `DragDrop` it takes none. */
export function ReferenceDrop({ id, data, disabled = false, onDrop, children }: ReferenceDropProps) {
    if (!useInDragDrop()) return children({ over: null })
    return (
        <DragDrop
            onDragEnd={(event) => {
                if (event.over?.id !== id || disabled) return
                const drag = dragData(event.active)
                if (drag !== undefined && takes(data, drag)) onDrop(drag)
            }}
        >
            <Target id={id} data={data} disabled={disabled}>
                {children}
            </Target>
        </DragDrop>
    )
}

function Target({
    id,
    data,
    disabled,
    children,
}: {
    id: string
    data: DragData
    disabled: boolean
    children: (target: ReferenceDropState) => ReactNode
}) {
    const { ref, over, dragged } = useDropTarget({ id, data, disabled })
    return children({ ref, over: over && dragged !== undefined ? dragged : null })
}
