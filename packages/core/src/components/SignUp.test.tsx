import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Setup } from './Setup'
import { SIGN_UP_WORDS, SignUp, emailLike, signUpIssues, signUpOrder, type SignUpField, type SignUpProps } from './SignUp'

const EMPTY = { fields: {}, name: '', email: '', password: '' }
const ASKS = { fields: [], askName: true, minLength: 8 }
const SERVICE: SignUpField = {
    id: 'service',
    label: 'Name',
    check: (value) => (value.length < 3 ? 'Too short' : undefined),
}

describe('signUpIssues', () => {
    it('wants a name, an address and a password long enough', () => {
        expect(signUpIssues(EMPTY, ASKS, SIGN_UP_WORDS)).toEqual({
            name: 'Enter your name',
            email: 'Enter your email address',
            password: 'Use at least 8 characters',
        })
        const good = { ...EMPTY, name: 'Ada', email: 'ada@example.org', password: 'tidewater' }
        expect(signUpIssues(good, ASKS, SIGN_UP_WORDS)).toEqual({})
        expect(signUpIssues({ ...good, email: 'ada' }, ASKS, SIGN_UP_WORDS).email).toBe(SIGN_UP_WORDS.emailWrong)
        expect(signUpIssues({ ...good, password: 'tide' }, { ...ASKS, minLength: 4 }, SIGN_UP_WORDS)).toEqual({})
        expect(signUpIssues({ ...good, name: '' }, { ...ASKS, askName: false }, SIGN_UP_WORDS)).toEqual({})
    })

    it("checks the app's own fields, empty or by their own check, and leaves an optional one alone", () => {
        const good = { ...EMPTY, name: 'Ada', email: 'ada@example.org', password: 'tidewater' }
        const asks = { ...ASKS, fields: [SERVICE, { id: 'note', label: 'Note', optional: true }] }
        expect(signUpIssues(good, asks, SIGN_UP_WORDS)).toEqual({ service: 'Fill in this field' })
        expect(signUpIssues({ ...good, fields: { service: 'ab' } }, asks, SIGN_UP_WORDS)).toEqual({ service: 'Too short' })
        expect(signUpIssues({ ...good, fields: { service: 'Tidevann' } }, asks, SIGN_UP_WORDS)).toEqual({})
    })

    it('reads an address by its at sign', () => {
        expect(emailLike('ada@example.org')).toBe(true)
        expect(emailLike(' grace@localhost ')).toBe(true)
        expect(emailLike('ada')).toBe(false)
        expect(emailLike('ada @example.org')).toBe(false)
    })

    it("orders the app's fields before the account's", () => {
        expect(signUpOrder({ fields: [SERVICE], askName: true })).toEqual(['service', 'name', 'email', 'password'])
        expect(signUpOrder({ fields: [], askName: false })).toEqual(['email', 'password'])
    })
})

describe('SignUp', () => {
    const draw = (props: Partial<SignUpProps> = {}) =>
        renderToStaticMarkup(<SignUp name="Tidevann" reveal={false} onSubmit={() => undefined} {...props} />)
    const field = (page: string, name: string) => new RegExp(`<input[^>]* name="${name}"[^>]*>`).exec(page)?.[0] ?? ''

    it('asks for a new password the browser can make, with its rule under it', () => {
        const page = draw({ minLength: 12 })
        expect(field(page, 'new-password')).toContain('autoComplete="new-password"')
        expect(field(page, 'new-password')).toContain('type="password"')
        expect(page).toContain('At least 12 characters')
        expect(page).toContain('aria-label="Show the password"')
        expect(field(page, 'email')).toContain('type="email"')
        expect(field(page, 'name')).toContain('autofocus')
        expect(field(draw({ askName: false }), 'name')).toBe('')
    })

    it('shows no issue before a field is left, and the server’s at once', () => {
        expect(draw()).not.toContain('aria-invalid="true"')
        const page = draw({ issues: { email: 'That address already has an account.' } })
        expect(field(page, 'email')).toContain('aria-invalid="true"')
        expect(field(page, 'name')).not.toContain('aria-invalid="true"')
    })

    it('says an issue as a line under its field, or behind the mark when told', () => {
        const below = draw({ issues: { email: 'That address already has an account.' } })
        expect(below).toMatch(/<div id="[^"]*-email-issues"[^>]*>.*That address already has an account\.<\/p>/)
        expect(field(below, 'email')).toMatch(/aria-describedby="[^"]*-email-issues"/)
        expect(below).not.toContain('aria-label="Error: That address already has an account."')
        const marked = draw({ issues: { email: 'That address already has an account.' }, issuePlacement: 'mark' })
        expect(marked).not.toContain('-email-issues')
        expect(marked).toContain('aria-label="Error: That address already has an account."')
    })

    it('links back to signing in when told where', () => {
        expect(draw()).not.toContain('Already have an account?')
        const page = draw({ signInHref: '#sign-in' })
        expect(page).toContain('Already have an account?')
        expect(page).toContain('href="#sign-in"')
    })

    it("draws the app's own fields first, under their heading", () => {
        const page = draw({ fields: [SERVICE], fieldsTitle: 'This installation', accountTitle: 'Your account' })
        expect(page.indexOf('name="service"')).toBeLessThan(page.indexOf('name="name"'))
        expect(page.indexOf('This installation')).toBeLessThan(page.indexOf('name="service"'))
        expect(field(page, 'service')).toContain('autofocus')
        expect(field(page, 'name')).not.toContain('autofocus')
    })
})

describe('Setup', () => {
    it('heads both groups, says its own verb and has no link to signing in', () => {
        const page = renderToStaticMarkup(<Setup name="Tidevann" reveal={false} fields={[SERVICE]} onSubmit={() => undefined} />)
        expect(page).toContain('>Set up<')
        expect(page).toContain('This installation')
        expect(page).toContain('Your account')
        expect(page).toContain('Finish setup')
        expect(page).not.toContain('Already have an account?')
    })
})
