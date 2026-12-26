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

/** The text that a person typed to create an account: the app's own fields by their `id`, and the fields of the account. */
export interface SignUpValues {
    fields: Readonly<Record<string, string>>
    name: string
    email: string
    password: string
}

/** A field that belongs to the account. */
export type SignUpAccountField = 'name' | 'email' | 'password'

/** A field of the app, before those of the account, such as the name of the service on a setup screen. */
export interface SignUpField {
    /** Its key in `values.fields` and in `issues`. Do not use `name`, `email` or `password`. */
    id: string
    label: string
    placeholder?: string
    /** A line under the field. */
    help?: ReactNode
    /** The user can leave the field empty. A mark beside its label shows this. */
    optional?: boolean
    type?: 'text' | 'url' | 'email'
    /** Shows the field in the code face, as for an address or a key. */
    mono?: boolean
    autoComplete?: string
    /** The icon at the start of the field. */
    icon?: ReactNode
    /** Why a filled value is refused, or undefined when the value is valid. */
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
    /** The issue of an empty own field that is not optional. */
    missing: string
    optional: string
    show: string
    hide: string
    submit: string
    busy: string
    or: string
    seam: string
    /** The text before the link to sign in. */
    haveAccount: string
    /** The link to sign in. */
    signIn: string
}

const EMPTY: SignUpValues = { fields: {}, name: '', email: '', password: '' }

export interface SignUpProps {
    /** The app's mark, in the current text color. */
    mark?: ReactNode
    /** Puts the mark on a tile with the primary color. Set it to false for a mark in its own colors. */
    markTile?: boolean
    /** The name of the app, large in the brand pane. */
    name: string
    /** The picture above the upper part of the brand pane. It is a decoration, and does not show on a phone. */
    art?: ReactNode
    facts?: readonly SignInFact[]
    /** The width of the brand pane in a wide space, as a CSS length or percentage. */
    brandWidth?: string
    /** `dark` shows the brand pane in the dark tokens of the theme in both schemes. `page` follows the page. */
    brandScheme?: 'dark' | 'page'
    resizable?: boolean
    /** The storage key under which this browser keeps the width of the brand pane after a drag. */
    widthKey?: string
    reveal?: boolean
    /** A short line above the title in the primary color. */
    eyebrow?: ReactNode
    /** A line under the title. */
    description?: ReactNode
    /** The app's own fields, before those of the account. */
    fields?: readonly SignUpField[]
    /** A heading above the app's own fields. */
    fieldsTitle?: ReactNode
    /** A heading above the fields of the account. */
    accountTitle?: ReactNode
    /** Asks for the name of the person, above the email address. */
    askName?: boolean
    /** The minimum number of characters in a new password. It shows under the field, and the form checks it before the submit. */
    minLength?: number
    /** Shows an icon at the start of each account field: a person, an at sign, a lock. */
    icons?: boolean
    /** The values at the start, when the form keeps its own values. */
    defaultValues?: Partial<SignUpValues>
    /** The values, when the app controls them with `onValuesChange`. Without it, the form keeps its own. */
    values?: SignUpValues
    onValuesChange?: (values: SignUpValues) => void
    /**
     * Why the server refused a field, by its key, such as an address that is already in use. The
     * issues show at once, and the first one gets the focus. They stay until the app removes them.
     */
    issues?: Readonly<Record<string, string>>
    /**
     * Where the issue of each field shows. `below`, the default, puts it as a line under the field in
     * the critical color. The user then sees a short password or a wrong address where they type it.
     * `mark` puts it behind the mark at the field's end, so that the form keeps its height.
     */
    issuePlacement?: IssuePlacement
    /** Whether the user can submit the form, in addition to its own checks, such as after a typed address answers. */
    ready?: boolean
    /** Why the last try was refused, above the submit button. */
    error?: ReactNode
    /** Blocks the form while a try is in progress. The fields keep the focus but do not take text, and the submit waits. */
    busy?: boolean
    /** Moves the focus to the first field when the form opens. */
    autoFocus?: boolean
    /** Called with the values after every field passes its checks. */
    onSubmit: (values: SignUpValues) => void
    /** The address of the link to sign in. The link shows with `onSignIn` or `signInHref`. */
    signInHref?: string
    /** Called when the user presses the link to sign in. */
    onSignIn?: () => void
    /** Other ways to sign in, as buttons. Each one has the full width, under the line. */
    alternatives?: ReactNode
    /** A line under the form, such as the terms for an account. */
    footer?: ReactNode
    /** The desktop window that contains the screen, when its native title bar is hidden. Do not use it in a browser. */
    desktop?: DesktopWindow
    className?: string
    words?: Partial<SignUpWords>
}

/**
 * A sign-up screen, like `SignIn` but to create an account. It has the same brand pane with its art,
 * mark, name and facts. Beside it is a centered form with the person's name, an email address and a
 * new password.
 *
 * The password has a button that shows it, and its rule is under it (`minLength`, 8 by default). It
 * has `autocomplete="new-password"`, so that the browser can make a password and keep it. The app's
 * own `fields` are before those of the account. Each one has a label and an optional `check`, and
 * `fieldsTitle` and `accountTitle` are optional headings.
 *
 * The form checks every field for its current value. An issue is an empty field that is not
 * `optional`, an email address that is not valid, or a password that is too short. It can also come
 * from the `check` of an own field. The issue of a field shows under it after the user leaves the
 * field (or behind the mark at its end, with `issuePlacement="mark"`). When the user submits a form
 * with issues, every issue shows and the focus goes to the first. `onSubmit` gets only valid values.
 *
 * `issues` are the server's refusals by field (an address that is already in use). They show at once,
 * and the first one gets the focus. `error` tells above the submit button why a try was refused.
 * `busy` blocks the form while a try is in progress, as in `SignIn`. A link to sign in (`signInHref`
 * or `onSignIn`) is under the form.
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
