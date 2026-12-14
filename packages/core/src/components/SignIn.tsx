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

/** What a person typed to sign in; the fields the form does not ask for stay empty. */
export interface SignInValues {
    server: string
    /** The first credential: a username, or an email address where `identifier` is `email`. */
    user: string
    password: string
    token: string
    /** Whether the person asked to be remembered: the app keeps the session longer, and with `rememberKey` the form fills in the username next time. */
    remember: boolean
}

/** A small fact under the brand: the instance, the version. */
export interface SignInFact {
    label: ReactNode
    value: ReactNode
}

/** What asking a server address found, for the brand pane to say before anyone signs in. */
export interface SignInProbe {
    /** The address asked: the one typed, or the one found. */
    server: string
    /** `asking` until an answer comes, `answered` once the server has, `silent` when nothing answered at the address. */
    state: 'asking' | 'answered' | 'silent'
    /** The version the server answered with. */
    version?: ReactNode
}

/** What the first credential is: a username, or an email address. */
export type SignInIdentifier = 'username' | 'email'

/** What may be left empty: the password alone, or the credentials altogether, for a server that needs none. */
export type SignInOptional = 'password' | 'credentials'

export interface SignInWords {
    title: string
    server: string
    serverHint: string
    user: string
    /** A placeholder in the username field; none by default, as the label names it. */
    userHint: string
    /** The first field's label where it asks for an email address (`identifier="email"`). */
    email: string
    /** A placeholder in the email field; none by default, as the label names it. */
    emailHint: string
    password: string
    /** A placeholder in the password field; none by default. */
    passwordHint: string
    token: string
    tokenHint: string
    /** Beside the label of a field that may be left empty. */
    optional: string
    show: string
    hide: string
    remember: string
    submit: string
    busy: string
    or: string
    seam: string
    /** The server line while a server is looked for. */
    looking: string
    /** The server line's link once a server is found, which brings the field back. */
    changeServer: string
    /** The brand pane's label for the address a probe asked. */
    probeServer: string
    /** The brand pane's label for what the server answered. */
    probeVersion: string
    /** What the brand pane says while the address is asked. */
    asking: string
    /** What the brand pane says when nothing answered at the address. */
    noAnswer: string
}

const EMPTY: SignInValues = { server: '', user: '', password: '', token: '', remember: false }

/** What the form asks for: the way in, whether a server address is typed, and what may be left empty. */
export interface SignInAsks {
    method: 'password' | 'token'
    /** The server field is shown, so an address must be typed. */
    server: boolean
    optional?: SignInOptional
}

/** A field of the form's own. */
export type SignInField = 'server' | 'user' | 'password' | 'token'

export interface SignInProps {
    /** The app's mark, drawn in the current ink. */
    mark?: ReactNode
    /** Sets the mark on a tile of the primary ground; turn it off for a mark in its own colors. */
    markTile?: boolean
    name: string
    /** The picture over the brand pane's upper part; decorative, left out on a phone. */
    art?: ReactNode
    facts?: readonly SignInFact[]
    /** The brand pane's width in a wide room, as a CSS length or share. */
    brandWidth?: string
    /** `dark` draws the brand pane in the theme's dark tokens in either scheme; `page` follows the page. */
    brandScheme?: 'dark' | 'page'
    resizable?: boolean
    /** The storage key the brand pane's dragged width is kept under in this browser, restored on the next visit; a double click on the seam forgets it. */
    widthKey?: string
    reveal?: boolean
    /** A short line over the title in the primary ink, such as "Welcome to" and the app's name. */
    eyebrow?: ReactNode
    /** A line under the title. */
    description?: ReactNode
    method?: 'password' | 'token'
    /**
     * What the first credential is: a `username` (the default) or an `email` address, which the field
     * then names, asks for with the email keyboard and checks as one. Either way it reaches the app as
     * `values.user`.
     */
    identifier?: SignInIdentifier
    /**
     * The server's address over the credentials: `true` asks for it in a field; `looking` says a
     * server is being looked for in the field's place and holds the submit; `found` puts a link to
     * connect to a different server there, which brings the field back.
     */
    server?: boolean | 'looking' | 'found'
    /** Called as the link to a different server is pressed, the field shown either way. */
    onChangeServer?: () => void
    /** What asking the server's address found, said at the top of the brand pane's facts and in the phone's bar. */
    probe?: SignInProbe
    /** What may be left empty, marked so beside its label: the password, or the credentials altogether. */
    optional?: SignInOptional
    /** Draws an icon at the start of each field: a globe, a person, a lock or a key. */
    icons?: boolean
    /** Offers a "Remember me" box. Its answer reaches `onSubmit` as `values.remember`, for the app to keep the session longer; with `rememberKey` the form also keeps the username. */
    remember?: boolean
    /** The local storage key the username is kept under in this browser; it fills the form's own values, never `values`. */
    rememberKey?: string
    /** The app's own fields, in place of the username and password or the token. */
    children?: ReactNode
    /**
     * Whether the form may be sent besides the fields it asks for being filled, such as once a typed
     * address has answered; with `children`, whether the app's own fields are filled.
     */
    ready?: boolean
    /** The values the form starts with when it holds its own. */
    defaultValues?: Partial<SignInValues>
    /** The values, held by the app with `onValuesChange`; the form holds its own when absent. */
    values?: SignInValues
    /** Called with every change to the values, held by the app or by the form, such as to ask a server address as it is typed. */
    onValuesChange?: (values: SignInValues) => void
    error?: ReactNode
    /** The field `error` is about, which takes focus when it comes; the password, or the token, by default. */
    errorField?: SignInField
    /** Holds the form while a try is under way; the fields keep focus but take no typing, and the submit waits. */
    busy?: boolean
    /** Puts focus in the form's first field as it opens, or the first one empty, such as the password once the username is remembered. */
    autoFocus?: boolean
    onSubmit: (values: SignInValues) => void
    /** Other ways in, as buttons; each is drawn full width under the rule. */
    alternatives?: ReactNode
    /** A line under the form, such as who to ask for an account. */
    footer?: ReactNode
    /** The desktop window the screen stands in, when its native title bar is hidden; leave it off in a browser. */
    desktop?: DesktopWindow
    className?: string
    words?: Partial<SignInWords>
}

