import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/cn'

const alertVariants = cva(
    "group/alert relative grid w-full gap-0.5 rounded-surface border px-2.5 py-2 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4",
    {
        variants: {
            variant: {
                default: 'bg-card text-card-foreground',
                destructive: 'bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 *:[svg]:text-current',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
)

export type AlertProps = React.ComponentProps<'div'> & VariantProps<typeof alertVariants>

/**
 * The basic message box behind the library's own messages, for a short message in a form, such as a
 * refused sign-in. Use one of these first:
 *
 * - `Banner` for a state of the full screen that continues,
 * - `PageState` for the result of a read,
 * - `Problem` for one problem beside the thing that it is about,
 * - `Callout` for a note about the content around it,
 * - a toast for the result of an action.
 */
function Alert({ className, variant, ...props }: AlertProps) {
    return <div data-slot="alert" role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
}

export type AlertTitleProps = React.ComponentProps<'div'>

function AlertTitle({ className, ...props }: AlertTitleProps) {
    return (
        <div
            data-slot="alert-title"
            className={cn(
                'font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground',
                className,
            )}
            {...props}
        />
    )
}

export type AlertDescriptionProps = React.ComponentProps<'div'>

function AlertDescription({ className, ...props }: AlertDescriptionProps) {
    return (
        <div
            data-slot="alert-description"
            className={cn(
                'text-sm text-balance text-muted-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4',
                className,
            )}
            {...props}
        />
    )
}

export type AlertActionProps = React.ComponentProps<'div'>

function AlertAction({ className, ...props }: AlertActionProps) {
    return <div data-slot="alert-action" className={cn('absolute top-2 right-2', className)} {...props} />
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
