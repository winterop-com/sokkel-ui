import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { DateField } from './DateField'
import { NumberField } from './NumberField'
import { SecretField } from './SecretField'
import { SelectField } from './SelectField'
import { TagsField } from './TagsField'
import { TextField } from './TextField'
import { YesNoField } from './YesNoField'

const REASON = 'Only an owner of harbor can change it.'

describe('an entry field with a reason', () => {
    it.each([
        ['TextField', <TextField id="f" label="Name" reason={REASON} />],
        ['NumberField', <NumberField id="f" label="Retries" reason={REASON} />],
        ['DateField', <DateField id="f" label="Starts" reason={REASON} />],
        ['SecretField', <SecretField id="f" label="Token" reason={REASON} />],
        ['TagsField', <TagsField id="f" label="Labels" reason={REASON} />],
    ])('%s is shut, reached by a group named by its label, and described by the reason', (_, field) => {
        const html = renderToStaticMarkup(field)
        expect(html).toMatch(/<div[^>]*tabindex="0"[^>]*role="group"[^>]*aria-label="[^"]+"[^>]*aria-describedby="f-reason"/)
        expect(html).toContain(`<span id="f-reason" aria-hidden="true" class="sr-only">${REASON}</span>`)
        expect(html).toMatch(/<input[^>]*disabled=""[^>]*aria-describedby="[^"]*f-reason/)
    })

    it('shuts a select and a yes or no question too', () => {
        const select = renderToStaticMarkup(
            <SelectField id="f" label="Runs on" options={[{ value: 'api', label: 'api' }]} reason={REASON} />,
        )
        expect(select).toContain('aria-describedby="f-reason"')
        expect(select).toMatch(/<button[^>]*id="f"[^>]*(data-disabled|disabled)/)
        const question = renderToStaticMarkup(
            <YesNoField id="f" label="Archive" value={null} onValueChange={() => undefined} reason={REASON} />,
        )
        expect(question).toContain('id="f-reason"')
    })

    it('leaves a field without one open', () => {
        const html = renderToStaticMarkup(<TextField id="f" label="Name" reason={null} />)
        expect(html).not.toContain('f-reason')
        expect(html).not.toMatch(/\sdisabled=""/)
    })
})
