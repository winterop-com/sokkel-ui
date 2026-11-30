import { Children, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Columns } from './Layout'

export interface CallStageProps {
    /** The people on the call, a `CallTile` each, in the order they stand. */
    children: ReactNode
    /** The call bar (`CallBar`), floating over the stage's foot. */
    bar?: ReactNode
    /** Drawn over the tiles and under the bar, such as captions or a reaction just given. */
    overlay?: ReactNode
    /**
     * Fills its container's height, the tiles scrolling under the bar; without it the stage is as
     * tall as its tiles and rounded, as on a page among other content.
     */
    fill?: boolean
    className?: string
}

/**
 * A call's picture: its tiles in two columns for up to four people, three for up to nine and four
 * past that, fewer as the room narrows so no tile gets narrower than a small column, on the call's
 * dark ground, which wears the dark scheme in either, with the call bar floating over its foot and
 * room kept under the last row so the bar never covers a name.
 */
export function CallStage({ children, bar, overlay, fill = false, className }: CallStageProps) {
    const people = Children.count(children)
    const count = people <= 4 ? 2 : people <= 9 ? 3 : 4
    return (
        <div
            data-slot="call-stage"
            className={cn(
                'dark relative isolate overflow-hidden bg-terminal text-terminal-foreground scheme-dark',
                fill ? 'h-full min-h-0' : 'rounded-surface',
                className,
            )}
        >
            <div className={cn('@container p-3', bar !== undefined && 'pb-20', fill && 'absolute inset-0 overflow-y-auto')}>
                <Columns count={count} min="sm" gap="sm">
                    {children}
                </Columns>
            </div>
            {overlay !== undefined && (
                <div data-slot="call-stage-overlay" className="pointer-events-none absolute inset-0 z-1">
                    {overlay}
                </div>
            )}
            {bar !== undefined && (
                <div data-slot="call-stage-bar" className="absolute inset-x-3 bottom-3 z-2">
                    {bar}
                </div>
            )}
        </div>
    )
}
