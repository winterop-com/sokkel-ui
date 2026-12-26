import { cva } from 'class-variance-authority'
import { INVALID_EDGE } from '../../lib/issue-edge'
import type { ButtonVariants } from './button'

export const drawn = cva(
    `group/button inline-flex shrink-0 items-center justify-center rounded-control border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-disabled aria-disabled:cursor-not-allowed aria-disabled:opacity-disabled aria-disabled:active:translate-y-0 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 ${INVALID_EDGE}`,
    {
        variants: {
            variant: {
                default: 'bg-primary text-primary-foreground not-aria-disabled:hover:bg-primary-hover',
                outline:
                    'border-border bg-background not-aria-disabled:hover:bg-hover not-aria-disabled:hover:text-foreground aria-expanded:bg-hover aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:aria-expanded:bg-hover dark:aria-invalid:border-critical/80',
                secondary:
                    'bg-secondary text-secondary-foreground not-aria-disabled:hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
                ghost: 'not-aria-disabled:hover:bg-hover not-aria-disabled:hover:text-foreground aria-expanded:bg-hover aria-expanded:text-foreground',
                destructive:
                    'bg-destructive/10 text-destructive not-aria-disabled:hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:not-aria-disabled:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
                link: 'text-primary-ink underline-offset-4 not-aria-disabled:hover:underline',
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
            /** The critical tint under the pointer, on any variant, for a button that deletes or destroys. */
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

/** The classes of a button, for another element with the look of a button. */
export function buttonVariants({ variant, size, square, destructiveHover }: ButtonVariants = {}): string {
    const step = size ?? 'md'
    return drawn({ variant, size: square === true ? `square-${step}` : step, destructiveHover })
}
