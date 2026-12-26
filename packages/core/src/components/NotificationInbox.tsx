'use client'

import { Bell, BellOff } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { Count } from './Count'
import { Button } from './ui/button'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from './ui/popover'
import { NOTIFICATION_INBOX_PART } from './NotificationInbox.shared'

export { NOTIFICATION_INBOX_MESSAGES, NOTIFICATION_INBOX_PART, NOTIFICATION_INBOX_WORDS } from './NotificationInbox.shared'

/** The look of a notice: neutral, or in a status tone. */
export type NoticeTone = 'neutral' | 'good' | 'warning' | 'critical'

/** One notice in the inbox. */
export interface Notice {
    id: string
    title: string
    /** A line under the title. */
    body?: ReactNode
    /** The time when it arrived, as the app writes it, such as with `RelativeTime`. */
    when: ReactNode
    tone?: NoticeTone
    /** The notice is not read yet. It has a dot, and the bell counts it. */
    unread?: boolean
}

export interface NotificationInboxWords {
    /** The bell's name, from the number of unread notices. */
    bell: (count: number) => string
    /** The inbox's title. */
    title: string
    markAllRead: string
    /** The text when the inbox is empty. */
    empty: string
    /** The text for a screen reader on a notice that is not read yet. */
    unread: string
}

export interface NotificationInboxProps {
    notices: readonly Notice[]
    /** Called when a person presses a notice. The app must open the subject of the notice and mark it as read. */
    onOpen?: (id: string) => void
    /** Marks all notices as read. The button shows while there is an unread notice. */
    onMarkAllRead?: () => void
    /** Whether the inbox is open, when the app controls it with `onOpenChange`. */
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    words?: Partial<NotificationInboxWords>
    className?: string
}

/** Each tone's mark beside a notice. */
const MARK: Record<NoticeTone, string> = {
    neutral: 'bg-muted-foreground/50',
    good: 'bg-good',
    warning: 'bg-warning',
    critical: 'bg-critical',
}

/**
 * The app's notices to the viewer, behind a bell in the top bar. The bell shows the number of
 * unread notices and opens the list. The app gives the notices newest first. Each has its tone's
 * icon, its title, a line and the time. An unread notice has a dot and a light tint. An empty inbox
 * shows a text.
 *
 * A press on a notice calls the app, which opens the subject of the notice and marks it as read.
 * Mark all as read clears the count.
 */
export function NotificationInbox({
    notices,
    onOpen,
    onMarkAllRead,
    open,
    defaultOpen = false,
    onOpenChange,
    words: given,
    className,
}: NotificationInboxProps) {
    const words = useWords(NOTIFICATION_INBOX_PART, given)
    const [own, setOwn] = useState(defaultOpen)
    const opened = open ?? own
    const unread = notices.filter((notice) => notice.unread === true).length
    const change = (next: boolean) => {
        if (open === undefined) setOwn(next)
        onOpenChange?.(next)
    }
    return (
        <Popover open={opened} onOpenChange={change}>
            <PopoverTrigger
                render={<Button variant="ghost" square aria-label={words.bell(unread)} className={cn('relative', className)} />}
                data-slot="notification-bell"
            >
                <Bell aria-hidden />
                {unread > 0 && <Count value={unread} size="sm" shape="round" className="absolute -end-0.5 -top-0.5" />}
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 gap-0 p-0" data-slot="notification-inbox">
                <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
                    <PopoverTitle className="text-sm">{words.title}</PopoverTitle>
                    {onMarkAllRead !== undefined && unread > 0 && (
                        <Button variant="ghost" size="xs" onClick={onMarkAllRead}>
                            {words.markAllRead}
                        </Button>
                    )}
                </div>
                {notices.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 px-3 py-8 text-sm text-muted-foreground">
                        <BellOff aria-hidden className="size-5" />
                        {words.empty}
                    </div>
                ) : (
                    <ul className="max-h-96 overflow-y-auto p-1">
                        {notices.map((notice) => {
                            const Row = onOpen === undefined ? 'div' : 'button'
                            return (
                                <li key={notice.id}>
                                    <Row
                                        type={onOpen === undefined ? undefined : 'button'}
                                        data-slot="notice"
                                        data-unread={notice.unread === true || undefined}
                                        onClick={onOpen === undefined ? undefined : () => onOpen(notice.id)}
                                        className={cn(
                                            'flex w-full items-start gap-2.5 rounded-control px-2.5 py-2 text-start outline-none',
                                            notice.unread === true && 'bg-primary/5',
                                            onOpen !== undefined &&
                                                'cursor-pointer hover:bg-hover focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid',
                                        )}
                                    >
                                        <span
                                            aria-hidden
                                            className={cn('mt-1.5 size-2 shrink-0 rounded-full', MARK[notice.tone ?? 'neutral'])}
                                        />
                                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                            <span className={cn('text-sm', notice.unread === true ? 'font-medium' : 'text-foreground/90')}>
                                                {notice.unread === true && <span className="sr-only">{words.unread}: </span>}
                                                {notice.title}
                                            </span>
                                            {notice.body !== undefined && (
                                                <span className="text-xs text-muted-foreground">{notice.body}</span>
                                            )}
                                            <span className="text-2xs text-muted-foreground">{notice.when}</span>
                                        </span>
                                        {notice.unread === true && (
                                            <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                                        )}
                                    </Row>
                                </li>
                            )
                        })}
                    </ul>
                )}
            </PopoverContent>
        </Popover>
    )
}
