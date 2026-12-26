'use client'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { USAGE_LINE_PART, usageSpeed, usageTime } from './UsageLine.shared'

export { USAGE_LINE_MESSAGES, USAGE_LINE_PART, USAGE_LINE_WORDS, usageSpeed, usageTime } from './UsageLine.shared'

/** The words of a usage line, and the format of its numbers. */
export interface UsageLineWords {
    /** The text after the number of tokens in the prompt: `412 in`. */
    input: string
    /** The text after the number of tokens in the answer: `87 out`. */
    output: string
    /** The text after the number of tokens while the answer still streams: `87 out so far`. */
    soFar: string
    /** The text before the time to the first token: `first token 240 ms`. */
    firstToken: string
    /** The text after the rate: `31.4 tok/s`. */
    rate: string
    /** The name of the line for a screen reader. */
    label: string
    /** The format of a time: a whole number of milliseconds, or seconds with two decimals below ten and one from ten (`usageTime`). */
    time: (value: number, unit: 'ms' | 's') => string
    /** The format of a number of tokens. */
    count: (tokens: number) => string
    /** The format of a rate in tokens per second, with the rounding of `usageSpeed`. */
    speed: (rate: number) => string
}

export interface UsageLineProps {
    /** The number of tokens in the prompt. */
    input?: number
    /** The number of tokens in the answer. */
    output: number
    /** The number of milliseconds from the request to the first token. */
    firstToken?: number
    /** The number of tokens per second, measured from the first token. */
    rate?: number
    /** The duration of the full answer in milliseconds, or the time until now. */
    latency?: number
    /** The answer still streams, and the count shows "so far". */
    live?: boolean
    /** A last muted fact, such as why the answer ended: `max tokens`. */
    note?: string
    className?: string
    words?: Partial<UsageLineWords>
}

/**
 * The cost and the speed of an answer, in one muted line under it. It shows the tokens in and out,
 * the time to the first token, the rate, and the duration. The numbers have the text color, and
 * their units are muted.
 *
 * A number does not show when the app does not give it. Thus a line can start with only the count
 * while the answer streams, and add the others when it ends. A time below a second is in
 * milliseconds, and a longer one in seconds. A rate of one hundred or more is a whole number.
 */
export function UsageLine({ input, output, firstToken, rate, latency, live = false, note, className, words: given }: UsageLineProps) {
    const words = useWords(USAGE_LINE_PART, given)
    const figure = (value: string) => <span className="text-foreground">{value}</span>
    return (
        <p
            data-slot="usage-line"
            aria-label={words.label}
            className={cn(
                'flex flex-wrap items-baseline gap-x-3 gap-y-0.5 font-mono text-xs text-muted-foreground tabular-nums',
                className,
            )}
        >
            {input !== undefined && (
                <span>
                    {figure(words.count(input))} {words.input}
                </span>
            )}
            <span>
                {figure(words.count(output))} {words.output}
                {live ? ` ${words.soFar}` : ''}
            </span>
            {firstToken !== undefined && (
                <span>
                    {words.firstToken} {figure(words.time(...usageTime(firstToken)))}
                </span>
            )}
            {rate !== undefined && (
                <span>
                    {figure(words.speed(usageSpeed(rate)))} {words.rate}
                </span>
            )}
            {latency !== undefined && <span>{figure(words.time(...usageTime(latency)))}</span>}
            {note !== undefined && <span>{note}</span>}
        </p>
    )
}
