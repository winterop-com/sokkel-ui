'use client'

import { IconButton } from './IconButton'
import {
    Check,
    ChevronLeft,
    ChevronRight,
    CircleAlert,
    CircleCheck,
    Copy,
    RotateCcw,
    Search,
    ShieldAlert,
    Square,
    ThumbsDown,
    ThumbsUp,
} from 'lucide-react'
import { Children, memo, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { ConfirmCard, type ConfirmCardProps } from './ConfirmCard'
import { Reasoning } from './reasoning'
import { Markdown, type MarkdownInlineCode, type MarkdownWords } from './Markdown'
import { useCopy } from '../hooks/use-copy'
import { Problem } from './Problem'
import { Timeline, type TimelineEvent } from './Timeline'
import { ToolCalls, type ToolCallEntry, type ToolCallsWords } from './ToolCall'
import { Avatar, AvatarFallback } from './ui/avatar'
import { Button } from './ui/button'
import { Card, CardContent, CardFooter, CardHeader } from './ui/card'
import { Marker, MarkerContent, MarkerIcon } from './ui/marker'
import { MessageFooter, MessageHeader } from './ui/message'
import { Spinner } from './ui/spinner'
import { Trace, TraceLine, TraceTitle } from './ui/trace'
import { AudioPlayer, type AudioPlayerWords } from './media/AudioPlayer'
import { SpeakButton, type SpeakAudio, type SpeakButtonWords } from './media/SpeakButton'
import { ASSISTANT_REPLY_PART, toolSummary } from './AssistantReply.shared'

export { ASSISTANT_REPLY_MESSAGES, ASSISTANT_REPLY_PART, ASSISTANT_REPLY_WORDS, toolSummary, wordCount } from './AssistantReply.shared'

/**
 * The layout of the turn. `card` puts it in one quiet card, from header to footer. `steps` puts it on
 * a rail of three stages: what was checked, what was found and what comes next.
 */
export type AssistantReplyLayout = 'card' | 'steps'

/** The state of the answer: complete, in progress, stopped by the person, or failed. */
export type AssistantReplyState = 'done' | 'streaming' | 'stopped' | 'failed'

/** Which version of an answer shows, counted from 1, when the person asked for the answer more than one time. */
export interface AssistantReplyVersions {
    at: number
    of: number
    onAtChange: (at: number) => void
}

/** What went wrong with an answer that failed. */
export interface AssistantReplyProblem {
    title?: ReactNode
    /** What happened and what it means, in a sentence. */
    detail?: ReactNode
    /** The raw error, which is folded at the start. */
    technical?: string
}

export interface AssistantReplyWords {
    /** The name of the speaker, when the app gives no `name`. */
    name: string
    copy: string
    copied: string
    tryAgain: string
    good: string
    bad: string
    previous: string
    next: string
    version: (at: number, of: number) => string
    stopped: string
    failed: string
    /**
     * The folded line above the tool calls, when the app gives no `summary`. `toolSummary` reads the
     * state from the calls: some failed (`count` of them), some still work (`count` of `total` are
     * complete), or all are complete.
     */
    summary: (state: ToolSummary, count: number, total: number) => string
    /** The three stages of the `steps` layout. */
    checked: string
    found: string
    nextStep: string
    /** The folded line above a complete `reasoning`, from its length in words. */
    thoughtFor: (words: number) => string
    /** The line while the model thinks. It shows above a `reasoning` that streams, and alone before any content arrives. */
    thinking: string
    /** The name of the player that reads the answer aloud. */
    speech: string
    /** The words of that player: play, pause and seek. */
    player: Partial<AudioPlayerWords>
    /** The words of Read aloud in the footer, when the app gives `speak`. */
    speak: Partial<SpeakButtonWords>
    /** The words in the answer's markdown: its callouts, code blocks and diagrams. */
    markdown: Partial<MarkdownWords>
    /** The words of the open tool calls: the headings above the arguments and the result of each call. */
    calls: Partial<ToolCallsWords>
}

/** The state of a reply's tool calls, for `summary`: some failed, some still work, or all are complete. */
export type ToolSummary = 'failed' | 'working' | 'done'

/** A recording of the answer, read aloud by the model. */
export interface AssistantReplySpeech {
    src: string
    /** The levels of the recording from start to end, each from 0 to 1. They draw the scrubber. */
    waveform?: readonly number[]
    /** The length in seconds, which shows before the recording loads. */
    duration?: number
}

/** Whether React would draw anything for a node: `false`, `null`, `undefined` and `''` draw nothing. */
function shown(node: ReactNode): boolean {
    return Children.toArray(node).some((child) => child !== '')
}

/** The inline-code look of each layout. */
const INLINE: Record<AssistantReplyLayout, MarkdownInlineCode> = { card: 'wash', steps: 'plain' }

/** A labeled Copy that says Copied for a moment after a press. */
function CopyAction({ value, onCopy, words }: { value?: string; onCopy?: () => void; words: AssistantReplyWords }) {
    const { copied, copy } = useCopy()
    return (
        <Button
            variant="ghost"
            onClick={() => {
                onCopy?.()
                if (value !== undefined) copy(value)
            }}
        >
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? words.copied : words.copy}
        </Button>
    )
}

