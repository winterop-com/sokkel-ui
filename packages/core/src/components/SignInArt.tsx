'use client'

import { useMemo, type CSSProperties } from 'react'

import { cn } from '../lib/cn'
import {
    type FlowEdge,
    type FlowNode,
    HIGH,
    NODE_H,
    NODE_W,
    WIDE,
    contourMap,
    flowGraph,
    levelHeights,
    seeded,
    streetMap,
} from './SignInArt.shared'

export { contourMap, crossing, flowGraph, levelHeights, seeded, streetMap } from './SignInArt.shared'
export type { ContourMap, StreetLine, StreetMap } from './SignInArt.shared'

const BAR = 8
const BAR_GAP = 4
const BARS_HIGH = 560
const BREATH = 3.2

/** The ink a piece of art is lit in: any CSS color, the theme's primary by default. */
function inkStyle(color: string | undefined): CSSProperties | undefined {
    return color === undefined ? undefined : ({ '--art-ink': color } as CSSProperties)
}

export interface LevelBarsProps {
    seed?: number
    /** How many bars. */
    count?: number
    /** How many bars around the tallest are lit; 0 for none. */
    lit?: number
    /** Whether the bars breathe. */
    breathe?: boolean
    /** The lit bars' ink, any CSS color. */
    color?: string
    className?: string
}

/**
 * Art for a sign-in screen's brand pane: a row of level bars, the run around the tallest peak lit
 * in `color` (the theme's primary by default) and the rest in its muted ground, each breathing
 * slowly at its own phase. `seed` picks the shape, the same every time; motion stops when the
 * system or the app asks for less, or with `breathe={false}`, the bars resting at full height. It
 * fills its box, standing on the box's foot.
 */
export function LevelBars({ seed = 7, count = 56, lit = 9, breathe = true, color, className }: LevelBarsProps) {
    const bars = useMemo(() => {
        const heights = levelHeights(count, seed)
        const peak = heights.indexOf(1)
        const start = Math.max(0, Math.min(count - lit, peak - Math.floor(lit / 2)))
        const shown = Math.max(0, lit)
        const random = seeded(seed + 1)
        return heights.map((height, index) => ({ height, lit: index >= start && index < start + shown, delay: random() * BREATH }))
    }, [count, lit, seed])
    return (
        <svg
            data-slot="level-bars"
            viewBox={`0 0 ${String(count * (BAR + BAR_GAP) - BAR_GAP)} ${String(BARS_HIGH)}`}
            preserveAspectRatio="xMidYMax meet"
            aria-hidden
            style={inkStyle(color)}
            className={cn('size-full', className)}
        >
            {bars.map((bar, index) => (
                <rect
                    key={index}
                    x={index * (BAR + BAR_GAP)}
                    y={BARS_HIGH * (1 - bar.height)}
                    width={BAR}
                    height={BARS_HIGH * bar.height}
                    className={cn(
                        breathe && 'origin-bottom animate-[level-breathe_3.2s_ease-in-out_infinite] [transform-box:fill-box]',
                        bar.lit ? 'fill-(--art-ink,var(--primary))' : 'fill-muted',
                    )}
                    style={breathe ? { animationDelay: `-${bar.delay.toFixed(2)}s` } : undefined}
                />
            ))}
        </svg>
    )
}
/** The shape of a flow graph: how many columns, and how few and how many nodes a middle column holds. */
export interface FlowShape {
    columns?: number
    rows?: readonly [number, number]
}

export interface FlowLinesProps {
    seed?: number
    /** How many columns of nodes, the first and last holding one each. */
    columns?: number
    /** How few and how many nodes a middle column holds. */
    rows?: readonly [number, number]
    /** How many faint rings behind the graph; 0 for none. */
    rings?: number
    /** Whether one path from the first node to the last is lit. */
    lit?: boolean
    /** Whether the lit path flows toward the last node. */
    flow?: boolean
    /** Whether the last node glows in the ink. */
    glow?: boolean
    /** Nodes as small cards with a dot and a line, or as dots alone. */
    nodes?: 'card' | 'dot'
    /** The lit path's ink, any CSS color. */
    color?: string
    className?: string
}

/**
 * Art for a sign-in screen's brand pane: a few nodes in columns joined by curved lines, one path
 * through them lit in `color` (the theme's primary by default) and flowing toward the last node,
 * which glows; the rest in the border's ink over faint rings. `seed` picks the graph and
 * `columns` and `rows` its shape, the same every time; `rings`, `lit`, `flow`, `glow` and
 * `nodes` take parts away or change them. Motion stops when the system or the app asks for less.
 * It fills its box, centered.
 */
