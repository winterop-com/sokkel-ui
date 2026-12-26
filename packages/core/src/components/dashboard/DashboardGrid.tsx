'use client'

import { Clock, Maximize2, MoreHorizontal, RotateCw } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { LoadingOverlay } from '../Loading'
import { Problem } from '../Problem'
import { Stat } from '../Stat'
import { WindowedPane } from '../WindowedPane'
import { Button } from '../ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../ui/dropdown-menu'
import { PanelFigure, type PanelFigureProps } from './PanelFigure'
import { PanelTools, usePanelTools } from './panel-tools'
import { useWords } from '../../lib/words'
import { DASHBOARD_PANEL_PART, SPAN } from './DashboardGrid.shared'

export { DASHBOARD_PANEL_PART, DASHBOARD_PANEL_WORDS, PANEL_STATE_PART, PANEL_STATE_WORDS, SPAN } from './DashboardGrid.shared'

/**
 * The share of the width that a panel takes in a wide grid. In a grid as wide as a phone, every panel takes
 * the full width, but a sixth and a quarter take half. Thus stat tiles and gauges are two in a row there.
 */
export type PanelSpan = 'sixth' | 'quarter' | 'third' | 'half' | 'two-thirds' | 'full'

export interface DashboardGridProps {
    dense?: boolean
    children: ReactNode
    className?: string
}

/**
 * The grid for the panels of a dashboard, with twelve columns. The span of a panel follows the width of the
 * grid, and not of the window. Thus a dashboard beside a rail or a panel uses the space that it has.
 *
 * - In a wide grid, the spans are as their names say.
 * - In a grid as wide as a tablet, a sixth takes a third, a quarter takes half, and the others take the full
 *   row.
 * - In a grid as wide as a phone, a sixth and a quarter take half, and the others take the full row. Thus
 *   stat tiles and gauges are two in a row, arranged or not.
 *
 * The grid is its own container, so `className` sets its place in the page. All panels in a row have the same
 * height. A dense grid has small gaps between the panels.
 */
export function DashboardGrid({ dense = false, children, className }: DashboardGridProps) {
    return (
        <div
            className={cn(
                '@container/dashboard grid w-full min-w-0 grid-cols-12',
                dense ? 'gap-1.5' : 'gap-(--density-section-gap)',
                className,
            )}
        >
            {children}
        </div>
    )
}

/** The words of a panel whose query failed or whose figures are out of date. */
export interface PanelStateWords {
    /** The text in place of a failed panel's content, when `error` gives no text of its own. */
    failed: string
    retry: string
    /** The text in the head of a stale panel, when `stale` gives no time of its own. */
    stale: string
}

/**
 * The failed and stale states of a panel, the same for every dashboard panel.
 *
 * `error` (true, or what failed) shows the failure with `Retry` in place of the content, with the raw message
 * folded in `technical`. `stale` (true, or since when, such as "Updated 12 min ago") keeps the content and
 * marks the head. Loading, empty, failed and stale look different, so a user never thinks that a failure
 * means no data.
 */
export interface PanelStateProps {
    error?: boolean | string
    technical?: string
    onRetry?: () => void
    stale?: boolean | string
}

export type PanelFailureProps = Omit<PanelStateProps, 'stale'> & { words: PanelStateWords }

/** The content of a failed panel: what failed, the raw message, which is folded, and Retry. */
export function PanelFailure({ error, technical, onRetry, words }: PanelFailureProps) {
    return (
        <Problem
            title={typeof error === 'string' ? error : words.failed}
            technical={technical}
            actions={
                onRetry === undefined ? undefined : (
                    <Button size="sm" variant="outline" onClick={onRetry}>
                        <RotateCw aria-hidden />
                        {words.retry}
                    </Button>
                )
            }
        />
    )
}

export interface StaleMarkProps {
    stale: true | string
    words: PanelStateWords
}

/** The mark in the head of a stale panel: a clock and since when, in the warning ink. */
export function StaleMark({ stale, words }: StaleMarkProps) {
    const said = typeof stale === 'string' ? stale : words.stale
    return (
        <span className="flex min-w-0 shrink items-center gap-1 text-xs text-warning-ink" title={said}>
            <Clock className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{said}</span>
        </span>
    )
}

export interface PanelWords extends PanelStateWords {
    expand: string
    menu: string
    empty: string
}

