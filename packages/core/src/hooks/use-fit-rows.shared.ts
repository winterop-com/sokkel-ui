/**
 * The number of rows that fit in a space. `bottoms` holds the bottom edge of each row from the top
 * of the space. `line` is the height of the line that counts the hidden rows. If all rows fit and
 * there are no other hidden rows (`more` is 0), the result is every row. If not, it is the number
 * of rows that fit above that line.
 */
export function rowsThatFit(bottoms: readonly number[], room: number, line: number, more = 0): number {
    const last = bottoms.at(-1)
    if (more <= 0 && (last === undefined || last <= room + 0.5)) return bottoms.length
    const fits = bottoms.findIndex((bottom) => bottom > room - line + 0.5)
    return fits < 0 ? bottoms.length : fits
}
