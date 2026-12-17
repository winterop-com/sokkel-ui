/** The places split into the groups given, the last taking what is left; one group when they do not add up. */
export function codeGroups(length: number, groups: readonly number[] | undefined): number[][] {
    const sizes = groups !== undefined && groups.length > 0 && groups.reduce((sum, size) => sum + size, 0) === length ? groups : [length]
    let next = 0
    return sizes.map((size) => Array.from({ length: size }, () => next++))
}

/** The separators a code is written with, which a paste leaves out: spaces and the dashes. */
const CODE_SEPARATORS = /[\s\-\u2010-\u2015\u2212]/gu

/**
 * A pasted code without the separators it is written with ("123 456", "123-456"), so its characters
 * fill the places; a paste with any other character the places do not take is still refused whole.
 */
export function codeFromPaste(pasted: string): string {
    return pasted.replace(CODE_SEPARATORS, '')
}
