/**
 * How many rows fit a room, given each row's bottom edge from the room's top and the height of the
 * line saying how many more there are: every row when all fit and nothing is left out beyond them
 * (`more` 0), else as many as fit above that line.
 */
export function rowsThatFit(bottoms: readonly number[], room: number, line: number, more = 0): number {
    const last = bottoms.at(-1)
    if (more <= 0 && (last === undefined || last <= room + 0.5)) return bottoms.length
    const fits = bottoms.findIndex((bottom) => bottom > room - line + 0.5)
    return fits < 0 ? bottoms.length : fits
}
