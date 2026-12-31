'use client'

import { ArrowRight, CircleAlert, Eye, EyeOff } from 'lucide-react'
import { useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from 'react'

import { useKeepFocus } from '../hooks/use-keep-focus'
import { useThemeName } from '../hooks/use-theme-name'
import { cn } from '../lib/cn'
import { useTrafficLights, type DesktopWindow } from '../lib/desktop'
import { trafficLightsStyle, windowPressHandler } from '../lib/desktop.shared'
import { useDesktopFullscreen } from '../lib/fullscreen'
import { readStored, writeStored } from '../lib/stored'
import { Field, type IssuePlacement } from './Field'
import { describedBy } from './Field.shared'
import { ResizeHandle } from './ResizeHandle'
import { Alert, AlertDescription } from './ui/alert'
import { Button } from './ui/button'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from './ui/input-group'
import { Spinner } from './ui/spinner'
import { BRAND_MIN, keptWidth } from './SignIn.shared'

export { doorRise } from './door.shared'

const FORM_ROOM = 480

/** A small fact under the brand: the instance, the version. */
export interface DoorFact {
    label: ReactNode
    value: ReactNode
}

/** The words a door's field says beside its label and on its show button. */
export interface DoorInputWords {
    optional: string
    show: string
    hide: string
}

/** A text input with an icon at its start, when given, and, for a secret, a button at its end that shows it. */
export interface DoorInputProps {
    id: string
    label: string
    icon: ReactNode
    value: string
    onValueChange: (value: string) => void
    onBlur?: (event: FocusEvent<HTMLInputElement>) => void
    placeholder: string
    type?: string
    secret?: boolean
    mono?: boolean
    optional?: boolean
    autoFocus?: boolean
    autoComplete?: string
    name: string
    required?: boolean
    /** While a try is under way: the field keeps focus but takes no typing. */
    held: boolean
    inputRef?: (input: HTMLInputElement | null) => void
    /** Why the value is refused, under the field or behind the mark at its end, by `issuePlacement`. */
    issue?: string
    /** Where the issue is said: as a line under the field (`below`, the default) or behind the mark at its end. */
    issuePlacement?: IssuePlacement
    /** A line under the field, such as the rule a new password keeps. */
    help?: ReactNode
    words: DoorInputWords
}

export function DoorInput({
    id,
    label,
    icon,
    value,
    onValueChange,
    onBlur,
    placeholder,
    type = 'text',
    secret = false,
    mono = false,
    optional = false,
    autoFocus,
    autoComplete,
    name,
    required = false,
    held,
    inputRef,
    issue,
    issuePlacement = 'below',
    help,
    words,
}: DoorInputProps) {
    const [shown, setShown] = useState(false)
    return (
        <Field id={id} label={label} hint={optional ? words.optional : undefined} error={issue} issuePlacement={issuePlacement} help={help}>
            <InputGroup className={cn('h-11', held && 'opacity-50')}>
                {icon !== null && <InputGroupAddon className="pl-3.5">{icon}</InputGroupAddon>}
                <InputGroupInput
                    ref={inputRef}
                    id={id}
                    name={name}
                    type={secret && !shown ? 'password' : type}
                    value={value}
                    placeholder={placeholder}
                    autoFocus={autoFocus}
                    autoComplete={autoComplete}
                    required={required}
                    readOnly={held}
                    aria-disabled={held || undefined}
                    aria-invalid={issue === undefined ? undefined : true}
                    aria-describedby={describedBy(id, { help, issuesBelow: issuePlacement === 'below' && issue !== undefined })}
                    spellCheck={mono || secret || type === 'email' ? false : undefined}
                    autoCapitalize={mono || secret || type === 'email' ? 'none' : undefined}
                    className={cn('h-full', icon === null ? 'pl-3.5' : 'pl-2', mono && 'font-mono')}
                    onChange={(event) => onValueChange(event.target.value)}
                    onBlur={onBlur}
                />
                {secret && (
                    <InputGroupAddon align="inline-end" className="pr-2">
                        <InputGroupButton
                            size="xs"
                            square
                            aria-label={shown ? words.hide : words.show}
                            aria-pressed={shown}
                            onClick={() => setShown(!shown)}
                        >
                            {shown ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                        </InputGroupButton>
                    </InputGroupAddon>
                )}
            </InputGroup>
        </Field>
    )
}

/** A door's form head: the eyebrow in the primary ink, the title and a line under it. */
export interface DoorHeadProps {
    eyebrow?: ReactNode
    title: ReactNode
    description?: ReactNode
    rise: { className?: string; style?: CSSProperties }
}

export function DoorHead({ eyebrow, title, description, rise }: DoorHeadProps) {
    return (
        <div className={cn('flex flex-col gap-1.5', rise.className)} style={rise.style}>
            {eyebrow !== undefined && <p className="text-eyebrow text-primary-ink uppercase">{eyebrow}</p>}
            <h1 className="text-welcome-title">{title}</h1>
            {description !== undefined && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
    )
}

/** A door's error over its submit, and the submit, held while not `ready` and waiting while `busy`. */
export interface DoorSubmitProps {
    error: ReactNode
    failed: boolean
    busy: boolean
    ready: boolean
    label: string
    busyLabel: string
    rise: { className?: string; style?: CSSProperties }
}

export function DoorSubmit({ error, failed, busy, ready, label, busyLabel, rise }: DoorSubmitProps) {
    return (
        <div className={cn('flex flex-col gap-3', rise.className)} style={rise.style}>
            {failed && (
                <Alert variant="destructive">
                    <CircleAlert aria-hidden />
                    <AlertDescription className="text-destructive">{error}</AlertDescription>
                </Alert>
            )}
            {/* A shut submit stays focusable, so focus is kept through a try. */}
            <Button type="submit" size="lg" aria-disabled={!ready || undefined} className={cn('h-11 w-full', busy && 'cursor-progress')}>
                {busy && <Spinner data-icon="inline-start" />}
                {busy ? busyLabel : label}
                {!busy && <ArrowRight data-icon="inline-end" aria-hidden />}
            </Button>
        </div>
    )
}

/** Other ways in under a rule with "or", each drawn full width. */
export interface DoorAlternativesProps {
    or: string
    children: ReactNode
    rise: { className?: string; style?: CSSProperties }
}

export function DoorAlternatives({ or, children, rise }: DoorAlternativesProps) {
    return (
        <div className={cn('flex flex-col gap-5', rise.className)} style={rise.style}>
            <div className="flex items-center gap-3 text-help text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                {or}
                <span className="h-px flex-1 bg-border" />
            </div>
            <div className="flex flex-col gap-2 *:h-11 *:w-full">{children}</div>
        </div>
    )
}

export interface DoorProps {
    /** The root's `data-slot`. */
    slot: string
    mark?: ReactNode
    markTile: boolean
    name: string
    art?: ReactNode
    facts: readonly DoorFact[]
    /** What the phone's bar says at its end; the first fact's value when not given. */
    bar?: ReactNode
    brandWidth: string
    brandScheme: 'dark' | 'page'
    resizable: boolean
    widthKey?: string
    desktop?: DesktopWindow
    /** The seam's name. */
    seam: string
    className?: string
    /** The form pane's content. */
    children: ReactNode
}

/**
 * The two panes the account screens stand in, the window's height: the brand pane with the art over
 * its upper part and the mark, the name and the facts at its foot, dark in every scheme unless
 * `brandScheme` is `page`, beside the centered form pane; on a narrow room the brand pane is a bar
 * over the form. The seam between them drags with `resizable`, its width kept under `widthKey`.
 */
export function Door({
    slot,
    mark,
    markTile,
    name,
    art,
    facts,
    bar,
    brandWidth,
    brandScheme,
    resizable,
    widthKey,
    desktop,
    seam,
    className,
    children,
}: DoorProps) {
    const theme = useThemeName()
    const root = useRef<HTMLDivElement>(null)
    const brand = useRef<HTMLElement>(null)
    const [dragged, setDragged] = useState<number | null>(() => (widthKey === undefined ? null : keptWidth(readStored(widthKey))))
    const drag = (width: number) => {
        setDragged(width)
        if (widthKey !== undefined) writeStored(widthKey, String(width))
    }
    const undrag = () => {
        setDragged(null)
        if (widthKey !== undefined) writeStored(widthKey, null)
    }
    const dark = brandScheme === 'dark'
    const windowDrag = desktop === undefined ? undefined : ''
    const lights = useTrafficLights(desktop)
    useDesktopFullscreen(desktop)
    useKeepFocus()
    const maxBrand = () => Math.max(BRAND_MIN, (root.current?.offsetWidth ?? BRAND_MIN + FORM_ROOM) - FORM_ROOM)
    const firstFact = facts[0]

    const markBox = (size: 'large' | 'small') =>
        mark === undefined ? null : (
            <span
                className={cn(
                    'flex shrink-0 items-center justify-center',
                    markTile && 'rounded-surface bg-primary text-primary-foreground',
                    size === 'large' ? 'size-18 [&_svg]:size-10' : 'size-10 [&_svg]:size-6',
                )}
            >
                {mark}
            </span>
        )

    /** The brand's ground, dark in every scheme when asked, in the document's theme; the wide pane and the phone's bar alike. */
    const ground = (node: ReactNode, wrap: string) =>
        dark ? (
            <div className={cn('dark scheme-dark', wrap)}>
                <div data-theme-scope={theme} className="flex size-full bg-brand-ground text-foreground">
                    {node}
                </div>
            </div>
        ) : (
            <div className={cn('flex bg-brand-ground text-foreground', wrap)}>{node}</div>
        )

    return (
        <div
            ref={root}
            data-slot={slot}
            className={cn('@container flex min-h-svh w-full bg-background text-foreground', className)}
            style={{ ...trafficLightsStyle(desktop), '--brand-width': brandWidth } as CSSProperties}
            onMouseDown={windowPressHandler(desktop)}
        >
            <div className="flex w-full flex-1 flex-col @3xl:flex-row">
                {ground(
                    <header
                        data-window-drag={windowDrag}
                        className={cn(
                            'flex w-full items-center gap-3 border-b border-border px-5 py-4',
                            lights && 'ps-(--spacing-traffic-lights)',
                        )}
                    >
                        {markBox('small')}
                        <span className="min-w-0 truncate text-detail-title">{name}</span>
                        {/* The fact takes only the room the name leaves, so the name is cut short last. */}
                        {bar !== undefined
                            ? bar
                            : firstFact !== undefined && (
                                  <span className="min-w-0 flex-1 basis-0 truncate text-right font-mono text-xs text-muted-foreground">
                                      {firstFact.value}
                                  </span>
                              )}
                    </header>,
                    'shrink-0 @3xl:hidden',
                )}
                <aside
                    ref={brand}
                    data-window-drag={windowDrag}
                    className="hidden shrink-0 @3xl:flex @3xl:w-(--brand-width) @3xl:max-w-[calc(100%-30rem)] @3xl:min-w-80"
                    // The dragged width sits on the pane's own style, where the seam's drag writes it, so a reset clears both.
                    style={dragged === null ? undefined : { width: dragged }}
                >
                    {ground(
                        <div className="flex size-full flex-col gap-10 p-12">
                            <div className="flex min-h-0 flex-1 items-end">{art}</div>
                            <div className="flex flex-col gap-8">
                                <div className="flex min-w-0 items-center gap-5">
                                    {markBox('large')}
                                    <span className="min-w-0 text-brand-name wrap-break-word">{name}</span>
                                </div>
                                {facts.length > 0 && (
                                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-10 gap-y-1">
                                        {facts.map((fact, index) => (
                                            <div key={index} className="contents">
                                                <dt className="text-help text-muted-foreground">{fact.label}</dt>
                                                <dd className="min-w-0 truncate font-mono text-xs leading-5">{fact.value}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                )}
                            </div>
                        </div>,
                        'size-full',
                    )}
                </aside>
                {resizable && (
                    <ResizeHandle
                        target={brand}
                        size={dragged ?? undefined}
                        onSize={drag}
                        min={BRAND_MIN}
                        max={maxBrand()}
                        onReset={undrag}
                        label={seam}
                        className="hidden @3xl:block"
                    />
                )}
                <main className="flex min-w-0 flex-1 justify-start px-5 py-8 @3xl:items-center @3xl:justify-center @3xl:p-12">
                    {children}
                </main>
            </div>
        </div>
    )
}
