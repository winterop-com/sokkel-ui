import { mentionsIn } from '@winterop-com/sokkel-ui/lib/mentions'

import { ME, PEOPLE, type Channel, type Message } from './data'

const CLOCK = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
const FULL = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
})
const DAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
const SHORT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

/** `09:42`. */
export const clock = (at: number) => CLOCK.format(at)

/** `Monday, November 30 at 09:42`, for a time's tooltip. */
export const fullTime = (at: number) => FULL.format(at)

const dayStart = (at: number) => new Date(at).setHours(0, 0, 0, 0)

/** How many days before today `at` falls. */
function daysAgo(at: number): number {
    return Math.round((dayStart(Date.now()) - dayStart(at)) / 86_400_000)
}

/** The day a message was sent, as a conversation heads it: Today, Yesterday, or the date. */
export function dayLabel(at: number): string {
    const ago = daysAgo(at)
    if (ago === 0) return 'Today'
    if (ago === 1) return 'Yesterday'
    return DAY.format(at)
}

/** `today at 09:42`, `yesterday at 16:05`, `Nov 27 at 10:00`. */
export function when(at: number): string {
    const ago = daysAgo(at)
    const day = ago === 0 ? 'today' : ago === 1 ? 'yesterday' : SHORT.format(at)
    return `${day} at ${clock(at)}`
}

/** `09:42` today, `Yesterday`, or `Nov 27`, for a list row. */
export function shortWhen(at: number): string {
    const ago = daysAgo(at)
    return ago === 0 ? clock(at) : ago === 1 ? 'Yesterday' : SHORT.format(at)
}

/** A conversation's name as its header and the rail write it: `#harbor`, or the person's handle. */
export function placeName(channel: Channel): string {
    return channel.kind === 'direct' ? channel.name : `#${channel.name}`
}

/** Whether a message shows in its conversation's own column: one not in a thread, or a reply also sent there. */
export const inChannel = (message: Message) => message.parent === null || message.also

/** Whether a message names the reader. */
export const mentionsMe = (message: Message) => mentionsIn(message.text, PEOPLE).includes(ME)

/** What the reader has not read in a conversation: the messages, and those that name them (every one, in a conversation with one person). */
export function unreadIn(channel: Channel, all: readonly Message[]): { unread: number; mentions: number } {
    const fresh = all.filter(
        (message) => message.channel === channel.id && inChannel(message) && message.author !== ME && message.at > channel.read,
    )
    return { unread: fresh.length, mentions: channel.kind === 'direct' ? fresh.length : fresh.filter(mentionsMe).length }
}

/** Messages' text cut to one line. */
export function excerpt(text: string, length = 120): string {
    const flat = text
        .replace(/```[\s\S]*?```/g, '[code]')
        .replace(/[*_`]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    return flat.length > length ? `${flat.slice(0, length - 1)}…` : flat
}

/** A file's size as a message says it. */
export function sizeOf(bytes: number): string {
    if (bytes < 1024) return `${String(bytes)} B`
    if (bytes < 1024 * 1024) return `${String(Math.round(bytes / 1024))} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
