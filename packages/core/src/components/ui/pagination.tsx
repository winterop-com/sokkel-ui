'use client'

import * as React from 'react'
import { cn } from '../../lib/cn'

import { Link } from '../Link'
import { useWords } from '../../lib/words'
import { Button } from './button'
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from 'lucide-react'
import { PAGINATION_PART } from './pagination.shared'

export { PAGINATION_PART, PAGINATION_WORDS } from './pagination.shared'

/** The words of pagination: the name of its landmark, the words and names of its steps, and the name of the gap. */
export interface PaginationWords {
    label: string
    previous: string
    previousLabel: string
    next: string
    nextLabel: string
    more: string
}

export type PaginationProps = React.ComponentProps<'nav'>

function Pagination({ className, ...props }: PaginationProps) {
    const words = useWords(PAGINATION_PART)
    return (
        <nav
            role="navigation"
            aria-label={words.label}
            data-slot="pagination"
            className={cn('mx-auto flex w-full justify-center', className)}
            {...props}
        />
    )
}

export type PaginationContentProps = React.ComponentProps<'ul'>

function PaginationContent({ className, ...props }: PaginationContentProps) {
    return <ul data-slot="pagination-content" className={cn('flex items-center gap-0.5', className)} {...props} />
}

export type PaginationItemProps = React.ComponentProps<'li'>

function PaginationItem({ ...props }: PaginationItemProps) {
    return <li data-slot="pagination-item" {...props} />
}

export type PaginationLinkProps = {
    isActive?: boolean
} & Pick<React.ComponentProps<typeof Button>, 'size' | 'square'> &
    React.ComponentProps<'a'>

function PaginationLink({ className, isActive, size = 'md', square = true, href, children, ...props }: PaginationLinkProps) {
    if (href === undefined) {
        return (
            <Button
                variant={isActive ? 'outline' : 'ghost'}
                size={size}
                square={square}
                className={cn(className)}
                nativeButton={false}
                render={<Link aria-current={isActive ? 'page' : undefined} data-slot="pagination-link" data-active={isActive} {...props} />}
            >
                {children}
            </Button>
        )
    }
    return (
        <Button
            variant={isActive ? 'outline' : 'ghost'}
            size={size}
            square={square}
            className={cn(className)}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            data-slot="pagination-link"
            data-active={isActive}
            {...(props as Omit<React.ComponentProps<typeof Button>, 'href'>)}
        >
            {children}
        </Button>
    )
}

export type PaginationPreviousProps = React.ComponentProps<typeof PaginationLink> & { text?: string }

/**
 * The step back. It is as wide as its words, and is not square as the number of a page is. Below
 * `sm`, it is only its chevron, wide enough for a finger.
 */
function PaginationPrevious({ className, text, square = false, ...props }: PaginationPreviousProps) {
    const words = useWords(PAGINATION_PART)
    return (
        <PaginationLink
            aria-label={words.previousLabel}
            size="md"
            square={square}
            className={cn('pl-1.5! max-sm:min-w-finger max-sm:px-0!', className)}
            {...props}
        >
            <ChevronLeftIcon data-icon="inline-start" />
            <span className="hidden sm:block">{text ?? words.previous}</span>
        </PaginationLink>
    )
}

export type PaginationNextProps = React.ComponentProps<typeof PaginationLink> & { text?: string }

/**
 * The step forward. It is as wide as its words, and is not square as the number of a page is. Below
 * `sm`, it is only its chevron, wide enough for a finger.
 */
function PaginationNext({ className, text, square = false, ...props }: PaginationNextProps) {
    const words = useWords(PAGINATION_PART)
    return (
        <PaginationLink
            aria-label={words.nextLabel}
            size="md"
            square={square}
            className={cn('pr-1.5! max-sm:min-w-finger max-sm:px-0!', className)}
            {...props}
        >
            <span className="hidden sm:block">{text ?? words.next}</span>
            <ChevronRightIcon data-icon="inline-end" />
        </PaginationLink>
    )
}

export type PaginationEllipsisProps = React.ComponentProps<'span'>

function PaginationEllipsis({ className, ...props }: PaginationEllipsisProps) {
    const words = useWords(PAGINATION_PART)
    return (
        <span
            aria-hidden
            data-slot="pagination-ellipsis"
            className={cn("flex size-(--density-control) items-center justify-center [&_svg:not([class*='size-'])]:size-4", className)}
            {...props}
        >
            <MoreHorizontalIcon />
            <span className="sr-only">{words.more}</span>
        </span>
    )
}

export { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious }
