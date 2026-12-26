'use client'

import { useRef } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { formatTime } from '@winterop-com/sokkel-ui/media/time'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { useFollow } from './use-follow'
import { TRANSCRIPT_PART, transcriptLineAt } from './Transcript.shared'

export { TRANSCRIPT_MESSAGES, TRANSCRIPT_PART, TRANSCRIPT_WORDS, transcriptLineAt } from './Transcript.shared'

/** One line of a transcript: its text, the second at which it starts, and its speaker. */
export interface TranscriptLine {
    /** The number of seconds from the start of the current item. */
    start: number
    text: string
    /** The speaker. The name is above the line when the speaker changes. */
    speaker?: string
}

/** The words of the transcript, each with an English default. */
export interface TranscriptWords {
    /** The name of the region that contains the transcript. */
    label: string
    /** The text for a transcript without lines. */
    none: string
    /** The name of a line for a screen reader, from the text of its time and its words. */
    seek: (time: string, text: string) => string
}

export interface TranscriptProps {
    lines: readonly TranscriptLine[]
    /** The number of seconds from the start of the current item. The line at this position has the full ink. */
    position?: number
    /** Called with the start of a line on a press. Without it, the lines are only text. */
    onSeek?: (seconds: number) => void
    /** Whether the current line stays in the middle of the box when it changes. */
    follow?: boolean
    className?: string
    words?: Partial<TranscriptWords>
}

/**
 * The text of a podcast, an interview or a talk, which follows the playback. It fills its box and scrolls in
 * it. Each line is below its time, in the size of the page's text. The name of the speaker shows where the
 * speaker changes.
 *
 * The line at `position` has the full ink, and the others are quiet. It stays in the middle of the box while
 * the playback continues, but not while the user scrolls or for a few seconds after. A press on a line seeks
 * to its start through `onSeek`, and starts the follow again immediately.
 *
 * Use `Lyrics` for a song, with large lines to sing along. Use a transcript for text to read. It can be
 * beside the player or on the page of an episode. It can also be in the fullscreen view in place of the
 * visualizer (`lyrics` of `MediaBar`).
 */
export function Transcript({ lines, position = 0, onSeek, follow = true, className, words }: TranscriptProps) {
    const said = useWords(TRANSCRIPT_PART, words)
    const at = transcriptLineAt(lines, position)
    const box = useRef<HTMLDivElement | null>(null)
    const line = useRef<HTMLLIElement | null>(null)
    const { resume } = useFollow(line, at, { mode: 'center', enabled: follow && at >= 0, scroller: box })

    return (
        <div
            data-slot="transcript"
            role="region"
            aria-label={said.label}
            className={cn('@container relative h-full min-h-48 w-full min-w-0', className)}
        >
            <div ref={box} className="absolute inset-0 overflow-y-auto overscroll-contain">
                {lines.length === 0 ? (
                    <p className="flex h-full items-center justify-center px-6 text-sm text-muted-foreground">{said.none}</p>
                ) : (
                    <ol className="mx-auto flex max-w-prose flex-col px-6 py-8">
                        {lines.map((entry, index) => {
                            const current = index === at
                            const time = formatTime(entry.start)
                            const speaker = entry.speaker !== undefined && entry.speaker !== lines[index - 1]?.speaker
                            const head = (
                                <span
                                    className={cn('flex items-center gap-2 text-xs text-muted-foreground', speaker && index > 0 && 'pt-4')}
                                >
                                    {speaker && <span className="font-medium text-foreground">{entry.speaker}</span>}
                                    <span className="font-mono tabular-nums">{time}</span>
                                </span>
                            )
                            const body = (
                                <span
                                    className={cn(
                                        'block text-base leading-relaxed transition-colors duration-300 motion-reduce:transition-none',
                                        current ? 'text-foreground' : 'text-muted-foreground',
                                    )}
                                >
                                    {entry.text}
                                </span>
                            )
                            return (
                                <li key={`${String(index)}:${String(entry.start)}`} ref={index === Math.max(0, at) ? line : undefined}>
                                    {onSeek === undefined ? (
                                        <p aria-current={current || undefined} className="py-1.5">
                                            {head}
                                            {body}
                                        </p>
                                    ) : (
                                        <button
                                            type="button"
                                            aria-current={current || undefined}
                                            aria-label={said.seek(time, entry.text)}
                                            onClick={() => {
                                                resume()
                                                onSeek(entry.start)
                                            }}
                                            className="block w-full cursor-pointer rounded-control py-1.5 text-left outline-none focus-visible:bg-hover"
                                        >
                                            {head}
                                            {body}
                                        </button>
                                    )}
                                </li>
                            )
                        })}
                    </ol>
                )}
            </div>
        </div>
    )
}
