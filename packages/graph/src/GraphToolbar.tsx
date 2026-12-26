'use client'

import { CircleAlert, CircleCheck, Network, Redo2, Scan, Undo2, ZoomIn, ZoomOut } from 'lucide-react'
import { Children, type ComponentProps, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Kbd } from '@winterop-com/sokkel-ui/primitives/kbd'
import { Tooltip, TooltipContent, TooltipTrigger } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { useGraphControls } from './context'
import { GRAPH_TOOLBAR_PART } from './GraphToolbar.shared'

export { GRAPH_TOOLBAR_MESSAGES, GRAPH_TOOLBAR_PART, GRAPH_TOOLBAR_WORDS } from './GraphToolbar.shared'

/** The words of a graph toolbar. */
export interface GraphToolbarWords {
    /** The accessible name of the toolbar. */
    label: string
    undo: string
    redo: string
    /** The name of the button that lays out the graph again. */
    layout: string
    zoomIn: string
    zoomOut: string
    fit: string
    /** The number of items with a problem, as text. */
    issues: (count: number) => string
    /** The text when no item has a problem. */
    clean: string
}

/** The keys an undo and a redo take on this machine. */
function shortcut(redo: boolean): string {
    const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
    if (mac) return redo ? 'Shift+Cmd+Z' : 'Cmd+Z'
    return redo ? 'Shift+Ctrl+Z' : 'Ctrl+Z'
}

const BUTTON =
    'flex size-7 shrink-0 items-center justify-center rounded-chip text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-solid focus-visible:-outline-offset-focus focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-3.5'

export interface GraphToolbarButtonProps extends Omit<ComponentProps<'button'>, 'children' | 'title'> {
    /** The action of the button. It is the accessible name, and also the tooltip when there is no `tooltip`. */
    label: string
    /** The text of the tooltip in place of the label, when the short name is not sufficient. */
    tooltip?: ReactNode
    /** The keys for the same action. The tooltip shows them as a key. */
    shortcut?: string
    /** The side on which the tooltip opens. The default is below, because the bar is at the top of the canvas. */
    side?: 'top' | 'bottom' | 'left' | 'right'
    children: ReactNode
}

/**
 * A button of the app in a graph toolbar, with the look of the toolbar's own buttons. It is an icon with the
 * name `label`. Its tooltip shows the label, or `tooltip` in its place, and the `shortcut` for the same
 * action.
 *
 * The button accepts a ref and any button attribute, so it can be the trigger of a menu. In the zoom buttons
 * of a canvas (`extraControls`), use `GraphControlButton`, which has the look of those buttons.
 */
export function GraphToolbarButton({ label, tooltip, shortcut, side = 'bottom', className, children, ...rest }: GraphToolbarButtonProps) {
    const said = tooltip === undefined || tooltip === '' ? label : tooltip
    return (
        <Tooltip>
            <TooltipTrigger render={<button type="button" {...rest} className={cn(BUTTON, className)} aria-label={label} />}>
                {children}
            </TooltipTrigger>
            <TooltipContent side={side}>
                {said}
                {shortcut !== undefined && <Kbd>{shortcut}</Kbd>}
            </TooltipContent>
        </Tooltip>
    )
}

function Divider() {
    return <span className="mx-0.5 h-4 w-px shrink-0 bg-border" aria-hidden />
}

export interface GraphToolbarProps {
    onUndo?: () => void
    onRedo?: () => void
    canUndo?: boolean
    canRedo?: boolean
    /** Lays out the graph again. Without it, there is no button. */
    onLayout?: () => void
    /** The number of items with a problem. Without it, the toolbar shows no count. */
    issues?: number
    /** Called on a press of the count, to go to the first problem. */
    onIssues?: () => void
    /** With false, there are no buttons for zoom and fit, for a canvas that has its own zoom buttons in its corner. */
    zoom?: boolean
    /** The app's own buttons, after the tools. */
    children?: ReactNode
    words?: Partial<GraphToolbarWords>
    className?: string
}

