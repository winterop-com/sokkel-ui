import { ISSUE_WORDS, ISSUE_PART } from './IssueMark.shared'
import type { WordsPart } from '../lib/words'
import type { FieldWords } from './Field'

/** A field's own words in English. A field that has its own words starts from these. */
export const FIELD_WORDS: FieldWords = {
    required: 'required',
    ...ISSUE_WORDS,
}

/** Where a catalog holds a field's words. The issue mark has its own words. */
export const FIELD_PART: WordsPart<FieldWords> = { id: 'field', words: FIELD_WORDS, from: [ISSUE_PART] }

/** Whether a field has a reason that prevents a change now, and is thus disabled. */
export function shutBy(reason: unknown): boolean {
    return reason !== undefined && reason !== null && reason !== false
}

/**
 * The `aria-describedby` for a control in a `Field`. It names the field's description, help and
 * fallback, and the reason that it is disabled. It also names the issues when they show under the
 * field. For an issue behind the mark, the mark itself gives the text.
 */
export function describedBy(
    id: string,
    {
        help,
        description,
        fallback,
        reason,
        issuesBelow,
    }: {
        help?: unknown
        description?: unknown
        fallback?: unknown
        reason?: unknown
        /** The field shows its issues under the control (`issuePlacement="below"`) and has an issue now. */
        issuesBelow?: boolean
        error?: string | null
    },
): string | undefined {
    const ids = [
        description === undefined ? null : `${id}-description`,
        issuesBelow === true ? `${id}-issues` : null,
        help === undefined ? null : `${id}-help`,
        fallback === undefined ? null : `${id}-fallback`,
        shutBy(reason) ? `${id}-reason` : null,
    ].filter((one) => one !== null)
    return ids.length === 0 ? undefined : ids.join(' ')
}
