/**
 * Divides the places into the given groups, and the last group takes the rest. If the groups do not
 * agree with the length, there is only one group.
 */
export function codeGroups(length: number, groups: readonly number[] | undefined): number[][] {
    const sizes = groups !== undefined && groups.length > 0 && groups.reduce((sum, size) => sum + size, 0) === length ? groups : [length]
    let next = 0
    return sizes.map((size) => Array.from({ length: size }, () => next++))
}

/** The separators a code is written with, which a paste leaves out: spaces and the dashes. */
const CODE_SEPARATORS = /[\s\-\u2010-\u2015\u2212]/gu

/**
 * A pasted code without its separators ("123 456", "123-456"), so that its characters fill the
 * places. The field still refuses the full paste if it has another character that the places do not
 * take.
 */
export function codeFromPaste(pasted: string): string {
    return pasted.replace(CODE_SEPARATORS, '')
}
