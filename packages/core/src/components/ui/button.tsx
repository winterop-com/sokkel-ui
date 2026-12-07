import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'

import { Children, isValidElement, useId, type ReactNode } from 'react'

import { FINGER_HIT, takesFinger } from '../../lib/finger'
import { INVALID_EDGE } from '../../lib/issue-edge'
import { cn } from '../../lib/utils'
import { Spinner } from './spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'

const drawn = cva(
    `group/button inline-flex shrink-0 items-center justify-center rounded-control border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-disabled aria-disabled:cursor-not-allowed aria-disabled:opacity-disabled aria-disabled:active:translate-y-0 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 ${INVALID_EDGE}`,
    {
        variants: {
            variant: {
                default: 'bg-primary text-primary-foreground not-aria-disabled:hover:bg-primary/80',
                outline:
                    'border-border bg-background not-aria-disabled:hover:bg-hover not-aria-disabled:hover:text-foreground aria-expanded:bg-hover aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:aria-expanded:bg-hover dark:aria-invalid:border-critical/80',
                secondary:
                    'bg-secondary text-secondary-foreground not-aria-disabled:hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
                ghost: 'not-aria-disabled:hover:bg-hover not-aria-disabled:hover:text-foreground aria-expanded:bg-hover aria-expanded:text-foreground',
                destructive:
                    'bg-destructive/10 text-destructive not-aria-disabled:hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:not-aria-disabled:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
                link: 'text-primary underline-offset-4 not-aria-disabled:hover:underline',
            },
            size: {
                md: 'h-(--density-control) gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 max-md:min-h-finger',
                xs: "h-(--density-control-xs) gap-1 rounded-[min(var(--control-radius),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-control has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
                sm: "h-(--density-control-sm) gap-1 rounded-[min(var(--control-radius),12px)] px-2.5 text-xs in-data-[slot=button-group]:rounded-control has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 max-md:min-h-finger [&_svg:not([class*='size-'])]:size-3.5",
                lg: 'h-(--density-control-lg) gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 max-md:min-h-finger',
                'square-md': 'size-(--density-control) max-md:min-h-finger max-md:min-w-finger',
                'square-xs':
                    "size-(--density-control-xs) rounded-[min(var(--control-radius),10px)] in-data-[slot=button-group]:rounded-control [&_svg:not([class*='size-'])]:size-3",
                'square-sm':
                    'size-(--density-control-sm) rounded-[min(var(--control-radius),12px)] in-data-[slot=button-group]:rounded-control max-md:min-h-finger max-md:min-w-finger',
                'square-lg': 'size-(--density-control-lg) max-md:min-h-finger max-md:min-w-finger',
            },
            /** The critical tint under the pointer, on any variant, for a button that destroys. */
            destructiveHover: {
                true: 'not-aria-disabled:hover:bg-critical/10 not-aria-disabled:hover:text-critical-ink',
                false: '',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'md',
            destructiveHover: false,
        },
    },
)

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

/** A button's classes, for an element drawn as a button that is not one. */
function buttonVariants({ variant, size, square, destructiveHover }: ButtonVariants = {}): string {
    const step = size ?? 'md'
    return drawn({ variant, size: square === true ? `square-${step}` : step, destructiveHover })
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
    children,
    ...props
}: ButtonProps) {
    const held = reason !== undefined && reason !== null && reason !== false
    const reasonId = useId()
    const describedBy = held ? [props['aria-describedby'], reasonId].filter(Boolean).join(' ') : props['aria-describedby']
    const parts = busy ? Children.toArray(children) : []
    // The spinner stands in for a leading icon: an element before the label, or an icon-only button's icon.
    const lead = isValidElement(parts[0]) && (parts.length > 1 || square === true)
    const finger = SMALL.has(size ?? 'md') && takesFinger(props.render, className)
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

export { Button, buttonVariants }
