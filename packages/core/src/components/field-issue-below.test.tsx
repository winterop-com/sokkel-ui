import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { NumberField } from './NumberField'
import { SelectField } from './SelectField'
import { TextField } from './TextField'

describe('a field that says its issues below', () => {
    it('draws the refusal as a line under the input, in the critical ink, and drops the mark', () => {
        const html = renderToStaticMarkup(<TextField id="f" label="Code" error="This code has expired." issuePlacement="below" />)
        expect(html).toMatch(
            /<div id="f-issues"[^>]*>.*text-critical-ink[^>]*><span class="sr-only">Error: <\/span>This code has expired\.<\/p>/,
        )
        expect(html).toMatch(/<input[^>]*aria-describedby="f-issues"/)
        expect(html).not.toContain('aria-label="Error: ')
        expect(html).not.toContain('pr-9')
    })

    it('keeps the mark by default, and draws no line without an issue', () => {
        expect(renderToStaticMarkup(<TextField id="f" label="Code" error="This code has expired." />)).not.toContain('f-issues')
        expect(renderToStaticMarkup(<TextField id="f" label="Code" issuePlacement="below" />)).not.toContain('f-issues')
    })

    it("says a typed field's own issue below with its action, and a select's refusal", () => {
        const number = renderToStaticMarkup(<NumberField id="n" label="Retries" max={10} defaultValue={14} issuePlacement="below" />)
        expect(number).toContain('id="n-issues"')
        expect(number).toMatch(/<button type="button"[^>]*>Use 10<\/button>/)
        const select = renderToStaticMarkup(
            <SelectField
                id="s"
                label="Runs on"
                options={[{ value: 'api', label: 'api' }]}
                error="Pick a service."
                issuePlacement="below"
            />,
        )
        expect(select).toContain('id="s-issues"')
    })
})
