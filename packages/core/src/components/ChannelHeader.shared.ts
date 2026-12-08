import type { WordsPart, WordMessages } from '../lib/words'
import type { ChannelHeaderWords } from './ChannelHeader'

export const CHANNEL_HEADER_WORDS: ChannelHeaderWords = {
    channel: 'Channel',
    private: 'Private channel',
    members: (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'member' : 'members'}`,
    details: (name) => `Details for ${name}`,
    presence: { active: 'Active', away: 'Away', offline: 'Offline' },
    tabs: 'Views',
}

/** Where a catalog holds a channel header's words, and the arguments its phrases name. */
export const CHANNEL_HEADER_PART: WordsPart<ChannelHeaderWords> = {
    id: 'channelHeader',
    words: CHANNEL_HEADER_WORDS,
    args: { members: 'count', details: 'name' },
}

/** A channel header's phrases as ICU messages in English, for the catalog. */
export const CHANNEL_HEADER_MESSAGES: WordMessages<ChannelHeaderWords> = {
    members: '{count, plural, one {# member} other {# members}}',
    details: 'Details for {name}',
}
