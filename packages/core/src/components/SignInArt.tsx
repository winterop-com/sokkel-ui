'use client'

import { useMemo, type CSSProperties } from 'react'

import { cn } from '../lib/cn'
import { type FlowEdge, type FlowNode, HIGH, NODE_H, NODE_W, WIDE, flowGraph, levelHeights, seeded } from './SignInArt.shared'

export { flowGraph, levelHeights, seeded } from './SignInArt.shared'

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
