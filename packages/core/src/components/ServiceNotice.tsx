'use client'

import { ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { LineBadge, type LineHue } from './LineBadge'
import { Unfoldable } from './Unfoldable'
import { SERVICE_NOTICE_PART } from './ServiceNotice.shared'

export { SERVICE_NOTICE_PART, SERVICE_NOTICE_WORDS } from './ServiceNotice.shared'

/** The subject of a notice: an event that occurred, work in progress, or planned work. */
export type ServiceNoticeKind = 'incident' | 'work' | 'planned'

export interface ServiceNoticeLine {
    code: string
    hue?: LineHue
    /** The route of the line, after the code. */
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
    /** The heading of the lines that the notice can affect. */
    lines: string
    /** The heading of the stations that the notice can affect. */
    stations: string
    /** The heading of the external links, such as to each operator. */
    links: string
    /** The text for a link that opens a different site. */
    leaves: string
    /** The name of each kind. It is on the kind's mark, and a screen reader reads it before the title. */
    incident: string
    work: string
    planned: string
}

/** Each kind's mark: an incident in the critical color, work under way in warning, planned work in info. */
const MARK: Record<ServiceNoticeKind, string> = {
    incident: 'bg-critical',
    work: 'bg-warning',
    planned: 'bg-info',
}

export interface ServiceNoticeProps {
    /** The section of line or the station that the notice is about, such as harbor to juniper. */
    title: string
    kind: ServiceNoticeKind
    /** When it starts and ends, in the app's own words. An incident can have no end yet. */
    from?: string
    to?: string
    /** When it last changed, in the app's own words. */
    updated?: string
    /** What happens, in one or two sentences. */
    children?: ReactNode
    lines?: readonly ServiceNoticeLine[]
    stations?: readonly string[]
    /** External links for more information, such as to each operator. Each one opens a different site. */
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
 * A notice of a problem on a line, as in the list of a traffic page: an incident, work in progress
 * or planned work. Its row shows what it is (the mark of its kind and the section of line), when it
 * applies, and when it last changed. The open notice also shows what happens, the lines and
 * stations that it can affect, and the external links. Each line is its badge with its route. Each
 * link tells that it opens a different site.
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
