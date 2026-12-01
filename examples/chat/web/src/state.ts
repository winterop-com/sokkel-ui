import { createStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { createContext, useContext } from 'react'

import type { Channel, Message } from './data'

/** The workspace as the backend last answered: its conversations in the reader's order, and every message, oldest first. */
export interface ChatData {
    channels: Channel[]
    messages: Message[]
}

export const ChatContext = createContext<ChatData>({ channels: [], messages: [] })

export const useChat = () => useContext(ChatContext)

/** What a message's menu asked for: an edit, made in place where it was asked, or a question answered by a dialog over the page. */
export interface Asked {
    /** The message being edited, and where: the conversation, the thread or the pins. */
    edit: { id: string; place: string } | null
    remove: Message | null
    channel: 'new' | Channel | null
}

export const asked = createStore<Asked>({ edit: null, remove: null, channel: null })

export function ask(change: Partial<Asked>): void {
    asked.update((now) => ({ ...now, ...change }))
}
