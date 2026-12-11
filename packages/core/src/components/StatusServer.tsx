'use client'

import { cn } from '../lib/cn'
import type { StatusMap } from '../lib/status'
import { useWords } from '../lib/words'
import { Dot } from './Dot'
import type { ServerMenuWords, ServerState } from './ServerMenu'
import { SERVER_MENU_PART, SERVER_WELL, serverStates } from './ServerMenu.shared'
import { useStatus } from './StatusProvider'

export interface StatusServerProps {
    /** What the server is called, such as its host or the deployment's name. */
    name: string
    /** `up`, `down`, `checking`, or a state named in `states`. */
    state: ServerState
    /**
     * The app's own states with their words and colors, such as `degraded` in warning; one named
     * `up`, `down` or `checking` changes that state's words or color.
     */
    states?: StatusMap
    /** Draws the name as an identifier, in the code face. */
    code?: boolean
    /** The states' words; a server menu's, so the two say a state alike. */
    words?: Partial<Pick<ServerMenuWords, 'up' | 'down' | 'checking'>>
}

/**
 * The server an app talks to, as one fact in the status line's end: a dot in its state's color,
 * pulsing while the app asks, and its name. While the server is well or being asked the dot says the
 * state alone; otherwise its words follow the name, "Not answering", in the state's ink. Its states
 * and their words are `ServerMenu`'s, so the top bar and the foot say a server's state alike.
 */
export function StatusServer({ name, state, states, code = false, words: given }: StatusServerProps) {
    const words = useWords(SERVER_MENU_PART, given)
    const look = useStatus(state, serverStates(words, states))
    const wrong = !SERVER_WELL.has(look.color) && !look.live
    return (
        <span data-slot="status-server" className="flex min-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap">
            <Dot color={look.css} size="md" label={wrong ? undefined : look.label} className={cn(look.live && 'animate-pulse')} />
            <span className={cn('min-w-0 truncate', code && 'font-mono text-foreground')}>{name}</span>
            {wrong && (
                <span className="shrink-0 font-medium" style={{ color: look.ink }}>
                    {look.label}
                </span>
            )}
        </span>
    )
}
