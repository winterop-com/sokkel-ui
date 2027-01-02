/** Panels stacked on one shared category axis and zoomed together, apart from any builder, so the kinds that stack panels share them. */

import { extent } from '../data'
import { type ChartLook } from '../look'
import { textWidth, withAlpha } from '../look.shared'
import { niceExtent } from '../scales'
import { categoryLabels, type ChartSpec } from './spec'

interface MarkArea {
    coordSys: { x: number; y: number; width: number; height: number }
}

interface MarkApi {
    value: (dimension: number) => number
    coord: (point: [number, number]) => [number, number]
    getWidth: () => number
}

/** The height the fixed parts of stacked panels are laid out against, in pixels; a taller chart widens its gaps in proportion. */
const NOMINAL = 320
/** Above the first panel, for its name. */
export const PANEL_TOP = 22
/** Between two panels, for the lower one's name. */
const GAP = 28
/** Under the last panel, for the shared axis' labels and the zoom slider. */
export const PANEL_BOTTOM = 58
/** Under the last panel, for the shared axis' labels where no zoom slider is drawn. */
export const LABELS_BOTTOM = 26
/** The zoom slider's height and its distance from the bottom. */
const SLIDER = { height: 18, bottom: 6 }
/** Between a panel's name and the label of a mark. */
const NAME_ROOM = 8
/** The room at the panels' end. */
export const PANEL_RIGHT = 10

const percent = (value: number) => `${(Math.round(value * 100) / 100).toString()}%`

/**
 * Where each panel's grid sits, by the panels' weights: the first `top` pixels from the top, the
 * last `bottom` pixels from the bottom, and the boundaries between them at shares of the height,
 * so every panel keeps its share as the chart grows.
 */
export function panelLayout(
    weights: readonly number[],
    top = PANEL_TOP,
    bottom = PANEL_BOTTOM,
): { top: number | string; bottom: number | string }[] {
    const share = (pixels: number) => (pixels / NOMINAL) * 100
    const gaps = share(GAP) * Math.max(0, weights.length - 1)
    const room = Math.max(weights.length * 4, 100 - share(top) - share(bottom) - gaps)
    const total = weights.reduce((sum, weight) => sum + weight, 0) || 1
    let start = share(top)
    return weights.map((weight, index) => {
        const end = start + (room * weight) / total
        const box = {
            top: index === 0 ? top : percent(start),
            bottom: index === weights.length - 1 ? bottom : percent(100 - end),
        }
        start = end + share(GAP)
        return box
    })
}

/**
 * The widest tick label a value axis over these figures draws, in pixels, with three or so ticks:
 * from zero, or fitted to the figures where `fit` is set.
 */
export function widestTick(values: readonly (number | null)[], write: (value: number) => string, size: number, fit = false): number {
    const numbers = values.filter((value): value is number => value !== null)
    const [low, high] = extent(numbers) ?? [0, 0]
    const { min, max, interval } = niceExtent(fit ? [low, high] : [Math.min(0, low), Math.max(0, high)], 3)
    let widest = 0
    // One step past the end too, as the axis may round up further when the zoom shows a part.
    for (let tick = min; tick <= max + interval / 2; tick += interval) widest = Math.max(widest, textWidth(write(tick), size))
    return widest
}

/** The shared axis' labels, under the last panel: the end labels kept inside the chart, every `labelEvery`th where the spec asks. */
export function sharedLabels(spec: ChartSpec) {
    return {
        show: true,
        hideOverlap: true,
        // The end labels stay inside the chart rather than half over its edge.
        alignMinLabel: 'left',
        alignMaxLabel: 'right',
        ...(spec.labelEvery === undefined ? {} : { interval: spec.labelEvery - 1 }),
        ...categoryLabels(spec),
    }
}

/**
 * The spec's marks through stacked panels: an unseen series for each panel, with a dashed line down it at each mark
 * in view. The first panel has the labels above it. A label is centered on its line, but starts after `name`, the
 * text above the start of that panel, and stays inside the chart.
 */
