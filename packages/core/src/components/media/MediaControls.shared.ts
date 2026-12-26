import type { MediaTone } from './MediaControls'

/** A control drawn over the picture. */
const ON_PICTURE =
    'text-terminal-foreground hover:bg-terminal-foreground/15 hover:text-terminal-foreground dark:hover:bg-terminal-foreground/15 aria-expanded:bg-terminal-foreground/15 aria-expanded:text-terminal-foreground'

/** The class of a ghost button for its tone. */
export function toneButton(tone: MediaTone): string | undefined {
    return tone === 'overlay' ? ON_PICTURE : undefined
}

/** How far one arrow key moves the position, in seconds. `SEEK_LARGE_STEP` is the distance for Page Up and Page Down. */
export const SEEK_STEP = 5

export const SEEK_LARGE_STEP = 30

/** The playback speeds that a speed menu offers by default, as multiples of normal speed. */
export const MEDIA_RATES: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]

/** A speed as the menu shows it, such as "1.25x". */
export function formatRate(rate: number): string {
    return `${String(rate)}x`
}