export interface AssistantReplyProps {
    layout?: AssistantReplyLayout
    /** The speaker. `words.name` is the default. */
    name?: ReactNode
    /** The mark of the assistant, in a square before the name. */
    mark?: ReactNode
    /** When the answer came, as the conversation shows it: `09:42`. */
    time?: string
    /** The full date and time, on hover. */
    timeTitle?: string
    /** The tools that the assistant called, folded behind one line. */
    calls?: readonly ToolCallEntry[]
    /** The folded line above the calls. By default, the component writes it from the state of the calls. */
    summary?: ReactNode
    /** The model's thinking, as markdown. It folds between the tools and the answer. */
    reasoning?: string
    /** The answer, as markdown. */
    content?: string
    /** A recording of the answer, with a player in one line below the answer. */
    speech?: AssistantReplySpeech
    /**
     * Adds Read aloud to the footer, after Copy. This is a `SpeakButton` that gets the answer's audio
     * through this function on the first press, and plays it. Only one sound plays at a time.
     */
    speak?: (options: { signal: AbortSignal }) => Promise<SpeakAudio>
    /** Draws the LaTeX math in the answer, as `Markdown` does. On by default. Turn it off where every `$` is a dollar. */
    math?: boolean
    /**
     * Draws the images in the answer and in its thinking. Off by default: an image is its alt text and
     * address as plain text, and the browser fetches nothing. When it is on, the browser fetches every
     * image address that the model writes.
     */
    images?: boolean
    /**
     * The schemes that a link in the answer and its thinking needs to be live, as in `Markdown`. An
     * example is `['https']`. Any other link shows as its text only. The default is `Markdown`'s safe
     * schemes.
     */
    linkSchemes?: readonly string[]
    /** Follows a link in the answer inside the app, as `Markdown` does. If this returns true, the browser stays on the page. */
    onLink?: (href: string) => boolean
    /** More content below the answer, such as a chart or files that the assistant made. */
    children?: ReactNode
    state?: AssistantReplyState
    /** What went wrong, for the state `failed`. */
    problem?: AssistantReplyProblem
    /** A change in the answer that waits until a person approves or denies it. */
    held?: Omit<ConfirmCardProps, 'appearance'>
    /** Adds Try again, in the footer and on a failed answer. */
    onRetry?: () => void
    /** Called on Copy. The component itself copies `content`. */
    onCopy?: () => void
    /** The feedback of the person. Its button shows as pressed. */
    feedback?: 'good' | 'bad'
    /** Adds Good answer and Bad answer. A second press on the same button removes the feedback. */
    onFeedback?: (feedback: 'good' | 'bad' | undefined) => void
    /** Moves between the versions of an answer when there is more than one. */
    versions?: AssistantReplyVersions
    /** A quiet fact at the end of the footer: `3 tools, 4.1s`. */
    facts?: ReactNode
    /** More buttons for the footer, after the feedback. */
    actions?: ReactNode
    className?: string
    words?: Partial<AssistantReplyWords>
}

