'use client'

import { useLayoutEffect, useRef, useState, type RefObject } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import type { IssueEntry } from './IssueMark'
import { ISSUE_MARKS_PART } from './IssueMarks.shared'

export { ISSUE_MARKS_PART, ISSUE_MARKS_WORDS } from './IssueMarks.shared'

/** Where each issue's field sits down its scroll area, from 0 at the top to 1 at the bottom. */
interface Place {
    entry: IssueEntry
    at: number
}

/** Where the strip goes, relative to its anchor, and the issues on it. */
interface Layout {
    top: number
    left: number
    height: number
    places: Place[]
}

const WIDTH = 12

/** The nearest ancestor that scrolls up and down, or the page. */
function scrollerOf(element: HTMLElement): HTMLElement {
    for (let node = element.parentElement; node !== null; node = node.parentElement) {
        const { overflowY } = getComputedStyle(node)
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) return node
    }
    return document.documentElement
}

/** The scroller's visible box in the viewport, and how far down it has scrolled. */
function frameOf(scroller: HTMLElement) {
    if (scroller === document.documentElement) {
        return { top: 0, left: 0, width: scroller.clientWidth, height: window.innerHeight, scrolled: window.scrollY }
    }
    const box = scroller.getBoundingClientRect()
    return {
        top: box.top + scroller.clientTop,
        left: box.left + scroller.clientLeft,
        width: scroller.clientWidth,
        height: scroller.clientHeight,
        scrolled: scroller.scrollTop,
    }
}

function measure(anchor: HTMLElement, scroller: HTMLElement, list: readonly IssueEntry[]): Layout | null {
    const total = scroller.scrollHeight
    const frame = frameOf(scroller)
    if (total <= frame.height + 1) return null
    const origin = frame.top - frame.scrolled
    const places: Place[] = []
    for (const entry of list) {
        if (entry.target === undefined) continue
        const element = document.getElementById(entry.target)
        if (element === null) continue
        const box = element.getBoundingClientRect()
        places.push({ entry, at: Math.min(1, Math.max(0, (box.top - origin + box.height / 2) / total)) })
    }
    if (places.length === 0) return null
    const here = anchor.getBoundingClientRect()
    return { top: frame.top - here.top, left: frame.left + frame.width - WIDTH - here.left, height: frame.height, places }
}

const TONE = { critical: 'bg-critical', warning: 'bg-warning' } as const

export interface IssueMarksProps {
    list: readonly IssueEntry[]
    /** The element that scrolls the form, when it is not the nearest one that scrolls. */
    scroller?: RefObject<HTMLElement | null>
    /** The strip's accessible name. */
    label?: string
    className?: string
}

/** The words of a form's issue marks. The `label` prop overrides its word. */
export interface IssueMarksWords {
    label: string
}

/**
 * A strip along the right edge of a long form's scroll area, with a mark for each issue. Each mark
 * is at the place of its field in the full form. Thus a person sees immediately where the issues
 * are, and a press on a mark goes to the field.
 *
 * Put it anywhere inside the form. It finds the nearest area that scrolls, or the page, and stays
 * at the visible edge of that area. It draws nothing while the area does not scroll. `SchemaForm`
 * draws it itself. In a form that you build by hand, give each entry the `target` id of its field's
 * control.
 */
export function IssueMarks({ list, scroller: given, label: givenLabel, className }: IssueMarksProps) {
    const words = useWords(ISSUE_MARKS_PART)
    const label = givenLabel ?? words.label
    const anchor = useRef<HTMLDivElement>(null)
    const [layout, setLayout] = useState<Layout | null>(null)
    // The list by what it says, so a list made anew each render with the same issues is measured once.
    const said = list.map((entry) => [entry.target ?? '', entry.label, entry.issue.tone, entry.issue.text].join('\u0001')).join('\u0002')
    const latest = useRef(list)
    latest.current = list
    useLayoutEffect(() => {
        const here = anchor.current
        const list = latest.current
        if (here === null || list.length === 0) {
            setLayout(null)
            return
        }
        const scroller = given?.current ?? scrollerOf(here)
        let frame = 0
        const update = () => {
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(() => setLayout(measure(here, scroller, latest.current)))
        }
        setLayout(measure(here, scroller, list))
        const target: HTMLElement | Window = scroller === document.documentElement ? window : scroller
        target.addEventListener('scroll', update, { passive: true })
        window.addEventListener('resize', update)
        const observer = new ResizeObserver(update)
        observer.observe(scroller)
        for (const child of Array.from(scroller.children)) observer.observe(child)
        return () => {
            cancelAnimationFrame(frame)
            target.removeEventListener('scroll', update)
            window.removeEventListener('resize', update)
            observer.disconnect()
        }
    }, [given, said])
    return (
        <div ref={anchor} data-slot="issue-marks" className="relative h-0 w-full">
            {layout !== null && (
                <div
                    role="group"
                    aria-label={label}
                    className={cn('absolute z-10 w-3 border-l border-border bg-muted/60', className)}
                    style={{ top: layout.top, left: layout.left, height: layout.height }}
                >
                    {layout.places.map(({ entry, at }, index) => (
                        <button
                            key={index}
                            type="button"
                            aria-label={`${entry.label}: ${entry.issue.text}`}
                            title={`${entry.label}: ${entry.issue.text}`}
                            onClick={() => (list.find((now) => now.target === entry.target && now.label === entry.label) ?? entry).onGo()}
                            className={cn(
                                'absolute inset-x-0.5 h-2 -translate-y-1/2 rounded-sm outline-none hover:brightness-110 focus-visible:ring-focus focus-visible:ring-ring/60',
                                TONE[entry.issue.tone],
                            )}
                            style={{ top: `${String(at * 100)}%` }}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
