'use client'

import { Autocomplete } from '@base-ui/react/autocomplete'
import { Plus, Send, SquareTerminal, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { Code } from './Code'
import { CopyButton } from './CopyButton'
import { ExampleList, type ExampleGroup } from './ExampleList'
import { FoldingRail, type FoldingRailProps } from './FoldingRail'
import { IconButton } from './IconButton'
import { Section } from './Section'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { ComboboxContent, ComboboxList } from './ui/combobox'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Spinner } from './ui/spinner'
import { API_PLAYGROUND_PART, curlOf, requestAddress, requestTarget } from './ApiPlayground.shared'

export {
    API_PLAYGROUND_MESSAGES,
    API_PLAYGROUND_PART,
    API_PLAYGROUND_WORDS,
    curlOf,
    requestAddress,
    requestTarget,
} from './ApiPlayground.shared'

// The body's editor loads when a method that sends a body is first chosen, so a page of reads carries no editor.
const CodeEditor = lazy(() => import('./CodeEditor').then((module) => ({ default: module.CodeEditor })))

/** A query parameter: its name and its value as typed. */
export interface ApiParam {
    name: string
    value: string
}

/** One request in the builder: the method, the path below the base, its parameters, and a body for a method that sends one. */
export interface ApiRequest {
    method: string
    path: string
    params: readonly ApiParam[]
    body?: string
}

/** The answer of a server: the status and its words, the time it took, and the body as text. */
export interface ApiAnswer {
    status: number
    statusText: string
    /** Milliseconds from the start of the request to the full answer. */
    ms: number
    body: string
    /** The language of the body, for its colors. The default is `json`. */
    language?: string
}

/** A sent request and its result: the answer, or the reason that there is no answer. */
export interface ApiSent {
    request: ApiRequest
    answer: ApiAnswer | null
    error?: string
}

/** A request that the server offers as a start point. A choice fills the builder, and never sends the request. */
export interface ApiPreset {
    id: string
    method: string
    path: string
    params?: readonly ApiParam[]
    body?: string
    /** What the request asks for, in a sentence. */
    description?: string
}

/** Presets below a heading, such as the server's reads or its operations. */
export interface ApiPresetGroup {
    title: string
    /** A sentence below the heading that tells what the group's requests answer. */
    note?: string
    presets: readonly ApiPreset[]
}

/** A parameter that a path accepts. It shows as a chip that adds the parameter. */
export interface ApiParamHint {
    name: string
    description?: string
}

/** The words of an API playground. */
export interface ApiPlaygroundWords {
    request: string
    method: string
    path: string
    send: string
    sending: string
    params: string
    /** The text before the chips of the parameters that the path accepts. */
    answers: string
    addParam: string
    /** The Remove button of a parameter row, by the parameter's name. The name is undefined while the row has none. */
    removeParam: (name: string | undefined) => string
    paramName: string
    paramValue: string
    body: string
    copyCurl: string
    copied: string
    answer: string
    /** The text before the first request. */
    nothingSent: string
    /** A request that got no answer. */
    noAnswer: string
    /** An answer that has no body. */
    emptyBody: string
    /** The time that an answer took. */
    took: (ms: number) => string
    presets: string
    /** The fold button of the presets rail. */
    fold: string
    /** The text beside the title of the presets on the strip of the folded rail. */
    unfold: string
    resize: string
    history: string
    historyNote: string
}

export interface ApiPlaygroundProps {
    /** Sends a request and returns the answer. A rejection means that there was no answer, and its message shows. */
    send: (request: ApiRequest, signal: AbortSignal) => Promise<ApiAnswer>
    /** The address above the paths, for the target line and the curl command. */
    base: string
    /** The methods that the user can choose. The default is GET and POST. Only a method other than GET sends a body. */
    methods?: readonly string[]
    /** The server's own requests in groups, in a rail beside the builder. The user can resize and fold the rail. */
    presets?: readonly ApiPresetGroup[]
    /**
     * The start state of the presets rail and who controls it: folded or not, its width, and whether
     * it resizes. The values are those of `FoldingRail`.
     */
    presetsRail?: Pick<
        FoldingRailProps,
        'folded' | 'defaultFolded' | 'onFoldedChange' | 'size' | 'onSizeChange' | 'defaultSize' | 'resizable'
    >
    /** The parameters that a path accepts. They show as chips that add them, and complete a name while the user types it. */
    paramHints?: (path: string) => readonly ApiParamHint[]
    /** The headers of every request, for the curl command. */
    headers?: Readonly<Record<string, string>>
    /** A sentence below the path, such as what every request sends. */
    note?: ReactNode
    /**
     * Buttons after Copy as curl, such as one that opens the request in a new tab. Give a node, or a
     * function of the request as it goes out and its full address.
     */
    actions?: ReactNode | ((request: ApiRequest, target: string) => ReactNode)
    /** The request in the builder at the start. */
    defaultRequest?: ApiRequest
    /** The answer that shows at the start, such as the last one that the app kept. */
    defaultSent?: ApiSent
    /** The earlier requests, with the newest first, which the app keeps. A choice fills the builder. */
    history?: readonly ApiSent[]
    /** Called with every sent request and its result. Use it to keep a history or to show the result in a status line. */
    onSent?: (sent: ApiSent) => void
    className?: string
    words?: Partial<ApiPlaygroundWords>
}

