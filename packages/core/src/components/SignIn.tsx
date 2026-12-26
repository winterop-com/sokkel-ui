'use client'

import { AtSign, Globe, KeyRound, Lock, User } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { type DesktopWindow } from '../lib/desktop'
import { cn } from '../lib/cn'
import { CheckboxField } from './CheckboxField'
import { Door, DoorAlternatives, DoorHead, DoorInput, DoorSubmit, doorRise } from './door'
import { Spinner } from './ui/spinner'
import { useWords } from '../lib/words'
import {
    SIGN_IN_PART,
    openingField,
    refusedField,
    rememberSettles,
    rememberUser,
    rememberedUser,
    shown,
    signInFields,
    signInReady,
} from './SignIn.shared'

export {
    SIGN_IN_PART,
    SIGN_IN_WORDS,
    keptWidth,
    openingField,
    refusedField,
    rememberSettles,
    rememberUser,
    rememberedUser,
    signInFields,
    signInReady,
} from './SignIn.shared'

/** The text that a person typed to sign in. The fields that the form does not ask for stay empty. */
export interface SignInValues {
    server: string
    /** The first credential: a username, or an email address where `identifier` is `email`. */
    user: string
    password: string
    token: string
    /**
     * Whether the person selected "Remember me". The app then keeps the session longer, and with
     * `rememberKey` the form fills in the username the next time.
     */
    remember: boolean
}

/** A small fact under the brand: the instance or the version. */
export interface SignInFact {
    label: ReactNode
    value: ReactNode
}

/** The result of a request to a server address, which the brand pane shows before a person signs in. */
export interface SignInProbe {
    /** The address of the request: the one that the user typed, or the one that the app found. */
    server: string
    /** `asking` until an answer comes, `answered` after the server answers, and `silent` when nothing answers at the address. */
    state: 'asking' | 'answered' | 'silent'
    /** The version in the server's answer. */
    version?: ReactNode
}

/** What the first credential is: a username, or an email address. */
export type SignInIdentifier = 'username' | 'email'

/** What the user can leave empty: only the password, or all the credentials, for a server that needs none. */
export type SignInOptional = 'password' | 'credentials'

export interface SignInWords {
    title: string
    server: string
    serverHint: string
    user: string
    /** A placeholder in the username field. There is none by default, because the label names the field. */
    userHint: string
    /** The label of the first field where it asks for an email address (`identifier="email"`). */
    email: string
    /** A placeholder in the email field. There is none by default, because the label names the field. */
    emailHint: string
    password: string
    /** A placeholder in the password field. There is none by default. */
    passwordHint: string
    token: string
    tokenHint: string
    /** The word beside the label of a field that the user can leave empty. */
    optional: string
    show: string
    hide: string
    remember: string
    submit: string
    busy: string
    or: string
    seam: string
    /** The server line while the app looks for a server. */
    looking: string
    /** The link in the server line after the app finds a server. It shows the field again. */
    changeServer: string
    /** The label in the brand pane for the address of a probe. */
    probeServer: string
    /** The label in the brand pane for the server's answer. */
    probeVersion: string
    /** The text in the brand pane while the app asks the address. */
    asking: string
    /** The text in the brand pane when nothing answered at the address. */
    noAnswer: string
}

const EMPTY: SignInValues = { server: '', user: '', password: '', token: '', remember: false }

/** What the form asks for: the sign-in method, whether the user must type a server address, and what the user can leave empty. */
export interface SignInAsks {
    method: 'password' | 'token'
    /** The server field shows, so the user must type an address. */
    server: boolean
    optional?: SignInOptional
}

/** A field that belongs to the form itself. */
export type SignInField = 'server' | 'user' | 'password' | 'token'

