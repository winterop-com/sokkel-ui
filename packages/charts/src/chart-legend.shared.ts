import type { ChartKind, ChartSpec } from './kinds'
import type { KindLegend } from './kinds/legends'
import type { LegendItem } from './ChartLegend'
import type { ChartLegendSource } from './chart-legend'

/**
 * The legend of a `ChartFrame` for a chart of this spec. It has one entry for each series in the
 * color of the chart, with the figures for the table mode of the frame. Some kinds list other
 * entries.
 *
 * This function only names the legend and imports none. The frame loads the legend of that kind,
 * with the data functions that it needs, the first time it lists one. It never loads the legend of
 * another kind or a builder. Keep the spec stable between renders, as for `Chart`.
 * `chartLegendItems` gives the entries themselves.
 */
export function chartLegend(kind: ChartKind, spec: ChartSpec): ChartLegendSource {
    return { kind, spec }
}

// Each kind's legend once loaded, so a frame that lists one already here lists it at once.
export const loaded = new Map<ChartKind, KindLegend>()

/** Loads the legend of a kind, and the registry that knows its file, the first time a legend of that kind is listed. */
export async function load(kind: ChartKind): Promise<KindLegend> {
    const known = loaded.get(kind)
    if (known !== undefined) return known
    const legend = await (await import('./kinds/legends')).loadLegend(kind)
    loaded.set(kind, legend)
    return legend
}

/**
 * The entries of a chart's legend, after the legend of the kind loads. Use it in a test, or in an
 * app that lists the entries itself.
 */
export async function chartLegendItems(kind: ChartKind, spec: ChartSpec): Promise<LegendItem[]> {
    return (await load(kind))(spec)
}
