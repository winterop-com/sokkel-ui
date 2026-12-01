import { Children, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords, type WordsPart } from '../lib/words'
import { Columns } from './Layout'

export interface CallStageWords {
    /** The filled stage's name, said when it takes focus to scroll its tiles. */
    label: string
}

export const CALL_STAGE_WORDS: CallStageWords = { label: 'People on the call' }

/** Where a catalog holds a call stage's words. */
export const CALL_STAGE_PART: WordsPart<CallStageWords> = { id: 'callStage', words: CALL_STAGE_WORDS }

export interface CallStageProps {
    /** The people on the call, a `CallTile` each, in the order they stand. */
    children: ReactNode
    /** The call bar (`CallBar`), floating over the stage's foot. */
    bar?: ReactNode
    /** Drawn over the tiles and under the bar, such as captions or a reaction just given. */
    overlay?: ReactNode
    /**
     * Fills its container's height, the tiles scrolling under the bar; the stage then takes focus,
     * so the arrow keys and the page keys scroll it. Without it the stage is as tall as its tiles
     * and rounded, as on a page among other content.
     */
    fill?: boolean
    words?: Partial<CallStageWords>
    className?: string
}

/**
 * A call's picture: its tiles in two columns for up to four people, three for up to nine and four
 * past that, fewer as the room narrows so no tile gets narrower than a small column (10rem), on the
 * call's dark ground, which wears the dark scheme in either, with the call bar floating 12 above its
 * foot and the bar's height and 12 kept under the last row, so the bar never covers a name.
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