export function panelMarks(spec: ChartSpec, look: ChartLook, categories: readonly string[], panels: number, name = '') {
    const marks = (spec.marks ?? []).flatMap((mark) => {
        const at = categories.indexOf(mark.x)
        return at < 0 ? [] : [{ at, label: mark.label, color: mark.color === undefined ? look.muted : look.token(mark.color) }]
    })
    if (marks.length === 0) return []
    const size = look.size.small
    const lineOf = (panel: number) => (params: MarkArea & { dataIndex: number }, api: MarkApi) => {
        const mark = marks[api.value(1)]
        const { x: left, y: top, width, height } = params.coordSys
        const x = Math.round(api.coord([api.value(0), 0])[0]) + 0.5
        if (x < left - 1 || x > left + width + 1) return undefined
        // A mark stays as it is while the legend emphasizes a series.
        const line = {
            type: 'line',
            shape: { x1: x, y1: top, x2: x, y2: top + height },
            style: { stroke: mark.color, lineWidth: 1, lineDash: [4, 4] },
            blur: { style: { opacity: 1 } },
        }
        if (panel > 0 || mark.label === undefined) return { type: 'group', children: [line] }
        const half = textWidth(mark.label, size) / 2
        const from = left + (name === '' ? 0 : textWidth(name, size) + NAME_ROOM)
        const center = Math.max(Math.min(x, api.getWidth() - half - 2), from + half)
        return {
            type: 'group',
            children: [
                line,
                {
                    type: 'text',
                    x: center,
                    y: top - 8,
                    style: { text: mark.label, fill: mark.color, font: `${size}px ${look.font}`, align: 'center', verticalAlign: 'bottom' },
                    blur: { style: { opacity: 1 } },
                },
            ],
        }
    }
    return Array.from({ length: panels }, (_, panel) => ({
        type: 'custom',
        name: '',
        silent: true,
        clip: false,
        z: 5,
        xAxisIndex: panel,
        yAxisIndex: panel,
        // The second value is the mark's place in the list, and is on no axis.
        dimensions: ['category', { name: 'mark', type: 'ordinal' }],
        encode: { x: 0, y: -1, tooltip: [] },
        data: marks.map((mark, index) => [mark.at, index]),
        renderItem: lineOf(panel),
        tooltip: { show: false },
        emphasis: { disabled: true },
        animation: false,
    }))
}

/** The part of the axis `zoom` opens on: in percent, or by its first and last category. */
export function zoomWindow(spec: ChartSpec) {
    if (spec.zoom === undefined) return {}
    return typeof spec.zoom[0] === 'number'
        ? { start: spec.zoom[0], end: spec.zoom[1] }
        : { startValue: spec.zoom[0], endValue: spec.zoom[1] }
}

/**
 * One zoom over every panel: dragging across a panel, a pinch or Ctrl and the wheel, and a slider
 * under the last panel, shaded by the first series of its first axis in `shade`; both open on the
 * window `zoom` sets.
 */
export function panelZoom(
    spec: ChartSpec,
    look: ChartLook,
    { axes, sliderAxes = axes, left, shade }: { axes: number[]; sliderAxes?: number[]; left: number; shade: string },
) {
    const view = zoomWindow(spec)
    return [
        {
            type: 'inside',
            xAxisIndex: axes,
            zoomOnMouseWheel: 'ctrl',
            moveOnMouseWheel: false,
            moveOnMouseMove: true,
            // A touch that drags across the chart still scrolls the page.
            preventDefaultMouseMove: false,
            ...view,
        },
        {
            type: 'slider',
            xAxisIndex: sliderAxes,
            left,
            right: PANEL_RIGHT,
            bottom: SLIDER.bottom,
            height: SLIDER.height,
            showDetail: false,
            brushSelect: false,
            borderColor: look.border,
            borderRadius: look.corner,
            backgroundColor: 'transparent',
            fillerColor: withAlpha(shade, 0.14),
            dataBackground: { lineStyle: { color: look.faint, width: 1 }, areaStyle: { color: look.grid, opacity: 0.5 } },
            selectedDataBackground: { lineStyle: { color: shade, width: 1 }, areaStyle: { color: shade, opacity: 0.25 } },
            handleStyle: { color: look.card, borderColor: look.muted, borderWidth: 1 },
            moveHandleStyle: { color: look.grid, opacity: 1 },
            emphasis: { handleStyle: { borderColor: look.foreground }, moveHandleStyle: { color: look.muted } },
            textStyle: { color: look.muted, fontFamily: look.font, fontSize: look.size.small },
            ...view,
        },
    ]
}
