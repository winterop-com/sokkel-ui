import type { Check, CheckNode, CheckStatus } from './CheckList'

const SEVERITY: Record<CheckStatus, number> = { ok: 0, warn: 1, fail: 2 }

/**
 * The checks as a two-level tree by each check's `group`: a check nests under the top-level check
 * its groups lead up to, a group's group included. A check naming a group that is not in the list,
 * or whose groups run in a circle, stays at the top level rather than being dropped, and the order
 * is the order given.
 */
export function checkTree(checks: readonly Check[]): CheckNode[] {
    const byName = new Map(checks.map((check) => [check.name, check]))
    const parent = (check: Check) => (check.group === undefined || check.group === check.name ? undefined : byName.get(check.group))
    const top = (check: Check): Check | undefined => {
        const seen = new Set([check.name])
        for (let up = parent(check); up !== undefined;) {
            if (seen.has(up.name)) return undefined
            seen.add(up.name)
            const next = parent(up)
            if (next === undefined) return up
            up = next
        }
        return undefined
    }
    const homes = new Map(checks.map((check) => [check, top(check)]))
    const nodes = checks.filter((check) => homes.get(check) === undefined).map((check) => ({ check, children: [] as Check[] }))
    const byTop = new Map(nodes.map((node) => [node.check, node]))
    for (const check of checks) {
        const home = homes.get(check)
        if (home !== undefined) byTop.get(home)?.children.push(check)
    }
    return nodes
}

/** The worst status among some checks, `ok` for none. */
export function worstStatus(checks: readonly Check[]): CheckStatus {
    return checks.reduce<CheckStatus>((worst, check) => (SEVERITY[check.status] > SEVERITY[worst] ? check.status : worst), 'ok')
}
