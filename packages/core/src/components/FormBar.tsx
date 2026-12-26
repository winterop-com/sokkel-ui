'use client'

import { useRef, type ReactNode, type RefObject } from 'react'

import { useBeforePaint } from '../hooks/use-scheme'
import { cn } from '../lib/cn'

export interface FormBarProps {
    /** A control before the note, away from the buttons at the end, such as Reset to defaults or Cancel. */
    start?: ReactNode
    /** The state of the form, at the start of the bar. */
    note?: ReactNode
    /** The actions, such as `IssueCount` and the buttons. */
    children: ReactNode
    placement?: 'foot' | 'end'
    /** The bar's side padding at the foot. `page` is the padding of a page, and `panel` is that of a panel, for a sheet or a side panel. */
    inset?: 'page' | 'panel'
    className?: string
}

/**
 * A form's actions. A note is at the start, such as when the draft was last saved. The actions are
 * at the end, with the main action last. `start` puts a control before the note, away from the
 * actions. When the row is too narrow for both, the actions move under the note. When it is too
 * narrow for the actions alone, they wrap onto a second line.
 *
 * At the `foot`, the default, the bar is the last child of the page's scrolling content and stays
 * at its bottom edge. Thus the actions stay in reach in a long form. If the page is shorter than
 * the window, the bar is still at the window's foot, with empty space between the content and the
 * bar. In a panel that scrolls, it is at the foot of that panel. `inset` sets the side padding to
 * that of a page or a panel.
 *
 * At the `end`, it is a plain row that closes a short form, with the actions at its right.
 */
export function FormBar({ start, note, children, placement = 'foot', inset = 'page', className }: FormBarProps) {
    const bar = useRef<HTMLDivElement>(null)
    useScrollerFoot(bar, placement === 'foot')
    const row = (
        <div
            className={cn(
                'flex flex-wrap items-center gap-2',
                placement === 'foot' && [
                    'min-h-[calc(var(--spacing-shell-foot)-1px)] py-1',
                    inset === 'page' ? 'px-(--density-page-inset)' : 'px-(--density-panel-pad)',
                ],
                placement === 'end' && className,
            )}
        >
            {start}
            {note !== undefined && (
                <span role="status" className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                    {note}
                </span>
            )}
            <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">{children}</div>
        </div>
    )
    if (placement === 'end') return row
    return (
        // As tall as the shell's foot strip, so its top line meets the rail's foot beside it.
        <div ref={bar} data-slot="form-bar" className={cn('sticky bottom-0 z-20 border-t border-border-strong bg-sidebar', className)}>
            {row}
        </div>
    )
}

/** The nearest ancestor that scrolls up and down, whether or not it has to now, or the page's. */
function scrollerOf(element: HTMLElement): HTMLElement {
    for (let node = element.parentElement; node !== null && node !== document.body; node = node.parentElement) {
        const { overflowY } = getComputedStyle(node)
        if (overflowY === 'auto' || overflowY === 'scroll') return node
    }
    return document.documentElement
}

/** The room drawn under an element inside its scroller: each ancestor's bottom padding, border and margin, and the scroller's padding. */
function trailing(element: HTMLElement, scroller: HTMLElement): number {
    let room = Number.parseFloat(getComputedStyle(element).marginBottom) || 0
    for (let node = element.parentElement; node !== null; node = node.parentElement) {
        const style = getComputedStyle(node)
        room += Number.parseFloat(style.paddingBottom) || 0
        if (node === scroller) break
        room += (Number.parseFloat(style.borderBottomWidth) || 0) + (Number.parseFloat(style.marginBottom) || 0)
    }
    return room
}

/**
 * Lowers a bar at the foot of content shorter than its scroller by the room left under it, with a
 * top margin, so it stands at the scroller's foot; a page that fills its scroller, or one taller,
 * leaves it where it is. It follows the content and the scroller as they change size.
 */
function useScrollerFoot(bar: RefObject<HTMLDivElement | null>, on: boolean) {
    useBeforePaint(() => {
        const element = bar.current
        if (!on || element === null || typeof ResizeObserver === 'undefined') return
        const scroller = scrollerOf(element)
        const page = scroller === document.documentElement
        const fit = () => {
            const top = page ? 0 : scroller.getBoundingClientRect().top + scroller.clientTop
            const height = page ? window.innerHeight : scroller.clientHeight
            // Measured unlowered: a bar below the visible foot is held at it by `sticky`, which leaves no room.
            element.style.marginTop = ''
            const foot = element.getBoundingClientRect().bottom - top
            const push = Math.floor(height - foot - trailing(element, scroller))
            if (push > 0) element.style.marginTop = `${String(push)}px`
        }
        const watch = new ResizeObserver(fit)
        watch.observe(scroller)
        for (let node = element.parentElement; node !== null && node !== scroller; node = node.parentElement) watch.observe(node)
        const siblings = () => {
            for (const sibling of element.parentElement?.children ?? []) if (sibling !== element) watch.observe(sibling)
        }
        siblings()
        // Content put beside the bar later is watched as it comes.
        const added = new MutationObserver(() => {
            siblings()
            fit()
        })
        if (element.parentElement !== null) added.observe(element.parentElement, { childList: true })
        if (page) addEventListener('resize', fit)
        fit()
        return () => {
            watch.disconnect()
            added.disconnect()
            if (page) removeEventListener('resize', fit)
            element.style.marginTop = ''
        }
    }, [on])
}
