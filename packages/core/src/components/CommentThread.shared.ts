import type { WordsPart, WordMessages } from '../lib/words'
import type { CommentThreadWords, CommentComposerWords } from './CommentThread'

export const COMMENT_THREAD_WORDS: CommentThreadWords = {
    like: 'Like',
    dislike: 'Dislike',
    react: 'Add a reaction',
    reply: 'Reply',
    actions: 'Comment actions',
    creator: 'creator',
    pinned: (by) => (by === undefined ? 'Pinned' : `Pinned by ${by}`),
    edited: '(edited)',
    replies: (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'reply' : 'replies'}`,
    hideReplies: 'Hide replies',
}

/** Where a catalog holds a comment thread's words, and the arguments its phrases name. */
export const COMMENT_THREAD_PART: WordsPart<CommentThreadWords> = {
    id: 'commentThread',
    words: COMMENT_THREAD_WORDS,
    args: { pinned: 'by', replies: 'count' },
}

/** A comment thread's phrases as ICU messages in English, for the catalog. */
export const COMMENT_THREAD_MESSAGES: WordMessages<CommentThreadWords> = {
    pinned: '{by, select, undefined {Pinned} other {Pinned by {by}}}',
    replies: '{count, plural, one {# reply} other {# replies}}',
}

export const COMMENT_COMPOSER_WORDS: CommentComposerWords = { placeholder: 'Add a comment', submit: 'Comment', cancel: 'Cancel' }

/** Where a catalog holds the words of the composer in a comment thread. */
export const COMMENT_COMPOSER_PART: WordsPart<CommentComposerWords> = { id: 'commentComposer', words: COMMENT_COMPOSER_WORDS }
