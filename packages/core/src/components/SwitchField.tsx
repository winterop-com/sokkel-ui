'use client'

import { CircleHelp } from 'lucide-react'
import type { ReactNode } from 'react'

import { Switch } from './ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

export interface SwitchFieldProps {
    id: string
    label: string
    /** What the setting does when it is on. It shows on hover or focus of the help mark. */
    explain?: string
    /** A short muted word beside the label, such as `default` for a setting with its default value. */
    note?: ReactNode
    /**
     * Why the user cannot change the setting now. With a reason, the switch is disabled, and the
     * reason shows under the label in place of the help mark.
     */
    reason?: ReactNode
    checked?: boolean
    defaultChecked?: boolean
    onCheckedChange?: (checked: boolean) => void
    disabled?: boolean
}

/**
 * An on/off setting, with its label and the switch at the right edge of the row. The full row is
 * the label, so a press anywhere on it changes the switch. If the label alone does not tell what
 * the setting does, a tooltip on a help mark beside the label tells it. `reason` disables the
 * switch and shows why in a line under the label, so that the user can read it without hover.
 */
export function SwitchField({ id, label, explain, note, reason, checked, defaultChecked, onCheckedChange, disabled }: SwitchFieldProps) {
    const held = reason !== undefined && reason !== null && reason !== false
    const reasonId = `${id}-reason`
    return (
        <label
            htmlFor={id}
            className="flex min-h-(--density-control) cursor-pointer items-center justify-between gap-4 text-sm has-disabled:cursor-not-allowed"
        >
            <span className="flex min-w-0 flex-col">
                {/* A long label breaks within its room, and the note and help mark wrap under it, never running under the switch. */}
                <span className="flex min-w-0 flex-wrap items-center gap-x-1.5">
                    <span id={`${id}-label`} className="min-w-0 wrap-anywhere">
                        {label}
                    </span>
                    {note !== undefined && <span className="min-w-0 text-xs wrap-anywhere text-faint">{note}</span>}
                    {explain !== undefined && !held && (
                        <Tooltip>
                            <TooltipTrigger
                                render={(props) => (
                                    <button
                                        {...props}
                                        type="button"
                                        aria-label={explain}
                                        className="flex size-4 items-center justify-center rounded-full text-faint outline-none hover:text-muted-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                                    >
                                        <CircleHelp className="size-3.5" aria-hidden />
                                    </button>
                                )}
                            />
                            <TooltipContent>{explain}</TooltipContent>
                        </Tooltip>
                    )}
                </span>
                {held && (
                    <span id={reasonId} className="text-help text-muted-foreground">
                        {reason}
                    </span>
                )}
            </span>
            <Switch
                id={id}
                checked={checked}
                defaultChecked={defaultChecked}
                onCheckedChange={(value) => onCheckedChange?.(value)}
                disabled={held || disabled}
                aria-labelledby={`${id}-label`}
                aria-describedby={held ? reasonId : undefined}
            />
        </label>
    )
}
