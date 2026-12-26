'use client'

import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { type VideoStats } from '@winterop-com/sokkel-ui/media/video-stats'
import { formatBitrate, formatResolution } from '@winterop-com/sokkel-ui/media/video-stats.shared'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { useLocale, useWords } from '@winterop-com/sokkel-ui/lib/words'
import { VIDEO_STATS_OVERLAY_PART } from './VideoStatsOverlay.shared'

export { VIDEO_STATS_OVERLAY_PART, VIDEO_STATS_OVERLAY_WORDS } from './VideoStatsOverlay.shared'

/** The words of the stats overlay, each with an English default. */
export interface VideoStatsOverlayWords {
    title: string
    resolution: string
    bitrate: string
    bandwidth: string
    buffer: string
    droppedFrames: string
    /** The current rendition, when an engine chooses from more than one: `2 of 4`. */
    level: string
    /** The label of the close button. */
    close: string
    /** The text for a value that is not known. */
    unknown: string
    /** The word between the dropped frames and the shown frames, and between the rendition and the number of renditions. */
    of: string
    /** The text before the first reading. */
    waiting: string
}

/** The tone of a headline: neutral, good, warning or critical, each with its own ink. */
export type VideoStatsTone = 'neutral' | 'good' | 'warning' | 'critical'

/** A fact from the app in addition to those of the player, such as the encoding speed of its server. */
export interface VideoStatsRow {
    label: string
    /** The value, shown as given in the code face. Use a dash when the value is not known, as the player's own facts do. */
    value: string
}

const TONES: Record<VideoStatsTone, string | undefined> = {
    neutral: undefined,
    good: 'text-status-succeeded',
    warning: 'text-terminal-warning',
    critical: 'text-terminal-critical',
}

export interface VideoStatsOverlayProps {
    /** A reading from `useVideoStats`, or null before the first reading. */
    stats: VideoStats | null
    /**
     * The result in one sentence, such as "Playing smoothly" or "Buffering often: the link is slower than the
     * stream". It is in place of the title, in the ink of `tone`, and the rows below it give the details.
     */
    headline?: ReactNode
    /** The ink of the headline. The default is `neutral`. */
    tone?: VideoStatsTone
    /**
     * The app's own facts, after those of the player. Examples are the encoding speed, encoder and load of
     * the server, the ready segments, and the other streams that it serves. They also show before the first
     * reading.
     */
    rows?: readonly VideoStatsRow[]
    /** Adds a close button, for example when the app toggles the overlay from a key or a menu. */
    /** Called with false when the user closes the overlay. */
    onOpenChange?: (open: boolean) => void
    words?: Partial<VideoStatsOverlayWords>
    className?: string
}

/**
 * The playback data of a video, in a few lines on top of its picture. The lines are:
 *
 * - the size of the picture
 * - the bitrate of the rendition
 * - the bandwidth of the connection, which the engine measures
 * - the seconds in the buffer
 * - the dropped frames
 *
 * The app reads the stats with `useVideoStats` from the handle of the player. It shows the overlay in the
 * `overlay` of `VideoPlayer`, so that it also shows in full screen. A value that is not known is a dash and
 * never a zero. For example, a plain file has no bandwidth estimate.
 *
 * An app can add its own data, so that it does not need its own overlay. `headline` is a result in place of
 * the title, and `rows` adds the app's own facts below those of the player.
 */
export function VideoStatsOverlay({
    stats,
    headline,
    tone = 'neutral',
    rows: extra = [],
    onOpenChange,
    words: given,
    className,
}: VideoStatsOverlayProps) {
    const words = useWords(VIDEO_STATS_OVERLAY_PART, given)
    const locale = useLocale()
    const none = words.unknown
    const rows: [string, string][] =
        stats === null
            ? []
            : [
                  [words.resolution, formatResolution(stats.resolution, none)],
                  [words.bitrate, formatBitrate(stats.bitrate, none)],
                  [words.bandwidth, formatBitrate(stats.bandwidth, none)],
                  [words.buffer, `${stats.bufferAhead.toFixed(1)} s`],
                  [
                      words.droppedFrames,
                      stats.droppedFrames === null
                          ? none
                          : `${stats.droppedFrames.toLocaleString(locale)} ${words.of} ${(stats.totalFrames ?? 0).toLocaleString(locale)}`,
                  ],
              ]
    if (stats !== null && stats.levels !== null && stats.levels > 1 && stats.level !== null) {
        rows.splice(2, 0, [words.level, `${String(stats.level + 1)} ${words.of} ${String(stats.levels)}`])
    }
    for (const row of extra) rows.push([row.label, row.value])
    const told = headline !== undefined && headline !== null && headline !== false
    return (
        <section
            aria-label={words.title}
            data-slot="video-stats-overlay"
            className={cn(
                'w-64 max-w-full overflow-y-auto rounded-surface bg-terminal/80 py-1.5 pr-1.5 pl-3 text-xs text-terminal-foreground shadow-pop backdrop-blur-sm',
                className,
            )}
        >
            <div className="flex min-h-7 items-start gap-2">
                {told ? (
                    <p className={cn('min-w-0 flex-1 py-1 font-medium', TONES[tone])}>{headline}</p>
                ) : (
                    <h2 className="min-w-0 flex-1 self-center truncate font-medium">{words.title}</h2>
                )}
                {onOpenChange !== undefined && (
                    <Button
                        variant="ghost"
                        size="sm"
                        square
                        aria-label={words.close}
                        onClick={() => onOpenChange(false)}
                        className="text-terminal-muted hover:bg-terminal-foreground/15 hover:text-terminal-foreground dark:hover:bg-terminal-foreground/15"
                    >
                        <X aria-hidden />
                    </Button>
                )}
            </div>
            {stats === null && <p className="pr-1.5 pb-1 text-terminal-muted">{words.waiting}</p>}
            {rows.length > 0 && (
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 pr-1.5 pb-1 font-mono">
                    {rows.map(([name, value], index) => (
                        <div key={`${String(index)}-${name}`} className="contents">
                            <dt className="truncate font-sans text-terminal-muted">{name}</dt>
                            <dd className="truncate text-right tabular-nums" title={value}>
                                {value}
                            </dd>
                        </div>
                    ))}
                </dl>
            )}
        </section>
    )
}
