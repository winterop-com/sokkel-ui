'use client'

import { AtSign, Lock, User } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import type { DesktopWindow } from '../lib/desktop'
import { useWords } from '../lib/words'
import { Door, DoorAlternatives, DoorHead, DoorInput, DoorSubmit, doorRise } from './door'
import type { IssuePlacement } from './Field'
import type { SignInFact } from './SignIn'
import { shown } from './SignIn.shared'
import { SIGN_UP_PART, signUpIssues, signUpOrder } from './SignUp.shared'

export { ACCOUNT_FIELDS, SIGN_UP_MESSAGES, SIGN_UP_PART, SIGN_UP_WORDS, emailLike, signUpIssues, signUpOrder } from './SignUp.shared'
export type { SignUpAsks } from './SignUp.shared'

/** What a person typed to make an account: the app's own fields by their `id`, and the account's. */
export interface SignUpValues {
    fields: Readonly<Record<string, string>>
    name: string
    email: string
    password: string
}

/** A field of the account's own. */
export type SignUpAccountField = 'name' | 'email' | 'password'

/** A field of the app's own, drawn before the account's, such as the service's name on a setup screen. */
export interface SignUpField {
    /** Its key in `values.fields` and in `issues`; never `name`, `email` or `password`. */
    id: string
    label: string
    placeholder?: string
    /** A line under the field. */
    help?: ReactNode
    /** May be left empty, marked so beside its label. */
    optional?: boolean
    type?: 'text' | 'url' | 'email'
    /** Drawn in the code face, as an address or a key. */
    mono?: boolean
    autoComplete?: string
    /** The icon at the field's start. */
    icon?: ReactNode
    /** Why a filled value is refused, or nothing when it will do. */
    check?: (value: string, values: SignUpValues) => string | undefined
}

export interface SignUpWords {
    title: string
    name: string
    nameHint: string
    email: string
    emailHint: string
    password: string
    passwordHint: string
    /** The rule under the password, such as "At least 8 characters". */
    passwordRule: (count: number) => string
    nameMissing: string
    emailMissing: string
    emailWrong: string
    passwordShort: (count: number) => string
    /** An own field left empty that may not be. */
    missing: string
    optional: string
    show: string
    hide: string
    submit: string
    busy: string
    or: string
    seam: string
    /** Before the link back to signing in. */
    haveAccount: string
    /** The link back to signing in. */
    signIn: string
}

const EMPTY: SignUpValues = { fields: {}, name: '', email: '', password: '' }

export interface SignUpProps {
    /** The app's mark, drawn in the current ink. */
    mark?: ReactNode
    /** Sets the mark on a tile of the primary ground; turn it off for a mark in its own colors. */
    markTile?: boolean
    /** The app's name, large in the brand pane. */
    name: string
    /** The picture over the brand pane's upper part; decorative, left out on a phone. */
    art?: ReactNode
    facts?: readonly SignInFact[]
    /** The brand pane's width in a wide room, as a CSS length or share. */
    brandWidth?: string
    /** `dark` draws the brand pane in the theme's dark tokens in either scheme; `page` follows the page. */
    brandScheme?: 'dark' | 'page'
    resizable?: boolean
    /** The storage key the brand pane's dragged width is kept under in this browser. */
    widthKey?: string
    reveal?: boolean
    /** A short line over the title in the primary ink. */
    eyebrow?: ReactNode
    /** A line under the title. */
    description?: ReactNode
    /** The app's own fields, drawn before the account's. */
    fields?: readonly SignUpField[]
    /** A heading over the app's own fields. */
    fieldsTitle?: ReactNode
    /** A heading over the account's fields. */
    accountTitle?: ReactNode
    /** Asks for the person's name over the email address. */
    askName?: boolean
    /** How many characters a new password needs, said under it and checked before sending. */
    minLength?: number
    /** Draws an icon at the start of each account field: a person, an at sign, a lock. */
    icons?: boolean
    /** The values the form starts with when it holds its own. */
    defaultValues?: Partial<SignUpValues>
    /** The values, held by the app with `onValuesChange`; the form holds its own when absent. */
    values?: SignUpValues
    onValuesChange?: (values: SignUpValues) => void
    /** Why the server refused a field, by its key, such as an address already in use: shown at once, the first taking focus, until the app takes it back. */
    issues?: Readonly<Record<string, string>>
    /**
     * Where each field says its issue: as a line under it in the critical ink (`below`, the default),
     * so a short password or an address that is none reads where it is typed; or behind the mark at
     * its end (`mark`), so the form keeps its height.
     */
    issuePlacement?: IssuePlacement
    /** Whether the form may be sent besides its own checks, such as once a typed address has answered. */
    ready?: boolean
    /** Why the last try was refused, over the submit. */
    error?: ReactNode
    /** Holds the form while a try is under way; the fields keep focus but take no typing, and the submit waits. */
    busy?: boolean
    /** Puts focus in the first field as the form opens. */
    autoFocus?: boolean
    /** Called with the values once every field passes its checks. */
    onSubmit: (values: SignUpValues) => void
    /** Where the link back to signing in goes; drawn with `onSignIn` or `signInHref`. */
    signInHref?: string
    /** Called as the link back to signing in is pressed. */
    onSignIn?: () => void
    /** Other ways in, as buttons; each is drawn full width under the rule. */
    alternatives?: ReactNode
    /** A line under the form, such as the terms an account is made under. */
    footer?: ReactNode
    /** The desktop window the screen stands in, when its native title bar is hidden; leave it off in a browser. */
    desktop?: DesktopWindow
    className?: string
    words?: Partial<SignUpWords>
}

