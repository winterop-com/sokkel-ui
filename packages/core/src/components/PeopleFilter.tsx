import { useWords, type WordMessages, type WordsPart } from '../lib/words'
import { cn } from '../lib/cn'
import type { KindColor } from '../lib/kind'
import { PersonAvatar } from './PersonAvatar'

export interface PeopleFilterWords {
    label: string
    show: (name: string) => string
    stop: (name: string) => string
}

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

export interface PeopleFilterProps {
    /** Each person, with their picture when they have one. */
    people: readonly { name: string; color?: KindColor; image?: string }[]
    value: readonly string[]
    onValueChange: (value: string[]) => void
    className?: string
    words?: Partial<PeopleFilterWords>
}

/**
 * People as overlapping avatars that filter a board or a list: pressing one shows only that
 * person's items, more than one can be on, and once any is on the others fade until hovered.
 */
export function PeopleFilter({ people, value, onValueChange, className, words: given }: PeopleFilterProps) {
    const words = useWords(PEOPLE_FILTER_PART, given)
    return (
        <div role="group" aria-label={words.label} className={cn('flex items-center -space-x-1', className)}>
            {people.map((person) => {
                const on = value.includes(person.name)
                return (
                    <button
                        key={person.name}
                        type="button"
                        aria-pressed={on}
                        title={on ? words.stop(person.name) : words.show(person.name)}
                        className={cn(
                            'relative rounded-full ring-2 ring-background transition-[opacity,box-shadow] outline-none hover:z-10 focus-visible:z-10 focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                            on && 'z-10 ring-primary',
                            value.length > 0 && !on && 'opacity-50 hover:opacity-100',
                        )}
                        onClick={() => onValueChange(on ? value.filter((other) => other !== person.name) : [...value, person.name])}
                    >
                        <PersonAvatar name={person.name} color={person.color} image={person.image} size="md" />
                    </button>
                )
            })}
        </div>
    )
}
