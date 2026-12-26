'use client'

import { Bell } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'

import { useFitRows } from '../hooks/use-fit-rows'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { Button } from './ui/button'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Count } from './Count'
import { ACTIVITY_PART } from './ActivityList.shared'

export { ACTIVITY_MESSAGES, ACTIVITY_PART, ACTIVITY_WORDS } from './ActivityList.shared'

/**
 * The one action on an item. It is a button that calls `onClick`, or with `href` a link to the
 * item's own page. The user can open the link in a new tab or copy it. A press on the link also
 * calls `onClick`.
 */
export interface ActivityAction {
    label: string
    onClick?: () => void
    href?: string
}

/** One event: what happened, when, how the text shows, and the one action on it. */
export interface ActivityItem {
    id: string
    text: ReactNode
    /** When it happened, in the app's own words: `12 minutes ago`. */
    when: string
    /** The heading above the item, such as Today or Yesterday. Items keep their order below it. */
    group?: string
    icon?: ReactNode
    tone?: 'critical' | 'warning' | 'info' | 'good' | 'quiet'
    unread?: boolean
    action?: ActivityAction
}

export interface ActivityWords {
    title: string
    markAllRead: string
    empty: string
    unread: string
    /** The bell's name, with the count of unread items. */
    bell: (unread: number) => string
    /** The last line where the list leaves items out: how many. */
    more: (count: number) => string
}

const INK: Record<NonNullable<ActivityItem['tone']>, string> = {
    critical: 'text-critical-ink',
    warning: 'text-warning-ink',
    info: 'text-info-ink',
    good: 'text-good-ink',
    quiet: 'text-muted-foreground',
}

export interface ActivityListProps {
    items: readonly ActivityItem[]
    /** Called when the user acts on an item, so that the item counts as read. */
    onRead?: (id: string) => void
    onReadAll?: () => void
    /**
     * Shows the list's own head: its title, its unread count and Mark all read. Set it to false for
     * a list in a panel that has a head of its own, such as a dashboard panel.
     */
    head?: boolean
    /**
     * Fills the height of its box and shows only the items that fit. The last line gives the number
     * of the other items. Use it for a list that never scrolls, such as one on a wall screen.
     */
    fit?: boolean
    /** The number of items that the app leaves out of `items`. The last line, "and N more", counts them. */
    more?: number
    className?: string
    words?: Partial<ActivityWords>
}

/**
 * The events that occurred while the person was away, or that need an action. The newest item is
 * first, in groups by day if the app gives them. Unread items are stronger and have a dot.
 *
 * Each item has its own action, such as to open the failed job or to restore a deleted thing. The
 * action marks the item as read, and items stay until read. A screen reader gets no announcement
 * when an item arrives. The name of the bell gives the count.
 */
export function ActivityList({ items, onRead, onReadAll, head = true, fit = false, more = 0, className, words: given }: ActivityListProps) {
    const words = useWords(ACTIVITY_PART, given)
    const rows = useFitRows<HTMLUListElement>(items, fit, more)
    const unread = items.filter((item) => item.unread === true).length
    let group: string | undefined
    return (
        <div className={cn('flex min-h-0 flex-col', fit && 'h-full', className)}>
            {head && (
                <div className="flex h-(--density-panel-head) shrink-0 items-center gap-2 border-b border-border px-3">
                    <p className="flex-1 text-[length:var(--table-head-size)] font-[number:var(--table-head-weight)]">
                        {words.title}
                        {unread > 0 && <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">{unread}</span>}
                    </p>
                    {onReadAll !== undefined && (
                        <Button variant="ghost" size="xs" disabled={unread === 0} onClick={onReadAll}>
                            {words.markAllRead}
                        </Button>
                    )}
                </div>
            )}
            {items.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">{words.empty}</p>
            ) : (
                <ul ref={rows.ref} className={cn('flex min-h-0 flex-1 flex-col p-1', fit ? 'overflow-hidden' : 'overflow-y-auto')}>
                    {items.slice(0, rows.shown).map((item) => {
                        const heading = item.group !== undefined && item.group !== group ? item.group : undefined
                        group = item.group
                        return (
                            <Fragment key={item.id}>
                                {heading !== undefined && (
                                    <li aria-hidden className="px-2 pt-2.5 pb-1 text-xs font-medium text-faint">
                                        {heading}
                                    </li>
                                )}
                                <li
                                    data-fit-row
                                    className={cn(
                                        'flex shrink-0 items-start gap-2.5 rounded-md px-2 py-2',
                                        item.unread === true && 'bg-muted/60',
                                    )}
                                >
                                    {item.icon !== undefined && (
                                        <span
                                            className={cn('mt-0.5 flex size-4 shrink-0 [&_svg]:size-4', INK[item.tone ?? 'quiet'])}
                                            aria-hidden
                                        >
                                            {item.icon}
                                        </span>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <p className={cn('text-sm leading-5', item.unread === true && 'font-medium')}>{item.text}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {item.when}
                                            {item.unread === true && <span className="sr-only">, {words.unread}</span>}
                                        </p>
                                    </div>
                                    {item.action !== undefined && (
                                        <Button
                                            variant="outline"
                                            size="xs"
                                            href={item.action.href}
                                            onClick={() => {
                                                item.action?.onClick?.()
                                                onRead?.(item.id)
                                            }}
                                        >
                                            {item.action.label}
                                        </Button>
                                    )}
                                    {item.unread === true && <span className="mt-2 size-2 shrink-0 rounded-full bg-info" aria-hidden />}
                                </li>
                            </Fragment>
                        )
                    })}
                    {(rows.hidden > 0 || rows.measuring) && (
                        <li data-slot="activity-more" data-fit-more className="shrink-0 px-2 py-1.5 text-xs text-muted-foreground">
                            {words.more(rows.hidden)}
                        </li>
                    )}
                </ul>
            )}
        </div>
    )
}

export type ActivityButtonProps = { unread: number; words?: Partial<ActivityWords> } & React.ComponentProps<typeof Button>

/** The bell for the top bar, with the number of unread items on it. */
export function ActivityButton({ unread, className, words: given, ...props }: ActivityButtonProps) {
    const words = useWords(ACTIVITY_PART, given)
    return (
        <Button
            variant="ghost"
            size="sm"
            square
            aria-label={words.bell(unread)}
            title={words.bell(unread)}
            className={cn('relative', className)}
            {...props}
        >
            <Bell aria-hidden />
            {unread > 0 && <Count value={unread} className="absolute -top-1 -right-1" />}
        </Button>
    )
}

export interface ActivityMenuProps {
    items: readonly ActivityItem[]
    onRead?: (id: string) => void
    onReadAll?: () => void
    open?: boolean
    onOpenChange?: (open: boolean) => void
    defaultOpen?: boolean
    words?: Partial<ActivityWords>
}

/** A bell for a top bar that opens the activity list in a popover. */
export function ActivityMenu({ items, onRead, onReadAll, open, onOpenChange, defaultOpen, words }: ActivityMenuProps) {
    const unread = items.filter((item) => item.unread === true).length
    return (
        <Popover open={open} onOpenChange={onOpenChange} defaultOpen={defaultOpen}>
            <PopoverTrigger render={<ActivityButton unread={unread} words={words} />} />
            <PopoverContent
                align="end"
                sideOffset={8}
                initialFocus={false}
                className="flex max-h-[min(32rem,calc(100svh-6rem))] w-[min(24rem,calc(100vw-2rem))] gap-0 p-0"
            >
                <ActivityList items={items} onRead={onRead} onReadAll={onReadAll} words={words} className="w-full" />
            </PopoverContent>
        </Popover>
    )
}
