import type { WordsPart } from '../lib/words'
import type { IssueMarksWords } from './IssueMarks'

export const ISSUE_MARKS_WORDS: IssueMarksWords = { label: 'Issues in this form' }

/** Where a catalog holds the words of a form's issue marks. */
export const ISSUE_MARKS_PART: WordsPart<IssueMarksWords> = { id: 'issueMarks', words: ISSUE_MARKS_WORDS }