export function FlowLines({
    seed = 3,
    columns = 6,
    rows = [2, 4],
    rings = 6,
    lit = true,
    flow = true,
    glow = true,
    nodes: shape = 'card',
    color,
    className,
}: FlowLinesProps) {
    const [fewest, most] = rows
    const { nodes, edges } = useMemo(() => flowGraph(seed, { columns, rows: [fewest, most] }), [seed, columns, fewest, most])
    const shown = edges.map((edge) => ({ ...edge, lit: lit && edge.lit }))
    const litNodes = new Set(shown.filter((edge) => edge.lit).flatMap((edge) => [edge.from, edge.to]))
    const last = nodes.length - 1
    const dot = shape === 'dot'
    const left = (node: FlowNode) => (dot ? node.x + NODE_W / 2 : node.x + NODE_W)
    const right = (node: FlowNode) => (dot ? node.x + NODE_W / 2 : node.x)
    const curve = (edge: FlowEdge) => {
        const from = nodes[edge.from]
        const to = nodes[edge.to]
        const x1 = left(from)
        const y1 = from.y + NODE_H / 2
        const x2 = right(to)
        const y2 = to.y + NODE_H / 2
        const middle = (x1 + x2) / 2
        return `M${String(x1)} ${String(y1)} C${String(middle)} ${String(y1)} ${String(middle)} ${String(y2)} ${String(x2)} ${String(y2)}`
    }
    return (
        <svg
            data-slot="flow-lines"
            viewBox={`0 0 ${String(WIDE)} ${String(HIGH)}`}
            preserveAspectRatio="xMidYMid meet"
            aria-hidden
            style={inkStyle(color)}
            className={cn('size-full', className)}
        >
            {Array.from({ length: Math.max(0, Math.round(rings)) }, (_, ring) => 160 + ring * 100).map((radius) => (
                <circle key={radius} cx={WIDE - 60} cy={HIGH / 2} r={radius} fill="none" strokeWidth={1} className="stroke-border/40" />
            ))}
            {shown
                .filter((edge) => !edge.lit)
                .map((edge) => (
                    <path
                        key={`${String(edge.from)}-${String(edge.to)}`}
                        d={curve(edge)}
                        fill="none"
                        strokeWidth={1.5}
                        className="stroke-border"
                    />
                ))}
            {shown
                .filter((edge) => edge.lit)
                .map((edge) => (
                    <g key={`${String(edge.from)}-${String(edge.to)}`}>
                        <path d={curve(edge)} fill="none" strokeWidth={2} className="stroke-(--art-ink,var(--primary))/45" />
                        {flow && (
                            <path
                                d={curve(edge)}
                                fill="none"
                                strokeWidth={2}
                                strokeDasharray="12 12"
                                className="animate-[line-flow_1.6s_linear_infinite] stroke-(--art-ink,var(--primary))"
                            />
                        )}
                    </g>
                ))}
            {nodes.map((node, index) => {
                const end = glow && index === last
                const on = litNodes.has(index)
                const cy = node.y + NODE_H / 2
                if (dot) {
                    const cx = node.x + NODE_W / 2
                    return (
                        <g key={index}>
                            {end && <circle cx={cx} cy={cy} r={18} className="fill-(--art-ink,var(--primary))/15" />}
                            <circle
                                cx={cx}
                                cy={cy}
                                r={end ? 10 : 7}
                                strokeWidth={1.5}
                                className={cn(
                                    end ? 'fill-(--art-ink,var(--primary))' : 'fill-card',
                                    end
                                        ? 'stroke-(--art-ink,var(--primary))'
                                        : on
                                          ? 'stroke-(--art-ink,var(--primary))/60'
                                          : 'stroke-border',
                                )}
                            />
                        </g>
                    )
                }
                return (
                    <g key={index}>
                        {end && (
                            <rect
                                x={node.x - 8}
                                y={node.y - 8}
                                width={NODE_W + 16}
                                height={NODE_H + 16}
                                className="fill-(--art-ink,var(--primary))/15 [rx:calc(var(--radius-node)+8px)]"
                            />
                        )}
                        <rect
                            x={node.x}
                            y={node.y}
                            width={NODE_W}
                            height={NODE_H}
                            strokeWidth={1}
                            className={cn(
                                '[rx:var(--radius-node)]',
                                end ? 'fill-(--art-ink,var(--primary)) stroke-(--art-ink,var(--primary))' : 'fill-card',
                                !end && (on ? 'stroke-(--art-ink,var(--primary))/50' : 'stroke-border'),
                            )}
                        />
                        <circle
                            cx={node.x + 14}
                            cy={cy}
                            r={4}
                            className={end ? 'fill-primary-foreground' : on ? 'fill-(--art-ink,var(--primary))' : 'fill-muted-foreground'}
                        />
                        <rect
                            x={node.x + 26}
                            y={cy - 1.5}
                            width={end ? 30 : 24}
                            height={3}
                            className={end ? 'fill-primary-foreground' : 'fill-muted-foreground/40'}
                        />
                    </g>
                )
            })}
        </svg>
    )
}

