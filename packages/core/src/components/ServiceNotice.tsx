import { ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords, type WordsPart } from '../lib/words'
import { LineBadge, type LineHue } from './LineBadge'
import { Unfoldable } from './Unfoldable'

/** What a notice tells of: something that happened, work under way, or work planned ahead. */
export type ServiceNoticeKind = 'incident' | 'work' | 'planned'

export interface ServiceNoticeLine {
    code: string
    hue?: LineHue
    /** Where it runs, said after the code. */
    name?: string
}

export interface ServiceNoticeLink {
    label: string
    href: string
}

export interface ServiceNoticeWords {
    from: string
    to: string
    updated: string
    /** The head of the lines it may touch. */
    lines: string
    /** The head of the stations it may touch. */
    stations: string
    /** The head of the links out, such as to each operator. */
    links: string
    /** Said of a link that leaves for another site. */
    leaves: string
    /** Each kind's name, said before the title to a screen reader and on its mark. */
    incident: string
    work: string
    planned: string
}

export const SERVICE_NOTICE_WORDS: ServiceNoticeWords = {
    from: 'From',
    to: 'To',
    updated: 'Updated',
    lines: 'Lines that may be affected',
    stations: 'Stations that may be affected',
    links: 'More about your journey',
    leaves: 'Opens another site',
    incident: 'Incident',
    work: 'Work under way',
    planned: 'Planned work',
}

/** Where a catalog holds a service notice's words. */
export const SERVICE_NOTICE_PART: WordsPart<ServiceNoticeWords> = { id: 'serviceNotice', words: SERVICE_NOTICE_WORDS }

/** Each kind's mark: an incident in the critical color, work under way in warning, planned work in info. */
const MARK: Record<ServiceNoticeKind, string> = {
    incident: 'bg-critical',
    work: 'bg-warning',
    planned: 'bg-info',
}

export interface ServiceNoticeProps {
    /** The stretch or the station it is about, such as harbor to juniper. */
    title: string
    kind: ServiceNoticeKind
    /** When it starts and ends, as the app writes them; an incident may have no end yet. */
    from?: string
    to?: string
    /** When it was last changed, as the app writes it. */
    updated?: string
    /** What happens, in a sentence or two. */
    children?: ReactNode
    lines?: readonly ServiceNoticeLine[]
    stations?: readonly string[]
    /** Links out for more, such as to each operator; each opens another site. */
    links?: readonly ServiceNoticeLink[]
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    words?: Partial<ServiceNoticeWords>
    className?: string
}

/** A run of its from, to and updated, each with its word. */
function Times({ from, to, updated, words }: Pick<ServiceNoticeProps, 'from' | 'to' | 'updated'> & { words: ServiceNoticeWords }) {
    const parts = [
        [words.from, from],
        [words.to, to],
        [words.updated, updated],
    ].filter((part): part is [string, string] => part[1] !== undefined)
    return (
        <span className="flex min-w-0 flex-wrap gap-x-3 gap-y-0.5">
            {parts.map(([word, value]) => (
                <span key={word} className="whitespace-nowrap">
                    <span className="text-muted-foreground">{word}</span> <span className="tabular-nums">{value}</span>
                </span>
            ))}
        </span>
    )
}

/**
 * A notice of trouble on a line: an incident, work under way or work planned, as a traffic page
 * lists them. Its row says what it is (its kind's mark and the stretch), and when it runs and was
 * last changed; unfolded, what happens, the lines and the stations it may touch, and the links out.
 * Each line is its badge with where it runs; each link says it opens another site.
 */
export function ServiceNotice({
    title,
    kind,
    from,
    to,
    updated,
    children,
    lines = [],
    stations = [],
    links = [],
    open,
    defaultOpen,
    onOpenChange,
    words: given,
    className,
}: ServiceNoticeProps) {
    const words = useWords(SERVICE_NOTICE_PART, given)
    return (
        <Unfoldable
            className={cn('min-w-0', className)}
            open={open}
            defaultOpen={defaultOpen}
            onOpenChange={onOpenChange}
            wrapSummary
            heading={
                <span data-slot="service-notice" data-kind={kind} className="flex min-w-0 items-center gap-2">
                    <span aria-hidden className={cn('size-2.5 shrink-0 rounded-full', MARK[kind])} />
                    <span className="sr-only">{words[kind]}: </span>
                    <span className="min-w-0 truncate">{title}</span>
                </span>
            }
            summary={<Times from={from} to={to} updated={updated} words={words} />}
        >
            <div className="flex min-w-0 flex-col gap-3 text-sm">
                {/* The row's summary gives way as it unfolds, so its times stand first here. */}
                <span className="text-help">
                    <Times from={from} to={to} updated={updated} words={words} />
                </span>
                {children !== undefined && <div className="max-w-prose">{children}</div>}
                {lines.length > 0 && (
                    <section className="flex flex-col gap-1.5">
                        <h3 className="text-help text-muted-foreground">{words.lines}</h3>
                        <ul className="flex flex-col gap-1">
                            {lines.map((line) => (
                                <li key={line.code} className="flex min-w-0 items-center gap-2">
                                    <LineBadge code={line.code} hue={line.hue} />
                                    {line.name !== undefined && <span className="min-w-0 truncate">{line.name}</span>}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
                {stations.length > 0 && (
                    <section className="flex flex-col gap-1.5">
                        <h3 className="text-help text-muted-foreground">{words.stations}</h3>
                        <p>{stations.join(', ')}</p>
                    </section>
                )}
                {links.length > 0 && (
                    <section className="flex flex-col gap-1.5">
                        <h3 className="text-help text-muted-foreground">{words.links}</h3>
                        <ul className="flex flex-wrap gap-x-4 gap-y-1">
                            {links.map((link) => (
                                <li key={link.href}>
                                    <a
                                        href={link.href}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-primary-ink underline-offset-2 hover:underline"
                                    >
                                        {link.label}
                                        <ExternalLink aria-hidden className="size-3" />
                                        <span className="sr-only">({words.leaves})</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </Unfoldable>
    )
}
