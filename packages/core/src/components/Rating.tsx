'use client'

import { Star } from 'lucide-react'
import { useId, useState } from 'react'

import { cn } from '../lib/cn'
import { FINGER_HIT } from '../lib/finger'
import { useWords } from '../lib/words'
import { RATING_PART } from './Rating.shared'

export { RATING_MESSAGES, RATING_PART, RATING_WORDS } from './Rating.shared'

export interface RatingWords {
    /** A star as a choice, with its count and the maximum number of stars. */
    star: (count: number, total: number) => string
    /** A rating that only shows, with its stars and the maximum number of stars. */
    rated: (stars: string, total: number) => string
}

export interface RatingProps {
    /** What the stars rate. A screen reader reads it as the name of the group. */
    label: string
    /** The number of stars, from 0. A rating that only shows can be a fraction, such as an average of 3.6. */
    value?: number
    /** The number of stars at the start, when there is no `value`. */
    defaultValue?: number
    /** Makes the rating a choice. Called with the selected number of stars, or with 0 when the user presses the selected star again. */
    onValueChange?: (value: number) => void
    /** The maximum number of stars. */
    max?: number
    size?: 'sm' | 'md'
    disabled?: boolean
    words?: Partial<RatingWords>
    className?: string
}

const SIZE = { sm: 'size-3.5', md: 'size-5' } as const
/** Below md, the room between the stars of a choice that sets them a finger apart, star and pad (18 or 24) and the room making 44, so each finger square meets the next; a row too long for the screen (ten stars on a folded phone) wraps, the rows a finger apart too. */
const PHONE_GAP = {
    sm: 'max-md:max-w-full max-md:flex-wrap max-md:gap-6.5',
    md: 'max-md:max-w-full max-md:flex-wrap max-md:gap-5',
} as const

/**
 * A rating in stars. With `onValueChange`, it is a choice: a row of radio buttons, one for each
 * star. The arrow keys move along them, as in any radio group. When the pointer is on a star, that
 * star and those before it light up. A press on the last selected star sets the rating back to
 * none.
 *
 * Without `onValueChange`, the rating only shows. Its stars fill to the fraction, as for an
 * average, and a screen reader reads it as one image.
 */
export function Rating({
    label,
    value,
    defaultValue = 0,
    onValueChange,
    max = 5,
    size = 'md',
    disabled = false,
    words: given,
    className,
}: RatingProps) {
    const words = useWords(RATING_PART, given)
    const [own, setOwn] = useState(defaultValue)
    const [hover, setHover] = useState<number | null>(null)
    const name = useId()
    const shown = value ?? own
    const stars = Array.from({ length: max }, (_, index) => index + 1)

    if (onValueChange === undefined) {
        const lit = Math.min(max, Math.max(0, shown))
        return (
            <span
                role="img"
                aria-label={words.rated(lit.toLocaleString('en-US', { maximumFractionDigits: 1 }), max)}
                data-slot="rating"
                className={cn('inline-flex items-center gap-0.5', className)}
            >
                {stars.map((star) => (
                    <span key={star} aria-hidden className={cn('relative', SIZE[size])}>
                        <Star className={cn('absolute inset-0 text-muted-foreground/40', SIZE[size])} />
                        <span
                            className="absolute inset-y-0 start-0 overflow-hidden"
                            style={{ width: `${String(Math.min(1, Math.max(0, lit - star + 1)) * 100)}%` }}
                        >
                            <Star className={cn('fill-warning text-warning', SIZE[size])} />
                        </span>
                    </span>
                ))}
            </span>
        )
    }

    const pick = (star: number) => {
        const next = star === shown ? 0 : star
        if (value === undefined) setOwn(next)
        onValueChange(next)
    }
    const lit = hover ?? shown
    return (
        <div
            role="radiogroup"
            aria-label={label}
            data-slot="rating"
            onPointerLeave={() => setHover(null)}
            className={cn('inline-flex items-center gap-0.5', PHONE_GAP[size], disabled && 'opacity-disabled', className)}
        >
            {stars.map((star) => (
                <label
                    key={star}
                    onPointerEnter={() => {
                        if (!disabled) setHover(star)
                    }}
                    className={cn(
                        FINGER_HIT,
                        'relative cursor-pointer rounded-mini p-0.5 has-focus-visible:outline-focus has-focus-visible:outline-offset-focus has-focus-visible:outline-ring has-focus-visible:outline-solid',
                        disabled && 'cursor-not-allowed',
                    )}
                >
                    <input
                        type="radio"
                        name={name}
                        value={star}
                        checked={shown === star}
                        disabled={disabled}
                        aria-label={words.star(star, max)}
                        onChange={() => pick(star)}
                        onClick={() => {
                            if (star === shown) pick(star)
                        }}
                        className="peer absolute inset-0 cursor-pointer opacity-0"
                    />
                    <Star
                        aria-hidden
                        className={cn(
                            SIZE[size],
                            'transition-colors duration-fast',
                            star <= lit ? 'fill-warning text-warning' : 'text-muted-foreground/40',
                            hover !== null && star <= hover && 'fill-warning/70 text-warning/70',
                        )}
                    />
                </label>
            ))}
        </div>
    )
}
