import { type ArtworkCover, drawCover } from './cover-seed'
import type { MediaSessionDrawing } from './media-session'

export { ARTWORK_HUES, ARTWORK_MOTIFS, coverFor, seedHash } from './cover-seed'

/**
 * A drawn cover as the operating system's media session takes artwork (`useMediaSession`): drawn on
 * a canvas at each size it asks for, in the hues the page's theme gives the tokens as it is drawn,
 * keyed by the cover so the same cover is not told again.
 */
export function coverArtwork(cover: ArtworkCover): MediaSessionDrawing {
    return {
        key: `cover:${cover.motif}:${cover.from}:${cover.to}`,
        draw: (context, size) => {
            withPaint((paint) => {
                drawCover(context, cover, size, paint)
            })
        },
    }
}

/**
 * Runs `draw` with a function that turns a token into the color the page resolves it to, read from
 * an element put in the page for as long as it runs, so the theme on the root applies.
 */
function withPaint(draw: (paint: (token: string) => string) => void) {
    const probe = document.createElement('span')
    probe.hidden = true
    document.body.append(probe)
    const seen = new Map<string, string>()
    try {
        draw((token) => {
            const known = seen.get(token)
            if (known !== undefined) return known
            probe.style.color = token
            const color = getComputedStyle(probe).color
            seen.set(token, color)
            return color
        })
    } finally {
        probe.remove()
    }
}
