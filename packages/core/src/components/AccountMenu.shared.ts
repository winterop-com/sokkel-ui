import type { WordsPart } from '../lib/words'
import type { AccountMenuWords } from './AccountMenu'

export const ACCOUNT_MENU_WORDS: AccountMenuWords = {
    settings: 'Settings',
    appearance: 'Appearance',
    shortcuts: 'Keyboard shortcuts',
    signOut: 'Sign out',
    signIn: 'Sign in',
    account: 'Account',
}

/** Where a catalog holds an account menu's words. */
export const ACCOUNT_MENU_PART: WordsPart<AccountMenuWords> = { id: 'accountMenu', words: ACCOUNT_MENU_WORDS }
