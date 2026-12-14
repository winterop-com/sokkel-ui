'use client'

import { useId, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import type { KindColor } from '../lib/kind'
import { shutBy } from './Field.shared'
import { PlainCheckbox } from './ui/checkbox-look'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

export interface CheckboxFieldProps {
    label: ReactNode
    /** A line under the label: what ticking it means. */
    description?: ReactNode
    checked?: boolean
    defaultChecked?: boolean
    onCheckedChange?: (checked: boolean) => void
    /** Some but not all of what it stands for is ticked. */
    indeterminate?: boolean
    /**
     * Why the box cannot be ticked or unticked now: given, it is shut and says why on hover, focus and
     * a tap, and the reason is its description, as a shut button's is.
     */
    reason?: ReactNode
    disabled?: boolean
    tone?: 'plain' | 'critical'
    /** A dot in a kind color before the label, as a calendar's toggle wears its calendar's color. */
    dot?: KindColor
    /**
     * Which state sets the label quiet: `unchecked` for a toggle whose thing is hidden while off (a
     * calendar), `checked` for a step that is done, its label also struck through.
     */
    quiet?: 'checked' | 'unchecked'
    className?: string
}

/**
 * A checkbox with its label beside it and, where the label alone does not say enough, a line
 * under it. The whole row is the label, so a press anywhere on it ticks the box. `critical` frames
 * the row in the critical tone, for an acknowledgement a destructive step waits on.
 *
 * `dot` draws a dot in a kind color before the label, for a list of toggles that each stand for a
 * colored thing, such as the calendars a calendar shows. `quiet` sets the label in the muted ink in
 * one state: while unticked for such a toggle, or while ticked, struck through, for a checklist's
 * step that is done.
 *
 * `reason` shuts the box and says why, as a shut button does: over the row on hover and on a tap,
 * and on focus, the box staying in the tab order (`aria-disabled`) with the reason as its
 * description.
 */
export function CheckboxField({
    label,
    description,
    checked,
    defaultChecked,
    onCheckedChange,
    indeterminate,
    reason,
    disabled,
    tone = 'plain',
    dot,
    quiet,
    className,
}: CheckboxFieldProps) {
    const [own, setOwn] = useState(defaultChecked ?? false)
    const ticked = checked ?? own
    const hushed = quiet !== undefined && ticked === (quiet === 'checked')
    const shut = shutBy(reason)
    const reasonId = useId()
    const row = (
        <label
            className={cn(
                'flex cursor-pointer items-start gap-2.5 rounded-control px-2 py-1.5 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-disabled',
                tone === 'critical' ? 'border border-critical/30 bg-critical/4 px-3 py-2.5' : !shut && 'hover:bg-hover',
                shut && 'cursor-not-allowed opacity-disabled',
                className,
            )}
        >
            <PlainCheckbox
                shut={shut}
                aria-describedby={shut ? reasonId : undefined}
                checked={ticked}
                onCheckedChange={(next) => {
                    setOwn(next)
                    onCheckedChange?.(next)
                }}
                indeterminate={indeterminate}
                disabled={disabled}
                className="mt-0.5 disabled:opacity-100"
            />
            <span className="flex min-w-0 flex-col">
                <span className={cn('leading-5', hushed && 'text-muted-foreground', hushed && quiet === 'checked' && 'line-through')}>
                    {dot !== undefined && (
                        <span
                            className="me-2 inline-block size-2.5 rounded-full align-middle"
                            style={{ background: `var(--kind-${dot})` }}
                            aria-hidden
                        />
                    )}
                    {label}
                </span>
                {description !== undefined && <span className="text-xs text-muted-foreground">{description}</span>}
            </span>
        </label>
    )
    if (!shut) return row
    return (
        <>
            <Tooltip tap>
                <TooltipTrigger render={row} />
                <TooltipContent>{reason}</TooltipContent>
            </Tooltip>
            {/* The reason unseen and always drawn, for the box's description to point at, as a shut button keeps it. */}
            <span id={reasonId} aria-hidden className="sr-only">
                {reason}
            </span>
        </>
    )
}

export interface CheckboxListProps {
    label: string
    children: ReactNode
    className?: string
}

/** A titled group of checkbox fields: the title names what the boxes choose among. */
export function CheckboxList({ label, children, className }: CheckboxListProps) {
    return (
        <fieldset className={cn('flex min-w-0 flex-col gap-0.5', className)}>
            <legend className="mb-1.5 text-sm font-medium">{label}</legend>
            {children}
        </fieldset>
    )
}
