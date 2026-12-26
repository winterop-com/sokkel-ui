'use client'

import { Hand, MicOff } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import type { KindColor } from '../lib/kind'
import { useWords } from '../lib/words'
import { PersonAvatar } from './PersonAvatar'
import { CALL_TILE_PART } from './CallTile.shared'

export { CALL_TILE_PART, CALL_TILE_WORDS } from './CallTile.shared'

export interface CallTileWords {
    /** The name of the muted mark, beside the person's name. */
    muted: string
    /** The name of the raised hand, beside the person's name. */
    handRaised: string
    /** The name of the ring while the person speaks. */
    speaking: string
}

/**
 * The person's picture in a tile: 16 percent of the tile's width (28 of its height, at 16:9), never
 * under 64 nor over 160, its initials growing with it, so a large tile is not left with a small badge.
 */
const PICTURE = 'size-[clamp(4rem,16cqw,10rem)] text-[length:clamp(var(--text-page),5cqw,var(--text-display))]'

/** A tile's ground in a person's own color: the color at a quarter over the call's dark ground. */
const GROUND: Record<KindColor, string> = {
    blue: 'bg-kind-blue/25',
    green: 'bg-kind-green/25',
    jade: 'bg-kind-jade/25',
    pink: 'bg-kind-pink/25',
    teal: 'bg-kind-teal/25',
    violet: 'bg-kind-violet/25',
}

export interface CallTileProps {
    /** The person's name, at the bottom of the tile. */
    name: string
    /** The person's picture, in the center while there is no video. */
    image?: string
    /** The person's color, for the ground of the tile and the ground of the initials. Without it, the tile has the ground of the call. */
    color?: KindColor
    /** The person's microphone is off. A microphone with a line through it shows before the name. */
    muted?: boolean
    /** The person's hand is raised. A hand shows before the name. */
    handRaised?: boolean
    /** The person speaks now. A ring shows inside the edge of the tile. */
    speaking?: boolean
    /** The person's video (a `video`, or a still image). It fills the tile in place of the picture, and the tile crops it. */
    children?: ReactNode
    className?: string
    words?: Partial<CallTileWords>
}

/**
 * One person on a call, as a 16:9 tile on the dark ground of the call. The video (`children`) fills
 * the tile. Without a video, the person's picture is in the center, at a size that fits the tile. The
 * name is at the bottom on a dark chip, with a crossed microphone while muted and a hand while raised.
 *
 * With `color`, the ground has the person's own color, so that each tile is easy to recognize. While
 * `speaking`, a ring in the good color is inside the edge, also on top of the video. Tiles are in a
 * grid (`Columns`) on the call's picture, and the call bar floats on top of its bottom. The user
 * cannot select anything in a tile, so a press, a double press or a drag never highlights the name.
 */
export function CallTile({
    name,
    image,
    color,
    muted = false,
    handRaised = false,
    speaking = false,
    children,
    className,
    words: given,
}: CallTileProps) {
    const words = useWords(CALL_TILE_PART, given)
    return (
        <div
            data-slot="call-tile"
            data-speaking={speaking || undefined}
            className={cn(
                '@container relative aspect-video overflow-hidden rounded-surface select-none',
                color === undefined ? 'bg-terminal-foreground/10' : GROUND[color],
                className,
            )}
        >
            {children !== undefined ? (
                <div data-slot="call-tile-video" className="absolute inset-0 *:size-full *:object-cover">
                    {children}
                </div>
            ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                    <PersonAvatar name={name} image={image} color={color} size="2xl" className={PICTURE} />
                </div>
            )}
            {speaking && (
                <span
                    data-slot="call-tile-speaking"
                    role="img"
                    aria-label={words.speaking}
                    className="pointer-events-none absolute inset-0 rounded-[inherit] ring-3 ring-good ring-inset"
                />
            )}
            <span
                data-slot="call-tile-name"
                className="absolute bottom-2 left-2 inline-flex max-w-[calc(100%-1rem)] items-center gap-1 rounded-control bg-terminal/70 px-1.5 text-help text-terminal-foreground"
            >
                {muted && <MicOff className="size-3.5 shrink-0" aria-label={words.muted} />}
                {handRaised && <Hand className="size-3.5 shrink-0" aria-label={words.handRaised} />}
                <span className="min-w-0 truncate">{name}</span>
            </span>
        </div>
    )
}