/**
 * The assistant's side of a turn in a conversation. It shows the speaker, the tools behind one folded
 * line, the answer in markdown, and a change that waits for a person's decision. The actions of the
 * reply are Copy, Try again, feedback, and the versions when there is more than one.
 *
 * - While `streaming`, a caret ends the answer and the actions wait.
 * - `stopped` keeps the text below a Stopped mark.
 * - `failed` shows what went wrong, with Try again.
 *
 * Try again also waits while a held change has no decision.
 *
 * `reasoning`, the model's thinking, folds between the tools and the answer behind a line with its
 * word count. While it streams and there is no answer yet, it is open and grows. A streaming reply
 * with no thinking, no calls and no answer yet shows a shimmering Thinking line, not an empty card.
 * `speech` puts a player for a recording of the answer below it. `speak` adds Read aloud to the
 * footer, which gets the audio only on a press.
 *
 * The answer is model output, so its images are off by default and show as their alt text and address.
 * `images` turns them on, and `linkSchemes` limits which links are live.
 *
 * The `card` layout (the default) puts the turn in one quiet card. Inline code has a light ground, and
 * the held change is a section of the card. The `steps` layout puts the turn on a rail. Checked holds
 * the tools, Found holds the answer, and Next holds the held change and the actions. Inline code there
 * has the code face alone.
 */
