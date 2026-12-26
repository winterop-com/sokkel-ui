import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'

export interface WatchLayoutProps {
    /** The player, such as `VideoPlayer`. */
    player: ReactNode
    /** The content below the player: the title, the channel, the description and the comments. */
    children?: ReactNode
    /** The content beside the player and its details, such as the next videos. */
    aside?: ReactNode
    /**
     * Extends the player across the column of the aside, up to the height of the window. The aside then
     * starts below the player.
     */
    theater?: boolean
    className?: string
}

/**
 * A watch page: the player, the content below it, and an aside beside both, such as the next videos.
 *
 * On a wide page, the aside is at the right of the player and continues beside the content below it. With
 * `theater`, the player also uses the column of the aside, up to the height of the window, and the aside
 * starts below it. On a narrow page, the three parts are one below the other, with the aside last.
 *
 * The layout measures its own width. The player keeps its place in the page when the layout changes, so a
 * video continues to play.
 */
export function WatchLayout({ player, children, aside, theater = false, className }: WatchLayoutProps) {
    const beside = aside !== undefined && aside !== null && aside !== false
    return (
        <div data-slot="watch-layout" className={cn('@container/watch min-w-0', className)}>
            <div
                className={cn(
                    'grid min-w-0 grid-cols-1 gap-x-6 gap-y-5',
                    beside && '@4xl/watch:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)] @4xl/watch:grid-rows-[auto_1fr]',
                )}
            >
                <div
                    className={cn(
                        'min-w-0',
                        // In theater the player is as wide as the page while its height fits the window, centered.
                        theater && 'w-full justify-self-center @4xl/watch:max-w-[calc((100svh-9rem)*16/9)]',
                        beside && theater && '@4xl/watch:col-span-2',
                    )}
                >
                    {player}
                </div>
                <div className={cn('min-w-0', beside && '@4xl/watch:col-start-1 @4xl/watch:row-start-2')}>{children}</div>
                {beside && (
                    <aside
                        className={cn(
                            'min-w-0 @4xl/watch:col-start-2',
                            theater ? '@4xl/watch:row-start-2' : '@4xl/watch:row-span-2 @4xl/watch:row-start-1',
                        )}
                    >
                        {aside}
                    </aside>
                )}
            </div>
        </div>
    )
}
