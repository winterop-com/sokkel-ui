'use client'

import { useMemo, useState, type Ref } from 'react'

import { useLocale, useWords } from '@winterop-com/sokkel-ui/lib/words'

import { EChart, type ChartHandle } from './EChart'
import { useFrameData } from './frame-data'
import type { ChartKind, ChartSpec } from './kinds'
import { CHART_PART } from './kinds/words'
import type { ChartLook } from './look'
import { readsHidden } from './kinds/load'
import type { ChartPress } from './press'
import { useBuilder } from './use-builder'
import { sameSpec } from './Chart.shared'

export { sameSpec } from './Chart.shared'
export type { ChartPress } from './press'

export type ChartProps = ChartSpec & {
    kind: ChartKind
    /** What the chart shows, for a screen reader. */
    label: string
    hidden?: ReadonlySet<string>
    hovered?: string | null
    handle?: Ref<ChartHandle | null>
    /**
     * Whether the chart is in the expanded window of a frame, from the state of the frame. The chart looks
     * the same in both places.
     */
    windowed?: boolean
    animate?: boolean
    /**
     * Called with the category that the user presses, in a kind that draws along categories, such as `bar`, `line`,
     * `area` and `linked`. A press counts anywhere in the plot, and a drag that moves the part in view is not a press.
     * The arrow keys go to a category, and Enter or Space presses it. To show the category, give it back in `marks`.
     */
    onPress?: (press: ChartPress) => void
    className?: string
}

/**
 * A chart drawn from rows. `kind` is the type of chart, and the fields of the spec name the columns that the
 * chart reads.
 *
 * To draw the same rows as another kind, change only `kind` and the fields. Inside a `ChartFrame`, pass the
 * state of the frame to the chart, so that the legend can hide and highlight series. `chartLegend` gives the
 * frame its legend for the same spec.
 *
 * Keep `rows` stable between renders, because the chart is built again when they change. The builder of a
 * kind loads with the first chart of that kind, together with the engine.
 */
export function Chart({ kind, label, hidden, hovered, handle, windowed: _windowed, animate, onPress, className, ...spec }: ChartProps) {
    const kept = useSpec(spec)
    useFrameData(kind, kept)
    const build = useBuilder(kind)
    const reads = readsHidden(kind) ? hidden : undefined
    const option = useMemo(() => (build === undefined ? null : (look: ChartLook) => build(kept, look, reads)), [build, kept, reads])
    return (
        <EChart
            option={option}
            label={label}
            hidden={hidden}
            hovered={hovered}
            handle={handle}
            animate={animate}
            onPress={onPress}
            className={className}
        />
    )
}

/**
 * The spec as one stable object while every field holds the same value. Thus the chart is built again only
 * when a field changes. The words of the spec replace those of the provider. Without a `locale` in the spec,
 * the locale is that of the provider.
 */
export function useSpec(given: ChartSpec): ChartSpec {
    const locale = useLocale()
    const words = useWords(CHART_PART, given.words)
    const spec = { ...given, locale: given.locale ?? locale, words }
    const [kept, setKept] = useState(spec)
    const same = sameSpec(kept, spec)
    if (!same) setKept(spec)
    return same ? kept : spec
}
