import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { NoAccess, initialOf } from './NoAccess'

describe('NoAccess', () => {
    const draw = (props: Partial<Parameters<typeof NoAccess>[0]> = {}) =>
        renderToStaticMarkup(<NoAccess name="Tidevann" account="Ada" onSignOut={() => undefined} {...props} />)

    it("says there is no access and why, who is signed in, and offers Sign out under the app's bar", () => {
        const page = draw({ detail: 'ada@example.org' })
        expect(page).toContain('<h1')
        expect(page).toContain('No access')
        expect(page).toContain('This account cannot use this app.')
        expect(page).toContain('Signed in as')
        expect(page).toContain('ada@example.org')
        expect(page).toContain('Sign out')
        expect(page).toContain('Tidevann')
        expect(page.indexOf('<header')).toBeLessThan(page.indexOf('<main'))
    })

    it("takes the app's reason, its action and its words", () => {
        const page = draw({
            reason: 'Not a member of harbor.',
            action: <button type="button">Ask for access</button>,
            words: { signOut: 'Leave' },
        })
        expect(page).toContain('Not a member of harbor.')
        expect(page).not.toContain('This account cannot use this app.')
        expect(page).toContain('Ask for access')
        expect(page).toContain('Leave')
    })

    it('draws the initial by code point', () => {
        expect(initialOf('ada')).toBe('A')
        expect(initialOf(' grace')).toBe('G')
        expect(initialOf('')).toBe('')
    })
})
