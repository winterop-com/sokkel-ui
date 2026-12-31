'use client'

import { X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

import { useFocusAfterClose } from '../hooks/use-focus-after-close'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { DOCUMENT_TABS_PART } from './DocumentTabs.shared'

export { DOCUMENT_TABS_MESSAGES, DOCUMENT_TABS_PART, DOCUMENT_TABS_WORDS } from './DocumentTabs.shared'

/** One open document: a note, a file, a query. */
export interface DocumentTab {
    id: string
    label: string
    icon?: LucideIcon
    /** The document has changes that are not saved. A dot replaces the close button until the pointer is on the tab. */
    dirty?: boolean
    /** A longer name that shows on hover, such as the document's folder and name. */
    title?: string
}

/** The words of the tabs. */
export interface DocumentTabsWords {
    /** The name of the strip, for a screen reader. */
    label: string
    /** A tab's close button. */
    close: (label: string) => string
    /** The dot of a tab with changes that are not saved. */
    unsaved: string
}

export interface DocumentTabsProps {
    tabs: readonly DocumentTab[]
    /** The tab shown, or null for none. */
    active: string | null
    onActiveChange: (id: string) => void
    /** Closes a tab, from its close button, a middle click, or Delete or Backspace on the tab. Without it, tabs have no close button. */
    onRemove?: (id: string) => void
    /** Controls at the strip's end that do not scroll with the tabs, such as a new document or a menu of recent documents. */
    end?: ReactNode
    className?: string
    words?: Partial<DocumentTabsWords>
}

/**
 * The open documents in a work area, with one tab for each, as in an editor. A tab has the icon,
 * the name, cut short to fit, and a close button. If the tab has unsaved changes, a dot replaces
 * the close button until the pointer is on the tab. The shown tab has the background of the content
 * and joins it, under a line in the primary ink.
 *
 * A middle click closes a tab, and so does Delete or Backspace on it. The arrow keys, Home and End move along the strip and show the tab
 * that they reach. If the tabs do not fit, the strip scrolls sideways and keeps the shown tab in
 * view. `end` stays at the strip's end.
 */
export function DocumentTabs({ tabs, active, onActiveChange, onRemove, end, className, words: given }: DocumentTabsProps) {
    const words = useWords(DOCUMENT_TABS_PART, given)
    const strip = useRef<HTMLDivElement>(null)
    const closing = useFocusAfterClose(
        strip,
        tabs.map((tab) => tab.id),
    )

    // The shown tab is scrolled into view as it changes, opened from elsewhere or reached by the keys.
    useEffect(() => {
        if (active === null) return
        strip.current
            ?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(active)}"]`)
            ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }, [active, tabs.length])

    const move = (event: KeyboardEvent, index: number) => {
        if ((event.key === 'Delete' || event.key === 'Backspace') && onRemove !== undefined) {
            event.preventDefault()
            closing(tabs[index].id)
            onRemove(tabs[index].id)
            return
        }
        const to =
            event.key === 'ArrowRight'
                ? Math.min(tabs.length - 1, index + 1)
                : event.key === 'ArrowLeft'
                  ? Math.max(0, index - 1)
                  : event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? tabs.length - 1
                      : null
        if (to === null) return
        event.preventDefault()
        const tab = tabs[to]
        if (tab === undefined) return
        onActiveChange(tab.id)
        strip.current?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(tab.id)}"] [role="tab"]`)?.focus()
    }

    return (
        // The rule under the strip is an inset line the shown tab's ground covers, so the tab joins the content.
        <div
            data-slot="document-tabs"
            className={cn('flex h-9 min-w-0 shrink-0 items-stretch bg-sidebar shadow-[inset_0_-1px_0_var(--border-strong)]', className)}
        >
            <div
                ref={strip}
                role="tablist"
                aria-label={words.label}
                className="no-scrollbar flex min-w-0 flex-1 items-stretch overflow-x-auto"
            >
                {tabs.map((tab, index) => {
                    const shown = tab.id === active
                    const Icon = tab.icon
                    return (
                        <div
                            key={tab.id}
                            data-tab={tab.id}
                            data-active={shown || undefined}
                            title={tab.title ?? tab.label}
                            className={cn(
                                'group/row relative flex max-w-56 min-w-0 shrink-0 items-center border-r border-border text-sm',
                                shown
                                    ? 'bg-background text-foreground shadow-[inset_0_2px_0_var(--primary)]'
                                    : 'text-muted-foreground hover:bg-hover hover:text-foreground',
                            )}
                            onAuxClick={(event) => {
                                if (event.button !== 1 || onRemove === undefined) return
                                event.preventDefault()
                                onRemove(tab.id)
                            }}
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={shown}
                                aria-keyshortcuts={onRemove === undefined ? undefined : 'Delete'}
                                tabIndex={shown || (active === null && index === 0) ? 0 : -1}
                                className={cn(
                                    'flex h-full min-w-0 flex-1 items-center gap-1.5 ps-3 outline-none focus-visible:ring-focus focus-visible:ring-ring focus-visible:ring-inset',
                                    onRemove === undefined ? 'pe-3' : 'pe-1',
                                )}
                                onClick={() => onActiveChange(tab.id)}
                                onKeyDown={(event) => move(event, index)}
                            >
                                {Icon !== undefined && <Icon className="size-4 shrink-0" aria-hidden />}
                                <span className={cn('truncate', shown && 'font-medium')}>{tab.label}</span>
                            </button>
                            {onRemove !== undefined && (
                                <span className="relative me-1.5 flex size-5 shrink-0 items-center justify-center">
                                    {tab.dirty === true && (
                                        <span
                                            role="img"
                                            aria-label={words.unsaved}
                                            className="size-2 rounded-full bg-foreground group-hover/row:opacity-0"
                                        />
                                    )}
                                    <button
                                        type="button"
                                        tabIndex={-1}
                                        aria-label={words.close(tab.label)}
                                        title={words.close(tab.label)}
                                        className={cn(
                                            'absolute inset-0 flex items-center justify-center rounded-sm text-muted-foreground hover:bg-hover hover:text-foreground',
                                            tab.dirty === true || !shown
                                                ? 'opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100'
                                                : undefined,
                                        )}
                                        onClick={() => onRemove(tab.id)}
                                    >
                                        <X className="size-3.5" aria-hidden />
                                    </button>
                                </span>
                            )}
                        </div>
                    )
                })}
            </div>
            {/* Below md the end keeps room for its controls' finger hit areas, so none reaches past the window. */}
            {end !== undefined && <div className="flex shrink-0 items-center gap-1 px-1.5 max-md:pe-2.5">{end}</div>}
        </div>
    )
}
