'use client'

import { Moon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { type MediaTone } from '@winterop-com/sokkel-ui/media/MediaControls'
import { toneButton } from '@winterop-com/sokkel-ui/media/MediaControls.shared'
import { formatTime } from '@winterop-com/sokkel-ui/media/time'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { chapterIndex } from './chapters'
import { SLEEP_MINUTES, SLEEP_TIMER_PART, chapterTimerStep } from './SleepTimer.shared'

export { SLEEP_MINUTES, SLEEP_TIMER_MESSAGES, SLEEP_TIMER_PART, SLEEP_TIMER_WORDS, chapterTimerStep, playedOn } from './SleepTimer.shared'

/**
 * The time at which playback stops. A number is the minutes of playback. `chapter` is the end of the current
 * chapter, `end` is the end of the current item, and `null` is never.
 */
export type SleepTimer = number | 'chapter' | 'end' | null

/** The words of the sleep timer, each with an English default. */
export interface SleepTimerWords {
    /** The name of the button and of the menu. */
    label: string
    off: string
    minutes: (minutes: number) => string
    /** The entry for the end of the current chapter. */
    chapter: string
    /** The entry for the end of the current item. */
    end: string
    /** The name of the button while a timer runs, from the text of the time left. */
    left: (time: string) => string
}

const OFF = 'off'

/** The timer as the menu's value. */
function valueOf(timer: SleepTimer): string {
    return timer === null ? OFF : String(timer)
}

/** The menu's value as a timer. */
function timerOf(value: string): SleepTimer {
    if (value === OFF) return null
    if (value === 'chapter' || value === 'end') return value
    return Number(value)
}

export interface SleepTimerMenuProps {
    timer: SleepTimer
    onTimerChange: (timer: SleepTimer) => void
    /** The seconds that are left of a timer in minutes. The button shows them while the timer runs. */
    remaining?: number
    /** The minutes in the menu. */
    minutes?: readonly number[]
    /** Whether the menu has End of chapter, for an item with chapters. */
    chapters?: boolean
    tone?: MediaTone
    /** Puts the menu in an element that can go to full screen, where a menu on the body would not show. */
    container?: ComponentProps<typeof DropdownMenuContent>['container']
    className?: string
    words?: Partial<SleepTimerWords>
}

/**
 * A sleep timer for a long item, such as a podcast or a book. It is a moon button among the controls of the
 * player, such as in the `extra` of `MediaBar`. It opens a menu of minutes, the end of the chapter and the
 * end of the episode.
 *
 * While a timer runs, the moon has the accent color. For a timer in minutes, the time left is beside it.
 * `useSleepTimer` controls the timer, and pauses the playback when the timer ends.
 */
export function SleepTimerMenu({
    timer,
    onTimerChange,
    remaining,
    minutes = SLEEP_MINUTES,
    chapters = false,
    tone = 'surface',
    container,
    className,
    words,
}: SleepTimerMenuProps) {
    const said = useWords(SLEEP_TIMER_PART, words)
    const counting = typeof timer === 'number' && remaining !== undefined
    const state =
        timer === null
            ? undefined
            : counting
              ? said.left(formatTime(remaining))
              : timer === 'chapter'
                ? said.chapter
                : timer === 'end'
                  ? said.end
                  : said.minutes(timer)
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="ghost"
                        size="sm"
                        square
                        aria-label={state === undefined ? said.label : `${said.label}: ${state}`}
                        className={cn(
                            'w-auto min-w-8 px-1.5 font-mono text-xs tabular-nums',
                            toneButton(tone),
                            tone === 'surface' && (timer === null ? 'text-muted-foreground' : 'text-primary-ink'),
                            tone === 'overlay' && timer !== null && 'text-terminal-accent',
                            className,
                        )}
                    />
                }
            >
                <Moon aria-hidden />
                {counting && formatTime(remaining)}
            </DropdownMenuTrigger>
            <DropdownMenuContent container={container} side="top" align="end" className="w-auto min-w-24">
                <DropdownMenuRadioGroup value={valueOf(timer)} onValueChange={(value: string) => onTimerChange(timerOf(value))}>
                    <DropdownMenuRadioItem value={OFF} closeOnClick>
                        {said.off}
                    </DropdownMenuRadioItem>
                    <DropdownMenuSeparator />
                    {minutes.map((option) => (
                        <DropdownMenuRadioItem key={option} value={String(option)} closeOnClick>
                            {said.minutes(option)}
                        </DropdownMenuRadioItem>
                    ))}
                    <DropdownMenuSeparator />
                    {chapters && (
                        <DropdownMenuRadioItem value="chapter" closeOnClick>
                            {said.chapter}
                        </DropdownMenuRadioItem>
                    )}
                    <DropdownMenuRadioItem value="end" closeOnClick>
                        {said.end}
                    </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export interface SleepTimerOptions {
    playing: boolean
    /** The number of seconds from the start of the current item. */
    position: number
    /** The start of each chapter, in seconds, for a timer to the end of the chapter. */
    chapters?: readonly number[]
    /** Pauses the playback. Called one time, when the timer ends. */
    onSleep: () => void
}

export interface SleepTimerControls {
    timer: SleepTimer
    /** The seconds that are left of a timer in minutes. They decrease only while the item plays. */
    remaining: number | undefined
    set: (timer: SleepTimer) => void
    /**
     * Tells the timer that the current item has ended. A timer to the end, or to the end of the last chapter,
     * ends here and the result is true. The app must then stop, and not go to the next item.
     */
    ended: () => boolean
}

/**
 * Controls a sleep timer for `SleepTimerMenu`. When the timer ends, it calls `onSleep` and turns itself off.
 *
 * - Minutes count down by the clock, but only while the item plays. Thus a pause stops the count, and a
 *   throttled page does not make the time longer.
 * - A timer to the end of the chapter ends when playback continues from its chapter into the next. When the
 *   user seeks into another chapter, the timer uses that chapter.
 * - A timer to the end ends through `ended`.
 */
export function useSleepTimer({ playing, position, chapters, onSleep }: SleepTimerOptions): SleepTimerControls {
    const [timer, setTimer] = useState<SleepTimer>(null)
    const [remaining, setRemaining] = useState<number | undefined>(undefined)
    const sleep = useRef(onSleep)
    sleep.current = onSleep
    const left = useRef<number | undefined>(undefined)
    // The chapter a chapter timer waits to see the end of.
    const anchor = useRef(-1)
    const where = useRef({ position, chapters })
    where.current = { position, chapters }
    // The last position reported, and when, to tell playing on from a seek.
    const last = useRef<{ position: number; at: number } | undefined>(undefined)

    const set = useCallback((next: SleepTimer) => {
        const { position: at, chapters: starts } = where.current
        anchor.current = starts === undefined ? -1 : chapterIndex(starts, at)
        left.current = typeof next === 'number' ? next * 60 : undefined
        setRemaining(left.current)
        setTimer(next)
    }, [])

    const runOut = useCallback(() => {
        left.current = undefined
        setRemaining(undefined)
        setTimer(null)
        sleep.current()
    }, [])

    useEffect(() => {
        if (typeof timer !== 'number' || !playing) return
        let since = performance.now()
        const tick = window.setInterval(() => {
            const now = performance.now()
            const next = (left.current ?? 0) - (now - since) / 1000
            since = now
            if (next <= 0) {
                runOut()
                return
            }
            left.current = next
            setRemaining(Math.ceil(next))
        }, 1000)
        return () => window.clearInterval(tick)
    }, [timer, playing, runOut])

    useEffect(() => {
        const now = performance.now()
        const before = last.current
        last.current = { position, at: now }
        if (timer !== 'chapter' || chapters === undefined) return
        const step = chapterTimerStep(chapters, anchor.current, {
            from: before?.position,
            to: position,
            seconds: before === undefined ? 0 : (now - before.at) / 1000,
            playing,
        })
        anchor.current = step.anchor
        if (step.ended) runOut()
    }, [timer, chapters, position, playing, runOut])

    const ended = useCallback(() => {
        if (timer !== 'end' && timer !== 'chapter') return false
        runOut()
        return true
    }, [timer, runOut])

    return { timer, remaining, set, ended }
}
