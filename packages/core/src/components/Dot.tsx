'use client'

import type { CSSProperties, ReactNode } from 'react'

import { cn } from '../lib/cn'
import { KIND_FILL, type KindColor } from '../lib/kind'
import { useStatus } from './StatusProvider'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

/** A dot's size: 6px beside small text, 8px for a status dot and in a status chip, 10px by default. */
export type DotSize = 'sm' | 'md' | 'lg'

const SIZE: Record<DotSize, string> = { sm: 'size-1.5', md: 'size-2', lg: 'size-2.5' }

export interface DotProps {
    kind?: KindColor
    /** A CSS color, such as a token, when the color is not one of the kinds. */
    color?: string
    /** A state, drawn in its color from the status map. It is a run state or a state that the app names. */
    status?: string
    /**
     * A hollow dot. With a tone, it is a ring in the tone's own ink, for a state that is not known.
     * With no tone, it is a ring in the strong border color, for something that is not started.
     */
    outline?: boolean
    /** 6px (`sm`), 8px (`md`, a status dot's) or 10px (`lg`, the default). */
    size?: DotSize
    /**
     * The dot's accessible name. With it, the dot is an image that a screen reader reads. Without
     * it, the dot is hidden from a screen reader.
     */
    label?: string
    /** The text of a tooltip on hover, and on focus with `focusable`. Its words name the dot when `label` is absent. */
    tip?: ReactNode
    /** Puts the dot in the tab order, so that a person can reach its tooltip with the keyboard. */
    focusable?: boolean
    /**
     * Writes the word beside the dot, for a state that is news and not background. `true` writes
     * `label` or the status's word. A string is written as given.
     */
    say?: boolean | string
    className?: string
}

/**
 * A small round mark for a label, a calendar, a legend entry or a state. A filled dot has a kind
 * color, any CSS color or a state's color from the status map. A hollow dot is a ring in the tone's
 * ink, for a state that is not known. With no tone, the ring is in the strong border color, for
 * something that is not started.
 *
 * A dot alone is decoration, and a screen reader does not see it. `label` names it, and `tip`
 * explains it on hover, and on focus with `focusable`. `say` writes the word beside it when the
 * state is news.
 */
export function Dot({ kind, color, status, outline = false, size = 'lg', label, tip, focusable = false, say, className }: DotProps) {
    const look = useStatus(status ?? '')
    const fill = color ?? (status === undefined ? undefined : look.css)
    const ink = color ?? (status === undefined ? (kind === undefined ? undefined : `var(--kind-${kind}-ink)`) : look.ink)
    let style: CSSProperties | undefined
    if (outline) style = ink === undefined ? undefined : { borderColor: ink }
    else if (fill !== undefined) style = { background: fill }
    const word = typeof say === 'string' ? say : say === true ? (label ?? (status === undefined ? undefined : look.label)) : undefined
    const name = word === undefined ? (label ?? (typeof tip === 'string' ? tip : undefined)) : undefined
    const ring =
        focusable && 'focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid'
    const tabIndex = focusable ? 0 : undefined
    // Both forms are a box one line of text tall with the disc centered in it, so a bare dot and one
    // with its word line up in any row, and a box an app grows (a tooltip trigger on a phone) grows
    // around the disc rather than the disc itself.
    const dot = (
        <span
            aria-hidden
            style={style}
            className={cn(
                'inline-block shrink-0 rounded-full',
                SIZE[size],
                outline ? cn('border', ink === undefined && 'border-border-strong') : kind !== undefined && KIND_FILL[kind],
            )}
        />
    )
    const mark = (
        <span
            data-slot="dot"
            {...(word === undefined && name !== undefined ? { role: 'img', 'aria-label': name } : {})}
            tabIndex={tabIndex}
            className={cn('inline-flex h-[1lh] min-w-0 items-center gap-1.5 rounded-chip align-middle', ring, className)}
        >
            {dot}
            {word !== undefined && <span className="truncate">{word}</span>}
        </span>
    )
    if (tip === undefined) return mark
    return (
        <Tooltip>
            <TooltipTrigger render={mark} />
            <TooltipContent>{tip}</TooltipContent>
        </Tooltip>
    )
}
