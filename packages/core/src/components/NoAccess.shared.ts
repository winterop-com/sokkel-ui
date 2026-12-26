import type { WordsPart } from '../lib/words'
import type { NoAccessWords } from './NoAccess'

export const NO_ACCESS_WORDS: NoAccessWords = {
    title: 'No access',
    reason: 'This account cannot use this app. Ask an administrator for access, or sign in with another account.',
    signedInAs: 'Signed in as',
    signOut: 'Sign out',
}

/** Where a catalog holds the no-access screen's words. */
export const NO_ACCESS_PART: WordsPart<NoAccessWords> = { id: 'noAccess', words: NO_ACCESS_WORDS }

/** The first letter of a name, by code point. Thus a name that starts with a character outside the basic plane keeps its full letter. */
export const initialOf = (name: string): string => ([...name.trim()][0] ?? '').toUpperCase()
