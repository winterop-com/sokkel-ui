import { Field } from './Field'
import { Input } from './ui/input'
import { useWords, type WordsPart } from '../lib/words'

/** The words a code field says when a value cannot be made into a code. */
export interface CodeWords {
    /** The field's label, unless `label` gives one. */
    label: string
    startWithLetter: string
    onlyAllowed: string
    required: string
}

export const CODE_WORDS: CodeWords = {
    label: 'Code',
    startWithLetter: 'Start with a letter.',
    onlyAllowed: 'Use only letters, digits and hyphens.',
    required: 'required',
}

/** Where a catalog holds a code field's words. */
export const CODE_PART: WordsPart<CodeWords> = { id: 'code', words: CODE_WORDS }

/**
 * What typing makes of a code before it is checked: lower case, and spaces and underscores as
 * hyphens. "Nightly Export" becomes "nightly-export"; nothing a person typed on purpose is removed.
 */
export function normalizeCode(text: string): string {
    return text.toLowerCase().replace(/[\s_]+/g, '-')
}

/** Why a code is refused, said as the one thing to change, or null when it is a code. */
export function codeProblem(code: string, words: CodeWords = CODE_WORDS): string | null {
    if (code === '') return null
    if (!/^[a-z]/.test(code)) return words.startWithLetter
    if (!/^[a-z][a-z0-9-]*$/.test(code)) return words.onlyAllowed
    return null
}

export interface CodeFieldProps {
    id: string
    label?: string
    value: string
    onValueChange: (code: string) => void
    required?: boolean
    words?: Partial<CodeWords>
}

/**
 * The field a thing's code is typed in. It shapes what is typed into a code as it goes, says
 * nothing while the value is fine, and names the single thing to change when it is not. The code
 * face shows the value as it will be written in documents and addresses.
 */
export function CodeField({ id, label: givenLabel, value, onValueChange, required = true, words: given }: CodeFieldProps) {
    const words = useWords(CODE_PART, given)
    const label = givenLabel ?? words.label
    const problem = codeProblem(value, words)
    return (
        <Field id={id} label={label} required={required} error={problem} words={{ required: words.required }}>
            <Input
                id={id}
                className="font-mono"
                value={value}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                aria-invalid={problem !== null || undefined}
                aria-describedby={problem !== null ? `${id}-error` : undefined}
                onChange={(event) => onValueChange(normalizeCode(event.target.value))}
            />
        </Field>
    )
}
