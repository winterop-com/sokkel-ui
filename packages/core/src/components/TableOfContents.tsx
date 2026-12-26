'use client'

import { CheckCircle2, CircleAlert } from 'lucide-react'
import { useEffect, useState, type ReactNode, type RefObject } from 'react'

import { cn } from '../lib/cn'
import { Dot } from './Dot'
import { GroupLabel } from './GroupLabel'
import { useWords } from '../lib/words'
import { TABLE_OF_CONTENTS_PART } from './TableOfContents.shared'

export { TABLE_OF_CONTENTS_PART, TABLE_OF_CONTENTS_WORDS } from './TableOfContents.shared'

/** One entry of a table of contents: the id of the heading, its text, its level, and a mark before it, such as its state. */
export interface ContentsEntry {
    id: string
    label: string
    level: number
    icon?: ReactNode
    /**
     * The state of a form section, which shows as its mark: filled in, with issues to fix, or not
     * started. Calculate it from the section's own fields, so that it never shows complete for a
     * section with an error.
     */
    state?: ContentsState
}

/** The state of a section in the table of contents of a form. */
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
 * The id of the heading of the text that the reader reads now. It is the last of `ids` whose
 * heading is at the top of the scrolling box, within `offset` pixels. If there is none, it is the
 * first. It follows the nearest scrolling ancestor of `container`, or the window if there is no
 * such ancestor.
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

/** The words of a table of contents. */
export interface TableOfContentsWords {
    title: string
    /** The text of the mark for each section state. */
    state: Record<ContentsState, string>
}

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
    /** The id of the heading of the text that the reader reads now. */
    active?: string
    onJump?: (id: string) => void
    className?: string
    words?: Partial<TableOfContentsWords>
}

/**
 * An "on this page" list beside a long page or form. It shows the headings of the page, with the
 * lower levels indented, and a bar marks the current one. Each heading can have a mark, such as the
 * state of a part. A press scrolls to the heading, and `onJump` replaces this action.
 * `useActiveHeading` gives the current entry while the page scrolls.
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
