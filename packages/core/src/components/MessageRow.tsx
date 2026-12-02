import { Paperclip, Star } from 'lucide-react'

import { useWords, type WordMessages, type WordsPart } from '../lib/words'
import { cn } from '../lib/cn'
import type { DragData } from './DragDrop'
import { DRAG_GROUP, DragSource, DragSourceGrip, GRIP_ON_HOVER } from './DragSource'
import { Checkbox } from './ui/checkbox'
import { Highlight } from './Highlight'
import { literalRanges } from '../lib/search'
import { writeCount } from '../lib/numbers'

/** How much room a row takes: `comfortable` gives the text a line of its own; `compact` sets everything on one line. */
export type MessageRowDensity = 'comfortable' | 'compact'

/** A label a message carries: its name, and the color of its dot as any CSS color. */
export interface MessageLabel {
    id: string
    label: string
    color?: string
}

export interface MessageRowWords {
    select: (from: string) => string
    star: string
    unstar: string
    unread: string
    attachment: string
    thread: (count: number) => string
    /** The grip's name, with `drag`: what the keyboard picks the message up by. */
    drag: (subject: string) => string
}

export const MESSAGE_ROW_WORDS: MessageRowWords = {
    select: (from) => `Select the message from ${from}`,
    star: 'Star',
    unstar: 'Remove the star',
    unread: 'Unread',
    attachment: 'Has attachments',
    thread: (count) => `${writeCount(count)} messages`,
    drag: (subject) => `Drag ${subject}`,
}

/** Where a catalog holds a message row's words, and the arguments its phrases name. */
export const MESSAGE_ROW_PART: WordsPart<MessageRowWords> = {
    id: 'messageRow',
    words: MESSAGE_ROW_WORDS,
    args: { select: 'from', thread: 'count', drag: 'subject' },
}

/** A message row's phrases as ICU messages in English, for the catalog. */
export const MESSAGE_ROW_MESSAGES: WordMessages<MessageRowWords> = {
    select: 'Select the message from {from}',
    thread: '{count} messages',
    drag: 'Drag {subject}',
}

export interface MessageRowProps {
    from: string
    subject: string
    /** The start of the text, kept to one line. */
    snippet?: string
    /** When it came, already formatted: `09:42`, `Yesterday`, `Nov 3`. */
    time: string
    unread?: boolean
    starred?: boolean
    attachment?: boolean
    /** How many messages the thread holds; shown from two. */
    count?: number
    labels?: readonly MessageLabel[]
    /** This message is the one shown in the reading pane. */
    open?: boolean
    checked?: boolean
    onCheckedChange?: (checked: boolean) => void
    onStarredChange?: (starred: boolean) => void
    onOpen?: () => void
    /** A search term to mark wherever it occurs. */
    highlight?: string
    /**
     * What the message carries when it is dragged to a target elsewhere on the page, such as a
     * folder in the rail inside a `RailDrops`; it does not drag without it. A small card with its
     * label follows the pointer unless the data says otherwise.
     */
    drag?: DragData
    /** `comfortable` by default: sender, subject and text each on a line. */
    density?: MessageRowDensity
    className?: string
    words?: Partial<MessageRowWords>
}

/**
 * One message, or one conversation, in a list of them: who it is from, the subject, a line of the
 * text, and when it came, with marks for unread, starred, attachments and the number of messages
 * in its thread.
 *
 * Unread, the sender and subject are in the strong weight behind an accent dot. The open one wears
 * the accent bar at its left edge; a checked one sits on the accent's wash. The checkbox and the
 * star are drawn only with their handlers, so a list that cannot select or star has no dead
 * controls. `highlight` marks every place a search term occurs in the sender, subject and text,
 * and starts the text shortly before its first match.
 *
 * `density="compact"` sets the row on one line for a long list: the sender at a fixed width, then
 * the subject with the text after it in the muted ink, cut short where the room ends, the labels
 * (left out of a narrow row) and the time; the checkbox and the star stand side by side.
 *
 * With `drag` the row drags as a whole to a target elsewhere on the page, and from the keyboard by
 * the grip at its end, shown on hover or focus; it fades while it is dragged.
 */
export function MessageRow({
    from,
    subject,
    snippet,
    time,
    unread = false,
    starred = false,
    attachment = false,
    count,
    labels = [],
    open = false,
    checked = false,
    onCheckedChange,
    onStarredChange,
    onOpen,
    highlight,
    drag,
    density = 'comfortable',
    className,
    words: given,
}: MessageRowProps) {
    const compact = density === 'compact'
    const words = useWords(MESSAGE_ROW_PART, given)
    const gutter = onCheckedChange !== undefined || onStarredChange !== undefined
    return (
        <DragSource drag={drag === undefined ? undefined : { compact: true, ...drag }}>
            {(source) => (
                <div
                    ref={source.ref}
                    {...source.press}
                    data-slot="message-row"
                    data-unread={unread || undefined}
                    data-open={open || undefined}
                    data-dragging={source.dragging || undefined}
                    data-density={density}
                    className={cn(
                        'relative flex gap-3 border-b border-border px-3 text-sm transition-colors',
                        compact ? '@container/row items-center py-1.5' : 'py-2.5',
                        DRAG_GROUP,
                        open ? 'bg-sidebar-accent' : checked ? 'bg-accent' : 'hover:bg-hover',
                        source.dragging && 'opacity-40',
                        className,
                    )}
                >
                    <RowBody
                        from={from}
                        subject={subject}
                        snippet={snippet}
                        time={time}
                        unread={unread}
                        starred={starred}
                        attachment={attachment}
                        count={count}
                        labels={labels}
                        open={open}
                        checked={checked}
                        onCheckedChange={onCheckedChange}
                        onStarredChange={onStarredChange}
                        onOpen={onOpen}
                        highlight={highlight}
                        words={words}
                        gutter={gutter}
                        compact={compact}
                    />
                    {source.enabled && (
                        <div className="flex shrink-0 items-center">
                            <DragSourceGrip
                                source={source}
                                size="icon-xs"
                                label={words.drag(subject)}
                                className={cn('-mr-1.5', GRIP_ON_HOVER)}
                            />
                        </div>
                    )}
                </div>
            )}
        </DragSource>
    )
}

