import type { ToolCallEntry } from './ToolCall'
import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { ToolSummary, AssistantReplyWords } from './AssistantReply'

export { wordCount } from './reasoning.shared'

/** The tool calls as `summary` needs them: their state, a count (of the failed calls or of the complete calls) and the total. */
export function toolSummary(calls: readonly ToolCallEntry[]): [state: ToolSummary, count: number, total: number] {
    const failed = calls.filter((call) => call.status === 'error').length
    if (failed > 0) return ['failed', failed, calls.length]
    const done = calls.filter((call) => call.status === 'done').length
    return [done < calls.length ? 'working' : 'done', done, calls.length]
}

const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`

export const ASSISTANT_REPLY_WORDS: AssistantReplyWords = {
    name: 'Assistant',
    copy: 'Copy',
    copied: 'Copied',
    tryAgain: 'Try again',
    good: 'Good answer',
    bad: 'Bad answer',
    previous: 'Previous version',
    next: 'Next version',
    version: (at, of) => `${String(at)} of ${String(of)}`,
    stopped: 'Stopped',
    failed: 'The answer could not be finished',
    summary: (state, count, total) => {
        if (state === 'failed') return `${plural(count, 'tool')} failed`
        if (state === 'working') return `Working · ${writeCount(count)} of ${writeCount(total)} complete`
        return `Done · ${plural(total, 'tool')}`
    },
    checked: 'Checked',
    found: 'Found',
    nextStep: 'Next',
    thoughtFor: (count) => `Thought for ${plural(count, 'word')}`,
    thinking: 'Thinking',
    speech: 'Read aloud',
    player: {},
    speak: {},
    markdown: {},
    calls: {},
}

/** Where a catalog holds an assistant reply's words, and the arguments its phrases name. */
export const ASSISTANT_REPLY_PART: WordsPart<AssistantReplyWords> = {
    id: 'assistantReply',
    words: ASSISTANT_REPLY_WORDS,
    args: { version: 'at of', summary: 'state count total', thoughtFor: 'count' },
}

/** An assistant reply's phrases as ICU messages in English, for the catalog. */
export const ASSISTANT_REPLY_MESSAGES: WordMessages<AssistantReplyWords> = {
    version: '{at} of {of}',
    summary:
        '{state, select, failed {{count, plural, one {# tool failed} other {# tools failed}}} working {Working · {count} of {total} complete} other {Done · {total, plural, one {# tool} other {# tools}}}}',
    thoughtFor: 'Thought for {count, plural, one {# word} other {# words}}',
}