export interface SignInProps {
    /** The app's mark, in the current text color. */
    mark?: ReactNode
    /** Puts the mark on a tile with the primary color. Set it to false for a mark in its own colors. */
    markTile?: boolean
    name: string
    /** The picture above the upper part of the brand pane. It is a decoration, and does not show on a phone. */
    art?: ReactNode
    facts?: readonly SignInFact[]
    /** The width of the brand pane in a wide space, as a CSS length or percentage. */
    brandWidth?: string
    /** `dark` shows the brand pane in the dark tokens of the theme in both schemes. `page` follows the page. */
    brandScheme?: 'dark' | 'page'
    resizable?: boolean
    /**
     * The storage key under which this browser keeps the width of the brand pane after a drag. The next
     * visit uses that width. A double click on the line between the panes removes it.
     */
    widthKey?: string
    reveal?: boolean
    /** A short line above the title in the primary color, such as "Welcome to" and the name of the app. */
    eyebrow?: ReactNode
    /** A line under the title. */
    description?: ReactNode
    method?: 'password' | 'token'
    /**
     * The first credential: a `username` (the default) or an `email` address. For an email address, the
     * field has that name, uses the email keyboard and checks the value. In both cases, the app gets it as
     * `values.user`.
     */
    identifier?: SignInIdentifier
    /**
     * The address of the server, above the credentials. `true` asks for it in a field. `looking` shows in
     * place of the field that the app looks for a server, and blocks the submit. `found` shows a link there
     * to connect to a different server, which shows the field again.
     */
    server?: boolean | 'looking' | 'found'
    /** Called when the user presses the link to a different server. The field also shows without this callback. */
    onChangeServer?: () => void
    /** The result of a request to the server's address. It shows at the top of the facts in the brand pane and in the bar on a phone. */
    probe?: SignInProbe
    /** What the user can leave empty, with a mark beside its label: the password, or all the credentials. */
    optional?: SignInOptional
    /** Shows an icon at the start of each field: a globe, a person, a lock or a key. */
    icons?: boolean
    /**
     * Adds a "Remember me" box. `onSubmit` gets its value as `values.remember`, so that the app can keep the
     * session longer. With `rememberKey`, the form also keeps the username.
     */
    remember?: boolean
    /** The local storage key under which this browser keeps the username. It fills in the form's own values, and never `values`. */
    rememberKey?: string
    /** The app's own fields, in place of the username and password or the token. */
    children?: ReactNode
    /**
     * Whether the user can submit the form, in addition to the check that the required fields are filled. An
     * example is that a typed address answered. With `children`, it tells whether the app's own fields are
     * filled.
     */
    ready?: boolean
    /** The values at the start, when the form keeps its own values. */
    defaultValues?: Partial<SignInValues>
    /** The values, when the app controls them with `onValuesChange`. Without it, the form keeps its own. */
    values?: SignInValues
    /**
     * Called for each change to the values, whether the app controls them or not. The app can use it to ask
     * a server address while the user types it.
     */
    onValuesChange?: (values: SignInValues) => void
    error?: ReactNode
    /** The field that `error` is about, which gets the focus when the error comes. The default is the password or the token. */
    errorField?: SignInField
    /** Blocks the form while a try is in progress. The fields keep the focus but do not take text, and the submit waits. */
    busy?: boolean
    /**
     * Moves the focus to the first field of the form when it opens, or to the first empty one. An example is
     * the password when the form filled in the username.
     */
    autoFocus?: boolean
    onSubmit: (values: SignInValues) => void
    /** Other ways to sign in, as buttons. Each one has the full width, under the line. */
    alternatives?: ReactNode
    /** A line under the form, such as whom to ask for an account. */
    footer?: ReactNode
    /** The desktop window that contains the screen, when its native title bar is hidden. Do not use it in a browser. */
    desktop?: DesktopWindow
    className?: string
    words?: Partial<SignInWords>
}

