/**
 * The data of a step that is necessary to find a loop: its code and the codes of the steps that it needs. A
 * `PipelineStep` is also such a step.
 */
export interface StepNeeds {
    code: string
    needs: readonly string[]
}

/**
 * The loop that a new edge from `source` to `target` would close. The result is the codes on the shortest
 * path from `target` to `source`, and the new edge then connects `source` to `target`. The result is only
 * `[source]` when the edge would connect a step to itself, and null when the edge closes no loop.
 */
export function cyclePath(steps: readonly StepNeeds[], source: string, target: string): string[] | null {
    if (source === target) return [source]
    const after = new Map<string, string[]>()
    for (const step of steps) for (const need of step.needs) after.set(need, [...(after.get(need) ?? []), step.code])
    const from = new Map<string, string | null>([[target, null]])
    const queue = [target]
    for (let head = 0; head < queue.length; head += 1) {
        const at = queue[head] as string
        if (at === source) {
            const path: string[] = []
            for (let back: string | null = at; back !== null; back = from.get(back) ?? null) path.unshift(back)
            return path
        }
        for (const next of after.get(at) ?? []) {
            if (from.has(next)) continue
            from.set(next, at)
            queue.push(next)
        }
    }
    return null
}

/** Whether an edge from `source` to `target` would close a loop, because a path already goes from `target` to `source`. */
export function wouldCycle(steps: readonly StepNeeds[], source: string, target: string): boolean {
    return cyclePath(steps, source, target) !== null
}
