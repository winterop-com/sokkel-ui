'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Button, type ButtonSize } from './ui/button'
import { Kbd } from './ui/kbd'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

export type IconButtonProps = Omit<
    ComponentProps<typeof Button>,
    'children' | 'size' | 'square' | 'aria-label' | 'aria-pressed' | 'reason' | 'reasonSide'
> & {
    /** What the button does. It is the tooltip and the accessible name. */
    label: string
    /** A sentence for the tooltip in place of the label, when the short name is not sufficient. */
    tooltip?: ReactNode
    /** The key that does the same, drawn as a key in the tooltip, such as `shortcutLabel('e')`. */
    shortcut?: string
    /** For an action that destroys data. The button has the critical tint under the pointer. */
    destructive?: boolean
    /** The icon. */
    children: ReactNode
    /** Its step on the size scale. The button is a square with that step's height. */
    size?: ButtonSize
    /** On or off, for a button that toggles. Do not give it for a button that acts. */
    pressed?: boolean
    /** The side on which the tooltip opens. */
    side?: 'top' | 'bottom' | 'left' | 'right'
    /** Why a person cannot press the button now. With a reason, the button is disabled and its tooltip shows the reason, also on a tap. */
    reason?: ReactNode
}

/**
 * A button that shows only an icon. Its label is its accessible name and its tooltip, so the two
 * always agree. The icon of a ghost button is in the quiet ink until hover. `pressed` marks a
 * toggle as on, with the same fill as other pressed toggles.
 *
 * `reason` disables the button. It adds the reason to the tooltip, under the label, and to the
 * button's description (`aria-describedby`) for a screen reader. The button can still get the
 * focus, so that a person can read the reason. A tap by touch or pen shows the tooltip, as for a
 * disabled `Button`.
 *
 * `tooltip` gives the tooltip a longer sentence than the name, and `shortcut` draws the key that
 * does the same beside it. `destructive` tints a button that deletes in the critical tone under the
 * pointer.
 */
export function IconButton({
    label,
    tooltip,
    shortcut,
    destructive = false,
    children,
    variant = 'ghost',
    size = 'sm',
    pressed,
    side = 'top',
    reason,
    disabled,
    className,
    ...props
}: IconButtonProps) {
    const held = reason !== undefined && reason !== null && reason !== false
    const reasonId = useId()
    const said = tooltip ?? label
    // `aria-pressed` reaches here through the spread despite the type; `pressed` wins, and it stands in.
    const given = (props as { 'aria-pressed'?: boolean | 'true' | 'false' | 'mixed' })['aria-pressed']
    const on = pressed ?? (given === undefined ? undefined : given === true || given === 'true')
    const shown = (
        <Tooltip tap={held}>
            <TooltipTrigger
                render={
                    <Button
                        {...props}
                        aria-describedby={
                            held ? [props['aria-describedby'], reasonId].filter(Boolean).join(' ') : props['aria-describedby']
                        }
                        variant={variant}
                        size={size}
                        square
                        aria-label={label}
                        aria-pressed={on}
                        disabled={held || disabled}
                        focusableWhenDisabled={held || props.focusableWhenDisabled}
                        destructiveHover={destructive || props.destructiveHover}
                        className={cn(variant === 'ghost' && 'text-muted-foreground', on === true && 'bg-muted text-foreground', className)}
                    />
                }
            >
                {children}
            </TooltipTrigger>
            <TooltipContent side={side}>
                {held ? (
                    <span className="flex flex-col">
                        <span className="font-medium">{said}</span>
                        <span>{reason}</span>
                    </span>
                ) : (
                    said
                )}
                {shortcut !== undefined && <Kbd>{shortcut}</Kbd>}
            </TooltipContent>
        </Tooltip>
    )
    if (!held) return shown
    return (
        <>
            {shown}
            {/* The reason unseen and always drawn, for the description to point at, as `Button` keeps its own. */}
            <span id={reasonId} aria-hidden className="sr-only">
                {reason}
            </span>
        </>
    )
}
