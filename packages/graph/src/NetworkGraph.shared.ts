/** The size of a dot for its number of links. More links give a larger dot. */
export function dotSize(links: number): number {
    return Math.round(8 + Math.min(14, Math.sqrt(links) * 4))
}
