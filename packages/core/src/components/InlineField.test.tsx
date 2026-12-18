import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { AddressInput } from './AddressInput'
import { InlineField } from './InlineField'
import { Input } from './ui/input'

const classesOf = (html: string, slot: string) => (new RegExp(`data-slot="${slot}" class="([^"]*)"`).exec(html)?.[1] ?? '').split(' ')

describe('rows of a form divided by rules', () => {
    it('draws the rule under an InlineField row, and none under a small one beside a select', () => {
        const row = (size?: 'sm') =>
            renderToStaticMarkup(
                <InlineField id="subject" label="Subject" size={size}>
                    <Input bare id="subject" defaultValue="nightly-export failed" />
                </InlineField>,
            )
        expect(classesOf(row(), 'inline-field')).toEqual(expect.arrayContaining(['border-b', 'border-border']))
        expect(classesOf(row('sm'), 'inline-field')).not.toContain('border-b')
    })

    it("draws the rule under a bare AddressInput's row, and keeps a framed one's own frame", () => {
        const field = (bare: boolean) =>
            renderToStaticMarkup(
                <AddressInput label="To" bare={bare} value={[{ address: 'ada@example.org' }]} onValueChange={() => undefined} />,
            )
        expect(field(true)).toMatch(/^<div class="[^"]*\bborder-b border-border\b/)
        expect(field(false)).not.toMatch(/^<div class="[^"]*\bborder-b\b/)
        expect(classesOf(field(false), 'address-input')).toContain('border-input')
    })
})
