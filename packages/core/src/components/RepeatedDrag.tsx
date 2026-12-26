'use client'

import { Children, isValidElement, useContext, useMemo } from 'react'

import { DragDrop, type DragDropProps } from './DragDrop'
import { DragPartsContext, type DragParts } from './drag-parts'
import { SortableGrip, SortableGroup, SortableItem } from './Sortable'

export type RepeatedDragProps = DragDropProps

/**
 * One drag area for a form in which a person can drag the rows of the repeated groups into another
 * order. Inside it, each row of a `RepeatedGroup` with `onMove` has a grip, also in the lists of
 * `SchemaForm`. The grip drags the row, and moves it with the arrow keys. The handlers get every
 * drag in the area, as those of a `DragDrop` do. A group outside a `RepeatedDrag` moves its rows
 * only with its Move buttons, and never loads the drag engine.
 */
export function RepeatedDrag({ children, ...props }: RepeatedDragProps) {
    const outer = useContext(DragPartsContext)
    const parts = useMemo(() => ({ ...outer, ...PARTS }), [outer])
    return (
        <DragDrop {...props}>
            <DragPartsContext.Provider value={parts}>{children}</DragPartsContext.Provider>
        </DragDrop>
    )
}

const PARTS: Partial<DragParts> = {
    repeatedRows: ({ rows, item, onMove, children }) => {
        const ids = rows.map((row) => row.key)
        return (
            <SortableGroup ids={ids} label={(id) => item(ids.indexOf(id))} onMove={onMove}>
                {Children.map(children, (row) =>
                    isValidElement(row) && typeof row.key === 'string' ? (
                        <SortableItem id={row.key} className="flex min-w-0 items-start gap-1">
                            <SortableGrip type="button" className="mt-3" />
                            <div className="flex min-w-0 flex-1 flex-col">{row}</div>
                        </SortableItem>
                    ) : (
                        row
                    ),
                )}
            </SortableGroup>
        )
    },
}
