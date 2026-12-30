import type { CSSProperties } from 'react'

/** The inks that a viewer can choose for captions, each a `--caption-*` token. */
export type CaptionColor = 'white' | 'yellow' | 'green' | 'cyan' | 'magenta'

/** The background of caption text: none, a translucent box, or a solid box. */
export type CaptionBackground = 'none' | 'translucent' | 'solid'

/** What makes caption text clear on a bright picture: an outline, a drop shadow, or nothing. */
export type CaptionEdge = 'outline' | 'shadow' | 'none'

/** How captions look. */
export interface CaptionStyle {
    /** The size of the text as a share of the usual size (`--caption-size`). 1 is the usual size, and 0.5 is half of it. */
    size: number
    color: CaptionColor
    background: CaptionBackground
    edge: CaptionEdge
}

/**
 * A viewer's choices for captions, which are kept between videos: how the captions look and which
 * track is on. `track` is the key of the chosen track (`captionTrackKey`), and null when captions
 * are off. It is absent while the viewer has not chosen a track, and then the track marked
 * `default` shows.
 */
export interface CaptionSettings extends CaptionStyle {
    track?: string | null
}

/** The sizes in the captions menu, as shares of the usual size. */
export const CAPTION_SIZES: readonly number[] = [0.5, 0.75, 1, 1.5, 2]
export const CAPTION_COLORS: readonly CaptionColor[] = ['white', 'yellow', 'green', 'cyan', 'magenta']
export const CAPTION_BACKGROUNDS: readonly CaptionBackground[] = ['none', 'translucent', 'solid']
export const CAPTION_EDGES: readonly CaptionEdge[] = ['outline', 'shadow', 'none']

/** The library's default look for captions: outlined words on the picture, with no box. */
export const CAPTION_STYLE: CaptionStyle = { size: 1, color: 'white', background: 'none', edge: 'outline' }

/**
 * The key under which `VideoPlayer` keeps a viewer's caption settings, after the app's prefix. It
 * is not used when the app gives the player a store.
 */
export const CAPTIONS_KEY = 'video.captions'

/** The smallest and largest share of the usual size a kept setting may ask for. */
const SMALLEST = 0.25
const LARGEST = 4

const isSize = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value >= SMALLEST && value <= LARGEST
const oneOf =
    <T extends string>(options: readonly T[]) =>
    (value: unknown): value is T =>
        typeof value === 'string' && (options as readonly string[]).includes(value)
const isColor = oneOf(CAPTION_COLORS)
const isBackground = oneOf(CAPTION_BACKGROUNDS)
const isEdge = oneOf(CAPTION_EDGES)

/** Whether a stored value can be read as caption settings. It must be an object, with any fields. */
export function isCaptionChoice(value: unknown): value is Partial<CaptionSettings> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * The settings that the captions use. Each field is the viewer's choice if the player still offers
 * it. Otherwise it is the app's default, and then the library's default. A stored field from an
 * older version, or one that was changed by hand, can have a value that is not an option. Only that
 * field then uses its default, so that one incorrect field never loses the others.
 */
export function captionSettings(chosen: unknown, defaults: Partial<CaptionStyle> = {}): CaptionSettings {
    const base: CaptionStyle = {
        size: isSize(defaults.size) ? defaults.size : CAPTION_STYLE.size,
        color: isColor(defaults.color) ? defaults.color : CAPTION_STYLE.color,
        background: isBackground(defaults.background) ? defaults.background : CAPTION_STYLE.background,
        edge: isEdge(defaults.edge) ? defaults.edge : CAPTION_STYLE.edge,
    }
    if (!isCaptionChoice(chosen)) return base
    const settings: CaptionSettings = {
        size: isSize(chosen.size) ? chosen.size : base.size,
        color: isColor(chosen.color) ? chosen.color : base.color,
        background: isBackground(chosen.background) ? chosen.background : base.background,
        edge: isEdge(chosen.edge) ? chosen.edge : base.edge,
    }
    if (chosen.track === null || typeof chosen.track === 'string') settings.track = chosen.track
    return settings
}

/**
 * The key that identifies a stored track. It is the track's language when it has one, so that the
 * next video uses the same language. Otherwise it is its label.
 */
export function captionTrackKey(track: { label: string; lang?: string }): string {
    return track.lang !== undefined && track.lang !== '' ? track.lang : track.label
}