const START: ApiRequest = { method: 'GET', path: '/', params: [] }

/**
 * Sends one request to a server and shows exactly what the server answers. The builder has:
 *
 * - the method, and the path below the server's base
 * - the query parameters as rows, with chips for those that the path accepts
 * - a body for a method that sends one, as JSON in the code editor
 * - Send, the full target in the code face, Copy as curl, and the app's own `actions`
 *
 * The name of a parameter completes from those that the path accepts. The answer shows its status
 * and its time above the highlighted body.
 *
 * The server's own requests are presets in groups beside the builder. Their rail resizes and folds
 * to a strip (`presetsRail`). A preset fills the builder and does not send. The earlier requests
 * follow the answer, with the newest first.
 *
 * The app sends the request: `send` returns the status, the time and the body. Thus a fake backend
 * or a real `fetch` can do the work. The editor of the body is `CodeEditor`, loaded on first use. An
 * app that offers a method with a body must install what `CodeEditor` needs.
 */
export function ApiPlayground({
    send,
    base,
    methods = ['GET', 'POST'],
    presets = [],
    presetsRail,
    paramHints,
    headers = {},
    note,
    actions,
    defaultRequest = START,
    defaultSent,
    history = [],
    onSent,
    className,
    words: given,
}: ApiPlaygroundProps) {
    const words = useWords(API_PLAYGROUND_PART, given)
    const [request, setRequest] = useState<ApiRequest>(defaultRequest)
    const [sent, setSent] = useState<ApiSent | null>(defaultSent ?? null)
    const [busy, setBusy] = useState(false)
    // The preset the builder was filled from, marked in the rail until the request is changed.
    const [preset, setPreset] = useState<string | undefined>(undefined)
    const flight = useRef<AbortController | null>(null)
    useEffect(() => () => flight.current?.abort(), [])

    const set = (patch: Partial<ApiRequest>) => {
        setPreset(undefined)
        setRequest((current) => ({ ...current, ...patch }))
    }
    const setParam = (index: number, patch: Partial<ApiParam>) =>
        set({ params: request.params.map((param, at) => (at === index ? { ...param, ...patch } : param)) })
    const addParam = (name = '') => {
        const empty = request.params.findIndex((param) => param.name.trim() === '' && param.value === '')
        if (empty >= 0 && name !== '') setParam(empty, { name })
        else set({ params: [...request.params, { name, value: '' }] })
    }
    const sendsBody = request.method !== 'GET'
    const shown: ApiRequest = sendsBody ? request : { ...request, body: undefined }
    const target = requestAddress(base, shown)
    const ids = useId()
    const methodId = `${ids}-method`
    const pathId = `${ids}-path`
    const bodyId = `${ids}-body`
    const hints = paramHints?.(request.path.split('?')[0] ?? request.path) ?? []

    const go = () => {
        flight.current?.abort()
        const controller = new AbortController()
        flight.current = controller
        setBusy(true)
        const asked = shown
        // A send that throws at once is shown as a failure, like one that rejects later.
        Promise.resolve()
            .then(() => send(asked, controller.signal))
            .then(
                (answer) => {
                    if (controller.signal.aborted) return
                    const result = { request: asked, answer }
                    setSent(result)
                    setBusy(false)
                    onSent?.(result)
                },
                (failure: unknown) => {
                    if (controller.signal.aborted) return
                    const result = { request: asked, answer: null, error: failure instanceof Error ? failure.message : String(failure) }
                    setSent(result)
                    setBusy(false)
                    onSent?.(result)
                },
            )
    }

    const fill = (from: ApiPreset | ApiRequest) => {
        setPreset('id' in from ? from.id : undefined)
        setRequest({ method: from.method, path: from.path, params: [...(from.params ?? [])], body: from.body })
    }
    const byId = new Map(presets.flatMap((group) => group.presets.map((one) => [one.id, one] as const)))
    const groups: ExampleGroup[] = presets.map((group) => ({
        title: group.title,
        note: group.note,
        examples: group.presets.map((one) => ({
            id: one.id,
            code: `${one.method} ${requestTarget({ method: one.method, path: one.path, params: one.params ?? [] })}`,
            description: one.description,
        })),
    }))

    const builder = (
        <div className="flex min-w-0 flex-col gap-6">
            <Section title={words.request}>
                <form
                    className="flex min-w-0 flex-col gap-4"
                    onSubmit={(event) => {
                        event.preventDefault()
                        if (request.path.trim() !== '' && !busy) go()
                    }}
                >
                    <div className="flex min-w-0 flex-wrap items-end gap-2">
                        <div className="flex w-28 flex-col gap-1.5">
                            <Label htmlFor={methodId}>{words.method}</Label>
                            <Select
                                items={methods.map((method) => ({ value: method, label: method }))}
                                value={request.method}
                                onValueChange={(next) => next !== null && set({ method: next })}
                            >
                                <SelectTrigger id={methodId} className="w-full font-mono">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {methods.map((method) => (
                                        <SelectItem key={method} value={method} className="font-mono">
                                            {method}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex min-w-48 flex-1 basis-48 flex-col gap-1.5">
                            <Label htmlFor={pathId}>{words.path}</Label>
                            <Input
                                id={pathId}
                                className="w-full min-w-0 font-mono"
                                value={request.path}
                                spellCheck={false}
                                autoComplete="off"
                                onChange={(event) => set({ path: event.target.value })}
                            />
                        </div>
                        <Button type="submit" disabled={request.path.trim() === '' || busy}>
                            {busy ? <Spinner /> : <Send aria-hidden />}
                            {busy ? words.sending : words.send}
                        </Button>
                    </div>
                    {note !== undefined && <p className="text-help text-muted-foreground">{note}</p>}
                    <div className="flex min-w-0 flex-col gap-2">
                        <span className="text-label">{words.params}</span>
                        {hints.length > 0 && (
                            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-help text-muted-foreground">
                                {words.answers}
                                {hints.map((hint) => (
                                    <Badge
                                        key={hint.name}
                                        variant="outline"
                                        className="font-mono"
                                        title={hint.description}
                                        render={<button type="button" onClick={() => addParam(hint.name)} />}
                                    >
                                        {hint.name}
                                    </Badge>
                                ))}
                            </div>
                        )}
                        {request.params.map((param, index) => (
                            <div key={index} className="flex min-w-0 items-center gap-2">
                                <NameInput
                                    label={words.paramName}
                                    value={param.name}
                                    hints={hints}
                                    onChange={(name) => setParam(index, { name })}
                                />
                                <Input
                                    aria-label={words.paramValue}
                                    placeholder={words.paramValue}
                                    className="min-w-0 flex-1 font-mono"
                                    value={param.value}
                                    spellCheck={false}
                                    onChange={(event) => setParam(index, { value: event.target.value })}
                                />
                                <IconButton
                                    label={words.removeParam(param.name === '' ? undefined : param.name)}
                                    onClick={() => set({ params: request.params.filter((_, at) => at !== index) })}
                                >
                                    <X />
                                </IconButton>
                            </div>
                        ))}
                        <div>
                            <Button type="button" variant="outline" size="sm" onClick={() => addParam()}>
                                <Plus aria-hidden />
                                {words.addParam}
                            </Button>
                        </div>
                    </div>
                    {sendsBody && (
                        <div className="flex min-w-0 flex-col gap-1.5">
                            <Label htmlFor={bodyId}>{words.body}</Label>
                            <Suspense fallback={<div className="min-h-24 rounded-control border border-input bg-field" />}>
                                <CodeEditor
                                    id={bodyId}
                                    label={words.body}
                                    language="json"
                                    value={request.body ?? ''}
                                    onValueChange={(body) => set({ body })}
                                />
                            </Suspense>
                        </div>
                    )}
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <CopyButton
                            value={curlOf(base, shown, headers)}
                            showLabel
                            icon={<SquareTerminal aria-hidden />}
                            words={{ copy: words.copyCurl, copied: words.copied }}
                        />
                        {typeof actions === 'function' ? actions(shown, target) : actions}
                        <span className="min-w-0 font-mono text-xs break-all text-muted-foreground">{target}</span>
                    </div>
                </form>
            </Section>
            <Section title={words.answer} meta={sent?.answer === null || sent === null ? undefined : words.took(sent.answer.ms)}>
                {busy ? (
                    <span role="status" className="flex items-center gap-2 text-help text-muted-foreground">
                        <Spinner />
                        {words.sending}
                    </span>
                ) : sent === null ? (
                    <p className="text-help text-muted-foreground">{words.nothingSent}</p>
                ) : sent.answer === null ? (
                    <p className="text-help text-critical-ink">
                        {words.noAnswer} {sent.error}
                    </p>
                ) : (
                    <div className="flex min-w-0 flex-col gap-2">
                        <span className="flex items-center gap-2">
                            <Badge variant={sent.answer.status < 400 ? 'secondary' : 'destructive'} className="font-mono">
                                {sent.answer.status} {sent.answer.statusText}
                            </Badge>
                            <span className="font-mono text-xs text-muted-foreground">
                                {sent.request.method} {requestTarget(sent.request)}
                            </span>
                        </span>
                        <Code
                            value={sent.answer.body === '' ? words.emptyBody : sent.answer.body}
                            language={sent.answer.body === '' ? 'text' : (sent.answer.language ?? 'json')}
                            className="max-h-96 overflow-auto"
                        />
                    </div>
                )}
            </Section>
            {history.length > 0 && (
                <Section title={words.history} meta={String(history.length)} description={words.historyNote}>
                    <div className="flex min-w-0 flex-col">
                        {history.map((one, index) => (
                            <button
                                key={index}
                                type="button"
                                onClick={() => fill(one.request)}
                                className="flex min-w-0 items-center gap-3 rounded-control px-2 py-1.5 text-left font-mono text-xs hover:bg-hover"
                            >
                                <span className="w-12 shrink-0 font-medium">{one.request.method}</span>
                                <span className="min-w-0 flex-1 truncate">{requestTarget(one.request)}</span>
                                <span
                                    className={cn(
                                        'shrink-0',
                                        one.answer === null || one.answer.status >= 400 ? 'text-critical-ink' : 'text-muted-foreground',
                                    )}
                                >
                                    {one.answer === null ? words.noAnswer : one.answer.status}
                                </span>
                            </button>
                        ))}
                    </div>
                </Section>
            )}
        </div>
    )
    if (presets.length === 0) return <div className={cn('min-w-0', className)}>{builder}</div>
    return (
        <FoldingRail
            title={words.presets}
            className={className}
            {...presetsRail}
            words={{ fold: words.fold, unfold: words.unfold, resize: words.resize }}
            rail={
                <ExampleList
                    groups={groups}
                    chosen={preset}
                    onSelect={(example) => {
                        const one = byId.get(example.id)
                        if (one !== undefined) fill(one)
                    }}
                />
            }
        >
            {builder}
        </FoldingRail>
    )
}

/** A parameter's name, completed from the names the path answers to as it is typed. */
function NameInput({
    label,
    value,
    hints,
    onChange,
}: {
    label: string
    value: string
    hints: readonly ApiParamHint[]
    onChange: (name: string) => void
}) {
    const look = { 'aria-label': label, placeholder: label, className: 'min-w-0 flex-1 font-mono', spellCheck: false }
    if (hints.length === 0) return <Input {...look} value={value} onChange={(event) => onChange(event.target.value)} />
    return (
        <Autocomplete.Root items={hints.map((hint) => hint.name)} value={value} onValueChange={(next) => onChange(next)}>
            <Autocomplete.Input render={<Input {...look} />} />
            <ComboboxContent>
                <ComboboxList>
                    {(name: string) => (
                        <Autocomplete.Item
                            key={name}
                            value={name}
                            className="flex w-full cursor-default flex-col rounded-md px-1.5 py-1 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                        >
                            <span className="font-mono">{name}</span>
                            {hints.find((hint) => hint.name === name)?.description !== undefined && (
                                <span className="text-help text-muted-foreground">
                                    {hints.find((hint) => hint.name === name)?.description}
                                </span>
                            )}
                        </Autocomplete.Item>
                    )}
                </ComboboxList>
            </ComboboxContent>
        </Autocomplete.Root>
    )
}