/** A row's contents: the marks in its gutter, and the button that opens it. */
function RowBody({
    from,
    subject,
    snippet,
    time,
    unread,
    starred,
    attachment,
    count,
    labels,
    open,
    checked,
    onCheckedChange,
    onStarredChange,
    onOpen,
    highlight,
    words,
    gutter,
    compact,
}: Required<Pick<MessageRowProps, 'from' | 'subject' | 'time' | 'unread' | 'starred' | 'attachment' | 'labels' | 'open' | 'checked'>> &
    Pick<MessageRowProps, 'snippet' | 'count' | 'onCheckedChange' | 'onStarredChange' | 'onOpen' | 'highlight'> & {
        words: MessageRowWords
        gutter: boolean
        compact: boolean
    }) {
    const strong = unread ? 'font-semibold text-foreground' : 'text-foreground'
    const marks = (
        <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-2 text-xs text-muted-foreground tabular-nums">
            {attachment && <Paperclip className="size-3.5" aria-label={words.attachment} />}
            {!gutter && starred && <Star className="size-3.5 fill-current text-warning" aria-label={words.unstar} />}
            <span className={cn(unread && 'font-medium text-foreground')}>{time}</span>
        </span>
    )
    const chips = labels.map((label) => (
        <span
            key={label.id}
            className="inline-flex h-5 shrink-0 items-center gap-1 rounded-chip border border-border px-1.5 text-xs text-muted-foreground"
        >
            <span className="size-1.5 rounded-full bg-faint" style={label.color ? { background: label.color } : undefined} />
            {label.label}
        </span>
    ))
    const dot = unread && (
        <span className="size-2 shrink-0 rounded-full bg-primary">
            <span className="sr-only">{words.unread}</span>
        </span>
    )
    const thread = count !== undefined && count > 1 && (
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums" title={words.thread(count)}>
            {count}
        </span>
    )
    return (
        <>
            {open && <span className="absolute inset-y-0 left-0 w-0.5 bg-primary" aria-hidden />}
            {gutter && (
                <div data-no-drag className={cn('flex shrink-0 items-center', compact ? 'gap-2' : 'flex-col gap-2.5 pt-0.5')}>
                    {onCheckedChange !== undefined && (
                        <Checkbox checked={checked} onCheckedChange={(next) => onCheckedChange(next)} aria-label={words.select(from)} />
                    )}
                    {onStarredChange !== undefined && (
                        <button
                            type="button"
                            aria-pressed={starred}
                            aria-label={starred ? words.unstar : words.star}
                            title={starred ? words.unstar : words.star}
                            className={cn(
                                'flex size-4 items-center justify-center rounded-sm outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                                starred ? 'text-warning' : 'text-faint hover:text-foreground',
                            )}
                            onClick={() => onStarredChange(!starred)}
                        >
                            <Star className={cn('size-4', starred && 'fill-current')} aria-hidden />
                        </button>
                    )}
                </div>
            )}
            <button
                type="button"
                aria-current={open || undefined}
                className={cn(
                    'flex min-w-0 flex-1 text-left outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                    compact ? 'items-center gap-2' : 'flex-col gap-0.5',
                )}
                onClick={onOpen}
            >
                {compact ? (
                    <>
                        <span className="flex w-28 min-w-0 shrink-0 items-center gap-2 @lg/row:w-40">
                            {dot}
                            <span className={cn('min-w-0 truncate', strong)}>
                                <Marked text={from} term={highlight} />
                            </span>
                            {thread}
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                            <span className={strong}>
                                <Marked text={subject} term={highlight} />
                            </span>
                            {snippet !== undefined && (
                                <span className="text-muted-foreground">
                                    {' – '}
                                    <Marked text={excerpt(snippet, highlight)} term={highlight} />
                                </span>
                            )}
                        </span>
                        <span className="flex shrink-0 items-center gap-2 @max-lg/row:hidden">{chips}</span>
                        {marks}
                    </>
                ) : (
                    <>
                        <span className="flex min-w-0 items-center gap-2">
                            {dot}
                            <span className={cn('min-w-0 truncate', strong)}>
                                <Marked text={from} term={highlight} />
                            </span>
                            {thread}
                            {marks}
                        </span>
                        <span className="flex min-w-0 items-center gap-2">
                            <span className={cn('min-w-0 truncate', strong)}>
                                <Marked text={subject} term={highlight} />
                            </span>
                            {chips}
                        </span>
                        {snippet !== undefined && (
                            <span className="truncate text-muted-foreground">
                                <Marked text={excerpt(snippet, highlight)} term={highlight} />
                            </span>
                        )}
                    </>
                )}
            </button>
        </>
    )
}

/** The text from a few words before the first match on, so a match deep in a long text stays in view. */
export function excerpt(text: string, term?: string, lead = 24): string {
    const at = term === undefined || term.trim() === '' ? -1 : text.toLowerCase().indexOf(term.trim().toLowerCase())
    if (at <= lead) return text
    const space = text.lastIndexOf(' ', at - lead)
    return `…${text.slice(space === -1 ? at - lead : space + 1)}`
}

/** The text with every case-blind occurrence of the term marked. */
function Marked({ text, term = '' }: { text: string; term?: string }) {
    return <Highlight text={text} ranges={literalRanges(text, term)} />
}
