'use client'

import { useEffect, useMemo, useState } from 'react'

import type { LegendItem } from './ChartLegend'
import type { ChartKind, ChartSpec } from './kinds'
import { load, loaded } from './chart-legend.shared'

export { chartLegend, chartLegendItems } from './chart-legend.shared'

/**
 * The legend of a chart of one kind and spec, as `chartLegend` names it. The `legend` of a
 * `ChartFrame` or the `items` of a `ChartLegend` lists it after the legend of the kind loads.
 */
export interface ChartLegendSource {
    readonly kind: ChartKind
    readonly spec: ChartSpec
}

/** The entries of a legend, or the legend of a kind and spec that `chartLegend` names. */
export type LegendEntries = readonly LegendItem[] | ChartLegendSource

const isSource = (entries: LegendEntries | undefined): entries is ChartLegendSource => entries !== undefined && !Array.isArray(entries)

/**
 * The entries of a legend: the given ones, or those of a kind and spec. The entries of a kind are
 * undefined until the legend of that kind loads. If the legend is already loaded, they are
 * available immediately.
 */
export function useLegendEntries(entries: LegendEntries | undefined): readonly LegendItem[] | undefined {
    const source = isSource(entries) ? entries : undefined
    const kind = source?.kind
    const [, setArrived] = useState(0)
    const legend = kind === undefined ? undefined : loaded.get(kind)
    useEffect(() => {
        if (kind === undefined || loaded.has(kind)) return undefined
        let live = true
        void load(kind).then(() => {
            if (live) setArrived((count) => count + 1)
        })
        return () => {
            live = false
        }
    }, [kind])
    const spec = source?.spec
    const listed = useMemo(() => (legend === undefined || spec === undefined ? undefined : legend(spec)), [legend, spec])
    return source === undefined ? (entries as readonly LegendItem[] | undefined) : listed
}
