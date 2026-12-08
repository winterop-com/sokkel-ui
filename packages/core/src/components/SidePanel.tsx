'use client'

import type { LucideIcon } from 'lucide-react'
import { useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { usePanelSize } from '../hooks/use-panel-size'
import { ResizeHandle } from './ResizeHandle'
import { ShellDesktop, ShellPanelStrip, ShellPanelToggle } from './shell-context'
import { GroupLabel } from './GroupLabel'
import { PaneTabs, paneTabId } from './PaneTabs'
import { useWords } from '../lib/words'
import { SIDE_PANEL_PART } from './SidePanel.shared'

export { SIDE_PANEL_PART, SIDE_PANEL_WORDS } from './SidePanel.shared'

/** One tab of a side panel. */
export interface SidePanelTab {
    id: string
    label: string
    /**
     * Drawn over the label in the shell's tab strip on a phone (`Shell`'s `panelStrip`), and in
     * place of it in the header when the labels do not fit beside the header's toggle.
     */
    icon?: LucideIcon
    /** Draws a close button on the tab, which closes it through the panel's `onRemove`. */
    closable?: boolean
    content: ReactNode
}

/** The words a side panel says. */
export interface SidePanelWords {
    resize: string
}

export interface SidePanelProps {
    tabs: SidePanelTab[]
    active?: string
    onActiveChange?: (id: string) => void
    /** The tab shown at the start when `active` is not given. */
    defaultActive?: string
    /** A CSS width the panel starts at and returns to, when `defaultSize` is not given. */
    width?: string
    /** The width in pixels, held from outside with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether the left edge drags to resize the panel. */
    resizable?: boolean
    minSize?: number
    maxSize?: number
    /** The width in pixels the panel starts at and a double click on the edge returns to: 352 unless `width` is given. */
    defaultSize?: number
    /**
     * How a panel with one tab heads it: `title`, a heading naming the panel, or `tab`, a tablist of
     * one, for a panel whose tabs come and go, so its header does not change shape with them.
     */
    soleTab?: 'title' | 'tab'
    /**
     * The side of the window the panel stands on: `right` (the default), its edge and its resize
     * edge at its start; `left`, at its end, with no room kept for the shell's panel toggle.
     */
    side?: 'left' | 'right'
    /** Draws the add button at the header's end, which calls it; the header is then always tabs. */
    onAdd?: () => void
    /** Closes a closable tab, from its close button, a middle click, or Delete or Backspace on it. */
    onRemove?: (id: string) => void
    /** Dropdown menu items for the whole panel, behind the more button at the header's end; the header is then always tabs. */
    menu?: ReactNode
    className?: string
    words?: Partial<SidePanelWords>
}

/**
 * The panel beside a page, at its right (`side="right"`, the default) or its left: a header bar the
 * height of the shell's top bar, with the panel's tabs (or its title when it has one tab), then the
 * content scrolling under it. The shell's toggle in a right panel's header corner shows and hides
 * it; the panel has no close of its own.
 *
 * The tabs are a pane's tab strip (`PaneTabs`) and the content their tabpanel, labelled by the
 * shown tab; the arrows, Home and End move between the tabs and Enter or Space shows one, as `Tabs`
 * does. `onAdd` draws an add button and `menu` a more button with the panel's menu at the header's
 * end, and a `closable` tab closes through `onRemove`. One tab is a heading naming the panel, or a
 * tablist of one with `soleTab="tab"` or with an add or a menu. In a `Shell` with `panelStrip`, on a
 * phone the tabs move to the strip at the foot of the screen, the header names the shown tab, and
 * the content is the tabpanel of the strip's tab.
 *
 * The header lines up with the shell's top bar, so the panel reads as a column of the shell, not
 * as a card dropped beside the page.
 *
 * When the tabs' labels do not fit the header, tabs that each have an `icon` stand as their icons,
 * each named by its label and showing it in a tooltip; tabs without icons keep their labels and
 * scroll sideways. Either way a tab never runs under the shell's toggle, for which the header keeps
 * room only in the shell's `panel`.
 *
 * Left to itself the panel holds which tab is shown, starting at `defaultActive` or the first tab;
 * `active` with `onActiveChange` holds it from outside.
 *
 * Its inner edge (the left edge of a right panel, the right edge of a left one) drags to resize it,
 * and a double click on the edge puts it back. Left to itself it holds its own width, starting at
 * `defaultSize`, or at `width` when that is given alone; `size` with `onSizeChange` holds it from
 * outside, and `resizable={false}` keeps it fixed. In the shell's sheet on a narrow window the edge
 * is not drawn.
 */
export function SidePanel({
    tabs,
    active,
    onActiveChange,
    defaultActive,
    width,
    size,
    onSizeChange,
    resizable = true,
    minSize = 280,
    maxSize = 640,
    defaultSize,
    soleTab = 'title',
    side = 'right',
    onAdd,
    onRemove,
    menu,
    className,
    words: given,
}: SidePanelProps) {
    const words = useWords(SIDE_PANEL_PART, given)
    const [own, setOwn] = useState(defaultActive)
    const shown = active ?? own
    const current = tabs.find((tab) => tab.id === shown) ?? tabs[0]
    const choose = (id: string) => {
        if (active === undefined) setOwn(id)
        onActiveChange?.(id)
    }
    const strip = useContext(ShellPanelStrip)
    const sheet = strip?.shown === true
    const base = useId()
    const panelId = strip !== undefined && sheet ? strip.panelId : `${base}-panel`
    const tabId = (id: string) => (strip !== undefined && sheet ? strip.tabId(id) : paneTabId(panelId, id))
    const titleId = `${base}-title`
    const titled = !sheet && tabs.length === 1 && soleTab === 'title' && onAdd === undefined && menu === undefined
    const left = side === 'left'
    // Room at the header's end for the shell's toggle, only where the panel is the shell's own.
    const toggled = useContext(ShellPanelToggle) && !left
    // The tabs handed up to the shell's strip, named by their ids and labels so a new array of the same tabs hands nothing new.
    const publish = strip?.publish
    const latest = useRef({ tabs, choose })
    useEffect(() => {
        latest.current = { tabs, choose }
    })
    const signature = tabs.map((tab) => `${tab.id}\u0000${tab.label}`).join('\u0001')
    const currentId = current?.id
    useEffect(() => {
        if (publish === undefined || currentId === undefined) return
        publish({
            tabs: latest.current.tabs.map(({ id, label, icon }) => ({ id, label, icon })),
            active: currentId,
            choose: (id) => latest.current.choose(id),
        })
    }, [publish, signature, currentId])
    useEffect(() => (publish === undefined ? undefined : () => publish(null)), [publish])
    const panel = useRef<HTMLElement>(null)
    const desktop = useContext(ShellDesktop)
    const held = usePanelSize({
        size,
        onSizeChange,
        rest: defaultSize ?? width ?? 352,
        fallback: 352,
        min: minSize,
        max: maxSize,
    })
    const edge = resizable && held.changeable && !sheet && (
        <ResizeHandle
            target={panel}
            size={held.size}
            onSize={held.set}
            onReset={held.reset}
            min={minSize}
            max={maxSize}
            grows={left ? 1 : -1}
            label={words.resize}
        />
    )
    return (
        <>
            {!left && edge}
            <aside
                ref={panel}
                aria-labelledby={titled ? titleId : undefined}
                className={cn(
                    'flex h-full shrink-0 flex-col border-border-strong bg-sidebar text-sidebar-foreground',
                    // Never wider than its container, so a narrow window does not scroll sideways under it; a left
                    // panel leaves room for the half of its resize edge that stands past its end.
                    left ? 'max-w-[calc(100%-var(--spacing))] border-r' : 'max-w-full border-l',
                    sheet && 'w-full border-x-0',
                    className,
                )}
                style={sheet ? undefined : { width: held.style }}
            >
                <div
                    data-window-drag={desktop === undefined ? undefined : ''}
                    className={cn(
                        'flex h-shell-top shrink-0 items-center gap-1 border-b border-border-strong pl-2',
                        sheet || !toggled ? 'pr-2' : 'pr-12',
                    )}
                >
                    {titled || sheet ? (
                        <h2 id={titleId} className="truncate px-1.5 text-sm font-medium">
                            {current?.label}
                        </h2>
                    ) : (
                        <PaneTabs
                            tabs={tabs.map(({ id, label, icon, closable }) => ({ id, label, icon, closable }))}
                            value={current?.id}
                            onValueChange={choose}
                            onAdd={onAdd}
                            onRemove={onRemove}
                            menu={menu}
                            side={side}
                            panelId={panelId}
                            className="h-full flex-1 border-b-0 ps-0 pe-0"
                        />
                    )}
                </div>
                {titled || current === undefined ? (
                    <div className="min-h-0 flex-1 overflow-y-auto">{current?.content}</div>
                ) : (
                    <div role="tabpanel" id={panelId} aria-labelledby={tabId(current.id)} className="min-h-0 flex-1 overflow-y-auto">
                        {current.content}
                    </div>
                )}
            </aside>
            {left && edge}
        </>
    )
}

export interface PanelSectionProps {
    title: string
    /** Small buttons at the end of the heading's line that act on the whole section, such as Clear. */
    actions?: ReactNode
    children: ReactNode
}

/** A titled block inside a side panel: a quiet uppercase heading, its own `actions` at the line's end, over its content. */
export function PanelSection({ title, actions, children }: PanelSectionProps) {
    const heading = <GroupLabel as="h3">{title}</GroupLabel>
    return (
        <section className="flex flex-col gap-2 border-b border-border px-4 py-3 last:border-b-0">
            {actions === undefined ? (
                heading
            ) : (
                <div className="-my-1 flex min-h-7 items-center justify-between gap-2">
                    {heading}
                    <div className="flex shrink-0 items-center gap-1">{actions}</div>
                </div>
            )}
            {children}
        </section>
    )
}
