import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { ChannelRowWords } from './ChannelRow'

const short = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export const CHANNEL_ROW_WORDS: ChannelRowWords = {
    follow: 'Follow',
    following: 'Following',
    followers: (count) => `${short.format(count)} ${count === 1 ? 'follower' : 'followers'}`,
}

/** Where a catalog holds a channel row's words, and the arguments its phrases name. */
export const CHANNEL_ROW_PART: WordsPart<ChannelRowWords> = { id: 'channelRow', words: CHANNEL_ROW_WORDS, args: { followers: 'count' } }

/** A channel row's phrases as ICU messages in English, for the catalog. */
export const CHANNEL_ROW_MESSAGES: WordMessages<ChannelRowWords> = {
    followers: '{count, number, ::compact-short .#} {count, plural, =1 {follower} other {followers}}',
}
