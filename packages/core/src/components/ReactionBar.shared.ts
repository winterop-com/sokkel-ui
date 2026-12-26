import type { WordsPart, WordMessages } from '../lib/words'
import { writeCount } from '../lib/numbers'
import type { QuickReaction, ChatReaction, ReactionBarWords, ReactionChipsWords } from './ReactionBar'

/** The default quick reactions of a bar, when the app gives none. */
export const QUICK_REACTIONS: readonly QuickReaction[] = [
    { emoji: '❤️', name: 'red heart' },
    { emoji: '\u{1F44D}', name: 'thumbs up' },
    { emoji: '\u{1F389}', name: 'party popper' },
    { emoji: '\u{1F44F}', name: 'clapping hands' },
    { emoji: '\u{1F602}', name: 'face with tears of joy' },
    { emoji: '\u{1F62E}', name: 'face with open mouth' },
    { emoji: '\u{1F622}', name: 'crying face' },
    { emoji: '\u{1F914}', name: 'thinking face' },
    { emoji: '\u{1F44E}', name: 'thumbs down' },
]

/**
 * Adds your reaction `emoji` to a message's reactions, or removes it when it is already yours. The
 * count changes by one. A reaction that nobody gives any more is removed. A new reaction goes at
 * the end, with the emoji as its id.
 */
export function toggleReaction<R extends ChatReaction>(reactions: readonly R[], emoji: string, name: string = emoji): (R | ChatReaction)[] {
    const at = reactions.findIndex((reaction) => reaction.id === emoji || reaction.icon === emoji)
    if (at < 0) return [...reactions, { id: emoji, icon: emoji, label: name, count: 1, mine: true }]
    const reaction = reactions[at]
    const mine = reaction.mine !== true
    const count = reaction.count + (mine ? 1 : -1)
    if (count <= 0) return reactions.filter((_, index) => index !== at)
    return reactions.map((item, index) => (index === at ? { ...item, count, mine } : item))
}

export const REACTION_BAR_WORDS: ReactionBarWords = {
    label: 'Reactions',
    more: 'More reactions',
    picker: {},
}

/** Where a catalog holds a reaction bar's words; its full list's are the emoji picker's own. */
export const REACTION_BAR_PART: WordsPart<ReactionBarWords> = { id: 'reactionBar', words: REACTION_BAR_WORDS }

export const REACTION_CHIPS_WORDS: ReactionChipsWords = {
    react: 'Add a reaction',
    count: (label, count) => `${label}, ${writeCount(count)}`,
}

/** Where a catalog holds the words of a row of reactions, and the arguments its phrases name. */
export const REACTION_CHIPS_PART: WordsPart<ReactionChipsWords> = {
    id: 'reactionChips',
    words: REACTION_CHIPS_WORDS,
    args: { count: 'label count' },
}

/** A row of reactions' phrases as ICU messages in English, for the catalog. */
export const REACTION_CHIPS_MESSAGES: WordMessages<ReactionChipsWords> = { count: '{label}, {count}' }

/** The emoji that a person gave, from the reactions whose id or icon is an emoji. */
export function mineOf(reactions: readonly ChatReaction[]): string[] {
    return reactions
        .filter((reaction) => reaction.mine === true)
        .map((reaction) => (typeof reaction.icon === 'string' ? reaction.icon : reaction.id))
}
