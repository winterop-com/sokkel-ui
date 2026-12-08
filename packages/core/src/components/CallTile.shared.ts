import type { WordsPart } from '../lib/words'
import type { CallTileWords } from './CallTile'

export const CALL_TILE_WORDS: CallTileWords = { muted: 'Muted', handRaised: 'Hand raised', speaking: 'Speaking' }

/** Where a catalog holds a call tile's words. */
export const CALL_TILE_PART: WordsPart<CallTileWords> = { id: 'callTile', words: CALL_TILE_WORDS }