export interface StreetRouteProps {
    seed?: number
    /** How many long avenues cross the map. */
    avenues?: number
    /** How many cross streets run about square to them. */
    streets?: number
    /** How many faint rings around the route's end; 0 for none. */
    rings?: number
    /** Whether the route from the start to the end is lit. */
    lit?: boolean
    /** Whether the lit route flows toward its end, a marker travelling along it. */
    flow?: boolean
    /** The route's ink, any CSS color. */
    color?: string
    className?: string
}

/** The end pin's size, against a pin 35 tall. */
const PIN = 1.5

/** A map pin standing with its tip on x, y. */
function pin(x: number, y: number): string {
    const at = (dx: number, dy: number) => `${(x + dx * PIN).toFixed(1)} ${(y + dy * PIN).toFixed(1)}`
    return `M${at(0, 0)} L${at(-9.5, -18.5)} A${String(11 * PIN)} ${String(11 * PIN)} 0 1 1 ${at(9.5, -18.5)} Z`
}

/** The streets' reach past the map's edges, so none ends inside the box. */
const REACH = 400

/**
 * Art for a sign-in screen's brand pane: a few streets of a city, long avenues at a slight angle
 * and cross streets about square to them with short side streets between, in the border's ink; and
 * one route along them lit in `color` (the theme's primary by default), from a dot to a pin with
 * faint rings around it, flowing toward the pin while a marker travels it. `seed` picks the city
 * and the route, the same every time; `avenues` and `streets` how many, and `rings`, `lit` and
 * `flow` take parts away. Motion stops when the system or the app asks for less, or with
 * `flow={false}`. It fills its box, centered.
 */
export function StreetRoute({
    seed = 5,
    avenues: avenueCount = 6,
    streets: streetCount = 5,
    rings = 3,
    lit = true,
    flow = true,
    color,
    className,
}: StreetRouteProps) {
    const map = useMemo(() => streetMap(seed, { avenues: avenueCount, streets: streetCount }), [seed, avenueCount, streetCount])
    const line = (points: readonly (readonly [number, number])[]) =>
        points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
    const route = line(map.route)
    const [startX, startY] = map.route[0]
    const [endX, endY] = map.route[map.route.length - 1]
    return (
        <svg
            data-slot="street-route"
            viewBox={`0 0 ${String(WIDE)} ${String(HIGH)}`}
            preserveAspectRatio="xMidYMid slice"
            aria-hidden
            style={inkStyle(color)}
            className={cn('size-full', className)}
        >
            {map.avenues.map((avenue, index) => (
                <path
                    key={`avenue-${String(index)}`}
                    d={line([
                        [avenue.at - avenue.slope * REACH, -REACH],
                        [avenue.at + avenue.slope * (HIGH + REACH), HIGH + REACH],
                    ])}
                    fill="none"
                    strokeWidth={4}
                    className="stroke-border"
                />
            ))}
            {map.streets.map((street, index) => (
                <path
                    key={`street-${String(index)}`}
                    d={line([
                        [-REACH, street.at - street.slope * REACH],
                        [WIDE + REACH, street.at + street.slope * (WIDE + REACH)],
                    ])}
                    fill="none"
                    strokeWidth={2.5}
                    className="stroke-border"
                />
            ))}
            {map.sides.map(([x1, y1, x2, y2], index) => (
                <path
                    key={`side-${String(index)}`}
                    d={line([
                        [x1, y1],
                        [x2, y2],
                    ])}
                    fill="none"
                    strokeWidth={1.5}
                    className="stroke-border/70"
                />
            ))}
            {lit &&
                Array.from({ length: Math.max(0, Math.round(rings)) }, (_, ring) => 44 + ring * 48).map((radius) => (
                    <circle
                        key={radius}
                        cx={endX}
                        cy={endY}
                        r={radius}
                        fill="none"
                        strokeWidth={1.5}
                        className="stroke-(--art-ink,var(--primary))/30"
                    />
                ))}
            {lit && (
                <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <path d={route} strokeWidth={20} className="stroke-(--art-ink,var(--primary))/15" />
                    <path d={route} strokeWidth={5} className="stroke-(--art-ink,var(--primary))/50" />
                    {flow && (
                        <>
                            <path
                                d={route}
                                strokeWidth={5}
                                strokeDasharray="14 10"
                                className="animate-[line-flow_1.6s_linear_infinite] stroke-(--art-ink,var(--primary))"
                            />
                            <path
                                d={route}
                                pathLength={100}
                                strokeWidth={20}
                                strokeDasharray="0 100"
                                className="animate-[route-travel_7s_linear_infinite] stroke-(--art-ink,var(--primary))"
                            />
                            <path
                                d={route}
                                pathLength={100}
                                strokeWidth={9}
                                strokeDasharray="0 100"
                                className="animate-[route-travel_7s_linear_infinite] stroke-card"
                            />
                        </>
                    )}
                </g>
            )}
            <circle
                cx={startX}
                cy={startY}
                r={10}
                strokeWidth={4}
                className={cn('fill-card', lit ? 'stroke-(--art-ink,var(--primary))' : 'stroke-border')}
            />
            <path d={pin(endX, endY)} className={lit ? 'fill-(--art-ink,var(--primary))' : 'fill-border'} />
            <circle cx={endX} cy={endY - PIN * 24} r={PIN * 4.5} className="fill-card" />
        </svg>
    )
}

