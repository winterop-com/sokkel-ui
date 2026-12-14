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

/** A button's step on the size scale. */
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg'

/** The options a button's classes are drawn from: its look, its size, whether it is square for an icon alone, its hover tint. */
export interface ButtonVariants {
    variant?: VariantProps<typeof drawn>['variant']
    size?: ButtonSize | null
    /** Drawn square at its size's height, for an icon alone. */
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
        /** Why the button cannot be pressed now; given, the button is disabled and shows it on hover, focus and a tap. */
        reason?: ReactNode
        /** Which side the reason opens on. */
        reasonSide?: 'top' | 'bottom' | 'left' | 'right'
        /** Work a press started is under way: a spinner in place of a leading icon, or before the label, and presses ignored until it ends. */
        busy?: boolean
        /** Where it goes: the button is then a link drawn as a button, which opens in a new tab and can be copied. */
        href?: string
        /** A link's `target`, with `href`. */
        target?: string
        /** A link's `rel`, with `href`. */
        rel?: string
    }

/**
 * A button. `reason` disables it and says why: the reason shows on hover and on focus, and on a tap
 * by touch or pen, which has no hover, until the next press or for `tip-hold`; the button stays in
 * the tab order so a keyboard reaches the reason too. The reason is also the
 * button's description (`aria-describedby`), read from a copy kept beside it, so a screen reader
 * says it whether or not the tooltip is open. `busy` says the work a press
 * started is under way: a spinner takes the place of a leading icon (an icon-only button's icon), or
 * comes before the label, the label stays, and the button is shut, `aria-busy` and `aria-disabled`,
 * keeping its focus and its look while it ignores presses. `destructiveHover` gives any variant the
 * critical tint under the pointer, for a button that destroys but should not shout until pointed at.
 * `href` makes it a link drawn as a button: a real anchor (through the app's `LinkProvider`) that
 * Enter follows, a middle click opens in a new tab and a screen reader names a link. A link cannot
 * be shut, so with `reason` or `busy` it is drawn as the shut button instead.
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
