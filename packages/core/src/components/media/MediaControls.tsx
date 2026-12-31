'use client'

import { Pause, Play, RotateCcw, RotateCw, Volume1, Volume2, VolumeX } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { Button } from '../ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '../ui/dropdown-menu'
import { AudioScrubber } from '../ui/waveform'
import { MediaSlider } from './MediaSlider'
import { formatRemaining, formatTime, type MediaRange } from './time'
import { MEDIA_RATES, SEEK_LARGE_STEP, SEEK_STEP, formatRate, toneButton } from './MediaControls.shared'

export { MEDIA_RATES, SEEK_LARGE_STEP, SEEK_STEP, formatRate, toneButton } from './MediaControls.shared'

/**
 * Where controls are: on a surface of the app, or over a picture. Over a picture, they are light on
 * dark in the light and the dark scheme.
 */
export type MediaTone = 'surface' | 'overlay'

/** The size of the transport: `sm` in a bar, `md` in a tall panel, and `lg` on its own screen, such as a fullscreen now-playing view. */
export type TransportSize = 'sm' | 'md' | 'lg'

const PLAY_SIZE: Record<TransportSize, string | undefined> = {
    sm: undefined,
    md: undefined,
    lg: "size-14 rounded-surface [&_svg:not([class*='size-'])]:size-6",
}

const TRANSPORT_SIZE: Record<TransportSize, string | undefined> = {
    sm: undefined,
    md: undefined,
    lg: "[&_svg:not([class*='size-'])]:size-5",
}

export interface PlayButtonProps {
    playing: boolean
    onToggle: () => void
    tone?: MediaTone
    size?: TransportSize
    words: { play: string; pause: string }
}

/** The play button at the center of the transport. It is the only filled control. */
export function PlayButton({ playing, onToggle, tone = 'surface', size = 'sm', words }: PlayButtonProps) {
    return (
        <Button
            size={size === 'sm' ? 'md' : 'lg'}
            square
            aria-label={playing ? words.pause : words.play}
            onClick={onToggle}
            className={cn(
                tone === 'overlay' && 'bg-terminal-foreground text-terminal hover:bg-terminal-foreground/85 hover:text-terminal',
                PLAY_SIZE[size],
            )}
        >
            {playing ? <Pause className="fill-current" aria-hidden /> : <Play className="translate-x-px fill-current" aria-hidden />}
        </Button>
    )
}

export interface TransportButtonProps {
    label: string
    onClick?: () => void
    disabled?: boolean
    /** For a toggle such as shuffle. The button has the accent color while it is on. */
    pressed?: boolean
    tone?: MediaTone
    size?: TransportSize
    className?: string
    children: ReactNode
}

/** A transport button beside the play button, such as previous, next, skip back or skip forward. */
export function TransportButton({
    label,
    onClick,
    disabled = false,
    pressed,
    tone = 'surface',
    size = 'sm',
    className,
    children,
}: TransportButtonProps) {
    return (
        <Button
            variant="ghost"
            size={size}
            square
            aria-label={label}
            aria-pressed={pressed}
            onClick={onClick}
            disabled={disabled}
            className={cn(
                toneButton(tone),
                pressed === true && (tone === 'overlay' ? 'text-terminal-accent' : 'text-primary-ink'),
                pressed === false && tone === 'surface' && 'text-muted-foreground',
                TRANSPORT_SIZE[size],
                className,
            )}
        >
            {children}
        </Button>
    )
}

export interface PositionProps {
    at: number
    duration: number
    buffered?: readonly MediaRange[]
    label: string
    onSeek: (seconds: number) => void
    onScrub: (value: number | null) => void
    tone?: MediaTone
    /** The track's levels from start to end, each from 0 to 1. */
    waveform?: readonly number[]
    /** The waveform's height in pixels. */
    height?: number
    size?: 'sm' | 'lg'
    className?: string
}

/**
 * The seek slider between the elapsed and the remaining time. With the track's `waveform`, the
 * slider is that waveform with the played part filled, and the same keys move it. Its bars are
 * wider when it is 64 pixels tall or more. `size="lg"` writes the times larger, for a separate
 * screen.
 */
export function Position({
    at,
    duration,
    buffered,
    label,
    onSeek,
    onScrub,
    tone = 'surface',
    waveform,
    height = 40,
    size = 'sm',
    className,
}: PositionProps) {
    const valueText = (value: number) => `${formatTime(value)} / ${formatTime(duration)}`
    const broad = height >= 64
    // By the length, so that the slider stays where it is while the time goes past an hour.
    const hours = duration >= 3600
    const time = cn('shrink-0 whitespace-nowrap', size === 'lg' ? (hours ? 'w-20' : 'w-14') : hours ? 'w-17' : 'w-11')
    return (
        <div
            className={cn(
                // A drag along the slider never highlights the times beside it.
                'flex items-center font-mono tabular-nums select-none',
                size === 'lg' ? 'gap-4 text-sm' : 'gap-2 text-xs',
                tone === 'overlay' ? 'text-terminal-foreground' : 'text-muted-foreground',
                className,
            )}
        >
            <span className={cn(time, 'text-right')}>{formatTime(at)}</span>
            {waveform === undefined ? (
                <MediaSlider
                    tone={tone}
                    value={at}
                    max={duration}
                    label={label}
                    valueText={valueText}
                    buffered={buffered}
                    step={SEEK_STEP}
                    largeStep={SEEK_LARGE_STEP}
                    onValueChange={onSeek}
                    onScrub={onScrub}
                    className="min-w-0 flex-1"
                />
            ) : (
                <AudioScrubber
                    data={waveform}
                    currentTime={at}
                    duration={duration}
                    label={label}
                    valueText={valueText}
                    step={SEEK_STEP}
                    largeStep={SEEK_LARGE_STEP}
                    onSeek={onSeek}
                    onScrub={onScrub}
                    height={height}
                    barWidth={broad ? 4 : 3}
                    barGap={2}
                    barRadius={broad ? 2 : 1}
                    className="min-w-0 flex-1 aria-disabled:opacity-disabled"
                />
            )}
            <span className={cn(time, tone === 'overlay' && 'text-terminal-muted')}>{formatRemaining(at, duration)}</span>
        </div>
    )
}

