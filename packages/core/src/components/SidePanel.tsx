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
     * The icon of the tab. It shows above the label in the shell's tab strip on a phone
     * (`panelStrip` of `Shell`). In the header, it replaces the label when the labels do not fit
     * beside the header's toggle.
     */
    icon?: LucideIcon
    /** Adds a close button to the tab, which closes it through `onRemove` of the panel. */
    closable?: boolean
    content: ReactNode
}

/** The words of a side panel. */
export interface SidePanelWords {
    resize: string
}

export interface SidePanelProps {
    tabs: SidePanelTab[]
    active?: string
    onActiveChange?: (id: string) => void
    /** The tab that shows at the start, when there is no `active`. */
    defaultActive?: string
    /** The width of the panel as a CSS width, at the start and after a reset, when there is no `defaultSize`. */
    width?: string
    /** The width in pixels, when the app controls it with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether a person can drag the left edge to resize the panel. */
    resizable?: boolean
    minSize?: number
    maxSize?: number
    /** The width in pixels at the start. A double click on the edge returns to it. The default is 352, unless there is a `width`. */
    defaultSize?: number
    /**
     * The head of a panel with one tab. `title` is a heading that names the panel. `tab` is a
     * tablist with one tab, for a panel whose tabs change, so that its header keeps its form.
     */
    soleTab?: 'title' | 'tab'
    /**
     * The side of the window for the panel. `right`, the default, has the edge and the resize edge
     * at the start of the panel. `left` has them at its end, and keeps no space for the panel toggle
     * of the shell.
     */
    side?: 'left' | 'right'
    /** Adds a button at the end of the header that calls this. The header then always shows tabs. */
    onAdd?: () => void
    /** Closes a closable tab, from its close button, a middle click, or Delete or Backspace on it. */
    onRemove?: (id: string) => void
    /** Dropdown menu items for the full panel, behind the more button at the end of the header. The header then always shows tabs. */
    menu?: ReactNode
    className?: string
    words?: Partial<SidePanelWords>
}

/**
 * The panel beside a page, at its right (`side="right"`, the default) or its left. It has a header
 * bar as tall as the top bar of the shell. The header has the tabs of the panel, or its title when
 * it has one tab, and the content scrolls under it. The toggle of the shell in the header corner of
 * a right panel shows and hides it. The panel has no close button of its own.
 *
 * The tabs are the tab strip of a pane (`PaneTabs`), and the content is their tabpanel, with the
 * shown tab as its label. The arrow keys, Home and End move between the tabs, and Enter or Space
 * shows one, as in `Tabs`. At the end of the header, `onAdd` adds an add button and `menu` adds a
 * more button with the panel's menu. A `closable` tab closes through `onRemove`. One tab is a
 * heading that names the panel, or a tablist with one tab with `soleTab="tab"`, an add button or a
 * menu.
 *
 * In a `Shell` with `panelStrip`, on a phone the tabs move to the strip at the foot of the screen.
 * The header then names the shown tab, and the content is the tabpanel of the tab in the strip.
 *
 * The header aligns with the top bar of the shell. Thus the panel looks like a column of the shell
 * and not like a card beside the page.
 *
 * If the labels of the tabs do not fit the header, tabs that all have an `icon` show only their
 * icons. Each one has its label as its name and in a tooltip. Tabs without icons keep their labels
 * and scroll sideways. A tab never goes under the toggle of the shell. The header keeps space for
 * that toggle only in `panel` of the shell.
 *
 * By default, the panel keeps the shown tab itself, and starts at `defaultActive` or the first tab.
 * The app can control it with `active` and `onActiveChange`.
 *
 * The inner edge is the left edge of a right panel, and the right edge of a left one. A drag on it
 * resizes the panel, and a double click on it resets the width. By default, the panel keeps its own
 * width, and starts at `defaultSize`, or at `width` when only that is given. The app can control it
 * with `size` and `onSizeChange`, and `resizable={false}` makes it fixed. The edge does not show in
 * the sheet of the shell on a narrow window.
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
    /** Small buttons at the end of the heading's line for the full section, such as Clear. */
    actions?: ReactNode
    children: ReactNode
}

/**
 * A block with a title inside a side panel. It has a muted heading in upper case, its own `actions`
 * at the end of the line, and its content below.
 */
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