/**
 * The index of the track in `tracks` to show. It is the track that the viewer chose, by its key, or
 * else by the language in the key, so that `en` finds `en-GB`. When the viewer turned captions off,
 * no track shows. The track marked `default` shows when the viewer has not chosen one, or when the
 * chosen one is not available here. -1 is none.
 */
export function chosenCaptionTrack(
    tracks: readonly { label: string; lang?: string; default?: boolean }[],
    track: string | null | undefined,
): number {
    if (track === null) return -1
    if (track !== undefined) {
        const exact = tracks.findIndex((one) => captionTrackKey(one) === track)
        if (exact >= 0) return exact
        const language = track.split('-')[0].toLowerCase()
        const near = tracks.findIndex((one) => one.lang !== undefined && one.lang.split('-')[0].toLowerCase() === language)
        if (near >= 0) return near
    }
    return tracks.findIndex((one) => one.default === true)
}

/** A token as a CSS value. */
const token = (name: string) => `var(--${name})`

/** The edge as a text shadow, sized by the text so it holds at every caption size. */
function shadowOf(edge: CaptionEdge): string {
    const ink = token('caption-edge')
    if (edge === 'none') return 'none'
    if (edge === 'shadow') {
        return `0.05em 0.07em 0.1em color-mix(in oklab, ${ink} 90%, transparent), 0 0 0.35em color-mix(in oklab, ${ink} 55%, transparent)`
    }
    const width = 'max(1px, 0.055em)'
    const ring = [
        `calc(-1 * ${width}) 0`,
        `${width} 0`,
        `0 calc(-1 * ${width})`,
        `0 ${width}`,
        `calc(-0.7 * ${width}) calc(-0.7 * ${width})`,
        `calc(0.7 * ${width}) calc(-0.7 * ${width})`,
        `calc(-0.7 * ${width}) calc(0.7 * ${width})`,
        `calc(0.7 * ${width}) calc(0.7 * ${width})`,
    ].map((offset) => `${offset} 0 ${ink}`)
    return [...ring, `0 0.05em 0.15em color-mix(in oklab, ${ink} 85%, transparent)`].join(', ')
}

function groundOf(background: CaptionBackground): string {
    if (background === 'none') return 'transparent'
    if (background === 'translucent') return `color-mix(in oklab, ${token('caption-ground')} 62%, transparent)`
    return token('caption-ground')
}

/**
 * The CSS for a cue. `text` is for its lines, with its ink and its edge. Their size depends on the
 * player's width, because the player is a size container, and is never below `--caption-size-min`.
 * `box` is for the words of each line, with the background behind them. Every color is a token, so
 * that a theme can change it.
 */
export function captionCss(style: CaptionStyle): { text: CSSProperties; box: CSSProperties } {
    return {
        text: {
            fontSize: `max(${token('caption-size-min')}, calc(${token('caption-size')} * ${String(style.size)}))`,
            lineHeight: 1.35,
            fontWeight: 'var(--font-weight-medium)',
            color: token(`caption-${style.color}`),
            textShadow: shadowOf(style.edge),
        },
        box: { backgroundColor: groundOf(style.background) },
    }
}

const CUE_REFERENCES: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: '\u00a0',
    lrm: '\u200e',
    rlm: '\u200f',
}

/** The text outside the tags, read one time. A `<` that nothing closes is text. */
function withoutTags(raw: string): string {
    let text = ''
    let at = 0
    for (;;) {
        const open = raw.indexOf('<', at)
        const close = open < 0 ? -1 : raw.indexOf('>', open)
        if (close < 0) return text + raw.slice(at)
        text += raw.slice(at, open)
        at = close + 1
    }
}

/**
 * The words of a WebVTT cue: its text without the tags, and with its character references read
 * (`&amp;`, `&#39;`). It reads each reference one time, so `&amp;lt;` is `&lt;`. A reference that it
 * does not know stays as written.
 */
export function cueText(raw: string): string {
    return withoutTags(raw).replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,4}));/gi, (written, decimal, hex, name) => {
        if (name !== undefined) return CUE_REFERENCES[name] ?? written
        const code = decimal === undefined ? Number.parseInt(hex, 16) : Number(decimal)
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : written
    })
}
