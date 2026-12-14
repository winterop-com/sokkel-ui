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

/** The narrowest the brand pane is dragged to, and the room the form keeps beside it. */
export const BRAND_MIN = 320

/** Whether the fields the form asks for are filled, so it can be sent. */
export function signInReady(values: SignInValues, { method, server, optional }: SignInAsks): boolean {
    if (server && values.server.trim() === '') return false
    if (optional === 'credentials') return true
    if (method === 'token') return values.token.trim() !== ''
    return values.user.trim() !== '' && (optional === 'password' || values.password !== '')
}

/** The username kept under `key` in this browser, or empty. */
export function rememberedUser(key: string): string {
    return readStored(key) ?? ''
}

/** Keeps the username under `key` for the next visit; an empty one forgets it. Storage that refuses holds it until the page is left. */
export function rememberUser(key: string, user: string): void {
    writeStored(key, user === '' ? null : user)
}

/** A brand pane width kept in storage, in whole pixels no narrower than the pane goes, or null when none is kept or it is not a width. */
export function keptWidth(raw: string | null): number | null {
    if (raw === null || raw.trim() === '') return null
    const width = Number(raw)
    return Number.isFinite(width) && width > 0 ? Math.max(BRAND_MIN, Math.round(width)) : null
}

/** Whether an error is shown. */
export const shown = (error: ReactNode) => error !== undefined && error !== null && error !== false && error !== ''

/**
 * What becomes of a username waiting to be kept since a submit, given the error shown at that
 * submit, whether the form was busy a render ago, and the form now: `keep` once a busy try ends
 * with no error, `drop` once it ends with one or a new error comes, and `wait` otherwise. The form
 * also keeps a waiting username when it is taken off the page, as a good sign-in usually does.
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

/** The fields the form draws, in order: the server's address when asked, then the credentials unless the app gives its own. */
export function signInFields({ method, server, own }: { method: 'password' | 'token'; server: boolean; own: boolean }): SignInField[] {
    const credentials: SignInField[] = own ? [] : method === 'token' ? ['token'] : ['user', 'password']
    return server ? ['server', ...credentials] : credentials
}

/** The field that takes focus as the form opens: the first one empty, or the first one when all are filled. */
export function openingField(fields: readonly SignInField[], values: SignInValues): SignInField | undefined {
    return fields.find((field) => values[field] === '') ?? fields[0]
}

/** The field that takes focus when an error comes: the one it is about, else the password or the token. */
export function refusedField(fields: readonly SignInField[], about?: SignInField): SignInField | undefined {
    if (about !== undefined && fields.includes(about)) return about
    return fields.find((field) => field === 'password' || field === 'token') ?? fields[0]
}
