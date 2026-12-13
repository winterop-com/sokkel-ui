import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { ActivityWords } from './ActivityList'

export const ACTIVITY_WORDS: ActivityWords = {
    title: 'Activity',
    markAllRead: 'Mark all read',
    empty: 'Nothing new.',
    unread: 'unread',
    bell: (unread) => (unread > 0 ? `Activity, ${writeCount(unread)} unread` : 'Activity'),
    more: (count) => `and ${writeCount(count)} more`,
}

/** Where a catalog holds an activity list's words, and the arguments its phrases name. */
export const ACTIVITY_PART: WordsPart<ActivityWords> = { id: 'activity', words: ACTIVITY_WORDS, args: { bell: 'unread', more: 'count' } }

/** An activity list's phrases as ICU messages in English, for the catalog. */
export const ACTIVITY_MESSAGES: WordMessages<ActivityWords> = {
    bell: '{unread, plural, =0 {Activity} other {Activity, {unread} unread}}',
    more: 'and {count} more',
}
