import type { EChartsCoreOption, EChartsType } from 'echarts/core'

/** A category that the user pressed in a chart. */
export interface ChartPress {
    /** Its place among all categories of the chart, also those that a zoom leaves out of view. */
    index: number
    /** Its name, as `x` of the rows gives it. A mark of the chart takes the same name. */
    category: string
}

/** An axis of categories in an option: its direction, its index among the axes of that direction, and its grid. */
export interface PressAxis {
    dim: 'x' | 'y'
    index: number
    grid: number
    data: readonly unknown[]
}

/** What the press needs from the engine. */
type Engine = Pick<EChartsType, 'containPixel' | 'convertFromPixel' | 'convertToPixel'>

const nameOf = (item: unknown) => String(typeof item === 'object' && item !== null && 'value' in item ? item.value : item)

/** The axes along which a chart draws its categories. There are none where both directions have categories, as in a heatmap. */
export function pressAxes(option: EChartsCoreOption): PressAxis[] {
    const along = (dim: 'x' | 'y') =>
        [option[`${dim}Axis`]].flat().flatMap((given, index): PressAxis[] => {
            const axis = given as { type?: string; gridIndex?: number; data?: unknown } | undefined
            return axis?.type === 'category' && Array.isArray(axis.data) ? [{ dim, index, grid: axis.gridIndex ?? 0, data: axis.data }] : []
        })
    const [x, y] = [along('x'), along('y')]
    return x.length > 0 && y.length > 0 ? [] : [...x, ...y]
}

const finderOf = ({ dim, index }: PressAxis) => (dim === 'x' ? { xAxisIndex: index } : { yAxisIndex: index })

/** The category at an index, or none outside the axis. */
export function pressOf(axis: PressAxis, index: number): ChartPress | undefined {
    return index >= 0 && index < axis.data.length ? { index, category: nameOf(axis.data[index]) } : undefined
}

function indexAt(engine: Engine, axis: PressAxis, pixel: number): number {
    const at = Math.round(Number(engine.convertFromPixel(finderOf(axis), pixel)))
    return Math.min(Math.max(at, 0), axis.data.length - 1)
}

/** The category at a pixel of the chart, or none outside its plots. */
export function pressAt(engine: Engine, axes: readonly PressAxis[], x: number, y: number): ChartPress | undefined {
    const axis = axes.find(({ grid }) => engine.containPixel({ gridIndex: grid }, [x, y]))
    return axis === undefined ? undefined : pressOf(axis, indexAt(engine, axis, axis.dim === 'x' ? x : y))
}

/** The first and last category in view along an axis, and the middle of its plot in the other direction. */
export function inView(
    engine: Engine,
    axis: PressAxis,
    room: { width: number; height: number },
): { first: number; last: number; middle: number } | undefined {
    const upright = axis.dim === 'x'
    const inside = (along: number, across: number) =>
        engine.containPixel({ gridIndex: axis.grid }, upright ? [along, across] : [across, along])
    const ends = (length: number, test: (pixel: number) => boolean) => {
        const pixels = Array.from({ length: Math.max(0, Math.floor(length)) }, (_, pixel) => pixel).filter(test)
        return pixels.length === 0 ? undefined : ([pixels[0], pixels[pixels.length - 1]] as const)
    }
    const [long, wide] = upright ? [room.width, room.height] : [room.height, room.width]
    // The labels beside a plot never reach past its middle, so a line there crosses it.
    const across = ends(wide, (pixel) => inside(long * 0.6, pixel))
    if (across === undefined) return undefined
    const middle = (across[0] + across[1]) / 2
    const along = ends(long, (pixel) => inside(pixel, middle))
    if (along === undefined) return undefined
    const [a, b] = along.map((pixel) => indexAt(engine, axis, pixel))
    return { first: Math.min(a, b), last: Math.max(a, b), middle }
}

/** The pixel at the center of a category, at `middle` in the other direction. */
export function pixelOf(engine: Engine, axis: PressAxis, index: number, middle: number): { x: number; y: number } {
    const along = Number(engine.convertToPixel(finderOf(axis), index))
    return axis.dim === 'x' ? { x: along, y: middle } : { x: middle, y: along }
}

/** The index that a key goes to in the categories in view, or none for a key that does not step. */
export function steppedTo(key: string, at: number | null, { first, last }: { first: number; last: number }): number | undefined {
    const held = (index: number) => Math.min(Math.max(index, first), last)
    if (key === 'Home') return first
    if (key === 'End') return last
    if (key === 'ArrowRight' || key === 'ArrowDown') return at === null ? first : held(at + 1)
    if (key === 'ArrowLeft' || key === 'ArrowUp') return at === null ? last : held(at - 1)
    return undefined
}
