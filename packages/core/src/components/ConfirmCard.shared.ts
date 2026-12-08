import type { WordsPart } from '../lib/words'
import type { ConfirmWords } from './ConfirmCard'

export const CONFIRM_WORDS: ConfirmWords = {
    approve: 'Approve',
    deny: 'Deny',
    approved: 'Approved',
    denied: 'Denied',
    expired: 'Denied: no answer in time',
    heading: 'Approval required',
    details: 'View change',
}

/** Where a catalog holds a confirm card's words. */
export const CONFIRM_PART: WordsPart<ConfirmWords> = { id: 'confirm', words: CONFIRM_WORDS }
