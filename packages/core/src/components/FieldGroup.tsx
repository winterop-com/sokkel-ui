'use client'

import { useId, type ReactNode } from 'react'

import { cn } from '../lib/cn'

export interface FieldGroupProps {
    /** The group's name, above its fields. */
    label: ReactNode
    /** A short note beside the name: a unit, a format, a default. */
    hint?: string
    /** The hint is the name of a key or a zone, so it shows in the code face. */
    keyHint?: boolean
    /** A sentence under the name that explains what the fields together ask for. */
    description?: ReactNode
    /** Controls at the end of the name's row, such as a Segmented that changes how a person edits the fields. */
    actions?: ReactNode
    /** The id of the group's name, which labels the group. */
    id?: string
    /** The fields, such as a `Columns` of them. */
    children: ReactNode
    className?: string
}

/**
 * A named set of fields that belong together, such as the start and the end of a window. It is a
 * fieldset, and its name looks like a field's label. A hint is beside the name, a sentence is under
 * it, and controls are at the end of its row. The fields are below.
 *
 * The name labels the group, so a screen reader reads it before each field in the group. The name's
 * row has the same height as the head of a `RepeatedGroup`, so that the two align in one form.
 */
export function FieldGroup({ label, hint, keyHint = false, description, actions, id, children, className }: FieldGroupProps) {
    const ownId = useId()
    const labelId = id ?? ownId
    return (
        <fieldset aria-labelledby={labelId} className={cn('flex min-w-0 flex-col gap-3', className)}>
            <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex min-h-(--density-control-sm) min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span id={labelId} className="min-w-0 text-sm font-medium">
                        {label}
                    </span>
                    {hint !== undefined && <span className={cn('text-xs text-muted-foreground', keyHint && 'font-mono')}>{hint}</span>}
                    {actions !== undefined && <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>}
                </div>
                {description !== undefined && <p className="text-xs text-pretty text-muted-foreground">{description}</p>}
            </div>
            {children}
        </fieldset>
    )
}
