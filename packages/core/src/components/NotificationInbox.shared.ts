import type { WordsPart, WordMessages } from '../lib/words'
import type { NotificationInboxWords } from './NotificationInbox'

export const NOTIFICATION_INBOX_WORDS: NotificationInboxWords = {
    bell: (count) => (count === 0 ? 'Notifications' : `Notifications, ${count.toLocaleString('en-US')} unread`),
    title: 'Notifications',
    markAllRead: 'Mark all as read',
    empty: 'You are all caught up',
    unread: 'Unread',
}

/** Where a catalog holds a notification inbox's words, and the arguments its phrases name. */
export const NOTIFICATION_INBOX_PART: WordsPart<NotificationInboxWords> = {
    id: 'notificationInbox',
    words: NOTIFICATION_INBOX_WORDS,
    args: { bell: 'count' },
}

/** A notification inbox's phrases as ICU messages in English, for the catalog. */
export const NOTIFICATION_INBOX_MESSAGES: WordMessages<NotificationInboxWords> = {
    bell: '{count, plural, =0 {Notifications} other {Notifications, # unread}}',
}