export interface DashboardPanelProps extends PanelStateProps {
    title: ReactNode
    subtitle?: ReactNode
    /** A main figure in the head beside the title. It moves below the title when the two do not fit on one line. */
    figure?: PanelFigureProps
    span?: PanelSpan
    actions?: ReactNode
    /** The items of the dropdown menu behind the more button of the panel. */
    menu?: ReactNode
    expandable?: boolean
    /**
     * Whether the content of an expandable panel is in the window, when the app controls it with
     * `onExpandedChange`. For example, the app's own menu can open it.
     */
    expanded?: boolean
    onExpandedChange?: (expanded: boolean) => void
    /** The expanded panel also fills the screen, as with `fullscreen` of `WindowedPane`. */
    fullscreen?: boolean
    loading?: boolean
    empty?: boolean
    /** Removes the padding, for content that fills the panel to its edges, such as a list. */
    flush?: boolean
    footer?: ReactNode
    words?: Partial<PanelWords>
    className?: string
    children?: ReactNode
}

/**
 * One panel of a dashboard. Its head has the title, a quiet subtitle, such as the time range, and the
 * actions, and the content is below. `menu` holds dropdown items. `expandable` opens the content in a
 * full-screen dialog, from its button or, with `expanded`, from the app.
 *
 * While `loading`, the content is dim below a bar. When `empty`, a text in place of the content says so.
 * `error` and `stale` show a failure or old figures (`PanelStateProps`).
 */
