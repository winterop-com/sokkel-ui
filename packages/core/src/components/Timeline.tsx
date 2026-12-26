'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useStatus } from './StatusProvider'

export type TimelineTone = 'neutral' | 'running' | 'succeeded' | 'failed' | 'waiting' | 'skipped'

/** One event in a timeline. */
export interface TimelineEvent {
    id: string
    title: ReactNode
    /** When the event occurred, as text for a reader: `14:02:11`, `3 min ago`. */
    at?: ReactNode
    detail?: ReactNode
    /** The content under the event in full size and color, such as an answer or a card. */
    content?: ReactNode
    /** The state after the event: one of the tones, or any state in the status map, in its color. */
    tone?: TimelineTone | (string & {})
    /** An icon in place of the dot. */
    icon?: ReactNode
}

export interface TimelineProps {
    events: readonly TimelineEvent[]
    className?: string
}

/**
 * Events in their order along a vertical line: the steps of a run, the history of a job, an audit
 * trail. The dot of each event has the color of its state. This is a run state or one that the app
 * names in the status map. The time of the event is at the right, in digits of equal width.
 */
export function Timeline({ events, className }: TimelineProps) {
    return (
        <ol className={cn('flex flex-col', className)}>
            {events.map((event, index) => (
                <TimelineItem key={event.id} event={event} last={index === events.length - 1} />
            ))}
        </ol>
    )
}

function TimelineItem({ event, last }: { event: TimelineEvent; last: boolean }) {
    const tone = event.tone ?? 'neutral'
    const look = useStatus(tone)
    // The neutral tone's icon is muted, as its dot is faint; a state's icon takes its color.
    const ink = tone === 'neutral' ? undefined : look.css
    return (
        <li className="relative flex gap-3 pb-4 last:pb-0">
            {!last && <span className="absolute top-5 bottom-1 left-[calc(--spacing(2)-0.5px)] w-px bg-border" aria-hidden />}
            <span
                className={cn(
                    'relative mt-0.5 flex size-4 shrink-0 items-center justify-center',
                    ink === undefined && 'text-muted-foreground',
                )}
                style={ink === undefined ? undefined : { color: ink }}
                aria-hidden
            >
                {event.icon ?? (
                    <span className={cn('size-2 rounded-full', tone === 'running' && 'animate-pulse')} style={{ background: look.css }} />
                )}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-baseline gap-3">
                    <span className="min-w-0 flex-1 text-sm">{event.title}</span>
                    {event.at !== undefined && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{event.at}</span>}
                </div>
                {event.detail !== undefined && <div className="text-xs text-muted-foreground">{event.detail}</div>}
                {event.content !== undefined && <div className="mt-1.5 min-w-0">{event.content}</div>}
            </div>
        </li>
    )
}
