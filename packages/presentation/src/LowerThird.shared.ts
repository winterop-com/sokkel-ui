/**
 * The accent of a title on a video. `primary` is the theme's own accent on the dark background of the
 * picture. The other tones are for neutral news, a warning or bad news. The contrast of each ink on the
 * terminal background is 4.5:1 or more in every theme. The status inks for good news do not have this
 * contrast.
 */
export type VideoOverlayTone = 'primary' | 'neutral' | 'warning' | 'critical'

/** The tones of a title on a video, in order. */
export const VIDEO_OVERLAY_TONES: readonly VideoOverlayTone[] = ['primary', 'neutral', 'warning', 'critical']

/** The mark of each tone (a bar, a segment) and its ink (a kicker, a title), on the terminal background. */
export const VIDEO_OVERLAY_TONE_CLASSES: Record<VideoOverlayTone, { mark: string; ink: string }> = {
    primary: { mark: 'bg-terminal-accent', ink: 'text-terminal-accent' },
    neutral: { mark: 'bg-terminal-muted', ink: 'text-terminal-foreground' },
    warning: { mark: 'bg-terminal-warning', ink: 'text-terminal-warning' },
    critical: { mark: 'bg-terminal-critical', ink: 'text-terminal-critical' },
}

/** The sizes of a title on a video. `md` is the normal size. */
export type VideoOverlaySize = 'sm' | 'md' | 'lg'

/** The sizes of a title on a video, in order. */
export const VIDEO_OVERLAY_SIZES: readonly VideoOverlaySize[] = ['sm', 'md', 'lg']

/**
 * Whether `seconds` is in the span from `from` up to but not including `to`. A span without one of them has
 * no limit at that end.
 */
export function inSpan(seconds: number, from: number | undefined, to: number | undefined): boolean {
    return seconds >= (from ?? 0) && (to === undefined || seconds < to)
}
