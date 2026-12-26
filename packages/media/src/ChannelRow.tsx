'use client'

import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import type { KindColor } from '@winterop-com/sokkel-ui/lib/kind'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { ProfileRow } from '@winterop-com/sokkel-ui/ProfileRow'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { CHANNEL_ROW_PART } from './ChannelRow.shared'

export { CHANNEL_ROW_MESSAGES, CHANNEL_ROW_PART, CHANNEL_ROW_WORDS } from './ChannelRow.shared'

/** The words of the row, each with an English default. */
export interface ChannelRowWords {
    follow: string
    following: string
    /** The line below the name: `48.2K followers`. */
    followers: (count: number) => string
}

export interface ChannelRowProps {
    /** The name of the channel. */
    name: string
    /** The page of the channel. The picture and the name are links to it. */
    href?: string
    image?: string
    color?: KindColor
    /** The number of followers. It shows as a short number below the name. */
    followers?: number
    /** The line below the name in place of the count, such as the count and the number of videos. */
    detail?: ReactNode
    following?: boolean
    /** Called on a press of Follow or Following. The button shows only with this handler. */
    onFollowingChange?: (following: boolean) => void
    /** `lg` is for the head of the channel's own page, with a large picture and the name as the title of the page. */
    size?: 'md' | 'lg'
    /**
     * The actions of the viewer on the media, such as `MediaActions`. When there is room, they are at the end
     * of the line beside the channel. When there is not, they are on their own line below it.
     */
    actions?: ReactNode
    words?: Partial<ChannelRowWords>
    className?: string
}

/**
 * The channel of a video, below the video. It shows the picture and the name, which open the page of the
 * channel, the number of followers, and the Follow button. A press changes Follow to Following with a check,
 * and the next press changes it back.
 *
 * The viewer's actions on the video (`MediaActions`) are at the end of the line while the row is wide enough
 * for both. In a narrow row they move below the channel, and go into their More menu when there is not
 * sufficient room. `size="lg"` is for the head of the channel's own page.
 */
export function ChannelRow({
    name,
    href,
    image,
    color,
    followers,
    detail,
    following = false,
    onFollowingChange,
    size = 'md',
    actions,
    words: given,
    className,
}: ChannelRowProps) {
    const words = useWords(CHANNEL_ROW_PART, given)
    return (
        <div data-slot="channel-row" className={cn('@container/channel min-w-0', className)}>
            <div className="flex min-w-0 flex-col gap-3 @2xl/channel:flex-row @2xl/channel:items-center @2xl/channel:gap-6">
                <ProfileRow
                    name={name}
                    href={href}
                    image={image}
                    color={color}
                    size={size}
                    detail={detail ?? (followers === undefined ? undefined : words.followers(followers))}
                    action={
                        onFollowingChange === undefined ? undefined : (
                            <Button
                                size={size === 'lg' ? 'md' : 'sm'}
                                variant={following ? 'secondary' : 'default'}
                                aria-pressed={following}
                                onClick={() => onFollowingChange(!following)}
                            >
                                {following && <Check aria-hidden />}
                                {following ? words.following : words.follow}
                            </Button>
                        )
                    }
                />
                {actions !== undefined && <div className="flex min-w-0 @2xl/channel:flex-1">{actions}</div>}
            </div>
        </div>
    )
}
