'use client'

import { Download, Info, Maximize2, MoreHorizontal } from 'lucide-react'
import { Suspense, lazy, memo, useState, type ReactNode, type RefObject } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { download } from '@winterop-com/sokkel-ui/lib/download'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { LoadingOverlay } from '@winterop-com/sokkel-ui/Loading'
import { WindowedPane, useWindowedPane } from '@winterop-com/sokkel-ui/WindowedPane'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { useLegendEntries, type LegendEntries } from './chart-legend'
import { ChartLegend, type LegendStat, type LegendWords } from './ChartLegend'
import type { ChartHandle } from './EChart'
import { FrameDataContext, type FrameData } from './frame-data'
import { PanelFailure, StaleMark } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { PanelFigure, type PanelFigureProps } from '@winterop-com/sokkel-ui/dashboard/PanelFigure'
import { PanelTools, usePanelTools } from '@winterop-com/sokkel-ui/dashboard/panel-tools'
import { CHART_FRAME_PART } from './ChartFrame.shared'

export { CHART_FRAME_PART, CHART_FRAME_WORDS } from './ChartFrame.shared'

/**
 * The state that the frame gives to its chart: the state of the legend, the handle that the chart fills for the export,
 * and the place of the chart.
 */
export interface ChartState {
    hidden: ReadonlySet<string>
    hovered: string | null
    handle: RefObject<ChartHandle | null>
    /** Whether the chart is in the expanded window and not in the frame. */
    windowed: boolean
}

export interface ChartFrameWords {
    info: string
    export: string
    svg: string
    png: string
    /** The label of the expand button. */
    expand: string
    /** The label of the button that opens the panel's menu. */
    menu: string
    /** The label of the close button of the window. */
    close: string
    /** The text in place of the chart in the frame while the chart is in the window. */
    away: string
    empty: string
    loading: string
    failed: string
    retry: string
    stale: string
    /** The button that shows the rows of the chart as a table in its place. */
    data: string
    /** The button that shows the chart again in place of its rows. */
    chart: string
    legend?: Partial<LegendWords>
}

const ChartDataTable = lazy(() => import('./ChartDataTable').then((module) => ({ default: module.ChartDataTable })))

/** The content of a frame: the chart, or its rows as a table. */
export type ChartFrameView = 'chart' | 'data'

const TOOL =
    'flex size-(--density-control-xs) items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-1 focus-visible:outline-solid focus-visible:outline-ring data-popup-open:bg-hover'

/** The props for the data view of a frame, which a dashboard panel passes to its frame. */
export type ChartFrameViewProps = Pick<ChartFrameProps, 'data' | 'defaultView' | 'view' | 'onViewChange'>

export interface ChartFrameProps {
    title?: ReactNode
    subtitle?: ReactNode
    /** A main figure in the head beside the title, as in `DashboardPanel`. It moves below the title when the two do not fit on one line. */
    figure?: PanelFigureProps
    /** An explanation of the content of the panel, behind an info marker beside the title. */
    info?: ReactNode
    actions?: ReactNode
    /** The items of the dropdown menu, behind a button after the export and expand tools, as with the `menu` of `DashboardPanel`. */
    menu?: ReactNode
    /**
     * The entries of the legend, or the legend that `chartLegend` names for a kind and spec. The frame loads that
     * legend the first time it lists one of that kind.
     */
    legend?: LegendEntries
    /** The layout of the legend: a row of series below the chart, which wraps, or a table of their figures. */
    legendMode?: 'list' | 'table'
    legendStats?: readonly LegendStat[]
    legendFormat?: (value: number) => string
    /**
     * Shows the figure of each entry beside its label in list mode, as with `figures` of `ChartLegend`. Examples are
     * the figure of a slice or of a stage.
     */
    legendFigures?: boolean
    /** The file name of the export, without an extension. */
    file?: string
    /** Whether the head has an Export menu. It shows only while a `Chart` inside can draw an image. On by default. */
    exportable?: boolean
    expandable?: boolean
    /**
     * The expanded chart also fills the screen. The page is in full screen while the window is open, as with
     * `fullscreen` of `WindowedPane`.
     */
    fullscreen?: boolean
    /** Whether the chart is in the window at the start. */
    defaultExpanded?: boolean
    /**
     * Whether the chart is in the window, when the app controls it with `onExpandedChange`. For example, the menu of a
     * panel can open it.
     */
    expanded?: boolean
    onExpandedChange?: (expanded: boolean) => void
    loading?: boolean
    empty?: boolean
    /** Shows a failed query in place of the chart. See `PanelStateProps`. */
    error?: boolean | string
    technical?: string
    onRetry?: () => void
    /** Marks old figures in the head. See `PanelStateProps`. */
    stale?: boolean | string
    /** The size of the chart area. In the window, the chart area fills the window. */
    bodyClassName?: string
    /** The content sets the height of the body. Use it for content in the layout of the page, and not on a canvas. */
    fit?: boolean
    /**
     * Whether the head has a button that shows the rows of the chart as a table in its place. On by default, for a
     * `Chart` or `ChartGrid` inside.
     */
    data?: boolean
    /** The view at the start: the chart or its rows. */
    defaultView?: ChartFrameView
    /** Whether the chart or its rows show, when the app controls it with `onViewChange`. */
    view?: ChartFrameView
    onViewChange?: (view: ChartFrameView) => void
    words?: Partial<ChartFrameWords>
    className?: string
    children: (state: ChartState) => ReactNode
}

