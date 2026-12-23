/** The axes, ticks, marks and bar ends the builders share, apart from any builder, so a kind loads only its own. */

import { formatNumber, formatTick, type Series } from '../data'
import type { ChartLook } from '../look'
import { categoryLabels, isFigure, unitAt, written, type ChartSpec } from './spec'

const FIGURE = /\d[\d,]*(?:\.\d+)?/

/**
 * A tick written by a chart's `format`, short: the figure `format` writes for the tick's value is
 * swapped for `formatTick`'s, keeping the words around it, so `1,500 GB` reads `1.5K GB`. Where
 * `format` writes another figure, as one that changes the unit does (`1.5 TB`), its text is kept.
 */
export function compactWritten(text: string, value: number, locale = 'en-US'): string {
    const match = FIGURE.exec(text)
    if (match === null) return text
    const figure = Number(match[0].replaceAll(',', ''))
    const size = Math.abs(value)
    if (Math.abs(figure - size) > Math.max(0.5, size * 0.01)) return text
    return `${text.slice(0, match.index)}${formatTick(size, locale)}${text.slice(match.index + match[0].length)}`
}

/** How a value axis writes its ticks: through the chart's `format` where it has one, short, then the unit. */
export function tickWriter(format: ((value: number) => string) | undefined, unit = '', locale = 'en-US'): (value: number) => string {
    if (format === undefined) return (value) => `${formatTick(value, locale)}${unit}`
    return (value) => `${compactWritten(format(value), value, locale)}${unit}`
}

/** Whether the figure at `index` has none before it and none after: a line has nothing to join it to. */
function standsAlone(values: readonly (number | null)[], index: number): boolean {
    return isFigure(values[index]) && !isFigure(values[index - 1]) && !isFigure(values[index + 1])
}

/**
 * A line's figures, one that stands alone drawn as a dot, since the line has nothing to join it to
 * and it would not show. The other figures' points stay hidden until hovered, or always with
 * `hover` false. ECharts shows a line's points all or none, so here all are on and the others
 * clear; a line with no figure alone is left as it was.
 */
export function lineData(values: readonly (number | null)[], hover = true) {
    const alone = values.map((_, index) => standsAlone(values, index))
    if (!alone.includes(true)) return { data: values }
    const clear = hover
        ? { itemStyle: { opacity: 0 }, emphasis: { itemStyle: { opacity: 1 } }, blur: { itemStyle: { opacity: 0 } } }
        : { symbol: 'none' }
    return {
        data: values.map((value, index) => (value === null || alone[index] ? value : { value, ...clear })),
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: true,
        showAllSymbol: true,
    }
}

/** The category axis, its labels every `labelEvery`th category when the spec asks, written by `formatCategory`. */
export function categoryAxis(spec: ChartSpec, categories: string[]) {
    return {
        type: 'category',
        data: categories,
        axisLabel: { ...(spec.labelEvery === undefined ? {} : { interval: spec.labelEvery - 1 }), ...categoryLabels(spec) },
    }
}

/**
 * The value axis' labels: written by the spec's `format`, short, with its unit where it has one,
 * or `%` where the figures stack to 100%.
 */
export function valueLabels(spec: ChartSpec) {
    if (spec.stack === 'percent') return { axisLabel: { formatter: (value: number) => `${formatNumber(value, spec.locale)}%` } }
    return valueTicks(spec)
}

/**
 * A value axis' ticks, written as the tooltips write its figures, short: by the spec's `format`, then
 * the unit of `left` or the spec's; never closer than the spec's `minStep`.
 */
export function valueTicks(spec: ChartSpec) {
    return {
        ...leastStep(spec.axes?.left?.minStep ?? spec.minStep),
        axisLabel: { formatter: tickWriter(spec.format, spec.axes?.left?.unit ?? unitAt(spec), spec.locale) },
    }
}

/** The least step between a value axis' ticks, where one is set: counts tick at whole figures. */
export const leastStep = (step: number | undefined) => (step === undefined || !(step > 0) ? {} : { minInterval: step })

/** The spec's steps after the first, each a dashed line across the chart at its value, in its color and labeled with its figure. */
function stepMarks(spec: ChartSpec, look: ChartLook) {
    return (spec.steps ?? [])
        .slice(1)
        .filter((step) => step.value !== undefined)
        .map((step) => {
            const color = step.color === undefined ? look.muted : look.token(step.color)
            return {
                yAxis: step.value,
                lineStyle: { color, type: 'dashed', width: 1 },
                label: {
                    show: true,
                    position: 'insideEndTop',
                    formatter: () => written(spec, step.value),
                    color,
                    fontFamily: look.font,
                    fontSize: look.size.small,
                },
            }
        })
}

