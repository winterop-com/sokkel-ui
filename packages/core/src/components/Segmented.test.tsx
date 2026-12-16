import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Music } from 'lucide-react'

import { Segmented, type SegmentedVariant } from './Segmented'

const OPTIONS = [
    { value: 'local', label: 'Local' },
    { value: 'utc', label: 'UTC' },
] as const

const buttons = (html: string) => html.match(/<button[^>]*>/g) ?? []

describe('Segmented', () => {
    it.each(['track', 'tint', 'outline', 'solid'] satisfies SegmentedVariant[])(
        'makes each small %s option a finger tall below md, and a small control from md',
        (variant) => {
            const html = renderToStaticMarkup(
                <Segmented label="Times in" value="local" options={OPTIONS} variant={variant} onValueChange={() => undefined} />,
            )
            const options = buttons(html)
            expect(options).toHaveLength(2)
            for (const option of options) {
                expect(option).toMatch(/[ "]min-h-finger[ "]/)
                expect(option).toContain('md:min-h-')
            }
        },
    )

    it('makes each medium option a finger tall below md', () => {
        const html = renderToStaticMarkup(
            <Segmented label="Times in" size="md" value="utc" options={OPTIONS} onValueChange={() => undefined} />,
        )
        for (const option of buttons(html)) expect(option).toMatch(/[ "]min-h-finger[ "]/)
    })

    it('names an icon-only option by its label, and draws an icon before a label', () => {
        const html = renderToStaticMarkup(
            <Segmented
                label="Kind"
                value="all"
                options={[
                    { value: 'all', label: 'All' },
                    { value: 'audio', label: 'Audio', icon: Music, iconOnly: true },
                    { value: 'music', label: 'Music', icon: Music },
                ]}
                onValueChange={() => undefined}
            />,
        )
        const [all, audio, music] = buttons(html)
        expect(all).not.toContain('aria-label')
        expect(audio).toContain('aria-label="Audio"')
        expect(music).not.toContain('aria-label')
        expect(html).toContain('>Music</span>')
    })

    it('sizes each option to its own label with optionWidth content, and to the widest by default', () => {
        const options = [
            { value: 'xs', label: 'XS' },
            { value: 'standard', label: 'Standard' },
        ] as const
        const equal = renderToStaticMarkup(<Segmented label="Size" value="xs" options={options} onValueChange={() => undefined} />)
        const content = renderToStaticMarkup(
            <Segmented label="Size" optionWidth="content" value="xs" options={options} onValueChange={() => undefined} />,
        )
        for (const option of buttons(equal)) expect(option).toMatch(/[ "]flex-1[ "]/)
        expect(equal.match(/>Standard</g)).toHaveLength(2)
        for (const option of buttons(content)) expect(option).toMatch(/[ "]flex-auto px-2\.5[ "]/)
        expect(content.match(/>Standard</g)).toHaveLength(1)
    })
})
