/** A dot's size by how many links it has: more links, a larger dot. */
export function dotSize(links: number): number {
    return Math.round(8 + Math.min(14, Math.sqrt(links) * 4))
}
