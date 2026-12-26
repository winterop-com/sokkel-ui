import type { Check, CheckNode, CheckStatus } from './CheckList'

const SEVERITY: Record<CheckStatus, number> = { ok: 0, warn: 1, fail: 2 }

/**
 * The checks as a tree of two levels, by the `group` of each check. A check goes below the
 * top-level check that its groups lead to, also through the group of a group. A check stays at the
 * top level when its group is not in the list, or when its groups form a circle. The order does not
 * change.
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

/** The worst status of some checks. It is `ok` when there are none. */
export function worstStatus(checks: readonly Check[]): CheckStatus {
    return checks.reduce<CheckStatus>((worst, check) => (SEVERITY[check.status] > SEVERITY[worst] ? check.status : worst), 'ok')
}
