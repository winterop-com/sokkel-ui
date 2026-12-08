import type { WordsPart } from '../lib/words'
import type { EmojiPickerWords } from './EmojiPicker'

export { loadEmojiData, searchEmoji, EMOJI_GROUPS } from './emoji-data'

export const EMOJI_PICKER_WORDS: EmojiPickerWords = {
    search: 'Search',
    searchLabel: 'Search emoji',
    groups: {
        recent: 'Recent',
        smileys: 'Smileys and emotion',
        people: 'People and body',
        animals: 'Animals and nature',
        food: 'Food and drink',
        activities: 'Activities',
        travel: 'Travel and places',
        objects: 'Objects',
        symbols: 'Symbols',
        flags: 'Flags',
    },
    results: 'Search results',
    empty: 'No emoji found',
    loading: 'Loading emoji',
    failed: 'The emoji could not be loaded',
    retry: 'Try again',
    skinTone: 'Skin tone',
    tones: ['Default', 'Light', 'Medium-light', 'Medium', 'Medium-dark', 'Dark'],
    tabs: 'Emoji groups',
    label: 'Emoji',
}

/** Where a catalog holds an emoji picker's words: `emojiPicker.groups.recent`, `emojiPicker.tones.0`. */
export const EMOJI_PICKER_PART: WordsPart<EmojiPickerWords> = { id: 'emojiPicker', words: EMOJI_PICKER_WORDS }
