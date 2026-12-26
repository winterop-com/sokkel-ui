import * as React from 'react'
import { cn } from '../../lib/cn'

export type CardProps = React.ComponentProps<'div'> & { size?: 'md' | 'sm' }

/**
 * A card: a surface with a border and the background of a card, with slots for a header, content and
 * a footer. Its title has the heading face and the text color of section heads, as in a `Section`. A
 * header with `bar` looks like the head of a boxed `Section`. It is a strip at the top edge, with
 * the background and the line of section heads.
 */
function Card({ className, size = 'md', ...props }: CardProps) {
    return (
        <div
            data-slot="card"
            data-size={size}
            className={cn(
                'group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-surface border border-border-strong bg-card py-(--card-spacing) text-sm text-card-foreground [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>[data-slot=card-header][data-bar]:first-child]:pt-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0',
                className,
            )}
            {...props}
        />
    )
}

export type CardHeaderProps = React.ComponentProps<'div'> & {
    /** Gives the header the look of a boxed `Section`'s head: a strip with the background of section heads above their line. */
    bar?: boolean
}

function CardHeader({ className, bar = false, ...props }: CardHeaderProps) {
    return (
        <div
            data-slot="card-header"
            data-bar={bar || undefined}
            className={cn(
                'group/card-header @container/card-header grid auto-rows-min items-start gap-1 px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)',
                'data-bar:min-h-(--density-panel-head) data-bar:content-center data-bar:items-center data-bar:gap-0.5 data-bar:border-b data-bar:border-section-head-line data-bar:bg-section-head-ground data-bar:py-1.5',
                className,
            )}
            {...props}
        />
    )
}

export type CardTitleProps = React.ComponentProps<'div'>

function CardTitle({ className, ...props }: CardTitleProps) {
    return (
        <div
            data-slot="card-title"
            className={cn(
                'font-heading text-section-title text-section-head-ink group-data-bar/card-header:truncate group-data-bar/card-header:text-head',
                className,
            )}
            {...props}
        />
    )
}

export type CardDescriptionProps = React.ComponentProps<'div'>

function CardDescription({ className, ...props }: CardDescriptionProps) {
    return <div data-slot="card-description" className={cn('text-sm text-muted-foreground', className)} {...props} />
}

export type CardActionProps = React.ComponentProps<'div'>

function CardAction({ className, ...props }: CardActionProps) {
    return (
        <div
            data-slot="card-action"
            className={cn('col-start-2 row-span-2 row-start-1 self-start justify-self-end', className)}
            {...props}
        />
    )
}

export type CardContentProps = React.ComponentProps<'div'>

function CardContent({ className, ...props }: CardContentProps) {
    return <div data-slot="card-content" className={cn('px-(--card-spacing)', className)} {...props} />
}

export type CardFooterProps = React.ComponentProps<'div'>

function CardFooter({ className, ...props }: CardFooterProps) {
    return (
        <div
            data-slot="card-footer"
            className={cn('flex items-center border-t border-border bg-panel-ground p-(--card-spacing)', className)}
            {...props}
        />
    )
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent }
