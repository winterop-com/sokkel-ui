'use client'

import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'
import { MoreHorizontal, Plus, X, type LucideIcon } from 'lucide-react'
import { Fragment, useId, useLayoutEffect, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { Button } from './ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { PANE_TABS_PART, paneTabId } from './PaneTabs.shared'

export { PANE_TABS_MESSAGES, PANE_TABS_PART, PANE_TABS_WORDS, paneTabId } from './PaneTabs.shared'

/** One tab of a pane. */
export interface PaneTab {
    id: string
    label: string
    /** Stands in for the label, named by it and showing it in a tooltip, when the labels do not fit the strip and every tab has one. */
    icon?: LucideIcon
    /** Draws a close button on the tab, and Delete or Backspace on it closes it, through `onRemove`. */
    closable?: boolean
    /** How many the tab holds, after its label in figures: the problems found, the lines logged. */
    count?: number
    /** The tab shows but cannot be shown. It still takes focus, so its `hint` can say why. */
    disabled?: boolean
    /** A tooltip on hover and focus, such as why the tab is off. */
    hint?: string
    /** What the tab shows, drawn under the strip as its tabpanel while the tab is shown. */
    content?: ReactNode
    /** Buttons that act on what the tab shows, at the strip's end before the add and more buttons while the tab is shown. */
    actions?: ReactNode
}

/** The words a pane's tabs say. */
export interface PaneTabsWords {
    /** The add button. */
    add: string
    /** The button that opens the pane's menu. */
    menu: string
    /** A closable tab's close button. */
    close: (label: string) => string
}

/** Which side of the workspace the pane stands on. */
export type PaneSide = 'left' | 'right' | 'bottom'

/** A pane's tab strip's step on the size scale. */
export type PaneTabsSize = 'xs' | 'sm' | 'md'

export interface PaneTabsProps {
    tabs: readonly PaneTab[]
    /** The shown tab, held from outside with `onValueChange`. */
    value?: string
    /** The tab shown at the start when `value` is not given: the first tab unless it says otherwise. */
    defaultValue?: string
    /** Hears every change of the shown tab, whoever made it. */
    onValueChange?: (id: string) => void
    /** Draws the add button at the strip's end, which calls it. */
    onAdd?: () => void
    /** Dropdown menu items behind the add button, which opens them in place of calling `onAdd`, such as the panels a person may bring back. */
    addMenu?: ReactNode
    /** Closes a closable tab, from its close button, a middle click, or Delete or Backspace on it. */
    onRemove?: (id: string) => void
    /** Dropdown menu items for the whole pane, behind the more button at the strip's end. */
    menu?: ReactNode
    /** Controls at the strip's end after the add and more buttons, outside the tabs' scrolling, such as a fold control. */
    end?: ReactNode
    /** Which side of the workspace the pane stands on: the menu and the tooltips open toward the workspace's middle. */
    side?: PaneSide
    size?: PaneTabsSize
    /** The name of the tab list, for a screen reader. */
    label?: string
    /**
     * Draws each tab in what it returns, given the tab and its drawn element (the tab and its close
     * button), such as a wrapper that lets it be dragged; the element must be in what it returns.
     */
    renderTab?: (tab: PaneTab, drawn: ReactElement) => ReactNode
    /**
     * The id of a panel the app draws the shown tab's content in, when the tabs carry no `content`:
     * every tab controls it, and the app labels it by the shown tab, whose id is `paneTabId(panelId, id)`.
     */
    panelId?: string
    className?: string
    words?: Partial<PaneTabsWords>
}

/** Per size: the strip's height, a tab's text and padding, and the end's buttons. */
const SIZES: Record<PaneTabsSize, { strip: string; tab: string; button: 'xs' | 'sm' }> = {
    xs: { strip: 'h-7', tab: 'px-1.5 text-2xs', button: 'xs' },
    sm: { strip: 'h-8', tab: 'px-2 text-2xs', button: 'xs' },
    md: { strip: 'h-9', tab: 'px-2.5 text-xs', button: 'sm' },
}

const TAB_CLASS =
    'relative inline-flex shrink-0 items-center gap-1.5 font-medium tracking-wide whitespace-nowrap uppercase outline-none focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid'

/**
 * A pane's own tab strip, on any side of a workspace: its tabs in small capitals, the shown one in
 * the foreground over a line in the primary ink, then at the strip's end an add button (`onAdd`, or a
 * menu of `addMenu`), a
 * more button with the pane's `menu`, and `end`. The shown tab's own `actions`, buttons that act on
 * what it shows, stand before the add button. Left to itself it holds the shown tab, starting at
 * `defaultValue` or the first; `value` with `onValueChange` holds it from outside.
 *
 * The tabs are a tablist: the arrows, Home and End move between them, wrapping, and Enter or Space
 * shows one, as `Tabs` does. A `closable` tab draws a close button, and a middle click, Delete or
 * Backspace on it closes it through `onRemove`. A tab says how many it holds with `count`, after its
 * label in figures ("Problems 3"), and a `disabled` tab shows but cannot be shown, still taking focus
 * so its `hint` can say why in a tooltip ("Not run yet").
 *
 * Tabs with `content` are drawn with it: the strip, then the shown tab's content as its tabpanel,
 * filling the rest and scrolling. Without content the strip stands alone and composes with a panel
 * the app draws, named by `panelId`, as `SidePanel` and `Dock` do.
 *
 * When the labels do not fit the strip and every tab has an `icon`, each tab stands as its icon,
 * named by its label, which its tooltip shows; otherwise the tabs keep their labels and scroll
 * sideways. `side` says where the pane stands, so the menu and the tooltips open toward the
 * workspace's middle: up from a bottom pane, inward from a side one.
 */
export function PaneTabs({
    tabs,
    value,
    defaultValue,
    onValueChange,
    onAdd,
    addMenu,
    onRemove,
    menu,
    end,
    side = 'left',
    size = 'md',
    label,
    renderTab,
    panelId,
    className,
    words: given,
}: PaneTabsProps) {
    const words = useWords(PANE_TABS_PART, given)
    const [own, setOwn] = useState(defaultValue)
    const shown = tabs.find((tab) => tab.id === (value ?? own)) ?? tabs[0]
    const choose = (id: string) => {
        if (value === undefined) setOwn(id)
        onValueChange?.(id)
    }
    const base = useId()
    const holds = tabs.some((tab) => tab.content !== undefined)
    const panel = panelId ?? `${base}-panel`
    const fits = useLabelsFit(tabs.length > 0 && tabs.every((tab) => tab.icon !== undefined), tabs.map((tab) => tab.label).join('\u0000'))
    const sized = SIZES[size]
    // A tab's actions given as `ready && <Button />` draw nothing while false.
    const actions = shown?.actions === false || shown?.actions === null ? undefined : shown?.actions
    const opens = side === 'bottom' ? 'top' : 'bottom'
    const remove = (tab: PaneTab) => {
        if (tab.closable === true) onRemove?.(tab.id)
    }
    const removeKey = (event: KeyboardEvent, tab: PaneTab) => {
        if ((event.key !== 'Delete' && event.key !== 'Backspace') || tab.closable !== true || onRemove === undefined) return
        event.preventDefault()
        onRemove(tab.id)
    }
    const strip = (
        <div
            data-slot="pane-tabs"
            data-side={side}
            className={cn('flex min-w-0 shrink-0 items-stretch gap-1 border-b border-border ps-1 pe-1', sized.strip, !holds && className)}
        >
            <div ref={fits.room} data-slot="pane-tabs-room" className="relative flex min-w-0 flex-1 items-stretch">
                {fits.measured && (
                    <div
                        ref={fits.measure}
                        aria-hidden
                        data-slot="pane-tabs-measure"
                        className="invisible absolute top-0 left-0 flex h-full w-max items-stretch gap-0.5"
                    >
                        {tabs.map((tab) => (
                            <span key={tab.id} className={cn(TAB_CLASS, sized.tab, tab.closable === true && 'pe-6')}>
                                <Face tab={tab} />
                            </span>
                        ))}
                    </div>
                )}
                <TabsPrimitive.List
                    aria-label={label}
                    className={cn('flex min-w-0 items-stretch gap-0.5', !fits.measured && 'no-scrollbar overflow-x-auto')}
                >
                    {tabs.map((tab) => {
                        const Icon = tab.icon
                        const iconOnly = Icon !== undefined && !fits.labels
                        const active = tab.id === shown?.id
                        const off = tab.disabled === true
                        const hint = tab.hint ?? (iconOnly ? tab.label : undefined)
                        const props = {
                            value: tab.id,
                            disabled: off,
                            id: paneTabId(panel, tab.id),
                            'aria-controls': panel,
                            onKeyDown: (event: KeyboardEvent) => removeKey(event, tab),
                            className: cn(
                                TAB_CLASS,
                                sized.tab,
                                iconOnly && 'justify-center',
                                tab.closable === true && onRemove !== undefined && 'pe-6',
                                active
                                    ? 'text-foreground after:absolute after:inset-x-1.5 after:bottom-0 after:h-0.5 after:bg-primary'
                                    : off
                                      ? 'cursor-not-allowed text-faint'
                                      : 'text-muted-foreground hover:text-foreground',
                            ),
                        }
                        const face = iconOnly && Icon !== undefined ? <IconFace icon={Icon} count={tab.count} /> : <Face tab={tab} />
                        const named = iconOnly
                            ? { 'aria-label': tab.count === undefined ? tab.label : `${tab.label} ${String(tab.count)}` }
                            : {}
                        const drawn =
                            hint !== undefined ? (
                                <Tooltip>
                                    <TooltipTrigger render={<TabsPrimitive.Tab {...props} {...named} />}>{face}</TooltipTrigger>
                                    <TooltipContent side={opens}>{hint}</TooltipContent>
                                </Tooltip>
                            ) : (
                                <TabsPrimitive.Tab {...props}>{face}</TabsPrimitive.Tab>
                            )
                        const element = (
                            <span
                                key={tab.id}
                                data-tab={tab.id}
                                className="relative flex shrink-0 items-stretch"
                                onAuxClick={(event) => {
                                    if (event.button !== 1 || tab.closable !== true || onRemove === undefined) return
                                    event.preventDefault()
                                    remove(tab)
                                }}
                            >
                                {drawn}
                                {tab.closable === true && onRemove !== undefined && (
                                    <button
                                        type="button"
                                        tabIndex={-1}
                                        aria-label={words.close(tab.label)}
                                        title={words.close(tab.label)}
                                        className="absolute end-1 top-1/2 flex size-4 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:bg-hover hover:text-foreground"
                                        onClick={() => remove(tab)}
                                    >
                                        <X className="size-3" aria-hidden />
                                    </button>
                                )}
                            </span>
                        )
                        return renderTab === undefined ? element : <Fragment key={tab.id}>{renderTab(tab, element)}</Fragment>
                    })}
                </TabsPrimitive.List>
            </div>
            {(actions !== undefined || onAdd !== undefined || addMenu !== undefined || menu !== undefined || end !== undefined) && (
                <div className="flex shrink-0 items-center gap-0.5">
                    {actions !== undefined && (
                        <div data-slot="pane-tabs-actions" className="flex shrink-0 items-center gap-0.5">
                            {actions}
                        </div>
                    )}
                    {addMenu !== undefined ? (
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button
                                        variant="ghost"
                                        size={sized.button}
                                        square
                                        aria-label={words.add}
                                        title={words.add}
                                        className="text-muted-foreground"
                                    />
                                }
                            >
                                <Plus aria-hidden />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent side={opens} align={side === 'left' ? 'start' : 'end'} className="w-44">
                                {addMenu}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    ) : (
                        onAdd !== undefined && (
                            <Button
                                type="button"
                                variant="ghost"
                                size={sized.button}
                                square
                                aria-label={words.add}
                                title={words.add}
                                className="text-muted-foreground"
                                onClick={onAdd}
                            >
                                <Plus aria-hidden />
                            </Button>
                        )
                    )}
                    {menu !== undefined && (
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button
                                        variant="ghost"
                                        size={sized.button}
                                        square
                                        aria-label={words.menu}
                                        title={words.menu}
                                        className="text-muted-foreground"
                                    />
                                }
                            >
                                <MoreHorizontal aria-hidden />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent side={opens} align={side === 'left' ? 'start' : 'end'} className="w-44">
                                {menu}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                    {end}
                </div>
            )}
        </div>
    )
    return (
        <TabsPrimitive.Root
            data-slot={holds ? 'pane-tabs-root' : undefined}
            value={shown?.id ?? null}
            onValueChange={(id) => choose(String(id))}
            render={holds ? <div className={cn('flex min-h-0 min-w-0 flex-col', className)} /> : <div className="contents" />}
        >
            {strip}
            {holds && shown !== undefined && (
                <div
                    role="tabpanel"
                    id={panel}
                    aria-labelledby={paneTabId(panel, shown.id)}
                    className="flex min-h-0 flex-1 flex-col overflow-auto"
                >
                    {shown.content}
                </div>
            )}
        </TabsPrimitive.Root>
    )
}

/** A tab's face: its label, then its count in figures. */
function Face({ tab }: { tab: PaneTab }) {
    if (tab.count === undefined) return tab.label
    return (
        <>
            {tab.label}
            <Count count={tab.count} />
        </>
    )
}

/** A tab standing as its icon, with its count beside it. */
function IconFace({ icon: Icon, count }: { icon: LucideIcon; count?: number }) {
    return (
        <>
            <Icon aria-hidden className="size-4" />
            {count !== undefined && <Count count={count} />}
        </>
    )
}

function Count({ count }: { count: number }) {
    return <span className="font-mono font-normal tracking-normal tabular-nums opacity-70">{count}</span>
}

/**
 * Whether a strip's tabs show their labels: measured against the room the tabs have, from a hidden
 * copy of the labelled tabs, and again as either changes or the labels do. Only tabs that can all
 * stand as icons are measured; the others always keep their labels.
 */
function useLabelsFit(measured: boolean, labels: string) {
    const [room, setRoom] = useState<HTMLElement | null>(null)
    const [measure, setMeasure] = useState<HTMLElement | null>(null)
    const [fit, setFit] = useState(true)
    useLayoutEffect(() => {
        if (!measured || room === null || measure === null) return
        const check = () => setFit(measure.scrollWidth <= room.clientWidth + 0.5)
        check()
        const observer = new ResizeObserver(check)
        observer.observe(room)
        observer.observe(measure)
        return () => observer.disconnect()
    }, [measured, room, measure, labels])
    return { measured, labels: !measured || fit, room: setRoom, measure: setMeasure }
}