/**
 * The tools of a graph editor in one bar. They are undo and redo, a new layout, the zoom and fit of the view,
 * and the number of steps with a problem. The app's own buttons come after them.
 *
 * Each group shows only when it has something to do. Zoom and fit show when the bar is the `toolbar` of a
 * canvas. While that canvas is empty, they do not show. To prevent two sets of zoom buttons, hide those of
 * the canvas with `controls={false}`, or those of the bar with `zoom={false}`. Use `zoom={false}`, for
 * example, when the buttons in the corner of the canvas include the app's own.
 */
export function GraphToolbar({
    onUndo,
    onRedo,
    canUndo = false,
    canRedo = false,
    onLayout,
    issues,
    onIssues,
    zoom = true,
    children,
    words: given,
    className,
}: GraphToolbarProps) {
    const words = useWords(GRAPH_TOOLBAR_PART, given)
    const controls = useGraphControls()
    const history = onUndo !== undefined || onRedo !== undefined
    // An empty canvas has nothing to zoom, fit or tidy, so the view's buttons step aside.
    const view = zoom && controls !== null && !controls.empty
    const tidies = onLayout !== undefined && controls?.empty !== true
    const groups: ReactNode[] = []
    if (history)
        groups.push(
            <span key="history" className="flex items-center">
                <GraphToolbarButton label={words.undo} shortcut={shortcut(false)} disabled={!canUndo} onClick={onUndo}>
                    <Undo2 aria-hidden />
                </GraphToolbarButton>
                <GraphToolbarButton label={words.redo} shortcut={shortcut(true)} disabled={!canRedo} onClick={onRedo}>
                    <Redo2 aria-hidden />
                </GraphToolbarButton>
            </span>,
        )
    if (tidies || view)
        groups.push(
            <span key="view" className="flex items-center">
                {tidies && (
                    <GraphToolbarButton label={words.layout} onClick={onLayout}>
                        <Network aria-hidden />
                    </GraphToolbarButton>
                )}
                {view && (
                    <>
                        <GraphToolbarButton label={words.zoomOut} onClick={controls.zoomOut}>
                            <ZoomOut aria-hidden />
                        </GraphToolbarButton>
                        <GraphToolbarButton label={words.zoomIn} onClick={controls.zoomIn}>
                            <ZoomIn aria-hidden />
                        </GraphToolbarButton>
                        <GraphToolbarButton label={words.fit} onClick={controls.fit}>
                            <Scan aria-hidden />
                        </GraphToolbarButton>
                    </>
                )}
            </span>,
        )
    if (issues !== undefined)
        groups.push(
            issues > 0 ? (
                <button
                    key="issues"
                    type="button"
                    onClick={onIssues}
                    data-slot="graph-issues"
                    className="flex h-7 shrink-0 items-center gap-1.5 rounded-chip px-1.5 text-xs font-medium text-critical-ink outline-none hover:bg-hover focus-visible:outline-focus focus-visible:-outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                >
                    <CircleAlert className="size-3.5" aria-hidden />
                    {words.issues(issues)}
                </button>
            ) : (
                <span
                    key="issues"
                    data-slot="graph-issues"
                    className="flex h-7 shrink-0 items-center gap-1.5 px-1.5 text-xs text-muted-foreground"
                >
                    <CircleCheck className="size-3.5" aria-hidden />
                    {words.clean}
                </span>
            ),
        )
    if (Children.toArray(children).length > 0)
        groups.push(
            <span key="app" className="flex items-center gap-1">
                {children}
            </span>,
        )
    return (
        <div
            role="toolbar"
            aria-label={words.label}
            data-slot="graph-toolbar"
            className={cn(
                'flex max-w-full items-center gap-0.5 overflow-x-auto rounded-control border border-border bg-card p-0.5 shadow-node',
                className,
            )}
        >
            {groups.flatMap((group, index) => (index === 0 ? [group] : [<Divider key={`divider-${String(index)}`} />, group]))}
        </div>
    )
}
