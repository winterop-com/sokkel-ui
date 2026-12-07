import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { LocaleProvider } from '../LocaleProvider'
import { useSchemaForm, type SchemaFormWords } from './SchemaForm'

/** The form's words as a part under the provider reads them. */
function wordsIn(locale?: string, messages?: Record<string, string>): SchemaFormWords {
    let words: SchemaFormWords | undefined
    function Probe() {
        words = useSchemaForm({ type: 'object', properties: {} }).words
        return null
    }
    renderToStaticMarkup(
        <LocaleProvider locale={locale} messages={messages}>
            <Probe />
        </LocaleProvider>,
    )
    if (words === undefined) throw new Error('the probe did not draw')
    return words
}

describe('counts in a schema form’s English words', () => {
    it('are written in en-US figures without a locale', () => {
        expect(wordsIn().more(1234)).toBe('1,234 more fields')
        expect(wordsIn().item(1234)).toBe('Item 1,234')
    })

    it('are written in the app’s locale where no catalog says the word', () => {
        expect(wordsIn('de-DE').more(1234)).toBe('1.234 more fields')
        expect(wordsIn('de-DE', {}).removeRow('Headers', 1234)).toBe('Remove Headers row 1.234')
    })

    it('give way to the catalog’s word, formatted in the same locale', () => {
        expect(wordsIn('de-DE', { 'schemaForm.more': '{count, plural, one {# weiteres Feld} other {# weitere Felder}}' }).more(1234)).toBe(
            '1.234 weitere Felder',
        )
    })
})
