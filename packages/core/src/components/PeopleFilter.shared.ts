import type { WordsPart, WordMessages } from '../lib/words'
import type { PeopleFilterWords } from './PeopleFilter'

export const PEOPLE_FILTER_WORDS: PeopleFilterWords = {
    label: 'People',
    show: (name) => `Show ${name}'s items`,
    stop: (name) => `Stop showing only ${name}'s items`,
}

/** Where a catalog holds a people filter's words, and the arguments its phrases name. */
export const PEOPLE_FILTER_PART: WordsPart<PeopleFilterWords> = {
    id: 'peopleFilter',
    words: PEOPLE_FILTER_WORDS,
    args: { show: 'name', stop: 'name' },
}

/** A people filter's phrases as ICU messages in English, for the catalog. */
export const PEOPLE_FILTER_MESSAGES: WordMessages<PeopleFilterWords> = {
    show: "Show {name}'s items",
    stop: "Stop showing only {name}'s items",
}