/**
 * A sign-in screen with two panes that are as tall as the window: a brand pane and a form pane.
 *
 * The brand pane has `art` over its upper part, which is `LevelBars` or `FlowLines` from the library, or the
 * app's own picture. At its foot are the `mark`, a large `name`, and a few `facts` under them, such as the
 * instance and the version. The pane is dark in every scheme, in the theme's own dark tokens, unless
 * `brandScheme` is `page`.
 *
 * The form pane is centered. It starts with an `eyebrow` in the primary color, the title and a
 * `description`. Then come the fields:
 *
 * - a username (or an email address, `identifier="email"`) and a password with a button that shows it,
 * - or one token field (`method`),
 * - or the app's own fields as `children`.
 *
 * Each field has an icon at its start, unless `icons` is false. With `optional`, the user can leave the
 * password or all the credentials empty, for a server that needs none. The names of the fields and their
 * required marks are for the browser and its password manager. When the form opens, the focus goes to the
 * first field, or to the first empty one, unless `autoFocus` is false. `alternatives` are other ways to sign
 * in, under a line with "or", and have the full width.
 *
 * `error` tells above the submit button why the last try was refused. It moves the focus to the password (or
 * the token, or `errorField`) for a new try. `busy` blocks the form while a try is in progress, and its
 * fields keep the focus but do not take text.
 *
 * The address of a `server` is above the credentials. If the app itself finds the server, the place of the
 * field shows that it is looking (`server="looking"`). After that (`found`), a link lets the user connect to
 * a different server, and shows the field again.
 *
 * The app can control the fields with `values` and `onValuesChange`, or only follow them with
 * `onValuesChange`. Thus it can ask an address while the user types it. `probe` shows in the brand pane what
 * answered there: the version of the server, or that nothing answered. `ready` can block the submit until
 * there is an answer.
 *
 * `remember` adds a "Remember me" box. `onSubmit` gets its value, so that the app can keep the session
 * longer than that of the browser. `rememberKey` keeps the username in this browser under that key and fills
 * it in the next time. If there is a box, the form does this only when the user selects it.
 *
 * The form keeps the username only after a successful try. That is a busy try that ends without an error, or
 * a form that unmounts after a submit with no error since. The form never keeps the password. The fields
 * have names for the password manager of the browser, which keeps it.
 *
 * `resizable` lets the user drag the line between the panes to change the width of the brand pane, from
 * `brandWidth` (half by default). A double click resets it, and `widthKey` keeps the width in this browser
 * for the next visit. `reveal` moves the parts of the form up into place when the screen opens. They do not
 * move when motion is reduced.
 *
 * The screen uses its own width. In a narrow space, as on a phone, the brand pane becomes a bar above the
 * form. The bar has the mark, the name and the value of the first fact. The art does not show. The bar has
 * the same background as the wide pane, so that the brand looks the same at every width.
 *
 * With `desktop`, in a desktop window whose native title bar is hidden, a drag on the brand pane (or the
 * bar) moves the window. `trafficLights` leaves space at the start of the bar for the window's buttons. The
 * inset of the wide pane already leaves that space.
 */
