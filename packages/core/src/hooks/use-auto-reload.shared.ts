/** Why a page reloads itself: a new build was deployed, or it has run its longest. */
export type ReloadReason = 'build' | 'age'

/** Why a page should reload: the build deployed is known and differs from the one running, or it has run its longest. */
export function reloadReason({ build, deployed, aged }: { build?: string; deployed?: string; aged: boolean }): ReloadReason | undefined {
    if (build !== undefined && deployed !== undefined && deployed !== build) return 'build'
    return aged ? 'age' : undefined
}
