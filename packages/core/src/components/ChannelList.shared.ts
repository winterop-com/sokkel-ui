import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { ChannelListWords } from './ChannelList'

export const CHANNEL_LIST_WORDS: ChannelListWords = {
    add: (section) => `Add to ${section}`,
    collapse: (section) => `Show or hide ${section}`,
    mentions: (count) => `${count.toLocaleString('en-US')} mention${count === 1 ? '' : 's'}`,
    presence: { active: 'Active', away: 'Away', offline: 'Offline' },
    find: 'Find a conversation',
    clear: 'Clear the search',
    nothing: 'No conversation matches.',
    resize: 'Resize the conversation list',
    moved: (entry, place, count) => `${entry} moved to ${writeCount(place)} of ${writeCount(count)}`,
}

/** Where a catalog holds a channel list's words, and the arguments its phrases name. */
export const CHANNEL_LIST_PART: WordsPart<ChannelListWords> = {
    id: 'channelList',
    words: CHANNEL_LIST_WORDS,
    args: { add: 'section', collapse: 'section', mentions: 'count', moved: 'entry place count' },
}

/** A channel list's phrases as ICU messages in English, for the catalog. */
export const CHANNEL_LIST_MESSAGES: WordMessages<ChannelListWords> = {
    add: 'Add to {section}',
    collapse: 'Show or hide {section}',
    mentions: '{count, plural, one {# mention} other {# mentions}}',
    moved: '{entry} moved to {place} of {count}',
}
