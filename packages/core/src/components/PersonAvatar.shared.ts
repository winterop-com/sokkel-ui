import type { WordsPart } from '../lib/words'
import type { PersonAvatarWords } from './PersonAvatar'

export const PERSON_AVATAR_WORDS: PersonAvatarWords = { presence: { active: 'Active', away: 'Away', offline: 'Offline' } }

/** Where a catalog holds a person's avatar's words. */
export const PERSON_AVATAR_PART: WordsPart<PersonAvatarWords> = { id: 'personAvatar', words: PERSON_AVATAR_WORDS }
