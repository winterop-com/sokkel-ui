'use client'

import { CheckIcon, MinusIcon } from 'lucide-react'

import { cn } from '../../lib/cn'
import { CHECKBOX, CHECKBOX_INDICATOR } from './checkbox-look.shared'

export { CHECKBOX, CHECKBOX_INDICATOR } from './checkbox-look.shared'

export interface PlainCheckboxProps {
    checked: boolean
    indeterminate?: boolean
    onCheckedChange?: (checked: boolean) => void
    disabled?: boolean
    /** Shut but still reached by the keyboard, so it can say why: `aria-disabled`, and a press does nothing. */
    shut?: boolean
    'aria-label'?: string
    'aria-describedby'?: string
    className?: string
}

/**
 * A checkbox as a button, in the look of Base UI's, for a box that only ticks and unticks, as in a
 * form's own label: a press on the label presses it, and Space or Enter does from the keyboard. It
 * carries none of Base UI's checkbox, so a forms page that draws only these never loads it.
 */
export function PlainCheckbox({
    checked,
    indeterminate = false,
    onCheckedChange,
    disabled,
    shut = false,
    className,
    ...rest
}: PlainCheckboxProps) {
    // Base UI marks an indeterminate box as that alone, and a box as checked or unchecked otherwise.
    const state = indeterminate ? { 'data-indeterminate': '' } : checked ? { 'data-checked': '' } : { 'data-unchecked': '' }
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={indeterminate ? 'mixed' : checked}
            disabled={disabled}
            aria-disabled={shut || undefined}
            data-slot="checkbox"
            {...state}
            {...rest}
            className={cn(CHECKBOX, className)}
            onClick={() => {
                if (!shut) onCheckedChange?.(!checked)
            }}
        >
            {(checked || indeterminate) && (
                <span data-slot="checkbox-indicator" {...state} className={CHECKBOX_INDICATOR}>
                    <CheckboxMarks />
                </span>
            )}
        </button>
    )
}

/** A check, or a dash when the box is indeterminate. */
export function CheckboxMarks() {
    return (
        <>
            <CheckIcon className="in-data-indeterminate:hidden" />
            <MinusIcon className="hidden in-data-indeterminate:block" />
        </>
    )
}
