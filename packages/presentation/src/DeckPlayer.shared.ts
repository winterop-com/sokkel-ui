import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { DeckPlayerWords } from './DeckPlayer'

export const DECK_PLAYER_WORDS: DeckPlayerWords = {
    narration: 'Narration',
}

/** Where a catalog holds a deck player's words. */
export const DECK_PLAYER_PART: WordsPart<DeckPlayerWords> = { id: 'deckPlayer', words: DECK_PLAYER_WORDS }

/** Whether a key plays and pauses the narration: K, as video players take it, in either case. */
export function deckPlayerPlays(key: string): boolean {
    return key === 'k' || key === 'K'
}
