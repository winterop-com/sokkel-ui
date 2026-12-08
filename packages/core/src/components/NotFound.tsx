'use client'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { buttonVariants } from './ui/button.shared'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader } from './ui/empty'
import { NOT_FOUND_PART } from './NotFound.shared'

export { NOT_FOUND_MESSAGES, NOT_FOUND_PART, NOT_FOUND_WORDS } from './NotFound.shared'

/** What a not-found page says. */
export interface NotFoundWords {
    title: string
    /** The line under the title, given the address that leads nowhere. */
    detail: (address: string) => string
    /** The link back to the app's first page. */
    home: string
}

export interface NotFoundProps {
    /** The address that leads nowhere, as the reader sees it; the location's hash (`#/jobs/gone`) by default. */
    address?: string
    /** Where the way back goes: the app's first page, `#/` by default. */
    homeHref?: string
    words?: Partial<NotFoundWords>
    className?: string
}

/**
 * The page an app draws for an address none of its pages answers, in place of drawing its first
 * page as if nothing were wrong: what the address was, and a link to the first page. Its title is
 * the page's `h1`, so `Shell`'s `routeKey` moves the focus to it.
 */
export function NotFound({ address, homeHref = '#/', words: given, className }: NotFoundProps) {
    const words = useWords(NOT_FOUND_PART, given)
    const shown = address ?? (typeof window === 'undefined' ? '' : window.location.hash)
    return (
        <Empty data-slot="not-found" className={className}>
            <EmptyHeader>
                <h1 className="text-sm font-medium tracking-tight">{words.title}</h1>
                <EmptyDescription>{words.detail(shown)}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
                <a href={homeHref} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
                    {words.home}
                </a>
            </EmptyContent>
        </Empty>
    )
}
