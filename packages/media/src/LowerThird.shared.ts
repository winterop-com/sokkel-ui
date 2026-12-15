/**
 * The accent a title over a video is drawn in: the theme's own on the picture's dark ground, or a
 * tone, as plain news, a warning or bad news. Each ink reads at 4.5:1 on the terminal ground in every
 * theme, which the status inks for good news do not.
 */
export type VideoOverlayTone = 'primary' | 'neutral' | 'warning' | 'critical'

/** The tones a title over a video takes, in order. */
export const VIDEO_OVERLAY_TONES: readonly VideoOverlayTone[] = ['primary', 'neutral', 'warning', 'critical']

/** Each tone's mark (a bar, a segment) and its ink (a kicker, a title), on the terminal ground. */
export const VIDEO_OVERLAY_TONE_CLASSES: Record<VideoOverlayTone, { mark: string; ink: string }> = {
    primary: { mark: 'bg-terminal-accent', ink: 'text-terminal-accent' },
    neutral: { mark: 'bg-terminal-muted', ink: 'text-terminal-foreground' },
    warning: { mark: 'bg-terminal-warning', ink: 'text-terminal-warning' },
    critical: { mark: 'bg-terminal-critical', ink: 'text-terminal-critical' },
}

/** The sizes a title over a video comes in, `md` its ordinary one. */
export type VideoOverlaySize = 'sm' | 'md' | 'lg'

/** The sizes a title over a video comes in, in order. */
export const VIDEO_OVERLAY_SIZES: readonly VideoOverlaySize[] = ['sm', 'md', 'lg']

/** Whether `seconds` falls in the span from `from` up to, not into, `to`; either end left open runs on. */
export function inSpan(seconds: number, from: number | undefined, to: number | undefined): boolean {
    return seconds >= (from ?? 0) && (to === undefined || seconds < to)
}
