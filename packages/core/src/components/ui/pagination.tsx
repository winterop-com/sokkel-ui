import * as React from 'react'
import { cn } from '../../lib/cn'

import { Link } from '../Link'
import { useWords, type WordsPart } from '../../lib/words'
import { Button } from './button'
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from 'lucide-react'

/** The words pagination says: its landmark's name, its steps' words and names, and the gap's name. */
export interface PaginationWords {
    label: string
    previous: string
    previousLabel: string
    next: string
    nextLabel: string
    more: string
}

export const PAGINATION_WORDS: PaginationWords = {
    label: 'Pagination',
    previous: 'Previous',
    previousLabel: 'Go to the previous page',
    next: 'Next',
    nextLabel: 'Go to the next page',
    more: 'More pages',
}

/** Where a catalog holds pagination's words. */
export const PAGINATION_PART: WordsPart<PaginationWords> = { id: 'pagination', words: PAGINATION_WORDS }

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

function PaginationLink({ className, isActive, size = 'md', square = true, ...props }: PaginationLinkProps) {
    return (
        <Button
            variant={isActive ? 'outline' : 'ghost'}
            size={size}
            square={square}
            className={cn(className)}
            nativeButton={false}
            render={<Link aria-current={isActive ? 'page' : undefined} data-slot="pagination-link" data-active={isActive} {...props} />}
        />
    )
}

export type PaginationPreviousProps = React.ComponentProps<typeof PaginationLink> & { text?: string }

function PaginationPrevious({ className, text, ...props }: PaginationPreviousProps) {
    const words = useWords(PAGINATION_PART)
    return (
        <PaginationLink aria-label={words.previousLabel} size="md" className={cn('pl-1.5!', className)} {...props}>
            <ChevronLeftIcon data-icon="inline-start" />
            <span className="hidden sm:block">{text ?? words.previous}</span>
        </PaginationLink>
    )
}

export type PaginationNextProps = React.ComponentProps<typeof PaginationLink> & { text?: string }

function PaginationNext({ className, text, ...props }: PaginationNextProps) {
    const words = useWords(PAGINATION_PART)
    return (
        <PaginationLink aria-label={words.nextLabel} size="md" className={cn('pr-1.5!', className)} {...props}>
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
