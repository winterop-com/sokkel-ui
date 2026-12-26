'use client'

import { Avatar } from '@base-ui/react/avatar'
import { useState } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { KIND_WASH, kindOf, type KindColor } from '../lib/kind'
import { PERSON_AVATAR_PART } from './PersonAvatar.shared'

export { PERSON_AVATAR_PART, PERSON_AVATAR_WORDS } from './PersonAvatar.shared'

/** Whether a person is present: active, away, or not signed in. */
export type Presence = 'active' | 'away' | 'offline'

/** Each size: the badge and its letters, how many letters fit in it, and its presence dot's size and place. */
const SIZE = {
    '2xs': { box: 'size-4 text-2xs', letters: 1, dot: 'size-1.5 -right-0.75 -bottom-0.75 border' },
    xs: { box: 'size-5 text-2xs', letters: 1, dot: 'size-2 -right-0.5 -bottom-0.5 border-2' },
    sm: { box: 'size-6 text-xs', letters: 2, dot: 'size-2 -right-0.5 -bottom-0.5 border-2' },
    md: { box: 'size-8 text-sm', letters: 2, dot: 'size-2.5 -right-0.5 -bottom-0.5 border-2' },
    lg: { box: 'size-9 text-sm', letters: 2, dot: 'size-2.5 -right-0.5 -bottom-0.5 border-2' },
    xl: { box: 'size-16 text-page', letters: 2, dot: 'size-3.5 -right-1 -bottom-1 border-3' },
    '2xl': { box: 'size-24 text-detail-title', letters: 2, dot: 'size-4 -right-1 -bottom-1 border-3' },
} as const

/** A filled dot while active; while away or offline a ring, its middle the ground it sits on. */
const PRESENCE: Record<Presence, string> = {
    active: 'border-good bg-good',
    away: 'border-muted-foreground bg-[color:var(--avatar-ring,var(--color-background))]',
    offline: 'border-faint bg-[color:var(--avatar-ring,var(--color-background))]',
}

export interface PersonAvatarWords {
    presence: Record<Presence, string>
}

export interface PresenceDotProps {
    presence: Presence
    label?: string
    className?: string
}

/**
 * A small dot that shows whether a person is present. It is filled green while the person is
 * active, and a hollow ring while the person is away or offline. It has a ring of `--avatar-ring`
 * around it, so that it is clearly separate from the picture under it. That is the color of the
 * background behind it, and the default is the page's background unless a container sets it.
 */
export function PresenceDot({ presence, label, className }: PresenceDotProps) {
    const words = useWords(PERSON_AVATAR_PART)
    return (
        <span
            role="img"
            aria-label={label ?? words.presence[presence]}
            className={cn(
                'size-2 shrink-0 rounded-full border-2 ring-2 ring-[color:var(--avatar-ring,var(--color-background))]',
                PRESENCE[presence],
                className,
            )}
        />
    )
}

export interface PersonAvatarProps {
    name: string
    /** The badge's text on hover and for a screen reader. The default is the name. */
    label?: string
    /** One or two letters. The default is the first letters of the name. For an address, they come from the part before the `@`. */
    initials?: string
    color?: KindColor
    /** The person's picture, which replaces the initials after it has loaded. */
    image?: string
    size?: keyof typeof SIZE
    /** `square` is a rounded square, as for the authors in a message list. */
    shape?: 'round' | 'square'
    /** Whether the person is present, shown as a dot at the corner. */
    presence?: Presence
    className?: string
    words?: Partial<PersonAvatarWords>
}

/**
 * A person as a badge, such as an assignee, an attendee or an author. It shows their picture, or
 * their initials on a light tint of their color. The default shape is round, and `square` is a
 * rounded square, as for the authors in a message list. The color comes from the name unless one is
 * given, so that a person has the same color everywhere. At `2xs` and `xs`, only the first initial
 * shows, because there is no room for two.
 *
 * With `image`, the picture replaces the initials after it has loaded. Until then, or if the load
 * fails, the initials stay on their color in the same box. Thus nothing moves, and a broken image
 * never shows.
 *
 * With `presence`, a dot at the lower right corner shows whether the person is present. It is
 * outside the letters and has a ring in `--avatar-ring`, which is the background by default. For a
 * list on a different background, set that variable to its color.
 */
export function PersonAvatar({
    name,
    label = name,
    initials,
    color,
    image,
    size = 'sm',
    shape = 'round',
    presence,
    className,
    words: given,
}: PersonAvatarProps) {
    const words = useWords(PERSON_AVATAR_PART, given)
    const fit = SIZE[size]
    // By code point, so a name that starts outside the basic plane keeps its whole first letter.
    const letters = [
        ...(initials ??
            name
                .split('@')[0]
                .split(/[\s._-]+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => [...part][0])
                .join('')
                .toUpperCase()),
    ]
        .slice(0, fit.letters)
        .join('')
    const corner = shape === 'round' ? 'rounded-full' : size === 'xl' || size === '2xl' ? 'rounded-xl' : 'rounded-md'
    const badge = cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden font-medium select-none',
        fit.box,
        corner,
        KIND_WASH[color ?? kindOf(name)],
    )
    // A picture still loading marks the badge, so a screenshot waits for it as it waits for a chart.
    const [status, setStatus] = useState<{ image?: string; done: boolean }>({ done: false })
    const settling = image !== undefined && image !== '' && !(status.image === image && status.done)
    const content = (
        <>
            {image !== undefined && (
                <Avatar.Image
                    src={image}
                    alt={label}
                    className="size-full object-cover"
                    onLoadingStatusChange={(now) => setStatus({ image, done: now === 'loaded' || now === 'error' })}
                />
            )}
            <Avatar.Fallback aria-label={label}>{letters}</Avatar.Fallback>
        </>
    )
    if (presence === undefined)
        return (
            <Avatar.Root data-slot="avatar" data-settling={settling ? '' : undefined} title={label} className={cn(badge, className)}>
                {content}
            </Avatar.Root>
        )
    return (
        <span
            data-slot="avatar"
            data-settling={settling ? '' : undefined}
            title={label}
            className={cn('relative inline-flex shrink-0', fit.box, corner, className)}
        >
            <Avatar.Root className={cn(badge, 'size-full')}>{content}</Avatar.Root>
            <PresenceDot presence={presence} label={words.presence[presence]} className={cn('absolute', fit.dot)} />
        </span>
    )
}
