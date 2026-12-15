import { ISSUE_WORDS, ISSUE_PART } from './IssueMark.shared'
import type { WordsPart } from '../lib/words'
import type { FieldWords } from './Field'

/** A field's own words in English; a field with words of its own starts from these. */
export const FIELD_WORDS: FieldWords = {
    required: 'required',
    ...ISSUE_WORDS,
}

/** Where a catalog holds a field's words; what its issue mark says is the mark's own. */
export const FIELD_PART: WordsPart<FieldWords> = { id: 'field', words: FIELD_WORDS, from: [ISSUE_PART] }

/** Whether a field is given a reason it cannot be changed now, and so is shut. */
export function shutBy(reason: unknown): boolean {
    return reason !== undefined && reason !== null && reason !== false
}

/**
 * The `aria-describedby` a control in a `Field` takes, naming its description, its help, its
 * fallback, the reason it is shut, and its issues when they are said under it; an issue behind the
 * mark speaks from the mark.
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
        /** The field says its issues under the control (`issuePlacement="below"`) and has one now. */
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
