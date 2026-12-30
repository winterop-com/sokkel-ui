import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { AccountMenu } from './AccountMenu'
import { Rail } from './Rail'
import { RailStripFoot } from './shell-context'

describe('AccountMenu', () => {
    it('draws the detail muted beside the name in the face', () => {
        const html = renderToStaticMarkup(<AccountMenu name="grace" detail="admin" />)
        expect(html).toContain('>grace</span>')
        expect(html).toMatch(/<span class="[^"]*text-muted-foreground[^"]*">admin<\/span>/)
    })

    it('draws no detail without one', () => {
        expect(renderToStaticMarkup(<AccountMenu name="grace" />)).not.toContain('text-xs text-muted-foreground')
    })

    it('leaves the detail out of a collapsed face', () => {
        const html = renderToStaticMarkup(<AccountMenu name="grace" detail="admin" collapsed />)
        expect(html).not.toContain('>admin<')
        expect(html).not.toContain('>grace<')
    })

    it('keeps the name its room and drops the detail from a narrow face', () => {
        const html = renderToStaticMarkup(<AccountMenu name="grace" detail="admin" />)
        expect(html).toMatch(/<button[^>]*class="@container /)
        expect(html).toMatch(/<span class="max-w-full shrink-0 truncate font-medium">grace<\/span>/)
        expect(html).toMatch(/<span class="[^"]*@max-\[13rem\]:hidden[^"]*">admin<\/span>/)
    })

    it('centers the neutral figure and the initial in the circle', () => {
        const centered = /<span class="flex size-full items-center justify-center">/
        expect(renderToStaticMarkup(<AccountMenu name="grace" local />)).toMatch(centered)
        expect(renderToStaticMarkup(<AccountMenu name="grace" />)).toMatch(centered)
    })
})

describe('AccountMenu in a strip foot', () => {
    const inStrip = (labels: boolean) =>
        renderToStaticMarkup(
            <Rail
                variant="strip"
                labels={labels}
                name="Tidevann"
                groups={[]}
                foot={<AccountMenu name="grace" detail="admin" image="grace.png" where="example.org" />}
            />,
        )
    const trigger = (html: string) => /<button[^>]*aria-label="Account: grace, admin"[^>]*>/.exec(html)?.[0] ?? ''

    it("draws its compact face, the avatar alone on a tile the strip's size, with or without labels", () => {
        const labeled = inStrip(true)
        const icons = inStrip(false)
        expect(trigger(labeled)).toContain('size-(--density-control-lg)')
        expect(trigger(icons)).toContain('size-(--density-control)')
        for (const html of [labeled, icons]) {
            expect(trigger(html)).toContain('justify-center')
            expect(trigger(html)).not.toContain('@container')
            expect(html).not.toContain('>grace</span>')
            expect(html).not.toContain('>admin<')
        }
    })

    it("names itself and puts the name in a tooltip, as the strip's entries do", () => {
        expect(trigger(inStrip(false))).toContain('data-slot="tooltip-trigger"')
    })

    it('draws the compact face whatever collapsed says, and the cell face outside a strip', () => {
        const held = renderToStaticMarkup(
            <RailStripFoot value="icons">
                <AccountMenu name="grace" collapsed={false} />
            </RailStripFoot>,
        )
        expect(held).not.toContain('>grace</span>')
        expect(renderToStaticMarkup(<AccountMenu name="grace" />)).toContain('>grace</span>')
    })
})
