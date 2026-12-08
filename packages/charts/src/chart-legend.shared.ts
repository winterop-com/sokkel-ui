import type { ChartKind, ChartSpec } from './kinds'
import type { KindLegend } from './kinds/legends'
import type { LegendItem } from './ChartLegend'
import type { ChartLegendSource } from './chart-legend'

/**
 * The legend a `ChartFrame` shows for a chart of this spec: one entry per series in the color the
 * chart gives it, with its figures for the frame's table mode, or what the kind lists instead. It
 * names the legend and imports none: the frame loads that kind's legend, and the shaping it needs,
 * the first time it lists one, never another kind's and never a builder. Keep the spec stable
 * between renders, as for `Chart`. `chartLegendItems` gives the entries themselves.
 */
export function chartLegend(kind: ChartKind, spec: ChartSpec): ChartLegendSource {
    return { kind, spec }
}

// Each kind's legend once loaded, so a frame that lists one already here lists it at once.
export const loaded = new Map<ChartKind, KindLegend>()

/** Fetches a kind's legend, and the registry that knows its file, the first time one of its kind is listed. */
export async function load(kind: ChartKind): Promise<KindLegend> {
    const known = loaded.get(kind)
    if (known !== undefined) return known
    const legend = await (await import('./kinds/legends')).loadLegend(kind)
    loaded.set(kind, legend)
    return legend
}

/** The entries of a chart's legend, once the kind's legend has loaded: for a test, or an app that lists them itself. */
export async function chartLegendItems(kind: ChartKind, spec: ChartSpec): Promise<LegendItem[]> {
    return (await load(kind))(spec)
}