export function SignIn({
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
    method = 'password',
    identifier = 'username',
    server = false,
    onChangeServer,
    probe,
    optional,
    icons = true,
    remember = false,
    rememberKey,
    children,
    ready: readyGiven,
    defaultValues,
    values: valuesGiven,
    onValuesChange,
    error,
    errorField,
    busy = false,
    autoFocus = true,
    onSubmit,
    alternatives,
    footer,
    desktop,
    className,
    words: given,
}: SignInProps) {
    const words = useWords(SIGN_IN_PART, given)
    const id = useId()
    const [own, setOwn] = useState<SignInValues>(() => {
        const kept = rememberKey === undefined ? '' : rememberedUser(rememberKey)
        return { ...EMPTY, ...(kept === '' ? {} : { user: kept, remember: true }), ...defaultValues }
    })
    const values = valuesGiven ?? own
    const change = (next: Partial<SignInValues>) => {
        const changed = { ...values, ...next }
        if (valuesGiven === undefined) setOwn(changed)
        onValuesChange?.(changed)
    }
    const set = (key: 'server' | 'user' | 'password' | 'token') => (value: string) => change({ [key]: value })
    /** The link to a different server was pressed; a new `server` from the app starts over. */
    const [asked, setAsked] = useState(false)
    const [askedFor, setAskedFor] = useState(server)
    if (askedFor !== server) {
        setAskedFor(server)
        setAsked(false)
    }
    const serverField = server === true || (server === 'found' && asked)
    const credentialsOptional = optional === 'credentials'
    const email = identifier === 'email'
    const filled =
        (children === undefined
            ? signInReady(values, { method, server: serverField, optional })
            : !serverField || values.server.trim() !== '') &&
        (readyGiven ?? true)
    const ready = filled && server !== 'looking' && !busy
    const failed = shown(error)
    const fields = signInFields({ method, server: serverField, own: children !== undefined })
    const inputs = useRef<Partial<Record<SignInField, HTMLInputElement | null>>>({})
    const input = (field: SignInField) => (element: HTMLInputElement | null) => {
        inputs.current[field] = element
    }
    const [opening] = useState(() => (autoFocus ? openingField(fields, values) : undefined))
    /** Focus goes to the field to try again in as an error comes and the form is free. */
    const refused = failed && !busy
    const refusedAt = refusedField(fields, errorField)
    useEffect(() => {
        if (!refused || refusedAt === undefined) return
        const element = inputs.current[refusedAt]
        if (element === undefined || element === null) return
        element.focus()
        if (refusedAt === 'password' || refusedAt === 'token') element.select()
    }, [refused, refusedAt])
    /** The username waiting to be kept since the last submit, and the error shown at that submit. */
    const pending = useRef<{ user: string; error: ReactNode } | null>(null)
    const wasBusy = useRef(busy)
    const keyRef = useRef(rememberKey)
    useEffect(() => {
        keyRef.current = rememberKey
        const was = wasBusy.current
        wasBusy.current = busy
        const waiting = pending.current
        if (waiting === null || rememberKey === undefined) return
        const settled = rememberSettles(waiting.error, was, { busy, error })
        if (settled === 'wait') return
        if (settled === 'keep') rememberUser(rememberKey, waiting.user)
        pending.current = null
    }, [busy, error, rememberKey])
    useEffect(
        () => () => {
            const waiting = pending.current
            if (waiting !== null && keyRef.current !== undefined) rememberUser(keyRef.current, waiting.user)
        },
        [],
    )
    const icon = (node: ReactNode) => (icons ? node : null)
    /** What the probe heard, as the brand pane and the phone's bar say it. */
    const heard =
        probe === undefined ? undefined : probe.state === 'asking' ? (
            <span className="inline-flex items-center gap-1.5">
                <Spinner className="size-3" aria-hidden />
                {words.asking}
            </span>
        ) : probe.state === 'silent' ? (
            <span className="text-critical-ink">{words.noAnswer}</span>
        ) : (
            probe.version
        )
    const shownFacts: SignInFact[] =
        probe === undefined
            ? [...facts]
            : [
                  { label: words.probeServer, value: probe.server },
                  ...(heard === undefined || heard === null ? [] : [{ label: words.probeVersion, value: heard }]),
                  ...facts,
              ]
    /** What the phone's bar says at its end: what the probe heard, or the first fact's value. */
    const bar =
        probe === undefined ? undefined : (
            <span className="flex min-w-0 flex-1 basis-0 items-baseline justify-end gap-2 font-mono text-xs text-muted-foreground">
                <span className="min-w-0 truncate">{probe.server}</span>
                {heard !== undefined && heard !== null && <span className="shrink-0">{heard}</span>}
            </span>
        )
    const rise = doorRise(reveal)

    return (
        <Door
            slot="sign-in"
            mark={mark}
            markTile={markTile}
            name={name}
            art={art}
            facts={shownFacts}
            bar={bar}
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
                onSubmit={(event) => {
                    event.preventDefault()
                    if (!ready) return
                    if (rememberKey !== undefined) {
                        const keep = !remember || values.remember
                        // Forgetting happens at once; keeping waits until the try has gone through.
                        if (!keep) rememberUser(rememberKey, '')
                        pending.current = keep ? { user: values.user.trim(), error } : null
                    }
                    onSubmit(values)
                }}
            >
                <DoorHead eyebrow={eyebrow} title={words.title} description={description} rise={rise(0)} />
                <div className={cn('flex flex-col gap-4', rise(1).className)} style={rise(1).style}>
                    {serverField && (
                        <DoorInput
                            id={`${id}-server`}
                            label={words.server}
                            icon={icon(<Globe aria-hidden />)}
                            type="url"
                            mono
                            autoFocus={asked || opening === 'server'}
                            autoComplete="url"
                            name="server"
                            required
                            inputRef={input('server')}
                            placeholder={words.serverHint}
                            value={values.server}
                            onValueChange={set('server')}
                            held={busy}
                            words={words}
                        />
                    )}
                    {server === 'looking' && (
                        <p role="status" className="flex items-center gap-2 text-help text-muted-foreground">
                            <Spinner className="size-3.5" aria-hidden />
                            {words.looking}
                        </p>
                    )}
                    {server === 'found' && !asked && (
                        <p className="flex text-help">
                            <button
                                type="button"
                                disabled={busy}
                                className="rounded-mini text-primary-ink underline-offset-2 outline-none hover:underline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid disabled:opacity-disabled"
                                onClick={() => {
                                    setAsked(true)
                                    onChangeServer?.()
                                }}
                            >
                                {words.changeServer}
                            </button>
                        </p>
                    )}
                    {children ??
                        (method === 'token' ? (
                            <DoorInput
                                id={`${id}-token`}
                                label={words.token}
                                icon={icon(<KeyRound aria-hidden />)}
                                secret
                                mono
                                optional={credentialsOptional}
                                autoFocus={opening === 'token'}
                                autoComplete="current-password"
                                name="token"
                                required={!credentialsOptional}
                                inputRef={input('token')}
                                placeholder={words.tokenHint}
                                value={values.token}
                                onValueChange={set('token')}
                                held={busy}
                                words={words}
                            />
                        ) : (
                            <>
                                <DoorInput
                                    id={`${id}-user`}
                                    label={email ? words.email : words.user}
                                    icon={icon(email ? <AtSign aria-hidden /> : <User aria-hidden />)}
                                    type={email ? 'email' : 'text'}
                                    optional={credentialsOptional}
                                    autoFocus={opening === 'user'}
                                    autoComplete="username"
                                    name={email ? 'email' : 'username'}
                                    required={!credentialsOptional}
                                    inputRef={input('user')}
                                    placeholder={email ? words.emailHint : words.userHint}
                                    value={values.user}
                                    onValueChange={set('user')}
                                    held={busy}
                                    words={words}
                                />
                                <DoorInput
                                    id={`${id}-password`}
                                    label={words.password}
                                    icon={icon(<Lock aria-hidden />)}
                                    secret
                                    optional={optional !== undefined}
                                    autoFocus={opening === 'password'}
                                    autoComplete="current-password"
                                    name="password"
                                    required={optional === undefined}
                                    inputRef={input('password')}
                                    placeholder={words.passwordHint}
                                    value={values.password}
                                    onValueChange={set('password')}
                                    held={busy}
                                    words={words}
                                />
                            </>
                        ))}
                    {remember && (
                        <CheckboxField
                            label={words.remember}
                            checked={values.remember}
                            onCheckedChange={(checked) => change({ remember: checked })}
                            disabled={busy}
                        />
                    )}
                </div>
                <DoorSubmit
                    error={error}
                    failed={failed}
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
                {footer !== undefined && <div className="text-help text-muted-foreground">{footer}</div>}
            </form>
        </Door>
    )
}