/**
 * A sign-up screen, `SignIn`'s twin for making an account: the same brand pane with its art, mark,
 * name and facts beside a centered form of the person's name, an email address and a new password,
 * with the password's show button and its rule under it (`minLength`, 8 by default),
 * `autocomplete="new-password"` so the browser offers to make one and keep it. The app's own
 * `fields` stand before the account's, each a label with an optional `check`, under `fieldsTitle`
 * and `accountTitle` when given.
 *
 * Every field is checked as it stands: an empty field that is not `optional`, an address that is
 * none, a password too short, and what an own field's `check` says. A field's issue shows under it
 * once the field is left (or behind the mark at its end, `issuePlacement="mark"`), and every issue
 * shows, focus going to the first, when the form is sent with any; `onSubmit` hears only values that pass. `issues` are the server's refusals by field (an
 * address already in use), shown at once with focus in the first, and `error` says why a try was
 * refused, over the submit; `busy` holds the form while a try is under way, as on `SignIn`. A link
 * back to signing in (`signInHref` or `onSignIn`) stands under the form.
 */
export function SignUp({
    mark,
    markTile = true,
    name,
    art,
    facts = [],
    brandWidth = '50%',
    brandScheme = 'dark',
    resizable = false,
    widthKey,
    reveal = true,
    eyebrow,
    description,
    fields = [],
    fieldsTitle,
    accountTitle,
    askName = true,
    minLength = 8,
    icons = true,
    defaultValues,
    values: valuesGiven,
    onValuesChange,
    issues: given,
    issuePlacement = 'below',
    ready: readyGiven,
    error,
    busy = false,
    autoFocus = true,
    onSubmit,
    signInHref,
    onSignIn,
    alternatives,
    footer,
    desktop,
    className,
    words: givenWords,
}: SignUpProps) {
    const words = useWords(SIGN_UP_PART, givenWords)
    const id = useId()
    const [own, setOwn] = useState<SignUpValues>(() => ({ ...EMPTY, ...defaultValues }))
    const values = valuesGiven ?? own
    const change = (next: Partial<SignUpValues>) => {
        const changed = { ...values, ...next }
        if (valuesGiven === undefined) setOwn(changed)
        onValuesChange?.(changed)
    }
    /** The fields left since the form opened, whose issues show. */
    const [left, setLeft] = useState<ReadonlySet<string>>(() => new Set())
    const leave = (key: string) => () => {
        if (!left.has(key)) setLeft(new Set([...left, key]))
    }
    /** Whether the form was sent with an issue, so every issue shows. */
    const [tried, setTried] = useState(false)
    const checks = signUpIssues(values, { fields, askName, minLength }, words)
    const order = signUpOrder({ fields, askName })
    const issueOf = (key: string): string | undefined => given?.[key] ?? (tried || left.has(key) ? checks[key] : undefined)
    const inputs = useRef<Record<string, HTMLInputElement | null>>({})
    const input = (key: string) => (element: HTMLInputElement | null) => {
        inputs.current[key] = element
    }
    const focus = (key: string | undefined) => {
        if (key !== undefined) inputs.current[key]?.focus()
    }
    // The server's refusals take focus as they come, once the try is over.
    const refusedAt = busy ? undefined : order.find((key) => given?.[key] !== undefined)
    const refusals = JSON.stringify(given ?? {})
    useEffect(() => {
        if (refusedAt !== undefined) inputs.current[refusedAt]?.focus()
    }, [refusedAt, refusals])
    const ready = !busy && (readyGiven ?? true)
    const rise = doorRise(reveal)
    const icon = (node: ReactNode) => (icons ? node : null)
    const first = order[0]
    const heading = (title: ReactNode) =>
        title === undefined ? null : <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
    const account = (
        <>
            {askName && (
                <DoorInput
                    id={`${id}-name`}
                    label={words.name}
                    icon={icon(<User aria-hidden />)}
                    autoFocus={autoFocus && first === 'name'}
                    autoComplete="name"
                    name="name"
                    required
                    inputRef={input('name')}
                    placeholder={words.nameHint}
                    value={values.name}
                    onValueChange={(value) => change({ name: value })}
                    onBlur={leave('name')}
                    issue={issueOf('name')}
                    issuePlacement={issuePlacement}
                    held={busy}
                    words={words}
                />
            )}
            <DoorInput
                id={`${id}-email`}
                label={words.email}
                icon={icon(<AtSign aria-hidden />)}
                type="email"
                autoFocus={autoFocus && first === 'email'}
                autoComplete="email"
                name="email"
                required
                inputRef={input('email')}
                placeholder={words.emailHint}
                value={values.email}
                onValueChange={(value) => change({ email: value })}
                onBlur={leave('email')}
                issue={issueOf('email')}
                issuePlacement={issuePlacement}
                held={busy}
                words={words}
            />
            <DoorInput
                id={`${id}-password`}
                label={words.password}
                icon={icon(<Lock aria-hidden />)}
                secret
                autoComplete="new-password"
                name="new-password"
                required
                inputRef={input('password')}
                placeholder={words.passwordHint}
                value={values.password}
                onValueChange={(value) => change({ password: value })}
                onBlur={leave('password')}
                issue={issueOf('password')}
                issuePlacement={issuePlacement}
                help={words.passwordRule(minLength)}
                held={busy}
                words={words}
            />
        </>
    )
    const link =
        'rounded-mini text-primary-ink underline-offset-2 outline-none hover:underline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid'
    return (
        <Door
            slot="sign-up"
            mark={mark}
            markTile={markTile}
            name={name}
            art={art}
            facts={facts}
            brandWidth={brandWidth}
            brandScheme={brandScheme}
            resizable={resizable}
            widthKey={widthKey}
            desktop={desktop}
            seam={words.seam}
            className={className}
        >
            <form
                className="flex w-full max-w-md flex-col gap-5"
                aria-busy={busy}
                noValidate
                onSubmit={(event) => {
                    event.preventDefault()
                    if (!ready) return
                    const wrong = order.find((key) => checks[key] !== undefined)
                    if (wrong !== undefined) {
                        setTried(true)
                        focus(wrong)
                        return
                    }
                    onSubmit(values)
                }}
            >
                <DoorHead eyebrow={eyebrow} title={words.title} description={description} rise={rise(0)} />
                <div className={cn('flex flex-col gap-6', rise(1).className)} style={rise(1).style}>
                    {fields.length > 0 && (
                        <div className="flex flex-col gap-4">
                            {heading(fieldsTitle)}
                            {fields.map((field, index) => (
                                <DoorInput
                                    key={field.id}
                                    id={`${id}-field-${field.id}`}
                                    label={field.label}
                                    icon={field.icon ?? null}
                                    type={field.type}
                                    mono={field.mono}
                                    optional={field.optional}
                                    autoFocus={autoFocus && index === 0}
                                    autoComplete={field.autoComplete}
                                    name={field.id}
                                    required={field.optional !== true}
                                    inputRef={input(field.id)}
                                    placeholder={field.placeholder ?? ''}
                                    value={values.fields[field.id] ?? ''}
                                    onValueChange={(value) => change({ fields: { ...values.fields, [field.id]: value } })}
                                    onBlur={leave(field.id)}
                                    issue={issueOf(field.id)}
                                    issuePlacement={issuePlacement}
                                    help={field.help}
                                    held={busy}
                                    words={words}
                                />
                            ))}
                        </div>
                    )}
                    <div className="flex flex-col gap-4">
                        {heading(accountTitle)}
                        {account}
                    </div>
                </div>
                <DoorSubmit
                    error={error}
                    failed={shown(error)}
                    busy={busy}
                    ready={ready}
                    label={words.submit}
                    busyLabel={words.busy}
                    rise={rise(2)}
                />
                {alternatives !== undefined && (
                    <DoorAlternatives or={words.or} rise={rise(3)}>
                        {alternatives}
                    </DoorAlternatives>
                )}
                {(signInHref !== undefined || onSignIn !== undefined) && (
                    <p className="flex flex-wrap gap-x-1.5 text-help text-muted-foreground">
                        {words.haveAccount}
                        {signInHref !== undefined ? (
                            <a href={signInHref} className={link} onClick={onSignIn}>
                                {words.signIn}
                            </a>
                        ) : (
                            <button type="button" className={link} onClick={onSignIn}>
                                {words.signIn}
                            </button>
                        )}
                    </p>
                )}
                {footer !== undefined && <div className="text-help text-muted-foreground">{footer}</div>}
            </form>
        </Door>
    )
}