export function DashboardPanel({
    title,
    subtitle,
    figure,
    span = 'third',
    actions,
    menu,
    expandable = false,
    expanded: expandedProp,
    onExpandedChange,
    fullscreen = false,
    loading = false,
    empty = false,
    error,
    technical,
    onRetry,
    stale,
    flush = false,
    footer,
    words: given,
    className,
    children,
}: DashboardPanelProps) {
    const words = useWords(DASHBOARD_PANEL_PART, given)
    const [ownExpanded, setOwnExpanded] = useState(false)
    const expanded = expandedProp ?? ownExpanded
    const setExpanded = (next: boolean) => {
        if (expandedProp === undefined) setOwnExpanded(next)
        onExpandedChange?.(next)
    }
    const tools = usePanelTools()
    const failed = error !== undefined && error !== false
    const body = failed ? (
        <PanelFailure error={error} technical={technical} onRetry={onRetry} words={words} />
    ) : empty ? (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">{words.empty}</p>
    ) : (
        children
    )
    const tool =
        'flex size-(--density-control-sm) items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-solid focus-visible:outline-ring'
    return (
        <section
            className={cn(
                'flex min-w-0 flex-col overflow-hidden rounded-surface border border-border-strong bg-card',
                SPAN[span],
                className,
            )}
        >
            {/* A head holding an arranged grid's tools lets them and the actions take a line of their own when the panel is narrow. */}
            <header
                className={cn(
                    'flex min-h-10 shrink-0 items-center gap-2 border-b border-border px-3 py-1.5',
                    (tools !== null || figure !== undefined) && 'flex-wrap',
                )}
            >
                <div
                    className={cn(
                        'flex min-w-0 items-baseline gap-2',
                        figure !== undefined ? 'shrink' : tools !== null ? 'grow basis-32' : 'flex-1',
                        // 16 between them, so that the subtitle and the figure do not read as one phrase
                        figure !== undefined && subtitle !== undefined && 'mr-2',
                    )}
                >
                    <h3 className="truncate text-sm font-medium">{title}</h3>
                    {subtitle !== undefined && <span className="truncate text-xs text-muted-foreground">{subtitle}</span>}
                </div>
                {figure !== undefined && <PanelFigure {...figure} className={cn('mr-auto', figure.className)} />}
                {stale !== undefined && stale !== false && !failed && <StaleMark stale={stale} words={words} />}
                {actions}
                {/* The panel's tools and the grid's stay on one line together. */}
                {(expandable || menu !== undefined || tools !== null) && (
                    <div className="ml-auto flex shrink-0 items-center gap-2">
                        {expandable && (
                            <button
                                type="button"
                                aria-label={words.expand}
                                title={words.expand}
                                className={tool}
                                onClick={() => setExpanded(true)}
                            >
                                <Maximize2 className="size-3.5" aria-hidden />
                            </button>
                        )}
                        {menu !== undefined && (
                            <DropdownMenu>
                                <DropdownMenuTrigger aria-label={words.menu} title={words.menu} className={tool}>
                                    <MoreHorizontal className="size-4" aria-hidden />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-44">
                                    {menu}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                        <PanelTools />
                    </div>
                )}
            </header>
            <LoadingOverlay loading={loading} className="flex min-h-0 flex-1 flex-col">
                {expandable ? (
                    <WindowedPane
                        title={
                            <>
                                {title}
                                {subtitle !== undefined && (
                                    <span className="ml-2 text-xs font-normal text-muted-foreground">{subtitle}</span>
                                )}
                            </>
                        }
                        open={expanded}
                        onOpenChange={setExpanded}
                        button="none"
                        fullscreen={fullscreen}
                        words={{ expand: words.expand }}
                        className={cn('flex min-h-0 flex-1 flex-col', !flush && !empty && 'p-4')}
                    >
                        {body}
                    </WindowedPane>
                ) : (
                    <div className={cn('flex min-h-0 flex-1 flex-col', !flush && !empty && 'p-4')}>{body}</div>
                )}
            </LoadingOverlay>
            {footer !== undefined && (
                <footer className="shrink-0 border-t border-border px-3 py-1.5 text-xs text-muted-foreground">{footer}</footer>
            )}
        </section>
    )
}

/** One number in a row of key figures. */
export interface Kpi {
    id: string
    label: ReactNode
    value: ReactNode
    unit?: ReactNode
    change?: string
    good?: boolean
    note?: ReactNode
    trend?: ReactNode
}

export interface KpiRowProps {
    items: readonly Kpi[]
    /**
     * The layout of the row below `md`. With `wrap`, there are two figures in a line, with their notes. With
     * `scroll`, all the figures are on one short line, in a smaller size without note or trend. The line
     * scrolls sideways and has faded edges. Thus the content below it starts high on a phone.
     */
    phone?: 'wrap' | 'scroll'
    className?: string
}

/** A scrolling row's figure below `md`: its value a size down, its note and trend left out. */
const COMPACT =
    'max-md:shrink-0 max-md:gap-0.5 max-md:px-3 max-md:py-2 max-md:**:data-[slot=stat-value]:text-base max-md:**:data-[slot=stat-note]:hidden max-md:**:data-[slot=stat-trend]:hidden'

/**
 * A row of key figures at the top of a dashboard, each a stat with a divider before the next. On a phone, the
 * row wraps to two columns. With an odd number of figures, the last one takes the full width of its line.
 * There, `phone="scroll"` keeps the figures on one short line, smaller and without their notes. It scrolls
 * sideways with faded edges, as `ChipBar` does.
 */
export function KpiRow({ items, phone = 'wrap', className }: KpiRowProps) {
    const scroll = phone === 'scroll'
    const columns = { '--kpi-columns': `repeat(${items.length}, minmax(0, 1fr))` } as React.CSSProperties
    const stats = items.map((item) => (
        <Stat
            key={item.id}
            label={item.label}
            value={item.value}
            unit={item.unit}
            change={item.change}
            good={item.good}
            note={item.note}
            trend={item.trend}
            className={
                scroll
                    ? cn('border-r border-border p-4 last:border-r-0', COMPACT)
                    : // On a phone's two columns the box's own border closes the right column and the last line.
                      'border-r border-b border-border p-4 max-md:last:border-b-0 max-md:odd:last:col-span-2 max-md:odd:last:border-r-0 max-md:even:border-r-0 md:border-b-0 md:last:border-r-0 max-md:[&:nth-last-child(2):nth-child(odd)]:border-b-0'
            }
        />
    ))
    if (scroll)
        return (
            <div className={cn('overflow-hidden rounded-surface border border-border-strong bg-card', className)}>
                <div
                    className="flex scroll-fade-x scrollbar-none overflow-x-auto overscroll-x-contain md:grid md:grid-cols-(--kpi-columns) md:overflow-visible"
                    style={columns}
                >
                    {stats}
                </div>
            </div>
        )
    return (
        <div
            className={cn(
                'grid grid-cols-2 overflow-hidden rounded-surface border border-border-strong bg-card md:grid-cols-(--kpi-columns)',
                className,
            )}
            style={columns}
        >
            {stats}
        </div>
    )
}
