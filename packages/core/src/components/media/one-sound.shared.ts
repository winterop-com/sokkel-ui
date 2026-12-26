import type { SoundHolder } from './one-sound'

let holder: SoundHolder | null = null

/**
 * Takes the sound for `claimant` and pauses its previous holder. The result is a function that
 * releases the sound. If another holder has claimed the sound since then, the release does nothing.
 * Thus a player that a claim paused cannot take the sound back with a late release. A second claim
 * by the current holder pauses nothing.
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

/** The current holder of the sound, or null when there is none. */
export function soundHolder(): SoundHolder | null {
    return holder
}
