import type { WordsPart } from '../lib/words'
import type { PersonAvatarWords } from './PersonAvatar'

export const PERSON_AVATAR_WORDS: PersonAvatarWords = { presence: { active: 'Active', away: 'Away', offline: 'Offline' } }

/** Where a catalog holds the words of a person's avatar. */
export const PERSON_AVATAR_PART: WordsPart<PersonAvatarWords> = { id: 'personAvatar', words: PERSON_AVATAR_WORDS }
