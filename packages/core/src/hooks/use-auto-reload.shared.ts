/** Why a page reloads itself: a new build is deployed, or the page reached its maximum age. */
export type ReloadReason = 'build' | 'age'

/**
 * Why a page must reload. The deployed build is known and differs from the current one, or the page
 * reached its maximum age.
 */
export function reloadReason({ build, deployed, aged }: { build?: string; deployed?: string; aged: boolean }): ReloadReason | undefined {
    if (build !== undefined && deployed !== undefined && deployed !== build) return 'build'
    return aged ? 'age' : undefined
}
