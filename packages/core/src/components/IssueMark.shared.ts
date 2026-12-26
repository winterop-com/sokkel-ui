import type { WordsPart, WordMessages } from '../lib/words'
import type { Issue, IssueWords, IssueCountWords } from './IssueMark'

export { ISSUE_EDGE } from '../lib/issue-edge'

/** The tone of the worst issue, or null for none. */
export function worst(issues: readonly Issue[]): Issue['tone'] | null {
    if (issues.some((issue) => issue.tone === 'critical')) return 'critical'
    return issues.length > 0 ? 'warning' : null
}

export const ISSUE_WORDS: IssueWords = { issueCritical: 'Error: ', issueWarning: 'Warning: ' }

/** Where a catalog holds the words that come before an issue. */
export const ISSUE_PART: WordsPart<IssueWords> = { id: 'issue', words: ISSUE_WORDS }

/** The text of all issues as one sentence, for a control's `aria-label` or description. */
export function spoken(issues: readonly Issue[], words: IssueWords = ISSUE_WORDS): string {
    return issues
        .map(
            (issue) =>
                `${issue.tone === 'critical' ? words.issueCritical : words.issueWarning}${issue.text}${issue.detail === undefined ? '' : `. ${issue.detail}`}`,
        )
        .join(' ')
}

export const ISSUE_COUNT_WORDS: IssueCountWords = {
    errors: (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'error' : 'errors'}`,
    warnings: (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'warning' : 'warnings'}`,
}

/** Where a catalog holds an issue count's words, and the arguments its phrases name. */
export const ISSUE_COUNT_PART: WordsPart<IssueCountWords> = {
    id: 'issueCount',
    words: ISSUE_COUNT_WORDS,
    args: { errors: 'count', warnings: 'count' },
}

/** An issue count's phrases as ICU messages in English, for the catalog. */
export const ISSUE_COUNT_MESSAGES: WordMessages<IssueCountWords> = {
    errors: '{count, plural, one {# error} other {# errors}}',
    warnings: '{count, plural, one {# warning} other {# warnings}}',
}
