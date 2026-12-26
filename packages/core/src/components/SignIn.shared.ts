import type { WordsPart } from '../lib/words'
import { readStored, writeStored } from '../lib/stored'
import type { ReactNode } from 'react'
import type { SignInWords, SignInValues, SignInAsks, SignInField } from './SignIn'

export const SIGN_IN_WORDS: SignInWords = {
    title: 'Sign in',
    server: 'Server',
    serverHint: 'https://example.org',
    user: 'Username',
    userHint: '',
    email: 'Email',
    emailHint: '',
    password: 'Password',
    passwordHint: '',
    token: 'Access token',
    tokenHint: 'Paste your token',
    optional: 'optional',
    show: 'Show the password',
    hide: 'Hide the password',
    remember: 'Remember me',
    submit: 'Sign in',
    busy: 'Signing in',
    or: 'or',
    seam: 'Brand pane width',
    looking: 'Looking for a server',
    changeServer: 'Connect to a different server',
    probeServer: 'server',
    probeVersion: 'version',
    asking: 'asking',
    noAnswer: 'no answer',
}

/** Where a catalog holds a sign-in page's words. */
export const SIGN_IN_PART: WordsPart<SignInWords> = { id: 'signIn', words: SIGN_IN_WORDS }

/** The minimum width of the brand pane in a drag, and the space that the form keeps beside it. */
export const BRAND_MIN = 320

/** Whether the fields that the form asks for are filled, so that the user can submit it. */
export function signInReady(values: SignInValues, { method, server, optional }: SignInAsks): boolean {
    if (server && values.server.trim() === '') return false
    if (optional === 'credentials') return true
    if (method === 'token') return values.token.trim() !== ''
    return values.user.trim() !== '' && (optional === 'password' || values.password !== '')
}

/** The username that this browser keeps under `key`, or an empty string. */
export function rememberedUser(key: string): string {
    return readStored(key) ?? ''
}

/**
 * Keeps the username under `key` for the next visit. An empty username removes it. If the storage
 * refuses it, the value stays in memory until the user leaves the page.
 */
export function rememberUser(key: string, user: string): void {
    writeStored(key, user === '' ? null : user)
}

/**
 * The width of the brand pane from storage, in whole pixels and not less than the minimum. It is
 * null when there is none or when the value is not a width.
 */
export function keptWidth(raw: string | null): number | null {
    if (raw === null || raw.trim() === '') return null
    const width = Number(raw)
    return Number.isFinite(width) && width > 0 ? Math.max(BRAND_MIN, Math.round(width)) : null
}

/** Whether an error is shown. */
export const shown = (error: ReactNode) => error !== undefined && error !== null && error !== false && error !== ''

/**
 * What to do with a username that waits since a submit. It uses the error from that submit, whether
 * the form was busy one render ago, and the current form. The result is `keep` when a busy try ends
 * without an error. It is `drop` when the try ends with an error or a new error comes, and `wait`
 * in other cases.
 *
 * The form also keeps a waiting username when it unmounts, as a successful sign-in usually causes.
 */
export function rememberSettles(
    errorAtSubmit: ReactNode,
    wasBusy: boolean,
    now: { busy: boolean; error: ReactNode },
): 'keep' | 'drop' | 'wait' {
    const failed = shown(now.error)
    if (wasBusy && !now.busy) return failed ? 'drop' : 'keep'
    if (failed && now.error !== errorAtSubmit) return 'drop'
    return 'wait'
}

/**
 * The fields of the form, in order. The address of the server is first, when the form asks for it.
 * Then come the credentials, unless the app gives its own fields.
 */
export function signInFields({ method, server, own }: { method: 'password' | 'token'; server: boolean; own: boolean }): SignInField[] {
    const credentials: SignInField[] = own ? [] : method === 'token' ? ['token'] : ['user', 'password']
    return server ? ['server', ...credentials] : credentials
}

/** The field that gets the focus when the form opens: the first empty one, or the first one when all are filled. */
export function openingField(fields: readonly SignInField[], values: SignInValues): SignInField | undefined {
    return fields.find((field) => values[field] === '') ?? fields[0]
}

/** The field that gets the focus when an error comes: the field of the error, or else the password or the token. */
export function refusedField(fields: readonly SignInField[], about?: SignInField): SignInField | undefined {
    if (about !== undefined && fields.includes(about)) return about
    return fields.find((field) => field === 'password' || field === 'token') ?? fields[0]
}