export interface RateMenuProps {
    rate: number
    rates?: readonly number[]
    onRateChange: (rate: number) => void
    /** The menu's name, such as "Playback speed". */
    label: string
    format?: (rate: number) => string
    tone?: MediaTone
    size?: TransportSize
    container?: ComponentProps<typeof DropdownMenuContent>['container']
    onOpenChange?: (open: boolean) => void
    className?: string
}

/**
 * The playback speed as a button that shows it ("1.25x"). The button opens a menu of `rates`, which
 * closes after a choice. `container` keeps the menu inside an element that can go fullscreen,
 * because a menu on the body does not show there.
 */
export function RateMenu({
    rate,
    rates = MEDIA_RATES,
    onRateChange,
    label,
    format = formatRate,
    tone = 'surface',
    size = 'sm',
    container,
    onOpenChange,
    className,
}: RateMenuProps) {
    return (
        <DropdownMenu onOpenChange={onOpenChange}>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="ghost"
                        size={size === 'sm' ? 'sm' : 'md'}
                        square
                        aria-label={`${label}: ${format(rate)}`}
                        className={cn(
                            'w-auto min-w-8 px-1.5 font-mono text-xs tabular-nums',
                            toneButton(tone),
                            tone === 'surface' && 'text-muted-foreground',
                            className,
                        )}
                    />
                }
            >
                {format(rate)}
            </DropdownMenuTrigger>
            <DropdownMenuContent container={container} side="top" align="end" className="w-auto min-w-24">
                <DropdownMenuRadioGroup value={String(rate)} onValueChange={(value: string) => onRateChange(Number(value))}>
                    {rates.map((option) => (
                        <DropdownMenuRadioItem key={option} value={String(option)} className="font-mono tabular-nums" closeOnClick>
                            {format(option)}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export interface SkipGlyphProps {
    seconds: number
    back: boolean
    size?: TransportSize
}

/** The skip icon: a circular arrow, back or forward, with the interval in seconds inside it. */
export function SkipGlyph({ seconds, back, size = 'sm' }: SkipGlyphProps) {
    const Arrow = back ? RotateCcw : RotateCw
    return (
        <span aria-hidden className="relative inline-flex items-center justify-center">
            <Arrow strokeWidth={1.75} className={size === 'lg' ? 'size-7' : 'size-6'} />
            <span
                className={cn(
                    'absolute inset-0 flex items-center justify-center pt-px leading-none font-semibold tabular-nums',
                    size === 'lg' ? 'text-xs' : 'text-2xs',
                )}
            >
                {Math.round(seconds)}
            </span>
        </span>
    )
}

export interface LiveMarkProps {
    label: string
    size?: 'sm' | 'lg'
    className?: string
}

/** The mark in place of the position on a live stream, which has no length to seek in. It is a dot and "Live". */
export function LiveMark({ label, size = 'sm', className }: LiveMarkProps) {
    return (
        <div
            data-slot="media-live"
            className={cn('flex items-center justify-center gap-1.5', size === 'lg' ? 'h-7 text-label' : 'h-5 text-badge', className)}
        >
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-destructive" />
            <span>{label}</span>
        </div>
    )
}

export interface VolumeControlProps {
    /** The audible level from 0 to 1. It is zero while muted. */
    level: number
    muted: boolean
    onMutedChange?: (muted: boolean) => void
    onVolumeChange: (volume: number) => void
    tone?: MediaTone
    compact?: boolean
    words: { mute: string; unmute: string; volume: string }
}

/** The mute button and the volume slider. `compact` hides the slider where there is no room. */
export function VolumeControl({
    level,
    muted,
    onMutedChange,
    onVolumeChange,
    tone = 'surface',
    compact = false,
    words,
}: VolumeControlProps) {
    return (
        <div className="flex items-center gap-1">
            <Button
                variant="ghost"
                size="sm"
                square
                aria-label={muted ? words.unmute : words.mute}
                aria-pressed={muted}
                disabled={onMutedChange === undefined}
                onClick={() => onMutedChange?.(!muted)}
                className={cn(toneButton(tone), tone === 'surface' && 'text-muted-foreground')}
            >
                <VolumeGlyph level={level} />
            </Button>
            {!compact && (
                <MediaSlider
                    tone={tone}
                    value={Math.round(level * 100)}
                    max={100}
                    label={words.volume}
                    valueText={(value) => `${String(Math.round(value))}%`}
                    onValueChange={(value) => {
                        onVolumeChange(value / 100)
                        if (muted && value > 0) onMutedChange?.(false)
                    }}
                    onScrub={(value) => {
                        if (value !== null) onVolumeChange(value / 100)
                    }}
                    className="w-24"
                />
            )}
        </div>
    )
}

export interface VolumeGlyphProps {
    level: number
    className?: string
}

/** An icon that shows whether the volume is loud, quiet or silent. */
export function VolumeGlyph({ level, className }: VolumeGlyphProps) {
    if (level <= 0) return <VolumeX className={className} aria-hidden />
    if (level < 0.5) return <Volume1 className={className} aria-hidden />
    return <Volume2 className={className} aria-hidden />
}