export interface ContoursProps {
    seed?: number
    /** How many contour lines, from the lowest to the highest. */
    levels?: number
    /** How many hills the country has, the tallest in the middle. */
    hills?: number
    /** Whether the line ringing the summit is lit, with a dot on the summit. */
    lit?: boolean
    /** Whether a faint grid of meridians and parallels lies under the lines. */
    grid?: boolean
    /** The lit line's ink, any CSS color. */
    color?: string
    className?: string
}

/** The grid's step, in the map's units. */
const GRATICULE = 80

/**
 * Art for a sign-in screen's brand pane, for a service about places: a quiet contour map of a few
 * soft hills, the lines in the border's ink growing stronger toward the tops over a faint grid of
 * meridians and parallels, and the line ringing the summit lit in `color` (the theme's primary by
 * default) with a dot on the summit. `seed` picks the country, the same every time; `levels` and
 * `hills` how many, and `lit` and `grid` take parts away. It holds still. It fills its box to the
 * edges, centered on the summit's middle third.
 */
export function Contours({ seed = 9, levels = 9, hills = 4, lit = true, grid = true, color, className }: ContoursProps) {
    const map = useMemo(() => contourMap(seed, { levels, hills }), [seed, levels, hills])
    const count = map.levels.length
    const [summitX, summitY] = map.summit
    return (
        <svg
            data-slot="contours"
            viewBox={`0 0 ${String(WIDE)} ${String(HIGH)}`}
            preserveAspectRatio="xMidYMid slice"
            aria-hidden
            style={inkStyle(color)}
            className={cn('size-full', className)}
        >
            {grid && (
                <g strokeWidth={1} className="stroke-border/40">
                    {Array.from({ length: Math.floor(WIDE / GRATICULE) + 1 }, (_, index) => (
                        <line key={`x-${String(index)}`} x1={index * GRATICULE} y1={-HIGH} x2={index * GRATICULE} y2={2 * HIGH} />
                    ))}
                    {Array.from({ length: Math.floor(HIGH / GRATICULE) + 1 }, (_, index) => (
                        <line key={`y-${String(index)}`} x1={-WIDE} y1={index * GRATICULE} x2={2 * WIDE} y2={index * GRATICULE} />
                    ))}
                </g>
            )}
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {map.levels.map((path, index) =>
                    lit && index === map.lit ? null : (
                        <path
                            key={index}
                            d={path}
                            strokeWidth={index % 3 === 2 ? 2 : 1.25}
                            className="stroke-border"
                            // Higher lines stand out more, as a relief shades toward its tops.
                            strokeOpacity={0.45 + (0.55 * (index + 1)) / count}
                        />
                    ),
                )}
                {lit && count > 0 && (
                    <>
                        <path d={map.levels[map.lit]} strokeWidth={8} className="stroke-(--art-ink,var(--primary))/15" />
                        <path d={map.levels[map.lit]} strokeWidth={2.5} className="stroke-(--art-ink,var(--primary))" />
                    </>
                )}
            </g>
            {lit && (
                <>
                    <circle cx={summitX} cy={summitY} r={16} className="fill-(--art-ink,var(--primary))/15" />
                    <circle cx={summitX} cy={summitY} r={6} className="fill-(--art-ink,var(--primary))" />
                </>
            )}
        </svg>
    )
}