export const AssistantReply = memo(function AssistantReply({
    layout = 'card',
    name,
    mark,
    time,
    timeTitle,
    calls,
    summary,
    reasoning,
    content,
    speech,
    speak,
    math = true,
    images = false,
    linkSchemes,
    onLink,
    children,
    state = 'done',
    problem,
    held,
    onRetry,
    onCopy,
    feedback,
    onFeedback,
    versions,
    facts,
    actions,
    className,
    words: given,
}: AssistantReplyProps) {
    const words = useWords(ASSISTANT_REPLY_PART, given)
    const card = layout === 'card'
    const streaming = state === 'streaming'
    const failed = state === 'failed'
    const waiting = held?.state === 'pending'

    const header = (
        <MessageHeader variant="speaker">
            {mark !== undefined && (
                <Avatar shape="square">
                    <AvatarFallback>{mark}</AvatarFallback>
                </Avatar>
            )}
            <span className="min-w-0 truncate font-medium">{name ?? words.name}</span>
            {time !== undefined && (
                <time title={timeTitle} className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {time}
                </time>
            )}
        </MessageHeader>
    )

    const tools =
        calls !== undefined && calls.length > 0 ? (
            <ToolCalls calls={calls} summary={summary ?? words.summary(...toolSummary(calls))} words={words.calls} />
        ) : undefined

    const written = content !== undefined && content !== ''
    const thought = reasoning !== undefined && reasoning !== ''
    const empty = streaming && !written && !thought && tools === undefined && !shown(children)

    const answer = (
        <>
            {empty && (
                <Trace data-slot="assistant-waiting">
                    <TraceLine status="running">
                        <TraceTitle>{words.thinking}</TraceTitle>
                    </TraceLine>
                </Trace>
            )}
            {thought && (
                <Reasoning
                    text={reasoning}
                    thinking={streaming && !written}
                    math={math}
                    images={images}
                    linkSchemes={linkSchemes}
                    onLink={onLink}
                    words={{ thinking: words.thinking, thoughtFor: words.thoughtFor, markdown: words.markdown }}
                />
            )}
            {written && (
                <Markdown
                    content={content}
                    inlineCode={INLINE[layout]}
                    streaming={streaming}
                    caret={streaming}
                    math={math}
                    inlineBracketMath
                    images={images}
                    linkSchemes={linkSchemes}
                    onLink={onLink}
                    words={words.markdown}
                />
            )}
            {speech !== undefined && (
                <AudioPlayer
                    src={speech.src}
                    waveform={speech.waveform}
                    duration={speech.duration}
                    label={words.speech}
                    words={words.player}
                    variant="card"
                    className="max-w-sm"
                />
            )}
            {children}
            {state === 'stopped' && (
                <Marker>
                    <MarkerIcon>
                        <Square aria-hidden />
                    </MarkerIcon>
                    <MarkerContent>{words.stopped}</MarkerContent>
                </Marker>
            )}
            {failed && (
                <Problem
                    title={problem?.title ?? words.failed}
                    detail={problem?.detail}
                    technical={problem?.technical}
                    actions={
                        onRetry === undefined ? undefined : (
                            <Button variant="outline" size="sm" onClick={onRetry}>
                                <RotateCcw aria-hidden />
                                {words.tryAgain}
                            </Button>
                        )
                    }
                />
            )}
        </>
    )

    const confirm =
        held !== undefined && !streaming && !failed ? <ConfirmCard {...held} appearance={card ? 'section' : 'card'} details /> : undefined

    const footer =
        streaming || failed ? undefined : (
            <MessageFooter variant="actions" className={cn('w-full', !card && '-ml-2.5')}>
                {versions !== undefined && (
                    <span className="flex items-center gap-1">
                        <IconButton
                            label={words.previous}
                            size="md"
                            disabled={versions.at <= 1}
                            onClick={() => versions.onAtChange(versions.at - 1)}
                        >
                            <ChevronLeft aria-hidden />
                        </IconButton>
                        <span className="text-sm font-normal tabular-nums">{words.version(versions.at, versions.of)}</span>
                        <IconButton
                            label={words.next}
                            size="md"
                            disabled={versions.at >= versions.of}
                            onClick={() => versions.onAtChange(versions.at + 1)}
                        >
                            <ChevronRight aria-hidden />
                        </IconButton>
                    </span>
                )}
                <CopyAction value={content} onCopy={onCopy} words={words} />
                {speak !== undefined && (
                    // Keyed by the text, so a new version fetches its own audio rather than playing the last one's.
                    <SpeakButton key={content} load={speak} variant="labeled" words={words.speak} />
                )}
                {onRetry !== undefined && (
                    <Button variant="ghost" disabled={waiting} onClick={onRetry}>
                        <RotateCcw aria-hidden />
                        {words.tryAgain}
                    </Button>
                )}
                {onFeedback !== undefined && (
                    <>
                        <IconButton
                            label={words.good}

                            size="md"
                            pressed={feedback === 'good'}
                            onClick={() => onFeedback(feedback === 'good' ? undefined : 'good')}
                        >
                            <ThumbsUp aria-hidden />
                        </IconButton>
                        <IconButton
                            label={words.bad}

                            size="md"
                            pressed={feedback === 'bad'}
                            onClick={() => onFeedback(feedback === 'bad' ? undefined : 'bad')}
                        >
                            <ThumbsDown aria-hidden />
                        </IconButton>
                    </>
                )}
                {actions}
                {facts !== undefined && <span className="ml-auto font-normal text-faint tabular-nums">{facts}</span>}
            </MessageFooter>
        )

    if (card) {
        return (
            <Card className={cn('w-full min-w-0', className)}>
                <CardHeader>{header}</CardHeader>
                <CardContent className="flex min-w-0 flex-col gap-4">
                    {tools}
                    {answer}
                    {confirm}
                </CardContent>
                {footer !== undefined && <CardFooter>{footer}</CardFooter>}
            </Card>
        )
    }

    const running = calls?.some((call) => call.status === 'running' || call.status === 'pending') === true
    const toolsFailed = calls?.some((call) => call.status === 'error') === true
    const events: TimelineEvent[] = []
    if (tools !== undefined) {
        events.push({
            id: 'checked',
            title: <span className="font-medium">{words.checked}</span>,
            tone: toolsFailed ? 'failed' : running ? 'running' : 'succeeded',
            icon: toolsFailed ? <CircleAlert className="size-4" /> : running ? <Spinner /> : <CircleCheck className="size-4" />,
            content: tools,
        })
    }
    events.push({
        id: 'found',
        title: <span className="font-medium">{words.found}</span>,
        tone: failed ? 'failed' : 'neutral',
        icon: failed ? <CircleAlert className="size-4" /> : <Search className="size-4" />,
        content: (
            <div className="flex min-w-0 flex-col gap-3">
                {answer}
                {confirm === undefined && footer}
            </div>
        ),
    })
    if (confirm !== undefined) {
        events.push({
            id: 'next',
            title: <span className="font-medium">{words.nextStep}</span>,
            tone: waiting ? 'waiting' : 'neutral',
            icon: <ShieldAlert className="size-4" />,
            content: (
                <div className="flex min-w-0 flex-col gap-3">
                    {confirm}
                    {footer}
                </div>
            ),
        })
    }
    return (
        <div className={cn('flex w-full min-w-0 flex-col gap-4 text-sm', className)}>
            {header}
            <Timeline events={events} />
        </div>
    )
})