/** The spec's targets, each a dashed line across the chart at its value, in its color, its label and value written at its end. */
function targetMarks(spec: ChartSpec, look: ChartLook) {
    return (spec.targets ?? []).map((target) => {
        const color = target.color === undefined ? look.muted : look.token(target.color)
        const value = written(spec, target.value)
        return {
            yAxis: target.value,
            lineStyle: { color, type: 'dashed', width: 1 },
            label: {
                show: true,
                position: 'insideEndTop',
                formatter: () => (target.label === undefined ? value : `${target.label} ${value}`),
                color,
                fontFamily: look.font,
                fontSize: look.size.small,
            },
        }
    })
}

/** The value axis' ends reaching the spec's targets: each end a function of the figures' own, or the spec's where it fixes one. */
export function reachTargets(spec: ChartSpec): {
    min?: number | ((extent: { min: number }) => number)
    max?: number | ((extent: { max: number }) => number)
} {
    const values = (spec.targets ?? []).map((target) => target.value)
    if (values.length === 0) return { min: spec.min, max: spec.max }
    return {
        min: spec.min ?? ((extent) => Math.min(extent.min, ...values)),
        max: spec.max ?? ((extent) => Math.max(extent.max, ...values)),
    }
}

/** The spec's marks, each a dashed line down the chart at its category, in its color and labeled at its top. */
function categoryMarks(spec: ChartSpec, look: ChartLook) {
    return (spec.marks ?? []).map((mark) => {
        const color = mark.color === undefined ? look.muted : look.token(mark.color)
        return {
            xAxis: mark.x,
            lineStyle: { color, type: 'dashed', width: 1 },
            label: {
                show: mark.label !== undefined,
                position: 'end',
                formatter: () => mark.label ?? '',
                color,
                fontFamily: look.font,
                fontSize: look.size.small,
            },
        }
    })
}

/** The room above the grid a chart leaves for its marks' labels. */
export const markRoom = (spec: ChartSpec, look: ChartLook): number =>
    spec.marks?.some((mark) => mark.label !== undefined) === true ? look.size.small + 12 : 10

/**
 * The spec's lines across and down the chart: the steps after the first and the targets, dashed
 * across at their values, and the marks, dashed down at their categories.
 */
export function stepLines(spec: ChartSpec, look: ChartLook) {
    const data = [...stepMarks(spec, look), ...targetMarks(spec, look), ...categoryMarks(spec, look)]
    if (data.length === 0) return undefined
    return { silent: true, symbol: 'none', data }
}

/**
 * The spec's lines across and down as an unseen series of their own, or none: a series the legend
 * hides takes its marks with it, so the lines ride on a series no legend lists.
 */
export function markSeries(spec: ChartSpec, look: ChartLook) {
    const lines = stepLines(spec, look)
    return lines === undefined ? [] : [{ type: 'line', name: '', data: [], silent: true, markLine: lines }]
}

/**
 * Whether a bar ends its stack in its category: it stands alone, or it is the last of its stack
 * with a figure on its side of zero.
 */
export function endsStack(
    groups: readonly (string | undefined)[],
    series: readonly Series[],
    index: number,
    category: number,
    value: number,
) {
    const group = groups[index]
    if (group === undefined) return true
    const sign = Math.sign(value)
    return series.findLastIndex((entry, at) => groups[at] === group && Math.sign(entry.values[category] ?? 0) === sign) === index
}

/** A bar's corners, rounded at its far end from the axis. */
export function farCorners(corner: number, horizontal: boolean, value: number) {
    if (horizontal) return value < 0 ? [corner, 0, 0, corner] : [0, corner, corner, 0]
    return value < 0 ? [0, 0, corner, corner] : [corner, corner, 0, 0]
}

/** An area's color fading from its line toward the axis, deeper where areas stack; upward where the area hangs from the top. */
export function fading(look: ChartLook, color: string, stacked: boolean, hang = false) {
    return {
        type: 'linear',
        x: 0,
        y: hang ? 1 : 0,
        x2: 0,
        y2: hang ? 0 : 1,
        colorStops: [
            { offset: 0, color: look.mix(color, stacked ? 55 : 40) },
            { offset: 1, color: look.mix(color, stacked ? 30 : 4) },
        ],
    }
}

/**
 * A category axis whose points sit on its ends, as a line's do. Where the chart picks which labels
 * show, the first and last always do, aligned inward so neither runs past the chart's edge, and a
 * label too close to them gives way.
 */
export function edgeAxis(spec: ChartSpec, categories: string[]) {
    if (spec.labelEvery !== undefined) return { ...categoryAxis(spec, categories), boundaryGap: false }
    return {
        type: 'category',
        data: categories,
        boundaryGap: false,
        axisLabel: {
            showMinLabel: true,
            showMaxLabel: true,
            alignMinLabel: 'left',
            alignMaxLabel: 'right',
            hideOverlap: true,
            ...categoryLabels(spec),
        },
    }
}
