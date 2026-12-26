'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { IconButton } from './IconButton'
import { Button } from './ui/button'
import { CHIP_BAR_PART } from './ChipBar.shared'

export { CHIP_BAR_PART, CHIP_BAR_WORDS } from './ChipBar.shared'

/** One chip in a `ChipBar`. */
export interface Chip<T extends string = string> {
    value: T
    label: string
}

export interface ChipBarWords {
    /** The buttons that scroll the row back and forward by a page. */
    back: string
    forward: string
}

export interface ChipBarProps<T extends string = string> {
    /** The row's accessible name. */
    label: string
    chips: readonly Chip<T>[]
    value: T
    onValueChange: (value: T) => void
    words?: Partial<ChipBarWords>
    className?: string
}

/**
 * A row of chips with one chosen, such as the topics above a feed. When the chips do not fit in the
 * row, it scrolls sideways with no scroll bar. The cut edges fade, and an arrow at each side with
 * more chips scrolls a page that way. On a phone, the user swipes. To keep the chosen chip in view,
 * only the row scrolls, never the page around it.
 */
export function ChipBar<T extends string = string>({ label, chips, value, onValueChange, words: given, className }: ChipBarProps<T>) {
    const words = useWords(CHIP_BAR_PART, given)
    const row = useRef<HTMLDivElement>(null)
    const [more, setMore] = useState({ back: false, forward: false })

    const measure = useCallback(() => {
        const element = row.current
        if (element === null) return
        const end = element.scrollWidth - element.clientWidth
        setMore({ back: element.scrollLeft > 1, forward: element.scrollLeft < end - 1 })
    }, [])

    useEffect(() => {
        const element = row.current
        if (element === null) return
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        element.addEventListener('scroll', measure, { passive: true })
        return () => {
            observer.disconnect()
            element.removeEventListener('scroll', measure)
        }
    }, [measure])

    // Only the row scrolls, sideways, to the chosen chip: the page stays where the reader has it.
    useEffect(() => {
        const element = row.current
        const chosen = element?.querySelector<HTMLElement>('[aria-pressed="true"]')
        if (element === null || chosen === null || chosen === undefined) return
        const box = element.getBoundingClientRect()
        const chip = chosen.getBoundingClientRect()
        if (chip.left < box.left) element.scrollLeft -= box.left - chip.left
        else if (chip.right > box.right) element.scrollLeft += chip.right - box.right
    }, [value])

    const page = (direction: 1 | -1) => {
        const element = row.current
        if (element === null) return
        element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: 'smooth' })
    }

    return (
        <div role="group" aria-label={label} data-slot="chip-bar" className={cn('relative flex min-w-0 items-center', className)}>
            <div
                ref={row}
                className="flex min-w-0 flex-1 scroll-fade-x scrollbar-none items-center gap-2 overflow-x-auto overscroll-x-contain py-0.5"
            >
                {chips.map((chip) => (
                    <Button
                        key={chip.value}
                        size="sm"
                        variant={chip.value === value ? 'default' : 'secondary'}
                        aria-pressed={chip.value === value}
                        className="shrink-0"
                        onClick={() => onValueChange(chip.value)}
                    >
                        {chip.label}
                    </Button>
                ))}
            </div>
            {more.back && (
                <IconButton
                    label={words.back}
                    size="sm"
                    variant="ghost"
                    className="absolute left-0 bg-background pointer-coarse:hidden"
                    onClick={() => page(-1)}
                >
                    <ChevronLeft aria-hidden />
                </IconButton>
            )}
            {more.forward && (
                <IconButton
                    label={words.forward}
                    size="sm"
                    variant="ghost"
                    className="absolute right-0 bg-background pointer-coarse:hidden"
                    onClick={() => page(1)}
                >
                    <ChevronRight aria-hidden />
                </IconButton>
            )}
        </div>
    )
}
