'use client'

import { Bell } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'

import { useFitRows } from '../hooks/use-fit-rows'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { Button } from './ui/button'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Count } from './Count'
import { Link } from './Link'
import { ACTIVITY_PART } from './ActivityList.shared'

export { ACTIVITY_MESSAGES, ACTIVITY_PART, ACTIVITY_WORDS } from './ActivityList.shared'

/**
 * The one way to act on an item: a button calling `onClick`, or with `href` a link to the item's own
 * page, which can open in a new tab or be copied; `onClick` is called on a link's press as well.
 */
export interface ActivityAction {
    label: string
    onClick?: () => void
    href?: string
}

/** One thing that happened: what, when, how it reads, and the one way to act on it. */
export interface ActivityItem {
    id: string
    text: ReactNode
    /** When it happened, as the app says it: `12 minutes ago`. */
    when: string
    /** The heading it is listed under, such as Today or Yesterday; items keep their order within it. */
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
    /** The last line where items are left out: how many. */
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
    /** An item was acted on, so it counts as read. */
    onRead?: (id: string) => void
    onReadAll?: () => void
    /**
     * Draws the list's own head, its title, unread count and Mark all read; off for a list set in a
     * panel whose head says what it holds, such as a dashboard panel.
     */
    head?: boolean
    /**
     * Fills the height it is given and draws only the items that fit it, the last line saying how
     * many more there are, as a list on a wall that never scrolls.
     */
    fit?: boolean
    /** Items the app leaves out beyond those given, counted in the last line's "and N more". */
    more?: number
    className?: string
    words?: Partial<ActivityWords>
}

/**
 * What happened while the person was away, or needs following up: newest first, in groups by
 * day when given, the unread ones drawn stronger with a dot. Each item carries its own way to act,
 * such as opening the failed job or restoring what was deleted; acting on one marks it read.
 * Items stay until read. Arriving items are not announced; the bell's name says the count.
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
                                            {...(item.action.href !== undefined && {
                                                nativeButton: false,
                                                render: <Link href={item.action.href} />,
                                            })}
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

/** The bell for the top bar, with the count of unread items on it. */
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

/** The bell opening the activity list in a popover, as a top bar carries it. */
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
