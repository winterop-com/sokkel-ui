'use client'

import { RotateCcw, Square, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { CopyButton } from './CopyButton'
import { IconButton } from './IconButton'
import { Markdown, type MarkdownWords } from './Markdown'
import { PaneHeader } from './PaneHeader'
import { Problem } from './Problem'
import { Reasoning } from './reasoning'
import { StatusChip, type Status } from './StatusChip'
import { UsageLine, type UsageLineProps, type UsageLineWords } from './UsageLine'
import { ANSWER_COLUMN_PART } from './AnswerColumn.shared'

export { ANSWER_COLUMN_MESSAGES, ANSWER_COLUMN_PART, ANSWER_COLUMN_WORDS } from './AnswerColumn.shared'

/** The state of a model's answer: not yet started, in progress, complete, stopped before the end, or failed. */
export type AnswerState = 'waiting' | 'streaming' | 'done' | 'stopped' | 'failed'

/** The words of an answer column. */
export interface AnswerColumnWords extends Record<AnswerState, string> {
    /** The text in the body before the first token. */
    first: string
    copy: string
    copied: string
    /** The button that asks the model again. */
    again: string
    stop: string
    remove: string
    /** The title of a failed answer, when no `problem` title is given. */
    failedTitle: string
    /** The line above the model's thinking while the model thinks. */
    thinking: string
    /** The folded line above the complete thinking, from its length in words. */
    thoughtFor: (words: number) => string
    usage: Partial<UsageLineWords>
    markdown: Partial<MarkdownWords>
}

/** Each state's chip, in the run states' colors. */
const CHIP: Record<AnswerState, Status> = {
    waiting: 'queued',
    streaming: 'running',
    done: 'succeeded',
    stopped: 'cancelled',
    failed: 'failed',
}

export interface AnswerColumnProps {
    /** The model that answers, in the code face. It can be any node, such as a select to change the model. */
    model: ReactNode
    /** A short fact under the model: its quantization and size, or where it runs. */
    detail?: ReactNode
    state: AnswerState
    /** The answer up to now, as markdown. */
    content: string
    /** The model's thinking before its answer, as markdown. It is open while the model writes it, and folds when the answer starts. */
    reasoning?: string
    /**
     * Draws the images in the answer and in its thinking. Off by default: an image is its alt text and
     * address as plain text, and the browser fetches nothing. When it is on, the browser fetches every image
     * address that the model writes.
     */
    images?: boolean
    /**
     * The schemes that a link in the answer and its thinking needs to be live, as in `Markdown`. An example
     * is `['https']`. Any other link shows as its text only. The default is `Markdown`'s safe schemes.
     */
    linkSchemes?: readonly string[]
    /** Follows a link in the answer inside the app, as `Markdown` does. If this returns true, the browser stays on the page. */
    onLink?: (href: string) => boolean
    /** The cost and the speed of the answer, below it. While the answer streams, the count says "so far". */
    usage?: Omit<UsageLineProps, 'live' | 'words' | 'className'>
    /** What went wrong, in a sentence, for the state `failed`. */
    problem?: ReactNode
    /** Adds Stop while the answer is waiting or in progress. */
    onStop?: () => void
    /** Adds Run again after the answer ends. */
    onRetry?: () => void
    /** Adds Remove, which removes the column. */
    onRemove?: () => void
    /** More buttons in the head, before the column's own buttons. */
    actions?: ReactNode
    className?: string
    words?: Partial<AnswerColumnWords>
}

/**
 * The answer of one model to a prompt that goes to several models, as one column beside the others. From the
 * top, the column shows:
 *
 * - the model in the code face, above a short fact
 * - the state of the answer, as a chip
 * - the model's thinking, if there is any
 * - the answer in markdown, with a caret at its end while it streams
 * - the usage line, fixed at the bottom
 *
 * The thinking is open while the model writes it. When the answer starts, it folds behind a line with its
 * word count.
 *
 * The head has Copy when there is text, and Stop while the answer is in progress. It has Run again after the
 * end, and Remove. Each of these needs its handler. A failed answer shows the reason, and a stopped answer
 * keeps its text. The column fills the height of its box, and its answer scrolls inside it.
 *
 * The answer is model output, so its images are off by default and show as their alt text and address.
 * `images` turns them on, and `linkSchemes` limits which links are live.
 */
export function AnswerColumn({
    model,
    detail,
    state,
    content,
    reasoning = '',
    images = false,
    linkSchemes,
    onLink,
    usage,
    problem,
    onStop,
    onRetry,
    onRemove,
    actions,
    className,
    words: given,
}: AnswerColumnProps) {
    const words = useWords(ANSWER_COLUMN_PART, given)
    const going = state === 'waiting' || state === 'streaming'
    return (
        <section
            data-slot="answer-column"
            className={cn('flex min-h-0 min-w-0 flex-col overflow-hidden rounded-surface border border-border-strong bg-card', className)}
        >
            <PaneHeader
                variant="panel"
                title={<span className="font-mono">{model}</span>}
                description={detail}
                actions={
                    <>
                        <StatusChip status={CHIP[state]} label={words[state]} />
                        {actions}
                        {content !== '' && <CopyButton value={content} words={{ copy: words.copy, copied: words.copied }} />}
                        {going && onStop !== undefined && (
                            <IconButton label={words.stop} onClick={onStop}>
                                <Square aria-hidden />
                            </IconButton>
                        )}
                        {!going && onRetry !== undefined && (
                            <IconButton label={words.again} onClick={onRetry}>
                                <RotateCcw aria-hidden />
                            </IconButton>
                        )}
                        {onRemove !== undefined && (
                            <IconButton label={words.remove} onClick={onRemove}>
                                <X aria-hidden />
                            </IconButton>
                        )}
                    </>
                }
            />
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-(--density-panel-pad)">
                {reasoning !== '' && (
                    <Reasoning
                        text={reasoning}
                        thinking={going && content === ''}
                        images={images}
                        linkSchemes={linkSchemes}
                        onLink={onLink}
                        words={{ thinking: words.thinking, thoughtFor: words.thoughtFor, markdown: words.markdown }}
                    />
                )}
                {state === 'waiting' && content === '' && reasoning === '' && (
                    <p className="text-sm text-muted-foreground motion-safe:animate-pulse">{words.first}</p>
                )}
                {content !== '' && (
                    <Markdown
                        content={content}
                        streaming={state === 'streaming'}
                        caret
                        inlineCode="wash"
                        images={images}
                        linkSchemes={linkSchemes}
                        onLink={onLink}
                        words={words.markdown}
                    />
                )}
                {state === 'failed' && <Problem title={words.failedTitle} detail={problem} />}
            </div>
            {usage !== undefined && (
                <div className="border-t border-border px-(--density-panel-pad) py-2.5">
                    <UsageLine {...usage} live={going} words={words.usage} />
                </div>
            )}
        </section>
    )
}
