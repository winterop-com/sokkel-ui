'use client'

import { MoreHorizontal, Play, Volume2 } from 'lucide-react'
import type { ReactNode } from 'react'

import type { DragData } from '@winterop-com/sokkel-ui/DragDrop'
import { DragSource, DragSourceGrip } from '@winterop-com/sokkel-ui/DragSource'
import { DRAG_GROUP, GRIP_ON_HOVER } from '@winterop-com/sokkel-ui/DragSource.shared'
import { Link } from '@winterop-com/sokkel-ui/Link'
import { useClamped } from '@winterop-com/sokkel-ui/hooks/use-clamped'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { TITLE_LINES, type TitleLines } from '@winterop-com/sokkel-ui/lib/title-lines'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Artwork } from './Artwork'
import { MEDIA_CARD_PART } from './MediaCard.shared'

export { MEDIA_CARD_MESSAGES, MEDIA_CARD_PART, MEDIA_CARD_WORDS } from './MediaCard.shared'

export interface MediaCardWords {
    play: string
    playing: string
    menu: string
    watched: (percent: number) => string
    /** The name of the grip, with `drag`. The grip is for a drag with the keyboard. */
    drag: (title: string) => string
}

export interface MediaCardProps {
    title: string
    /** The artist or maker and the date, or the number of the episode. */
    subtitle?: ReactNode
    /** The artwork, which fills the frame. Without it, the card draws a cover from `placeholderSeed`. */
    cover?: ReactNode
    /**
     * A stable id, such as that of the record, for the drawn cover when there is no `cover`. Thus each card
     * without a picture has its own cover. The default is the title.
     */
    placeholderSeed?: string
    shape?: 'square' | 'wide'
    /** `stack` puts the cover above the words. `row` puts it beside them with the width `coverWidth`. */
    layout?: 'stack' | 'row'
    href?: string
    onSelect?: () => void
    /** Plays the item and does not open it. The button shows only with this handler. */
    onPlay?: () => void
    /** Marks the item that plays now. */
    playing?: boolean
    /** A short mark on the corner of the frame, such as the length of a video. */
    badge?: ReactNode
    /** The share that the user has watched or heard, from 0 to 1. */
    progress?: number
    /** The items in the menu of the card. */
    menu?: ReactNode
    /** The maximum number of lines for the title. The default is two for a wide cover or a row, and one for other cards. */
    titleLines?: TitleLines
    /**
     * The data of a drag of the card to a target elsewhere on the page. An example is a playlist in the rail
     * inside a `RailDrops`. Without it, the card does not drag. A small card with the title follows the
     * pointer, unless the data sets something else.
     */
    drag?: DragData
    className?: string
    words?: Partial<MediaCardWords>
}

/**
 * One album, film or episode in a grid, with its cover, its title and a line below it. A press on the card
 * opens it. A play button shows on the cover on hover and on focus.
 *
 * A square cover is for an album, and a wide cover is for a video. A wide cover can show the length of the
 * video on the frame, and the share that the user has watched along the bottom. Its title can have two lines.
 * `titleLines` sets a different limit, and the full title shows on hover. A card without a `cover` has one
 * drawn from `placeholderSeed`, so the records without pictures in a grid do not all look the same.
 *
 * The words use only the height that they need, so a short title leaves no gap below a card that is alone in
 * its row. Cards in the same row of a grid still align, because the row is as tall as its tallest card.
 * `layout="row"` puts the cover beside the words, for a list such as up next, with a title of up to two
 * lines.
 *
 * With `drag`, the card drags as one piece to a target elsewhere on the page. With the keyboard, use the grip
 * beside its title, which shows on hover or focus.
 */
