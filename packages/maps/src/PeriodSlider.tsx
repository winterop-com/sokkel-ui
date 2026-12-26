'use client'

import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Slider } from '@winterop-com/sokkel-ui/primitives/slider'
import { PERIOD_SLIDER_PART } from './PeriodSlider.shared'

export { PERIOD_SLIDER_PART, PERIOD_SLIDER_WORDS } from './PeriodSlider.shared'

/** One step of a period slider: its id and its label. */
export interface Period {
    id: string
    label: string
}

export interface PeriodSliderWords {
    previous: string
    next: string
    play: string
    pause: string
}

export interface PeriodSliderProps {
    /** The subject of the periods, such as "Rainfall". It is the name of the slider for a screen reader. */
    label: string
    periods: readonly Period[]
    /** The id of the current period. */
    value: string
    onValueChange: (id: string) => void
    /** The number of milliseconds between steps while it plays. */
    interval?: number
    words?: Partial<PeriodSliderWords>
    className?: string
}

/**
 * A slider through a fixed list of periods, such as the months of a year. The slider has one stop for each
 * period. It has buttons for the period before and the period after, and a play button. Play moves forward
 * one period at a time and stops at the last.
 */
export function PeriodSlider({ label, periods, value, onValueChange, interval = 1200, words, className }: PeriodSliderProps) {
    const said = useWords(PERIOD_SLIDER_PART, words)
    const index = Math.max(
        0,
        periods.findIndex((period) => period.id === value),
    )
    const last = periods.length - 1
    const [playing, setPlaying] = useState(false)
    const step = (to: number) => {
        const period = periods[Math.min(Math.max(to, 0), last)]
        if (period !== undefined) onValueChange(period.id)
    }
    // The latest periods and handler, so a parent that renders between steps does not start the wait again.
    const latest = useRef({ periods, onValueChange })
    useEffect(() => {
        latest.current = { periods, onValueChange }
    })

    useEffect(() => {
        if (!playing) return
        if (index >= last) {
            setPlaying(false)
            return
        }
        const timer = setTimeout(() => {
            const period = latest.current.periods[index + 1]
            if (period !== undefined) latest.current.onValueChange(period.id)
        }, interval)
        return () => clearTimeout(timer)
    }, [playing, index, last, interval])

    return (
        <div
            className={cn(
                'flex w-full items-center gap-2 rounded-surface bg-card/95 px-2 py-1.5 shadow-surface ring-1 ring-foreground/10',
                className,
            )}
        >
            <IconButton
                label={playing ? said.pause : said.play}
                disabled={periods.length < 2}
                onClick={() => {
                    if (!playing && index >= last) step(0)
                    setPlaying(!playing)
                }}
            >
                {playing ? <Pause /> : <Play />}
            </IconButton>
            <IconButton label={said.previous} disabled={index === 0} onClick={() => step(index - 1)}>
                <ChevronLeft />
            </IconButton>
            <div className="flex min-w-0 flex-1 flex-col gap-1 px-1">
                <Slider
                    aria-label={label}
                    min={0}
                    max={Math.max(last, 1)}
                    step={1}
                    value={[index]}
                    disabled={periods.length < 2}
                    onValueChange={(next) => step(Array.isArray(next) ? next[0] : next)}
                />
                <div aria-hidden className="flex justify-between text-2xs leading-none text-muted-foreground">
                    <span>{periods[0]?.label}</span>
                    <span>{periods[last]?.label}</span>
                </div>
            </div>
            <IconButton label={said.next} disabled={index >= last} onClick={() => step(index + 1)}>
                <ChevronRight />
            </IconButton>
            <output aria-live="polite" className="min-w-20 pr-1 text-right text-sm font-medium tabular-nums">
                {periods[index]?.label}
            </output>
        </div>
    )
}
