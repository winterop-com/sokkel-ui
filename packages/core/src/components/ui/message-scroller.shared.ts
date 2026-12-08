import type { WordsPart } from '../../lib/words'
import type { MessageScrollerWords } from './message-scroller'

export const MESSAGE_SCROLLER_WORDS: MessageScrollerWords = { toEnd: 'Scroll to end', toStart: 'Scroll to start' }

/** Where a catalog holds a message scroller's words. */
export const MESSAGE_SCROLLER_PART: WordsPart<MessageScrollerWords> = { id: 'messageScroller', words: MESSAGE_SCROLLER_WORDS }