/** A table legend of this many series or fewer shows them all; a longer one scrolls in its own box. */
const SHORT_LEGEND = 6

/**
 * The frame around a chart, with its title, its tools and its legend. The title is small and can have an info marker
 * and a subtitle. The actions of the panel are beside it. The tools are a Data button, an Export menu and an expand
 * button. They show on hover or focus where the pointer can hover.
 *
 * - Export writes SVG and PNG, with the title and the legend in the image.
 * - Expand opens the chart and its legend almost full screen through `WindowedPane`, as in every expandable pane. The
 *   frame keeps its place until the window closes. With `fullscreen`, the page is in full screen while the window is
 *   open. With `expanded` and `onExpandedChange`, the app opens the window.
 * - Data shows the rows of the `Chart` or `ChartGrid` inside as a table in place of the chart. The table has the
 *   columns that the spec reads, in the format of the chart, and loads the first time it opens. `data={false}` removes
 *   the button.
 *
 * `children` draws the chart from the state.
 */
export function ChartFrame({
    title,
    subtitle,
    figure,
    info,
    actions,
    menu,
    legend: entries,
    legendMode = 'list',
    legendStats,
    legendFormat,
    legendFigures = false,
    file = 'chart',
    exportable = true,
    expandable = true,
    fullscreen = false,
    defaultExpanded = false,
    expanded: expandedProp,
    onExpandedChange,
    loading = false,
    empty = false,
    error,
    technical,
    onRetry,
    stale,
    bodyClassName = 'h-56',
    fit = false,
    data = true,
    defaultView = 'chart',
    view: viewProp,
    onViewChange,
    words: given,
    className,
    children,
}: ChartFrameProps) {
    const words = useWords(CHART_FRAME_PART, given)
    const legend = useLegendEntries(entries)
    const [exports, setExports] = useState(false)
    // The chart inside fills the handle as it mounts and empties it as it goes, so Export is offered only while one can draw an image.
    const [handle] = useState<RefObject<ChartHandle | null>>(() => {
        let current: ChartHandle | null = null
        return {
            get current() {
                return current
            },
            set current(next) {
                current = next
                setExports(next !== null)
            },
        }
    })
    const [root, setRoot] = useState<HTMLElement | null>(null)
    const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set())
    const [hovered, setHovered] = useState<string | null>(null)
    const [ownExpanded, setOwnExpanded] = useState(defaultExpanded)
    const expanded = expandedProp ?? ownExpanded
    const setExpanded = (next: boolean) => {
        if (expandedProp === undefined) setOwnExpanded(next)
        onExpandedChange?.(next)
    }

    const [drawn, setDrawn] = useState<FrameData | null>(null)
    const [ownView, setOwnView] = useState(defaultView)
    const view = viewProp ?? ownView
    const setView = (next: ChartFrameView) => {
        if (viewProp === undefined) setOwnView(next)
        onViewChange?.(next)
    }

    const toggle = (key: string) => {
        const next = new Set(hidden)
        if (next.has(key)) next.delete(key)
        else next.add(key)
        setHidden(next)
        if (next.has(key)) setHovered(null)
    }

    const exportAs = async (format: 'svg' | 'png') => {
        const chart = handle.current
        if (chart === null) return
        const decor = {
            title: typeof title === 'string' ? title : undefined,
            subtitle: typeof subtitle === 'string' ? subtitle : undefined,
            legend: legend !== undefined && legend.length > 1,
        }
        if (format === 'png') {
            download(`${file}.png`, { href: await chart.png(decor) })
            return
        }
        download(`${file}.svg`, await chart.svg(decor), 'image/svg+xml')
    }

    const failed = error !== undefined && error !== false
    const rows = data && drawn !== null && drawn.kind !== 'gauge' && !empty && !failed ? drawn : null
    const tabled = rows !== null && view === 'data'
    const tools = usePanelTools()
    const head =
        title !== undefined || actions !== undefined || menu !== undefined || exportable || expandable || rows !== null || tools !== null
    const showLegend = legend !== undefined && legend.length > 0 && !empty && !failed
    const content = (
        <FrameBody
            loading={loading}
            empty={empty}
            failure={failed ? <PanelFailure error={error} technical={technical} onRetry={onRetry} words={words} /> : undefined}
            fit={fit}
            bodyClassName={bodyClassName}
            words={words}
            table={tabled ? rows : null}
            legend={
                showLegend ? (
                    <ChartLegend
                        items={legend}
                        hidden={hidden}
                        onToggle={toggle}
                        onHover={setHovered}
                        mode={legendMode}
                        stats={legendStats}
                        format={legendFormat}
                        figures={legendFigures}
                        words={words.legend}
                        className={cn(
                            'mt-1 shrink-0',
                            legendMode === 'table' && legend.length > SHORT_LEGEND && 'max-h-40 overflow-y-auto',
                        )}
                    />
                ) : null
            }
            chart={{ draw: children, hidden, hovered, handle }}
        />
    )
    return (
        <section
            ref={setRoot}
            className={cn(
                'group/frame flex min-w-0 flex-col overflow-hidden rounded-surface border border-border bg-card text-card-foreground',
                className,
            )}
        >
            {/* A frame's own actions, or an arranged grid's tools, move under its title, with the export tools, when the two do not fit on one line. */}
            {head && (
                <header
                    className={cn(
                        'flex min-h-8 shrink-0 items-center gap-1 pr-1.5 pl-3',
                        (actions !== undefined || tools !== null || figure !== undefined) && 'flex-wrap',
                    )}
                >
                    <div
                        className={cn(
                            'flex min-h-8 min-w-0 items-center gap-1.5',
                            figure !== undefined
                                ? 'shrink'
                                : actions !== undefined
                                  ? 'grow basis-40'
                                  : tools !== null
                                    ? 'grow basis-24'
                                    : 'flex-1',
                            // 16 between them, so that the subtitle and the figure do not read as one phrase
                            figure !== undefined && subtitle !== undefined && 'mr-3',
                        )}
                    >
                        {/* The title keeps its whole width while the subtitle gives up room, and truncates only past the head's. */}
                        {title !== undefined && <h3 className="max-w-full shrink-0 truncate text-xs font-medium">{title}</h3>}
                        {stale !== undefined && stale !== false && !failed && <StaleMark stale={stale} words={words} />}
                        {info !== undefined && (
                            <Tooltip>
                                <TooltipTrigger aria-label={words.info} className={cn(TOOL, 'size-5')}>
                                    <Info className="size-3" aria-hidden />
                                </TooltipTrigger>
                                <TooltipContent container={root}>{info}</TooltipContent>
                            </Tooltip>
                        )}
                        {subtitle !== undefined && <span className="truncate text-xs text-muted-foreground">{subtitle}</span>}
                    </div>
                    {figure !== undefined && <PanelFigure {...figure} className={cn('min-h-8', figure.className)} />}
                    <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1">
                        {actions}
                        {rows !== null && (
                            <button
                                type="button"
                                className={cn(
                                    TOOL,
                                    'w-auto px-1.5 text-xs transition-opacity group-focus-within/frame:opacity-100 group-hover/frame:opacity-100',
                                    !tabled && '[@media(hover:hover)]:opacity-0',
                                )}
                                onClick={() => setView(tabled ? 'chart' : 'data')}
                            >
                                {tabled ? words.chart : words.data}
                            </button>
                        )}
                        {/* The frame's tools and the grid's stay on one line, so tools hidden until hover never leave an empty line of their own. */}
                        <div className="flex shrink-0 items-center">
                            <div className="flex items-center transition-opacity group-focus-within/frame:opacity-100 group-hover/frame:opacity-100 [@media(hover:hover)]:opacity-0">
                                {exportable && exports && (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            aria-label={words.export}
                                            title={words.export}
                                            className={TOOL}
                                            disabled={empty}
                                        >
                                            <Download className="size-3.5" aria-hidden />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" container={root} className="w-40">
                                            <DropdownMenuItem onClick={() => void exportAs('svg')}>{words.svg}</DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => void exportAs('png')}>{words.png}</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                                {expandable && (
                                    <button
                                        type="button"
                                        aria-label={words.expand}
                                        title={words.expand}
                                        className={TOOL}
                                        onClick={() => setExpanded(true)}
                                    >
                                        <Maximize2 className="size-3.5" aria-hidden />
                                    </button>
                                )}
                                {menu !== undefined && (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger aria-label={words.menu} title={words.menu} className={TOOL}>
                                            <MoreHorizontal className="size-3.5" aria-hidden />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" container={root} className="w-44">
                                            {menu}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                            </div>
                            <PanelTools />
                        </div>
                    </div>
                </header>
            )}
            {expandable ? (
                <WindowedPane
                    title={
                        <>
                            {title}
                            {subtitle !== undefined && <span className="ml-2 text-xs font-normal text-muted-foreground">{subtitle}</span>}
                        </>
                    }
                    open={expanded}
                    onOpenChange={setExpanded}
                    button="none"
                    fullscreen={fullscreen}
                    words={{ expand: words.expand, close: words.close, away: words.away }}
                    className={cn('flex flex-col px-2 pb-2', !head && 'pt-2')}
                >
                    <FrameDataContext value={setDrawn}>{content}</FrameDataContext>
                </WindowedPane>
            ) : (
                <div className={cn('flex min-h-0 flex-col px-2 pb-2', !head && 'pt-2')}>
                    <FrameDataContext value={setDrawn}>{content}</FrameDataContext>
                </div>
            )}
        </section>
    )
}

interface FrameChartProps extends Omit<ChartState, 'windowed'> {
    draw: (state: ChartState) => ReactNode
}

/**
 * The app's chart, drawn again only when the app's render function or the state it is handed
 * changes, never when the chart inside tells the frame what it draws.
 */
const FrameChart = memo(function FrameChart({ draw, hidden, hovered, handle, windowed }: FrameChartProps & { windowed: boolean }) {
    return draw({ hidden, hovered, handle, windowed })
})

/** The chart and its legend, in the frame or filling the window. */
function FrameBody({
    loading,
    empty,
    failure,
    fit,
    bodyClassName,
    legend,
    words,
    table,
    chart,
}: {
    table: FrameData | null
    loading: boolean
    empty: boolean
    failure?: ReactNode
    fit: boolean
    bodyClassName: string
    legend: ReactNode
    words: ChartFrameWords
    chart: FrameChartProps
}) {
    const windowed = useWindowedPane()?.windowed === true
    return (
        <div className={cn('flex min-h-0 flex-col', windowed && 'flex-1')}>
            <LoadingOverlay
                loading={loading}
                label={words.loading}
                className={cn('min-h-0', fit ? (empty || failure !== undefined ? 'h-40' : undefined) : windowed ? 'flex-1' : bodyClassName)}
            >
                {failure !== undefined ? (
                    <div className="absolute inset-0 flex items-center justify-center overflow-auto p-2">{failure}</div>
                ) : empty ? (
                    <p className="absolute inset-0 flex items-center justify-center text-center text-xs text-muted-foreground">
                        {words.empty}
                    </p>
                ) : (
                    <>
                        <div className={cn(!fit && 'absolute inset-0', table !== null && 'invisible')}>
                            <FrameChart {...chart} windowed={windowed} />
                        </div>
                        {table !== null && (
                            <div className="absolute inset-0 overflow-auto">
                                <Suspense>
                                    <ChartDataTable data={table} />
                                </Suspense>
                            </div>
                        )}
                    </>
                )}
            </LoadingOverlay>
            {legend}
        </div>
    )
}
