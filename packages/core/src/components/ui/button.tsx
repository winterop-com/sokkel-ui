'use client'

import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { type VariantProps } from 'class-variance-authority'

import { Children, isValidElement, useId, type AnchorHTMLAttributes, type ReactNode } from 'react'

import { FINGER_HIT, takesFinger } from '../../lib/finger'
import { Link } from '../Link'
import { cn } from '../../lib/utils'
import { Spinner } from './spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'
import { buttonVariants, drawn } from './button.shared'

export { buttonVariants } from './button.shared'

/** The step of a button on the size scale. */
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg'

/** The options for the classes of a button: its look, its size, whether it is square for an icon alone, and its hover tint. */
export interface ButtonVariants {
    variant?: VariantProps<typeof drawn>['variant']
    size?: ButtonSize | null
    /** Makes the button square with the height of its size, for an icon alone. */
    square?: boolean | null
    destructiveHover?: boolean | null
}

/** A busy button keeps its look while it ignores presses. */
const BUSY = 'cursor-progress! opacity-100!'

/** The sizes drawn smaller than a finger on a phone, which take a finger's hit area there instead of its height. */
const SMALL = new Set(['xs'])

/** The spinner at the size of the icons a button of each size draws. */
const SPINNER: Record<string, string | undefined> = { xs: 'size-3', sm: 'size-3.5' }

export type ButtonProps = ButtonPrimitive.Props &
    ButtonVariants & {
        /**
         * Why the user cannot press the button now. With a reason, the button is disabled and shows
         * the reason on hover, on focus and on a tap.
         */
        reason?: ReactNode
        /** The side on which the reason opens. */
        reasonSide?: 'top' | 'bottom' | 'left' | 'right'
        /**
         * The work of a press is in progress. A spinner shows in place of a leading icon, or before
         * the label, and the button ignores presses until the work ends.
         */
        busy?: boolean
        /** The address of the button. The button is then a link with the look of a button, which the user can open in a new tab or copy. */
        href?: string
        /** The `target` of a link, with `href`. */
        target?: string
        /** The `rel` of a link, with `href`. */
        rel?: string
    }

/**
 * A button.
 *
 * `reason` disables it and shows why on hover and on focus. After a tap by touch or pen, which have
 * no hover, the reason shows until the next press or for `tip-hold`. The button stays in the tab
 * order, so that the user can also get to the reason with the keyboard. The reason is the
 * description of the button too (`aria-describedby`), from a copy beside it. Thus a screen reader
 * reads it, whether the tooltip is open or not.
 *
 * `busy` shows that the work of a press is in progress. A spinner replaces a leading icon (or the
 * icon of an icon-only button), or shows before the label, and the label stays. The button is
 * disabled with `aria-busy` and `aria-disabled`. It keeps its focus and its look, and ignores
 * presses.
 *
 * `destructiveHover` gives any variant the critical tint under the pointer. Use it for a button that
 * deletes or destroys, but that must not be too strong before the pointer is on it.
 *
 * `href` makes it a link with the look of a button. It is a real anchor (through the app's
 * `LinkProvider`): Enter follows it, a middle click opens it in a new tab, and a screen reader calls
 * it a link. A link cannot be disabled, so with `reason` or `busy` it shows as the disabled button
 * instead.
 */
function Button({
    className,
    variant = 'default',
    size = 'md',
    square = false,
    reason,
    reasonSide = 'top',
    disabled,
    focusableWhenDisabled,
    busy = false,
    destructiveHover = false,
    href,
    target,
    rel,
    children,
    ...props
}: ButtonProps) {
    const held = reason !== undefined && reason !== null && reason !== false
    const reasonId = useId()
    const describedBy = held ? [props['aria-describedby'], reasonId].filter(Boolean).join(' ') : props['aria-describedby']
    const parts = busy ? Children.toArray(children) : []
    // The spinner stands in for a leading icon: an element before the label, or an icon-only button's icon.
    const lead = isValidElement(parts[0]) && (parts.length > 1 || square === true)
    const finger = SMALL.has(size ?? 'md') && takesFinger(href === undefined ? props.render : undefined, className)
    if (href !== undefined && !held && !busy && disabled !== true) {
        const { nativeButton: _native, render: _render, type: _type, ...anchor } = props
        return (
            <Link
                data-slot="button"
                data-button-size={size ?? 'md'}
                data-square={square || undefined}
                {...(anchor as AnchorHTMLAttributes<HTMLAnchorElement>)}
                href={href}
                target={target}
                rel={rel}
                className={cn(buttonVariants({ variant, size, square, destructiveHover }), finger && FINGER_HIT, className)}
            >
                {children}
            </Link>
        )
    }
    const button = (
        <ButtonPrimitive
            data-slot="button"
            data-button-size={size ?? 'md'}
            data-square={square || undefined}
            className={cn(buttonVariants({ variant, size, square, destructiveHover }), finger && FINGER_HIT, className, busy && BUSY)}
            disabled={held || busy || disabled}
            focusableWhenDisabled={held || busy || focusableWhenDisabled}
            aria-busy={busy || undefined}
            {...props}
            aria-describedby={describedBy}
        >
            {busy ? (
                <>
                    <Spinner aria-hidden role={undefined} aria-label={undefined} className={SPINNER[size ?? 'md']} />
                    {lead ? parts.slice(1) : parts}
                </>
            ) : (
                children
            )}
        </ButtonPrimitive>
    )
    if (!held) return button
    return (
        <>
            <Tooltip tap>
                <TooltipTrigger render={button} />
                <TooltipContent side={reasonSide}>{reason}</TooltipContent>
            </Tooltip>
            {/* The reason unseen and always drawn, for the description to point at; hidden from reading on its own, so a
                screen reader says it once, as the description, which is read from the element it names even when hidden. */}
            <span id={reasonId} aria-hidden className="sr-only">
                {reason}
            </span>
        </>
    )
}

export { Button }
