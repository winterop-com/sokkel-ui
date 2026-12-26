import type { GraphLink } from './use-node-graph'
import type { PipelineStep } from './PipelineGraph'

/** The edges of a set of steps. There is one edge to a step from each step that it needs. */
export function stepLinks(steps: readonly PipelineStep[]): GraphLink[] {
    return steps.flatMap((step) => step.needs.map((need) => ({ source: need, target: step.code })))
}
