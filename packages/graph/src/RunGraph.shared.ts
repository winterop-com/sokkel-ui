import type { GraphEdgeData } from './GraphEdge'
import type { GraphLink } from './use-node-graph'

/** The states a run has not reached yet, whose edges are drawn quiet. */
const AHEAD: ReadonlySet<string> = new Set(['queued', 'pending', 'waiting', 'skipped', 'cancelled'])

/** The states in which a step has an output for the next steps. */
export const PRODUCED: ReadonlySet<string> = new Set(['succeeded', 'completed_with_errors'])

/** The states in which a step can still read what an edge brings it. */
const READING: ReadonlySet<string> = new Set(['pending', 'queued', 'waiting', 'running'])

/** How an edge into a step is drawn: quiet toward a step not reached, darker into one running. */
function toneInto(status: string | undefined): GraphEdgeData['tone'] {
    if (status === undefined) return 'plain'
    if (status === 'running') return 'strong'
    return AHEAD.has(status) ? 'quiet' : 'plain'
}

/**
 * The look of an edge in a run, from the states of its two ends. The edge has the hue of the final state of
 * its source. It is dashed into a skipped step. It moves while a step that has an output feeds a step that
 * still runs. When a source gets its output, the edge shows one pulse into each step that can still read it.
 * With reduced motion, a moving edge is lit without movement, and there is no pulse.
 */
export function runLink(
    source: string | undefined,
    target: string | undefined,
    { handing, reduced }: { handing: boolean; reduced: boolean },
): Pick<GraphLink, 'tone' | 'tint' | 'dashed' | 'motion'> {
    const tint = source === undefined || AHEAD.has(source) || source === 'running' ? undefined : source
    const produced = source !== undefined && PRODUCED.has(source)
    const motion =
        !produced || target === undefined || !READING.has(target)
            ? undefined
            : handing && !reduced
              ? 'pulse'
              : target !== 'running'
                ? undefined
                : reduced
                  ? 'lit'
                  : 'flowing'
    return {
        tone: toneInto(target),
        dashed: target === 'skipped',
        ...(tint === undefined ? {} : { tint }),
        ...(motion === undefined ? {} : { motion }),
    }
}