export function MediaCard({
    title,
    subtitle,
    cover,
    placeholderSeed,
    shape = 'square',
    layout = 'stack',
    href,
    onSelect,
    onPlay,
    playing = false,
    badge,
    progress,
    menu,
    titleLines,
    drag,
    className,
    words: given,
}: MediaCardProps) {
    const words = useWords(MEDIA_CARD_PART, given)
    const Cover = href !== undefined ? Link : 'button'
    const interactive = href !== undefined || onSelect !== undefined
    const lines = titleLines ?? (layout === 'row' || shape === 'wide' ? 2 : 1)
    const [titleRef, clamped] = useClamped<HTMLHeadingElement>()
    const watched = progress === undefined ? undefined : Math.round(Math.min(1, Math.max(0, progress)) * 100)
    return (
        <DragSource drag={drag === undefined ? undefined : { compact: true, ...drag }}>
            {(source) => (
                <article
                    ref={source.ref}
                    {...source.press}
                    data-dragging={source.dragging || undefined}
                    className={cn(
                        'group/media relative flex min-w-0',
                        source.enabled && DRAG_GROUP,
                        layout === 'row' ? 'flex-row items-start gap-3' : 'flex-col gap-2.5',
                        source.dragging && 'opacity-40',
                        className,
                    )}
                >
                    {interactive && (
                        <Cover
                            {...(href !== undefined ? { href } : { type: 'button' as const, onClick: onSelect })}
                            title={title}
                            className="absolute inset-0 z-0 rounded-surface outline-none focus-visible:outline-focus focus-visible:outline-offset-4 focus-visible:outline-ring focus-visible:outline-solid"
                        >
                            <span className="sr-only">{title}</span>
                        </Cover>
                    )}
                    <div
                        className={cn(
                            'pointer-events-none relative overflow-hidden rounded-surface bg-muted ring-1 ring-border transition-shadow [&>svg]:block [&>svg]:size-full',
                            shape === 'square' ? 'aspect-square' : 'aspect-video',
                            layout === 'row' && 'w-40 shrink-0',
                            interactive && 'group-hover/media:shadow-pop',
                        )}
                    >
                        {cover ?? <Artwork seed={placeholderSeed ?? title} wide={shape === 'wide'} />}
                        {badge !== undefined && (
                            <span
                                className={cn(
                                    'absolute right-1.5 rounded-mini bg-shade/70 px-1.5 py-0.5 font-mono text-xs leading-4 text-on-shade tabular-nums',
                                    watched !== undefined && watched > 0 ? 'bottom-2.5' : 'bottom-1.5',
                                )}
                            >
                                {badge}
                            </span>
                        )}
                        {playing && (
                            <span
                                className={cn(
                                    'absolute flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-pop',
                                    shape === 'square' ? 'right-2 bottom-2' : 'top-2 left-2',
                                )}
                            >
                                <Volume2 className="size-4" aria-label={words.playing} />
                            </span>
                        )}
                        {onPlay !== undefined && !playing && (
                            <button
                                type="button"
                                onClick={onPlay}
                                aria-label={`${words.play}: ${title}`}
                                title={words.play}
                                className={cn(
                                    'pointer-events-auto absolute z-10 flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-pop transition-opacity outline-none group-focus-within/media:opacity-100 group-hover/media:opacity-100 focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                                    shape === 'square' ? 'right-2 bottom-2' : 'top-1/2 left-1/2 -translate-1/2',
                                )}
                            >
                                <Play className="size-4 translate-x-px fill-current" aria-hidden />
                            </button>
                        )}
                        {watched !== undefined && watched > 0 && (
                            <span className="absolute inset-x-0 bottom-0 h-1 bg-shade/40" role="img" aria-label={words.watched(watched)}>
                                <span className="block h-full bg-primary" style={{ width: `${String(watched)}%` }} />
                            </span>
                        )}
                    </div>
                    <div className={cn('pointer-events-none flex min-w-0 items-start gap-1', layout === 'row' && 'flex-1')}>
                        <div className="flex min-w-0 flex-1 flex-col">
                            <h3
                                ref={titleRef}
                                className={cn('text-sm leading-5 font-medium', TITLE_LINES[lines], playing && 'text-primary-ink')}
                                title={clamped ? title : undefined}
                            >
                                {title}
                            </h3>
                            {subtitle !== undefined && (
                                <p className={cn('text-xs leading-5 text-muted-foreground', layout === 'stack' && 'truncate')}>
                                    {subtitle}
                                </p>
                            )}
                        </div>
                        {source.enabled && (
                            <div className={cn('pointer-events-auto relative z-10 -mr-1.5', GRIP_ON_HOVER)}>
                                <DragSourceGrip source={source} size="xs" label={words.drag(title)} className="size-7" />
                            </div>
                        )}
                        {menu !== undefined && (
                            <div className="pointer-events-auto relative z-10 -mr-1.5">
                                <DropdownMenu>
                                    <DropdownMenuTrigger
                                        aria-label={`${words.menu}: ${title}`}
                                        title={words.menu}
                                        className="flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                                    >
                                        <MoreHorizontal className="size-4" aria-hidden />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-44">
                                        {menu}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        )}
                    </div>
                </article>
            )}
        </DragSource>
    )
}

export interface MediaGridProps {
    shape?: 'square' | 'wide'
    /** The minimum width of a card, as a CSS length. */
    min?: string
    /** The name of the grid's content, for a screen reader. */
    label?: string
    className?: string
    children: ReactNode
}

/** Media cards in a grid that fills its width, with as many columns as fit. A cover is at least `min` wide. */
export function MediaGrid({ shape = 'square', min, label, className, children }: MediaGridProps) {
    const narrowest = min ?? (shape === 'square' ? '9.5rem' : '15rem')
    return (
        <div
            role={label === undefined ? undefined : 'region'}
            aria-label={label}
            className={cn('grid gap-x-5 gap-y-6', className)}
            style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${narrowest}, 100%), 1fr))` }}
        >
            {children}
        </div>
    )
}
