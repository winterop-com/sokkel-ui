import type { WordMessages, WordsPart } from '../lib/words'
import type { SignUpAccountField, SignUpField, SignUpValues, SignUpWords } from './SignUp'

export const SIGN_UP_WORDS: SignUpWords = {
    title: 'Create an account',
    name: 'Name',
    nameHint: '',
    email: 'Email',
    emailHint: '',
    password: 'Password',
    passwordHint: '',
    passwordRule: (count) => `At least ${count.toLocaleString('en-US')} ${count === 1 ? 'character' : 'characters'}`,
    nameMissing: 'Enter your name',
    emailMissing: 'Enter your email address',
    emailWrong: 'Enter an email address, such as name@example.org',
    passwordShort: (count) => `Use at least ${count.toLocaleString('en-US')} ${count === 1 ? 'character' : 'characters'}`,
    missing: 'Fill in this field',
    optional: 'optional',
    show: 'Show the password',
    hide: 'Hide the password',
    submit: 'Create account',
    busy: 'Creating the account',
    or: 'or',
    seam: 'Brand pane width',
    haveAccount: 'Already have an account?',
    signIn: 'Sign in',
}

/** Where a catalog holds a sign-up page's words. */
export const SIGN_UP_PART: WordsPart<SignUpWords> = {
    id: 'signUp',
    words: SIGN_UP_WORDS,
    args: { passwordRule: 'count', passwordShort: 'count' },
}

/** The sign-up page's phrases as ICU messages. */
export const SIGN_UP_MESSAGES: WordMessages<SignUpWords> = {
    passwordRule: '{count, plural, one {At least # character} other {At least # characters}}',
    passwordShort: '{count, plural, one {Use at least # character} other {Use at least # characters}}',
}

/** The account's own fields, in the order they are drawn. */
export const ACCOUNT_FIELDS: readonly SignUpAccountField[] = ['name', 'email', 'password']

/** Whether a text reads as an email address: something, an at sign, and somewhere, with no spaces. */
export const emailLike = (text: string): boolean => /^[^\s@]+@[^\s@]+$/.test(text.trim())

/** What the form asks for: the app's own fields first, whether the person's name is asked, and how long a password must be. */
export interface SignUpAsks {
    fields: readonly SignUpField[]
    askName: boolean
    minLength: number
}

/**
 * Each field's issue with the values as they stand, by its key (an own field's `id`, or `name`,
 * `email` and `password`): an empty field that is not optional, an address that is none, a password
 * shorter than `minLength`, and what an own field's `check` says. A field without an issue is left out.
 */
export function signUpIssues(values: SignUpValues, { fields, askName, minLength }: SignUpAsks, words: SignUpWords): Record<string, string> {
    const issues: Record<string, string> = {}
    for (const field of fields) {
        const value = values.fields[field.id] ?? ''
        const issue = value.trim() === '' ? (field.optional === true ? undefined : words.missing) : field.check?.(value, values)
        if (issue !== undefined && issue !== '') issues[field.id] = issue
    }
    if (askName && values.name.trim() === '') issues.name = words.nameMissing
    if (values.email.trim() === '') issues.email = words.emailMissing
    else if (!emailLike(values.email)) issues.email = words.emailWrong
    if (values.password.length < minLength) issues.password = words.passwordShort(minLength)
    return issues
}

/** The keys of the fields the form draws, in order: the app's own, then the account's. */
export function signUpOrder({ fields, askName }: Pick<SignUpAsks, 'fields' | 'askName'>): string[] {
    return [...fields.map((field) => field.id), ...ACCOUNT_FIELDS.filter((key) => askName || key !== 'name')]
}
