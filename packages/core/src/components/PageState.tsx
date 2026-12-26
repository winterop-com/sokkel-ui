'use client'

import { CircleAlert, RotateCw, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { ProseText } from './ProseText'
import { Button } from './ui/button'
import { Spinner } from './ui/spinner'
import { PAGE_STATE_PART, pageStateHeading } from './PageState.shared'

export { PAGE_STATE_PART, PAGE_STATE_WORDS, pageStateHeading } from './PageState.shared'

/** The look of a failed read: the failure of the page, or a warning above data that the page can do without. */
export type PageStateTone = 'critical' | 'warning'

/** The result of a read, when the caller kept it: an HTTP status, or no answer. */
export type ReadOutcome = number | 'unreachable'

/** The headings of a failed read, for each answer of the server. */
export interface PageStateWords {
    loading: string
    /** The heading for a refused read of the page's own data. */
    refused: string
    missing: string
    unreachable: string
    /** The heading for a refused read in the `warning` tone, for data that the page can do without. */
    partRefused: string
    /** The button that reads again after a failure. */
    retry: string
}

/**
 * The frame the three states share: a box that keeps its height inside a flex column, or, unframed,
 * the same row with no edge or ground of its own in any tone and a panel's padding, for a state
 * inside a panel; or a `line`, with no padding either.
 */
function Frame({ children, framed, line, className }: { children: ReactNode; framed: boolean; line: boolean; className?: string }) {
    return (
        <div
            data-slot="page-state"
            className={cn(
                'flex shrink-0 items-start gap-3 text-sm',
                line ? 'p-0' : framed ? 'rounded-surface border border-border-strong bg-card px-4 py-6' : 'px-(--density-panel-pad) py-3',
                className,
            )}
        >
            {children}
        </div>
    )
}

export interface PageStateProps {
    loading: boolean
    /** The server's message for the refusal, or a sentence from the caller in its place. */
    error?: ReactNode
    /** Each failure that a refusal names, in a list under the diagnostic, such as the errors of a problem document. */
    problems?: readonly ReactNode[]
    status?: ReadOutcome | null
    empty?: boolean
    /** The line of text for an empty read. */
    emptyMessage?: ReactNode
    /** The content of an empty state when one sentence is not sufficient, such as a button to make the first item. */
    emptyRender?: ReactNode
    /** Reads again after a failure. A button under the diagnostic calls it. */
    onRetry?: () => void
    /**
     * The look of a failure. `critical` is for the page's own read. `warning`, in the warning tone,
     * is for a read of secondary data that the page can do without.
     */
    tone?: PageStateTone
    /**
     * The element of a failure's heading. Use `h1` when the state replaces a full page, such as a
     * detail page whose record failed to load. The page then still has its heading. Use `h2` for a
     * part under the page's own heading. In all other cases, it is a plain line (`p`).
     */
    headingLevel?: PageStateHeadingLevel
    /**
     * Draws the state in its own box (the default). `false` removes the box, with no background or
     * edge in any tone. Use it for a state that is already in a panel, such as a table's `empty` or
     * a section's body.
     */
    frame?: boolean
    /**
     * Removes the box and also the padding. The state is then one quiet line in place of a
     * section's rows, under a heading that is already there. An example is an empty list of links
     * in a side panel.
     */
    line?: boolean
    words?: Partial<PageStateWords>
    children: ReactNode
}

/** The element of a failed read's heading. */
export type PageStateHeadingLevel = 'h1' | 'h2' | 'p'

/**
 * The states of a read, each with its own look on the screen: loading, failed, empty, and the
 * content. The heading of a failure depends on the server's answer, and the server's own diagnostic
 * is under it. In a diagnostic that is a string, the parts in backticks show in the code face.
 * `onRetry` adds a button under the diagnostic that reads again, as for a failure of a dashboard
 * panel. `problems` lists each failure that a refusal names, under the diagnostic.
 *
 * With `tone` `warning`, a failed read of secondary data is a warning and not the page's failure.
 * An example is a side list beside the page's own content. A screen reader reads it politely and
 * not as an alert. The heading for a refusal then tells that a part of the page could not be read
 * (`partRefused`).
 *
 * `headingLevel="h1"` makes a failure's heading that of the page, when the state replaces the full
 * page. Thus `Shell`'s `routeKey` has a heading to move the focus to. `frame={false}` removes the
 * box, for a state inside a panel, such as a table's `empty`.
 *
 * Use it only for a read. For a state of the full screen that continues, use a `Banner`. For one
 * failure beside its subject, such as a refused save, use a `Problem`.
 */
export function PageState({
    loading,
    error,
    problems,
    status,
    empty = false,
    emptyMessage,
    emptyRender,
    onRetry,
    tone = 'critical',
    headingLevel: Heading = 'p',
    frame: boxed = true,
    line = false,
    words: given,
    children,
}: PageStateProps) {
    const words = useWords(PAGE_STATE_PART, given)
    const frame = boxed && !line
    if (loading) {
        return (
            <Frame framed={frame} line={line} className="items-center text-muted-foreground">
                <Spinner aria-hidden role={undefined} aria-label={undefined} />
                <span role="status">{words.loading}</span>
            </Frame>
        )
    }
    if (error !== undefined && error !== null && error !== false) {
        const warning = tone === 'warning'
        return (
            <Frame framed={frame} line={line} className={cn(warning && frame && 'border-warning/35 bg-warning/8')}>
                {warning ? (
                    <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-ink" aria-hidden />
                ) : (
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                )}
                <div className="flex min-w-0 flex-col gap-3">
                    <div role={warning ? 'status' : 'alert'} className="flex min-w-0 flex-col gap-1">
                        <Heading className="font-medium text-foreground">{pageStateHeading(status, words, tone)}</Heading>
                        <div className="text-xs break-words text-muted-foreground">
                            {typeof error === 'string' ? <ProseText text={error} /> : error}
                        </div>
                        {problems !== undefined && problems.length > 0 && (
                            <ul data-slot="page-state-problems" className="list-disc pl-4 text-xs break-words text-muted-foreground">
                                {problems.map((problem, index) => (
                                    <li key={index}>{typeof problem === 'string' ? <ProseText text={problem} /> : problem}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                    {onRetry !== undefined && (
                        <Button size="sm" variant="outline" className="self-start" onClick={onRetry}>
                            <RotateCw aria-hidden />
                            {words.retry}
                        </Button>
                    )}
                </div>
            </Frame>
        )
    }
    if (empty) {
        if (emptyRender !== undefined) return <>{emptyRender}</>
        return (
            <Frame framed={frame} line={line} className="text-muted-foreground">
                {emptyMessage}
            </Frame>
        )
    }
    return <>{children}</>
}
