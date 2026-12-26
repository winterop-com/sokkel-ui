'use client'

import { Children, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { Columns } from './Layout'
import { CALL_STAGE_PART } from './CallStage.shared'

export { CALL_STAGE_PART, CALL_STAGE_WORDS } from './CallStage.shared'

export interface CallStageWords {
    /** The name of the filled stage, which a screen reader says when the stage gets the focus to scroll its tiles. */
    label: string
}

export interface CallStageProps {
    /** The people on the call, one `CallTile` each, in their order on the stage. */
    children: ReactNode
    /** The call bar (`CallBar`), which floats on top of the bottom of the stage. */
    bar?: ReactNode
    /** Content on top of the tiles and under the bar, such as captions or a new reaction. */
    overlay?: ReactNode
    /**
     * Fills the height of its container, and the tiles scroll under the bar. The stage can then have
     * the focus, so that the arrow keys and the page keys scroll it. Without it, the stage is as
     * tall as its tiles and has round corners, for a page with other content.
     */
    fill?: boolean
    words?: Partial<CallStageWords>
    className?: string
}

/**
 * The picture of a call, with the tiles of the people on the dark ground of the call. There are two
 * columns for up to four people, three for up to nine, and four for more. A narrow space has fewer
 * columns, so that no tile is narrower than a small column (10rem). The ground uses the dark scheme
 * in both schemes.
 *
 * The call bar floats 12 above the bottom of the stage. The height of the bar and 12 more stay free
 * under the last row, so the bar never covers a name.
 */
export function CallStage({ children, bar, overlay, fill = false, words: given, className }: CallStageProps) {
    const words = useWords(CALL_STAGE_PART, given)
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
            <div
                data-slot="call-stage-scroll"
                role={fill ? 'region' : undefined}
                aria-label={fill ? words.label : undefined}
                tabIndex={fill ? 0 : undefined}
                className={cn(
                    '@container flex flex-col p-3',
                    fill &&
                        'absolute inset-0 overflow-y-auto outline-none focus-visible:ring-focus focus-visible:ring-ring/50 focus-visible:ring-inset',
                )}
            >
                <Columns count={count} min="sm" gap="sm">
                    {children}
                </Columns>
                {/* The bar stands in the flow after the tiles, so they keep its height under their last row, and sticks 12 above the foot while they scroll. */}
                {bar !== undefined && (
                    <div data-slot="call-stage-bar" className="sticky bottom-3 z-2 mt-auto pt-3">
                        {bar}
                    </div>
                )}
            </div>
            {overlay !== undefined && (
                <div data-slot="call-stage-overlay" className="pointer-events-none absolute inset-0 z-1">
                    {overlay}
                </div>
            )}
        </div>
    )
}
