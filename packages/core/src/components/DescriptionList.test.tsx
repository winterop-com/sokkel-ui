import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { DescriptionList, DescriptionListGroup } from './DescriptionList'
import { InlineEdit, InlineValue } from './InlineEdit'

describe('DescriptionList', () => {
    it('holds its own term column alone', () => {
        const html = renderToStaticMarkup(<DescriptionList termWidth="auto" items={[{ term: 'Job', value: 'send-digest' }]} />)
        expect(html).toContain('--term-width:fit-content(40%)')
        expect(html).not.toContain('data-grouped')
    })

    it("takes its group's term column in a group, and what sits between the lists takes the full width", () => {
        const html = renderToStaticMarkup(
            <DescriptionListGroup termWidth="auto">
                <DescriptionList items={[{ term: 'Job', value: 'send-digest' }]} />
                <p>between</p>
                <DescriptionList items={[{ term: 'Skip when the last run failed', value: 'on' }]} />
                <DescriptionList columns={2} items={[{ term: 'Owner', value: 'margaret' }]} />
            </DescriptionListGroup>,
        )
        expect(html).toMatch(
            /^<div data-slot="description-list-group" class="[^"]*\*:col-span-full[^"]*" style="--term-width:fit-content\(40%\)"/,
        )
        expect(html.match(/data-grouped=""/g)).toHaveLength(2)
        // The group's column, and the two-column list's own.
        expect(html.match(/--term-width:/g)).toHaveLength(2)
    })

    it('draws a missing value as the dash in the muted ink', () => {
        const html = renderToStaticMarkup(<DescriptionList items={[{ term: 'Finished', value: null }]} />)
        expect(html).toMatch(/<dd class="[^"]*text-muted-foreground[^"]*">—<\/dd>/)
    })

    it("pulls an InlineEdit's box and an InlineValue's alike into the gap, so their text lines up", () => {
        const html = renderToStaticMarkup(
            <DescriptionList
                items={[
                    { term: 'Schedule', value: <InlineEdit label="Schedule" defaultValue="0 2 * * *" onSave={() => undefined} /> },
                    { term: 'Next run', value: <InlineValue>Tomorrow at 02:00</InlineValue> },
                ]}
            />,
        )
        expect(html).toContain('data-slot="inline-edit"')
        expect(html).toContain('data-slot="inline-edit-value"')
        expect(html).toContain('[&amp;&gt;[data-slot^=inline-edit]]:-ml-[calc(--spacing(2.5)+1px)]')
    })

    it("sets a term beside its value on the xs line, inside the value's, so the row keeps the list's line", () => {
        const side = renderToStaticMarkup(
            <DescriptionList
                items={[
                    { term: 'Step', value: 'validate', code: true },
                    { term: 'Rule', value: 'orders.total >= 0', code: true, wide: true },
                ]}
            />,
        )
        const terms = [...side.matchAll(/<dt class="([^"]*)"/g)].map((match) => match[1])
        expect(terms[0]).toContain('leading-4')
        expect(terms[0]).not.toContain('leading-5')
        // A wide pair's term stands over its value, on the list's line.
        expect(terms[1]).toContain('leading-5')
        expect(side).toMatch(/<dl[^>]*class="[^"]*text-sm leading-5/)
        expect(side).toContain('items-baseline')

        const row = renderToStaticMarkup(<DescriptionList layout="row" items={[{ term: 'Job', value: 'nightly-export', code: true }]} />)
        expect(row).toMatch(/<dt class="[^"]*leading-4/)
        const stacked = renderToStaticMarkup(
            <DescriptionList layout="stacked" items={[{ term: 'Base URL', value: 'https://api.example.org', code: true }]} />,
        )
        expect(stacked).toMatch(/<dt class="[^"]*leading-5/)
    })
})
