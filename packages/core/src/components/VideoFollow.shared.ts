import type { WordsPart, WordMessages } from '../lib/words'
import type { PictureRegion } from './media/video-picture'
import type { VideoFollowWords } from './VideoFollow'

export const VIDEO_FOLLOW_WORDS: VideoFollowWords = {
    following: (name) => `Following ${name}`,
    lost: (name) => `Lost ${name}`,
    release: 'Stop following',
}

/** Where a catalog holds a video follow banner's words, and the arguments its phrases name. */
export const VIDEO_FOLLOW_PART: WordsPart<VideoFollowWords> = {
    id: 'videoFollow',
    words: VIDEO_FOLLOW_WORDS,
    args: { following: 'name', lost: 'name' },
}

/** A video follow banner's phrases as ICU messages in English, for the catalog. */
export const VIDEO_FOLLOW_MESSAGES: WordMessages<VideoFollowWords> = {
    following: 'Following {name}',
    lost: 'Lost {name}',
}

/** The smallest share of the picture the view comes in to. */
const CLOSEST = 0.2

/**
 * The part of the picture that a view shows around a box. It is `room` times the larger side of the
 * box, but at least a fifth of the picture and at most the full picture. The box is in its center,
 * and the part stays inside the picture.
 */
export function followRegion(box: PictureRegion, room: number): PictureRegion {
    const size = Math.min(1, Math.max(CLOSEST, Math.max(box.w, box.h) * room))
    const inside = (middle: number) => Math.min(1 - size, Math.max(0, middle - size / 2))
    return { x: inside(box.x + box.w / 2), y: inside(box.y + box.h / 2), w: size, h: size }
}
