'use client'

import { Field } from './Field'
import { Input } from './ui/input'
import { useWords } from '../lib/words'
import { CODE_PART, codeProblem, normalizeCode } from './CodeField.shared'

export { CODE_PART, CODE_WORDS, codeProblem, normalizeCode } from './CodeField.shared'

/** The words a code field says when a value cannot be made into a code. */
export interface CodeWords {
    /** The field's label, unless `label` gives one. */
    label: string
    startWithLetter: string
    onlyAllowed: string
    required: string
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
