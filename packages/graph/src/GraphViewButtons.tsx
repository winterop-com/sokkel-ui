'use client'

import { Scan, ZoomIn, ZoomOut } from 'lucide-react'
import { Children, type ComponentProps, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Tooltip, TooltipContent, TooltipTrigger } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { useGraphControls, type GraphControls } from './context'
import { GRAPH_VIEW_PART } from './GraphViewButtons.shared'

export { GRAPH_VIEW_PART, GRAPH_VIEW_WORDS } from './GraphViewButtons.shared'

/** The words of the view buttons. */
export interface GraphViewWords {
    zoomIn: string
    zoomOut: string
    fit: string
    /** The tooltip of the zoom-in button in place of its name, such as another way to zoom the canvas. */
    zoomInHint?: string
    /** The tooltip of the zoom-out button in place of its name. */
    zoomOutHint?: string
    /** The tooltip of the fit button in place of its name. */
    fitHint?: string
}

const BUTTON =
    'flex size-7 shrink-0 items-center justify-center text-muted-foreground max-md:size-finger outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-solid focus-visible:-outline-offset-focus focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-3.5'

export interface GraphControlButtonProps extends Omit<ComponentProps<'button'>, 'children' | 'title'> {
    /** The action of the button. It is the accessible name, and also the tooltip when there is no `tooltip`. */
    label: string
    /** The text of the tooltip in place of the label, when the short name is not sufficient. */
    tooltip?: ReactNode
    /** The side on which the tooltip opens. The default is above. */
    side?: 'top' | 'bottom' | 'left' | 'right'
    children: ReactNode
}

/**
 * A button of the app in the group of view buttons, with the look of the zoom buttons. It is an icon with the
 * name `label` and has no round corners of its own. Its tooltip shows the label, or `tooltip` in its place.
 *
 * The button accepts a ref and any button attribute, so it can be the trigger of a menu. Give it to a canvas
 * in `extraControls`, or to `GraphViewButtons` as a child.
 */
export function GraphControlButton({ label, tooltip, side = 'top', className, children, ...rest }: GraphControlButtonProps) {
    const said = tooltip === undefined || tooltip === '' ? label : tooltip
    return (
        <Tooltip>
            <TooltipTrigger render={<button type="button" {...rest} className={cn(BUTTON, className)} aria-label={label} />}>
                {children}
            </TooltipTrigger>
            <TooltipContent side={side}>{said}</TooltipContent>
        </Tooltip>
    )
}

export interface GraphViewButtonsProps {
    /**
     * The `GraphControls` that the buttons use, which a canvas gives to `onControls`. The default is the
     * canvas that contains the buttons. Without either, or on an empty canvas, the zoom buttons are disabled.
     */
    controls?: GraphControls | null
    /** The default is `row`. `column` puts the buttons one above the other, as in the corner of a canvas. */
    orientation?: 'row' | 'column'
    /** `hide` removes the zoom buttons while the canvas is empty, and `disable` disables them. */
    whenEmpty?: 'disable' | 'hide'
    /** The app's own buttons after the zoom buttons, such as `GraphControlButton`s. */
    children?: ReactNode
    words?: Partial<GraphViewWords>
    className?: string
}

/**
 * Zoom in, zoom out and fit in one group, with the app's own buttons after them. A canvas shows this group in
 * its corner. An app can put it in the head of a panel or the corner of a window, with the controls from
 * `onControls`.
 *
 * The tooltip of each button shows its name, or its hint from `words` (`zoomInHint`, `zoomOutHint`,
 * `fitHint`). A canvas gives the same words to its own group.
 */
export function GraphViewButtons({
    controls: given,
    orientation = 'row',
    whenEmpty = 'disable',
    children,
    words: told,
    className,
}: GraphViewButtonsProps) {
    const words = useWords(GRAPH_VIEW_PART, told)
    const near = useGraphControls()
    const controls = given === undefined ? near : given
    const idle = controls === null || controls.empty
    const zoom = !(idle && whenEmpty === 'hide')
    const extra = Children.toArray(children).length > 0
    if (!zoom && !extra) return null
    // Beside a column, as in a canvas's corner, the tooltips open to the left, clear of the buttons below.
    const side = orientation === 'column' ? 'left' : 'top'
    return (
        <div
            role="group"
            data-slot="graph-view-buttons"
            className={cn(
                'flex w-max overflow-hidden rounded-control border border-border bg-card shadow-node',
                orientation === 'column' ? 'flex-col divide-y divide-border' : 'divide-x divide-border',
                className,
            )}
        >
            {zoom && (
                <>
                    <GraphControlButton
                        label={words.zoomIn}
                        tooltip={words.zoomInHint}
                        side={side}
                        disabled={idle}
                        onClick={controls?.zoomIn}
                    >
                        <ZoomIn aria-hidden />
                    </GraphControlButton>
                    <GraphControlButton
                        label={words.zoomOut}
                        tooltip={words.zoomOutHint}
                        side={side}
                        disabled={idle}
                        onClick={controls?.zoomOut}
                    >
                        <ZoomOut aria-hidden />
                    </GraphControlButton>
                    <GraphControlButton label={words.fit} tooltip={words.fitHint} side={side} disabled={idle} onClick={controls?.fit}>
                        <Scan aria-hidden />
                    </GraphControlButton>
                </>
            )}
            {children}
        </div>
    )
}
