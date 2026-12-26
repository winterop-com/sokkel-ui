'use client'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { buttonVariants } from './ui/button.shared'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader } from './ui/empty'
import { NOT_FOUND_PART } from './NotFound.shared'

export { NOT_FOUND_MESSAGES, NOT_FOUND_PART, NOT_FOUND_WORDS } from './NotFound.shared'

/** The words of a not-found page. */
export interface NotFoundWords {
    title: string
    /** The line under the title. It gets the address that has no page. */
    detail: (address: string) => string
    /** The link back to the app's first page. */
    home: string
}

export interface NotFoundProps {
    /** The address that has no page, in the form that the reader sees. The default is the hash of the location (`#/jobs/gone`). */
    address?: string
    /** The address of the link back, which is the app's first page. The default is `#/`. */
    homeHref?: string
    words?: Partial<NotFoundWords>
    className?: string
}

/**
 * The page for an address that has no page in the app. Use it so that the app does not show its
 * first page as if the address were correct. It shows the address and a link to the first page. Its
 * title is the page's `h1`, so that `Shell`'s `routeKey` moves the focus to it.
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
