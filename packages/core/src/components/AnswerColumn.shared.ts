import type { WordsPart, WordMessages } from '../lib/words'
import type { AnswerColumnWords } from './AnswerColumn'

export const ANSWER_COLUMN_WORDS: AnswerColumnWords = {
    waiting: 'waiting',
    streaming: 'streaming',
    done: 'done',
    stopped: 'stopped',
    failed: 'failed',
    first: 'Waiting for the first token',
    copy: 'Copy the answer',
    copied: 'Copied',
    again: 'Run again',
    stop: 'Stop',
    remove: 'Remove',
    failedTitle: 'The model could not answer',
    thinking: 'Thinking',
    thoughtFor: (count) => `Thought for ${count.toLocaleString('en-US')} ${count === 1 ? 'word' : 'words'}`,
    usage: {},
    markdown: {},
}

/** Where a catalog holds an answer column's words, and the arguments its phrases name. */
export const ANSWER_COLUMN_PART: WordsPart<AnswerColumnWords> = {
    id: 'answerColumn',
    words: ANSWER_COLUMN_WORDS,
    args: { thoughtFor: 'count' },
}

/** An answer column's phrases as ICU messages in English, for the catalog. */
export const ANSWER_COLUMN_MESSAGES: WordMessages<AnswerColumnWords> = {
    thoughtFor: '{count, plural, one {Thought for # word} other {Thought for # words}}',
}
