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

/** The `aria-describedby` a control in a `Field` takes, naming its description, its help and its fallback; an issue speaks from its mark. */
export function describedBy(
    id: string,
    { help, description, fallback }: { help?: unknown; description?: unknown; fallback?: unknown; error?: string | null },
): string | undefined {
    const ids = [
        description === undefined ? null : `${id}-description`,
        help === undefined ? null : `${id}-help`,
        fallback === undefined ? null : `${id}-fallback`,
    ].filter((one) => one !== null)
    return ids.length === 0 ? undefined : ids.join(' ')
}
