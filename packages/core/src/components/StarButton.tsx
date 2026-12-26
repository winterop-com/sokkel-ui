'use client'

import { Star } from 'lucide-react'
import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'
import { IconButton } from './IconButton'
import { useWords } from '../lib/words'
import { STAR_BUTTON_PART } from './StarButton.shared'

export { STAR_BUTTON_PART, STAR_BUTTON_WORDS } from './StarButton.shared'

/** The words of the star, each with an English default. */
export interface StarButtonWords {
    /** The label while there is no star: what a press does. */
    star: string
    /** The label while there is a star. */
    unstar: string
}

export type StarButtonProps = Omit<ComponentProps<typeof IconButton>, 'label' | 'children' | 'pressed' | 'onClick'> & {
    starred?: boolean
    onStarredChange?: (starred: boolean) => void
    words?: Partial<StarButtonWords>
}

/**
 * A favorite toggle: an outline of a star in the muted color that fills with the accent when
 * starred. The button is pressed while it is starred. Its tooltip and accessible name tell what a
 * press does, so they change with it. It is an `IconButton`, and takes the same sizes, variants and
 * tooltip side. A starred star with the ghost variant shows only its fill, without the background
 * of a pressed button. Thus a column of stars in a list is not too strong.
 */
export function StarButton({ starred = false, onStarredChange, variant = 'ghost', className, words, ...props }: StarButtonProps) {
    const said = useWords(STAR_BUTTON_PART, words)
    return (
        <IconButton
            {...props}
            variant={variant}
            label={starred ? said.unstar : said.star}
            pressed={starred}
            onClick={onStarredChange === undefined ? undefined : () => onStarredChange(!starred)}
            className={cn(
                starred && 'text-primary-ink hover:text-primary-ink',
                starred && variant === 'ghost' && 'bg-transparent',
                className,
            )}
        >
            <Star className={cn(starred && 'fill-current')} aria-hidden />
        </IconButton>
    )
}