/**
 * A sign-in screen in two panes the window's height. The brand pane holds `art` over its upper
 * part (`LevelBars` and `FlowLines` ship with the library, or the app's own picture), the `mark`
 * and `name` large at its foot, and a few `facts` under them, such as the instance and the
 * version. It is dark in every scheme, in the theme's own dark tokens, unless `brandScheme` is
 * `page`. The form pane, centered, opens with an `eyebrow` in the primary ink, the title and a
 * `description`, then the fields: a username (or an email address, `identifier="email"`) and password with the password's show button, or one
 * token field (`method`), or the app's own fields as `children`, each field led by an icon unless
 * `icons` is off. `optional` lets the password, or every credential, be left empty, for a server
 * that needs none. `error` says why the last try was refused, over the submit, and puts focus in the
 * password (or the token, or `errorField`) to try again; `busy` holds the form while a try is under
 * way, its fields still focused but taking no typing. The first field, or the first one empty, takes
 * focus as the form opens unless `autoFocus` is off. The fields are named and marked required for
 * the browser and its password manager. `alternatives` are other ways in, under a rule with "or", drawn full
 * width.
 *
 * A `server` address stands above the credentials. Where the app finds the server itself, the
 * field's place says it is looking (`server="looking"`), and once found (`found`) offers a link to
 * connect to a different server instead, which brings the field back. `values` with
 * `onValuesChange` hold the fields from outside, or `onValuesChange` alone follows them, so the app
 * can ask an address as it is typed; `probe` says what answered there, the server's version or
 * that nothing did, in the brand pane, and `ready` can hold the submit until it has.
 *
 * `remember` adds a "Remember me" box whose answer reaches `onSubmit`, for the app to keep the
 * session longer than the browser's. `rememberKey` keeps the username in this browser under that
 * key and fills it in next time, only when the box is ticked if there is one, and only once the try
 * has gone through: a busy try that ends with no error, or the form taken off the page after a
 * submit with no error since. The password is never
 * kept by the form: the fields name themselves for the browser's password manager, which keeps it. `resizable` puts a seam between the panes to drag
 * the brand pane's width, from `brandWidth` (half by default), double click putting it back;
 * `widthKey` keeps the dragged width in this browser for the next visit.
 * `reveal` lets the form's parts rise into place as the screen opens, held still when motion is
 * reduced.
 *
 * It answers to its own width: in a narrow room, as on a phone, the brand pane becomes a bar over
 * the form with the mark, the name and the first fact's value, and the art is left out; the bar
 * stands on the same ground as the wide pane, so the brand reads alike at every width.
 *
 * With `desktop`, in a desktop window whose native title bar is hidden, the brand pane (or the
 * bar) drags the window, and `trafficLights` leaves room at the bar's start for the window's
 * buttons; the wide pane's own inset already clears them.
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
