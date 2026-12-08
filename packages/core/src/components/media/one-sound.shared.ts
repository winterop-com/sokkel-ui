import type { SoundHolder } from './one-sound'

let holder: SoundHolder | null = null

/**
 * Takes the sound for `claimant`, pausing whoever held it before, and returns a release that gives
 * it up. A release after another has claimed the sound does nothing, so a player paused by a
 * claim cannot take the sound back by releasing late, and claiming again while holding it pauses
 * nothing.
 */
export function claimSound(claimant: SoundHolder): () => void {
    const previous = holder
    holder = claimant
    if (previous !== null && previous !== claimant) {
        try {
            previous.pause()
        } catch {
            // A player that cannot be paused does not stop the new one being heard.
        }
    }
    return () => {
        if (holder === claimant) holder = null
    }
}

/** Who holds the sound now, if anyone. */
export function soundHolder(): SoundHolder | null {
    return holder
}
