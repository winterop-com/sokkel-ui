import { createStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import type { Presence } from '@winterop-com/sokkel-ui/PersonAvatar'

import { ME } from './data'

/** A call going on in a conversation, and the state of each person on it. */
export interface Call {
    channel: string
    started: number
    /** Who has joined besides the reader, in the order they came. */
    joined: string[]
    muted: Record<string, boolean>
    hands: Record<string, boolean>
    /** Who is speaking now, if anyone. */
    speaking: string | null
}

/** What lasts only while the page is open: who is around, who is typing where, the call, and the message a search landed on. */
export interface Live {
    presence: Record<string, Presence>
    /** Who is typing, by conversation id or `thread:<message id>`. */
    typing: Record<string, string[]>
    call: Call | null
    landed: string | null
}

export const live = createStore<Live>({
    presence: { [ME]: 'active', grace: 'active', linus: 'away', margaret: 'active' },
    typing: {},
    call: null,
    landed: null,
})

export function setPresence(who: string, presence: Presence): void {
    live.update((now) => ({ ...now, presence: { ...now.presence, [who]: presence } }))
}

export function setTyping(where: string, who: string, typing: boolean): void {
    live.update((now) => {
        const there = (now.typing[where] ?? []).filter((one) => one !== who)
        return { ...now, typing: { ...now.typing, [where]: typing ? [...there, who] : there } }
    })
}

/** Who is typing at a place, said as a conversation says it. */
export function typingNote(names: readonly string[]): string | undefined {
    if (names.length === 0) return undefined
    if (names.length === 1) return `${names[0]} is typing`
    return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} are typing`
}

export function startCall(channel: string): void {
    live.update((now) =>
        now.call !== null
            ? now
            : { ...now, call: { channel, started: Date.now(), joined: [], muted: { [ME]: false }, hands: {}, speaking: null } },
    )
}

export function changeCall(change: (call: Call) => Partial<Call>): void {
    live.update((now) => (now.call === null ? now : { ...now, call: { ...now.call, ...change(now.call) } }))
}

export function endCall(): void {
    live.update((now) => ({ ...now, call: null }))
}

export function land(id: string | null): void {
    live.update((now) => ({ ...now, landed: id }))
}
