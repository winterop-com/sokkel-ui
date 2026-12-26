'use client'

import { useId, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import type { KindColor } from '../lib/kind'
import { shutBy } from './Field.shared'
import { PlainCheckbox } from './ui/checkbox-look'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

export interface CheckboxFieldProps {
    label: ReactNode
    /** A line below the label that tells what the checkbox does. */
    description?: ReactNode
    checked?: boolean
    defaultChecked?: boolean
    onCheckedChange?: (checked: boolean) => void
    /** Some of the items that the checkbox represents are checked, but not all. */
    indeterminate?: boolean
    /**
     * Why the user cannot change the checkbox now. With a reason, the checkbox is disabled. It shows
     * the reason on hover, focus and a tap, and the reason is its description, as for a disabled
     * button.
     */
    reason?: ReactNode
    disabled?: boolean
    tone?: 'plain' | 'critical'
    /** A dot in a kind color before the label, such as the color of a calendar on its toggle. */
    dot?: KindColor
    /**
     * The state in which the label is quiet. Use `unchecked` for a toggle whose item is hidden while
     * off (a calendar). Use `checked` for a complete step, whose label also gets a line through it.
     */
    quiet?: 'checked' | 'unchecked'
    className?: string
}

/**
 * A checkbox with its label beside it, and an optional line below when the label is not sufficient.
 * The full row is the label, so a press at any point changes the checkbox. `critical` puts a frame in
 * the critical tone around the row, for a confirmation before a destructive step.
 *
 * `dot` puts a dot in a kind color before the label. Use it for a list of toggles for colored items,
 * such as the calendars in a calendar view. `quiet` puts the label in the muted ink in one state. For
 * such a toggle, this is the unchecked state. For a complete step of a checklist, it is the checked
 * state, with a line through the label.
 *
 * `reason` disables the checkbox and tells why, as a disabled button does. The reason shows above the
 * row on hover, on a tap and on focus. The checkbox stays in the tab order (`aria-disabled`), with the
 * reason as its description.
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

/** A group of checkbox fields with a title. The title names what the user chooses from. */
export function CheckboxList({ label, children, className }: CheckboxListProps) {
    return (
        <fieldset className={cn('flex min-w-0 flex-col gap-0.5', className)}>
            <legend className="mb-1.5 text-sm font-medium">{label}</legend>
            {children}
        </fieldset>
    )
}
