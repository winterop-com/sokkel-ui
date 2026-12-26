'use client'

import { ArrowUpRight } from 'lucide-react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { CopyButton } from './CopyButton'
import { Link } from './Link'
import { API_LINK_PART } from './ApiLink.shared'

export { API_LINK_PART, API_LINK_WORDS } from './ApiLink.shared'

export interface ApiLinkWords {
    copy: string
    copied: string
    /** The words after the path for a screen reader when the chip opens the address. */
    opens: string
}

/** The ink a method is written in: reads quiet, writes in the warning ink, deletes in the critical. */
function methodTone(method: string): string {
    const name = method.toUpperCase()
    if (name === 'DELETE') return 'text-critical-ink'
    if (name === 'POST' || name === 'PUT' || name === 'PATCH') return 'text-warning-ink'
    return 'text-muted-foreground'
}

export interface ApiLinkProps {
    method?: string
    path: string
    href?: string
    copyValue?: string
    /** The full chip opens `href` (or the path) in a new tab. It replaces the copy button. */
    open?: boolean
    className?: string
    words?: Partial<ApiLinkWords>
}

const CHIP = 'inline-flex h-6 max-w-full min-w-0 items-center gap-1.5 rounded-chip border border-border bg-muted/50 pl-2'
const PATH = 'min-w-0 truncate font-mono text-xs'

/**
 * A small chip that names the request behind a screen by its method and path:
 * `GET /api/jobs/nightly-export`. The copy button copies the method and the path. If the app gives
 * `copyValue`, the button copies that, such as the full address or a curl line.
 *
 * With `href` the path is a link, to the API's reference or the raw response. With `open` the full chip
 * is one link in a new tab, and there is no copy button. The link opens `href`, or the path when there
 * is no `href`. The path truncates in a narrow space, and shows its full text on hover.
 */
export function ApiLink({ method = 'GET', path, href, copyValue, open = false, className, words: given }: ApiLinkProps) {
    const words = useWords(API_LINK_PART, given)
    const verb = <span className={cn('shrink-0 font-mono text-xs font-medium', methodTone(method))}>{method.toUpperCase()}</span>
    if (open) {
        return (
            <Link
                data-slot="api-link"
                href={href ?? path}
                target="_blank"
                rel="noreferrer"
                title={path}
                className={cn(
                    CHIP,
                    'pr-2 text-foreground outline-none hover:bg-hover focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid',
                    className,
                )}
            >
                {verb}
                <span className={PATH}>{path}</span>
                <span className="sr-only">, {words.opens}</span>
                <ArrowUpRight className="size-3 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
        )
    }
    return (
        <span data-slot="api-link" className={cn(CHIP, className)}>
            {verb}
            {href === undefined ? (
                <span title={path} className={PATH}>
                    {path}
                </span>
            ) : (
                <Link
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    title={path}
                    className={cn(
                        PATH,
                        'inline-flex items-center gap-0.5 rounded-mini underline-offset-2 outline-none hover:underline focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid',
                    )}
                >
                    <span className="truncate">{path}</span>
                    <ArrowUpRight className="size-3 shrink-0" aria-hidden />
                </Link>
            )}
            <CopyButton value={copyValue ?? `${method.toUpperCase()} ${path}`} size="xs" words={words} className="shrink-0" />
        </span>
    )
}
