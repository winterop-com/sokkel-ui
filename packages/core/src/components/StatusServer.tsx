'use client'

import { cn } from '../lib/cn'
import type { StatusMap } from '../lib/status'
import { useWords } from '../lib/words'
import { Dot } from './Dot'
import type { ServerMenuWords, ServerState } from './ServerMenu'
import { SERVER_MENU_PART, SERVER_WELL, serverStates } from './ServerMenu.shared'
import { useStatus } from './StatusProvider'

export interface StatusServerProps {
    /** The name of the server, such as its host or the name of the deployment. */
    name: string
    /** `up`, `down`, `checking`, or a state from `states`. */
    state: ServerState
    /**
     * The app's own states with their words and colors, such as `degraded` in warning. A state with
     * the name `up`, `down` or `checking` changes the words or color of that state.
     */
    states?: StatusMap
    /** Shows the name as an identifier, in the code face. */
    code?: boolean
    /** The words of the states. They are those of a server menu, so that both use the same words for a state. */
    words?: Partial<Pick<ServerMenuWords, 'up' | 'down' | 'checking'>>
}

/**
 * The server that an app uses, as one fact at the end of the status line. It has a dot in the color
 * of its state, which pulses while the app asks the server, and its name. While the server is
 * healthy or the app asks it, only the dot shows the state. In other cases, the words of the state
 * follow the name, "Not answering", in the color of the state. Its states and their words are those
 * of `ServerMenu`. Thus the top bar and the foot show the state of a server in the same way.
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
