/**
 * Lyrics as lines, from LRC or plain text. In LRC, one or more stamps before a line give its times,
 * `[mm:ss.xx]`. The text can also have metadata tags such as `[ar:Ada]`, and an `[offset:+250]` in
 * milliseconds that moves every line earlier. The functions are pure, so the line for a position has tests,
 * and `Lyrics` only draws it.
 */

/** One line. If the lyrics are timed, it also has the second at which it starts. */
export interface LyricLine {
    text: string
    /** The number of seconds from the start. It is absent for lyrics without times. */
    time?: number
}

export interface ParsedLyrics {
    /**
     * The lines. Timed lines are in the order of the song. Lines without times are in the order of the text,
     * with the blank lines between verses.
     */
    lines: readonly LyricLine[]
    /** Whether the lines follow the music. This is so when at least one line starts after the start of the song. */
    timed: boolean
    /**
     * The metadata tags, with keys in lower case: `ti` for the title, `ar` for the artist, `al` for the
     * album, `length`, `offset` and the others.
     */
    tags: Readonly<Record<string, string>>
}

/** The tags LRC defines; a bracketed line with another name, such as `[Chorus: Ada]`, is a line of the lyrics. */
const TAGS = new Set(['ti', 'ar', 'al', 'au', 'by', 're', 've', 'tool', 'length', 'offset', 'la', 'lang', '#'])

const TAG = /^\[([A-Za-z#]+)\s*:(.*)\]$/

/**
 * `[m:ss]` with an optional fraction after a point or a colon (`[01:02.5]`, `[01:02.50]`,
 * `[01:02:500]`), or with hours before, `[h:mm:ss.xx]`, whose fraction follows a point.
 */
const STAMP = /^\[(?:(\d+):(\d{1,2}):(\d{1,2})\.(\d+)|(\d+):(\d{1,2})(?:[.:](\d+))?)\]\s*/

/** A word's own time in enhanced LRC, `<01:02.50>`, dropped from the text. */
const WORD_STAMP = /<(?:\d+:)?\d+:\d{1,2}(?:[.:]\d+)?>\s*/g

/** The seconds a stamp says; the fraction is decimal, so `.5` is half a second. */
function secondsOf(match: RegExpExecArray): number {
    const [, hours, hourMinutes, hourSeconds, hourFraction, minutes, seconds, fraction] = match
    const decimal = (digits: string | undefined) => (digits === undefined ? 0 : Number(`0.${digits}`))
    if (hours !== undefined) return Number(hours) * 3600 + Number(hourMinutes) * 60 + Number(hourSeconds) + decimal(hourFraction)
    return Number(minutes) * 60 + Number(seconds) + decimal(fraction)
}

/** `lines` with blank runs closed up to one blank line and none at either end. */
function settle(lines: LyricLine[]): LyricLine[] {
    const kept: LyricLine[] = []
    for (const line of lines) {
        if (line.text === '' && (kept.length === 0 || kept[kept.length - 1].text === '')) continue
        kept.push(line)
    }
    while (kept.length > 0 && kept[kept.length - 1].text === '') kept.pop()
    return kept
}

/**
 * Reads lyrics from `text`. A line can have more than one stamp, `[00:12.00][01:30.00] the chorus`, and then
 * occurs at each of these times.
 *
 * When at least one line starts after the start of the song, the lyrics are timed. The result then has the
 * lines with stamps in the order of the song, moved by the `offset` tag, and no lines without stamps. In all
 * other cases, the lyrics are not timed. The result has every line in the order of the text. This is so for
 * plain text, and for LRC whose stamps are all zero.
 */
export function parseLyrics(text: string): ParsedLyrics {
    const tags: Record<string, string> = {}
    const stamped: { text: string; time: number; order: number }[] = []
    const plain: LyricLine[] = []
    for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim()
        const tag = TAG.exec(line)
        if (tag !== null && TAGS.has(tag[1].toLowerCase())) {
            tags[tag[1].toLowerCase()] = tag[2].trim()
            continue
        }
        const times: number[] = []
        let rest = line
        for (let match = STAMP.exec(rest); match !== null; match = STAMP.exec(rest)) {
            times.push(secondsOf(match))
            rest = rest.slice(match[0].length)
        }
        const words = rest.replace(WORD_STAMP, '').trim()
        plain.push({ text: words })
        for (const time of times) stamped.push({ text: words, time, order: stamped.length })
    }
    const timed = stamped.some((line) => line.time > 0)
    if (!timed) return { lines: settle(plain), timed: false, tags }
    const offset = Number(tags.offset ?? 0) / 1000
    const lines = stamped
        .toSorted((one, other) => one.time - other.time || one.order - other.order)
        .map((line) => ({ text: line.text, time: Math.max(0, line.time - (Number.isFinite(offset) ? offset : 0)) }))
    return { lines, timed: true, tags }
}

/**
 * The index of the current line at `position`: the last line that has started. It is -1 before the first
 * line, and for lyrics without times.
 */
export function lyricLineAt(lines: readonly LyricLine[], position: number): number {
    let found = -1
    for (let index = 0; index < lines.length; index += 1) {
        const time = lines[index].time
        if (time === undefined) continue
        if (time > position) break
        found = index
    }
    return found
}
