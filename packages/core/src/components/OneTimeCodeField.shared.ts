/** The places split into the groups given, the last taking what is left; one group when they do not add up. */
export function codeGroups(length: number, groups: readonly number[] | undefined): number[][] {
    const sizes = groups !== undefined && groups.length > 0 && groups.reduce((sum, size) => sum + size, 0) === length ? groups : [length]
    let next = 0
    return sizes.map((size) => Array.from({ length: size }, () => next++))
}
