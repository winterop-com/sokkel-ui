import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { PersonAvatar } from '@winterop-com/sokkel-ui/PersonAvatar'
import { SearchResults } from '@winterop-com/sokkel-ui/SearchResults'
import {
    countFacets,
    filterGroups,
    queryWords,
    type SearchChosen,
    type SearchGroup,
    type SearchResult,
} from '@winterop-com/sokkel-ui/lib/search'
import { Hash, Lock, MessageSquare } from 'lucide-react'
import { useState } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { PEOPLE, type Channel, type Message } from '../data'
import { excerpt, placeName, shortWhen } from '../format'
import { useChat } from '../state'
import { openMessage } from './Lists'

/**
 * Everything holding every word of a query: messages (newest first), conversations by name and
 * topic, and people by name, handle and role, each message faceted by its conversation and author.
 */
export function searchChat(channels: readonly Channel[], messages: readonly Message[], query: string): SearchGroup[] {
    const words = queryWords(query)
    if (words.length === 0) return []
    const holds = (text: string) => {
        const lower = text.toLowerCase()
        return words.every((word) => lower.includes(word))
    }
    const nameOf = (id: string) => {
        const found = channels.find((channel) => channel.id === id)
        return found === undefined ? id : placeName(found)
    }
    const found: SearchResult[] = [...messages]
        .reverse()
        .filter((message) => holds(`${message.text} ${message.files.map((file) => file.name).join(' ')}`))
        .map((message) => ({
            id: message.id,
            title: excerpt(message.text, 100) || (message.files[0]?.name ?? ''),
            detail: `${message.author} in ${nameOf(message.channel)}${message.parent === null ? '' : ', in a thread'}`,
            meta: shortWhen(message.at),
            icon: MessageSquare,
            facets: { channel: nameOf(message.channel), person: message.author },
        }))
    const rooms: SearchResult[] = channels
        .filter((channel) => holds(`${channel.name} ${channel.topic}`))
        .map((channel) => ({
            id: channel.id,
            title: placeName(channel),
            detail: channel.kind === 'direct' ? 'Direct message' : channel.topic,
            icon: channel.kind === 'private' ? Lock : channel.kind === 'direct' ? MessageSquare : Hash,
        }))
    const people: SearchResult[] = PEOPLE.filter((person) => holds(`${person.name} ${person.id} ${person.role} ${person.team}`)).map(
        (person) => ({
            id: person.id,
            title: person.name,
            detail: `@${person.id}, ${person.role}`,
            artwork: <PersonAvatar name={person.id} size="sm" />,
            round: true,
        }),
    )
    return [
        { kind: 'messages', title: 'Messages', results: found },
        { kind: 'conversations', title: 'Conversations', results: rooms },
        { kind: 'people', title: 'People', results: people },
    ]
}

/** Opens what a search found: a message where it was said, a conversation, or a person. */
export function openFound(result: SearchResult, group: SearchGroup, messages: readonly Message[]): void {
    if (group.kind === 'people') navigate(`/people/${result.id}`)
    else if (group.kind === 'conversations') navigate(`/c/${result.id}`)
    else {
        const message = messages.find((one) => one.id === result.id)
        if (message !== undefined) openMessage(message)
    }
}

const FACETS = [
    { id: 'channel', title: 'Conversation' },
    { id: 'person', title: 'From' },
]

/** The workspace searched in full, narrowed by kind, conversation and author. */
export function Find({ query }: { query: string }) {
    const chat = useChat()
    const [typed, setTyped] = useState(query)
    const [chosen, setChosen] = useState<SearchChosen>({})
    const groups = searchChat(chat.channels, chat.messages, typed)
    return (
        <>
            <PageHeader title="Search" description="Every message, conversation and person holding all the words." />
            <SearchResults
                query={typed}
                onQueryChange={(next) => {
                    setTyped(next)
                    // The address follows the query without a step in the history for each key.
                    window.history.replaceState(null, '', next.trim() === '' ? '#/search' : `#/search/${encodeURIComponent(next)}`)
                }}
                groups={filterGroups(groups, chosen)}
                facets={countFacets(groups, FACETS, chosen, 'Found')}
                chosen={chosen}
                onChosenChange={setChosen}
                onOpen={(result, group) => openFound(result, group, chat.messages)}
                state="done"
                words={{
                    placeholder: 'Search',
                    empty: (said) => (said === '' ? 'Type a word to search every conversation.' : `Nothing holds “${said}”.`),
                }}
            />
        </>
    )
}
