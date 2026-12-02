import { CheckCircle2, CircleAlert } from 'lucide-react'
import { useEffect, useState, type ReactNode, type RefObject } from 'react'

import { cn } from '../lib/cn'
import { Dot } from './Dot'
import { GroupLabel } from './GroupLabel'
import { useWords, type WordsPart } from '../lib/words'

/** One entry of a table of contents: the heading's id, its text, its level, and a mark before it such as its state. */
export interface ContentsEntry {
    id: string
    label: string
    level: number
    icon?: ReactNode
    /** A form section's state, drawn as its mark: filled in, with issues to fix, or not started. Derive it from the section's own fields, so it never says complete over an error. */
    state?: ContentsState
}

/** A section's state in a form's table of contents. */
export type ContentsState = 'complete' | 'issues' | 'open'

/** The nearest ancestor that scrolls, or null when the window does. */
function scroller(element: HTMLElement): HTMLElement | null {
    for (let node = element.parentElement; node !== null; node = node.parentElement) {
        const overflow = getComputedStyle(node).overflowY
        if (overflow === 'auto' || overflow === 'scroll') return node
    }
    return null
}

/**
 * The id of the heading a reader is in: the last of `ids` whose heading has reached the top of
 * the scrolling box (within `offset` pixels), or the first while none has. It follows the nearest
 * scrolling ancestor of `container`, and the window when nothing nearer scrolls.
 */
export function useActiveHeading(container: RefObject<HTMLElement | null>, ids: readonly string[], offset = 96): string | undefined {
    const [active, setActive] = useState<string | undefined>(ids[0])
    const key = ids.join('\n')
    useEffect(() => {
        const host = container.current
        if (host === null) return
        const box = scroller(host)
        const target: HTMLElement | Window = box ?? window
        const update = () => {
            const top = box === null ? 0 : box.getBoundingClientRect().top
            let current = ids[0]
            for (const id of ids) {
                const heading = host.querySelector<HTMLElement>(`#${CSS.escape(id)}`)
                if (heading !== null && heading.getBoundingClientRect().top - top <= offset) current = id
            }
            // At the bottom of the page the last heading may never reach the top; it is the one in view.
            if (box !== null && box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 2) current = ids[ids.length - 1]
            setActive(current)
        }
        update()
        target.addEventListener('scroll', update, { passive: true })
        window.addEventListener('resize', update)
        return () => {
            target.removeEventListener('scroll', update)
            window.removeEventListener('resize', update)
        }
        // `key` stands for `ids`, which a caller usually rebuilds on every render.
    }, [container, key, offset])
    return active
}

/** The words a table of contents says. */
export interface TableOfContentsWords {
    title: string
    /** What each section state's mark says. */
    state: Record<ContentsState, string>
}

/** A table of contents' own words in English. */
export const TABLE_OF_CONTENTS_WORDS: TableOfContentsWords = {
    title: 'On this page',
    state: { complete: 'Complete', issues: 'Needs attention', open: 'Not started' },
}

/** Where a catalog holds a table of contents' words. */
export const TABLE_OF_CONTENTS_PART: WordsPart<TableOfContentsWords> = { id: 'tableOfContents', words: TABLE_OF_CONTENTS_WORDS }

function StateMark({ state, words }: { state: ContentsState; words: TableOfContentsWords }) {
    if (state === 'complete') return <CheckCircle2 className="size-4 text-good-ink" aria-label={words.state.complete} />
    if (state === 'issues') return <CircleAlert className="size-4 text-critical-ink" aria-label={words.state.issues} />
    return (
        <span className="flex size-4 items-center justify-center" aria-label={words.state.open}>
            <Dot outline />
        </span>
    )
}

export interface TableOfContentsProps {
    entries: readonly ContentsEntry[]
    /** The id of the heading the reader is in. */
    active?: string
    onJump?: (id: string) => void
    className?: string
    words?: Partial<TableOfContentsWords>
}

/**
 * An "on this page" list beside a long page or form: its headings, the deeper ones indented, the
 * one the reader is in marked with a bar, each with an optional mark such as a part's state. A press scrolls its heading into view; `onJump` replaces that.
 * `useActiveHeading` says which entry is current as the page scrolls.
 */
export function TableOfContents({ entries, active, onJump, className, words: given }: TableOfContentsProps) {
    const own = useWords(TABLE_OF_CONTENTS_PART)
    const words = { ...own, ...given, state: { ...own.state, ...given?.state } }
    if (entries.length === 0) return null
    const top = Math.min(...entries.map((entry) => entry.level))
    return (
        <nav aria-label={words.title} className={cn('flex flex-col gap-2 text-sm', className)}>
            <GroupLabel as="h2">{words.title}</GroupLabel>
            <ol className="flex flex-col border-l border-border">
                {entries.map((entry) => {
                    const on = entry.id === active
                    return (
                        <li key={entry.id}>
                            <a
                                href={`#${entry.id}`}
                                aria-current={on ? 'location' : undefined}
                                onClick={(event) => {
                                    event.preventDefault()
                                    if (onJump !== undefined) onJump(entry.id)
                                    else document.getElementById(entry.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                                }}
                                style={{ paddingLeft: `calc(${entry.level - top} * 0.75rem + 0.75rem)` }}
                                className={cn(
                                    '-ml-px flex items-start gap-2 border-l-2 py-1 pr-2 leading-snug outline-none focus-visible:ring-focus focus-visible:ring-ring',
                                    on
                                        ? 'border-primary font-medium text-foreground'
                                        : 'border-transparent text-muted-foreground hover:border-border-strong hover:text-foreground',
                                )}
                            >
                                {(entry.icon !== undefined || entry.state !== undefined) && (
                                    // Level with the first line, the label wrapping under its own start.
                                    <span className="flex h-lh w-4 shrink-0 items-center justify-center">
                                        {entry.state !== undefined ? <StateMark state={entry.state} words={words} /> : entry.icon}
                                    </span>
                                )}
                                <span className="min-w-0 text-pretty break-words">{entry.label}</span>
                            </a>
                        </li>
                    )
                })}
            </ol>
        </nav>
    )
}
