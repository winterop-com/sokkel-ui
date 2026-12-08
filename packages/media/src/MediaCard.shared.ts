import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { MediaCardWords } from './MediaCard'

export const MEDIA_CARD_WORDS: MediaCardWords = {
    play: 'Play',
    playing: 'Now playing',
    menu: 'More actions',
    watched: (percent) => `${String(percent)}% watched`,
    drag: (title) => `Drag ${title}`,
}

/** Where a catalog holds a media card's words, and the arguments its phrases name. */
export const MEDIA_CARD_PART: WordsPart<MediaCardWords> = {
    id: 'mediaCard',
    words: MEDIA_CARD_WORDS,
    args: { watched: 'percent', drag: 'title' },
}

/** A media card's phrases as ICU messages in English, for the catalog. */
export const MEDIA_CARD_MESSAGES: WordMessages<MediaCardWords> = { watched: '{percent}% watched', drag: 'Drag {title}' }
