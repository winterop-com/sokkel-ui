import type { Meta, StoryObj } from '@storybook/react-vite'
import { RotateCw } from 'lucide-react'
import { useState } from 'react'

import { CodeEditor, languageForMediaType } from '@winterop-com/sokkel-ui/CodeEditor'
import { DialogShell } from '@winterop-com/sokkel-ui/DialogShell'
import { Columns } from '@winterop-com/sokkel-ui/Layout'
import { MetaLine } from '@winterop-com/sokkel-ui/MetaLine'
import { Badge } from '@winterop-com/sokkel-ui/primitives/badge'
import type { JsonSchema } from '@winterop-com/sokkel-ui/schema/read'
import {
    SchemaForm,
    SchemaIssueCount,
    useSchemaForm,
    type SchemaFieldRenderer,
    type ServerIssue,
} from '@winterop-com/sokkel-ui/schema/SchemaForm'
import type { Path } from '@winterop-com/sokkel-ui/schema/issues'
import { useSubmit } from '@winterop-com/sokkel-ui/hooks/use-submit'
import { fromHsv } from '@winterop-com/sokkel-ui/lib/color-value'

/**
 * A form drawn from a JSON Schema: a field per property, checked against the schema as it is
 * filled in. A field with a problem gets a colored edge and a mark at the end of its input;
 * pressing the mark says what is wrong and offers the fix when one is plain. The footer counts
 * what stops Create. Nothing is inserted between the fields, so the dialog never changes height.
 */
const meta: Meta = { title: 'Patterns/Forms/Schema form', parameters: { frame: 'padded' } }
export default meta

const JOB: JsonSchema = {
    type: 'object',
    required: ['code', 'name', 'endpoint', 'schedule', 'timeout'],
    properties: {
        code: {
            type: 'string',
            title: 'Code',
            pattern: '^[a-z][a-z0-9-]*$',
            maxLength: 40,
            description: 'Lowercase, as in nightly-export.',
        },
        name: { type: 'string', title: 'Name', maxLength: 64 },
        endpoint: { type: 'string', title: 'Endpoint', format: 'uri', description: 'Called with POST on each run.' },
        schedule: {
            type: 'string',
            title: 'Schedule',
            pattern: '^(\\S+\\s){4}\\S+$',
            maxLength: 64,
            description: 'Five cron fields, in UTC.',
        },
        timeout: { type: 'integer', title: 'Timeout', minimum: 1, maximum: 3600, description: 'Seconds.' },
        priority: { type: 'string', title: 'Priority', enum: ['low', 'normal', 'high'], default: 'normal' },
        paused: { type: 'boolean', title: 'Paused', description: 'A paused job keeps its schedule and does not run.' },
    },
}

const TYPED = {
    code: '24h-export',
    endpoint: 'hooks.example.org/larkspur/export',
    schedule: '0 * * * *',
    timeout: 7200,
    priority: 'normal',
}

function NewJob({
    initial,
    issues,
    submitted = false,
    open,
    requiredMark,
    fallbacks,
    fold,
    quiet = false,
}: {
    initial?: unknown
    issues?: readonly ServerIssue[]
    submitted?: boolean
    open?: Path
    requiredMark?: 'star' | 'word'
    fallbacks?: boolean
    fold?: boolean
    /** Shuts Create, with its reason, while the value would be refused, before any issue is shown. */
    quiet?: boolean
}) {
    const form = useSchemaForm(JOB, { initial, issues, defaultSubmitted: submitted, defaultOpen: open })
    const [created, setCreated] = useState(false)
    return (
        <DialogShell
            open
            onOpenChange={() => undefined}
            title="New job"
            description="Calls the endpoint on its schedule, in the larkspur project."
            count={<SchemaIssueCount form={form} />}
            confirm={{
                label: created ? 'Created' : 'Create',
                onConfirm: () => setCreated(form.submit()),
                why: quiet && form.blocking ? 'Fill in the required fields first' : undefined,
            }}
        >
            <SchemaForm form={form} requiredMark={requiredMark} fallbacks={fallbacks} fold={fold} />
        </DialogShell>
    )
}

/** A pretend server that has a job called nightly-export already. */
const createJob = (value: unknown): Promise<readonly ServerIssue[]> =>
    Promise.resolve(
        (value as { code?: string }).code === 'nightly-export'
            ? [
                  {
                      path: ['code'],
                      text: 'nightly-export is taken',
                      detail: 'Codes are unique in the larkspur project. Try nightly-export-2.',
                  },
              ]
            : [],
    )

function SendingJob() {
    const submit = useSubmit({ check: () => form.submit(), waiting: () => form.checking, send: () => createJob(form.value) })
    const form = useSchemaForm(JOB, {
        initial: {
            code: 'nightly-export',
            name: 'Nightly export',
            endpoint: 'https://hooks.example.org/larkspur/export',
            schedule: '0 2 * * *',
            timeout: 300,
        },
        issues: submit.issues,
    })
    return (
        <DialogShell
            open
            onOpenChange={() => undefined}
            title="New job"
            description="Calls the endpoint on its schedule, in the larkspur project."
            count={<SchemaIssueCount form={form} />}
            confirm={{ label: submit.done ? 'Created' : 'Create', busy: submit.busy, busyLabel: 'Creating', onConfirm: submit.submit }}
        >
            <SchemaForm form={form} />
        </DialogShell>
    )
}

/**
 * An empty form, each field drawn from its schema: text, a code in mono, a number, a choice and a
 * switch. Priority is left at its schema default, which it shows muted as what applies.
 */
export const Empty: StoryObj = { name: 'Empty', render: () => <NewJob /> }

/**
 * The same form marking each required field by the word after its label rather than a star in it.
 * With `fallbacks` a field's default is said under it once a value is set; Priority, left unset,
 * shows its default in its place and says it only there.
 */
export const RequiredWord: StoryObj = { name: 'Required word', render: () => <NewJob requiredMark="word" fallbacks /> }

const RUN: JsonSchema = {
    type: 'object',
    properties: {
        queue: { type: 'string', title: 'Queue', enum: ['standard', 'bulk', 'urgent'], default: 'standard' },
        retries: { type: 'integer', title: 'Retries', minimum: 0, maximum: 10, default: 3 },
        region: { type: 'string', title: 'Region', default: 'europe', description: 'Where the worker runs.' },
        notify: { type: 'boolean', title: 'Notify on failure', default: true },
        follow_redirects_with_auth_to_other_hosts: { type: 'boolean', default: false },
        note: { type: ['string', 'null'], title: 'Note', default: null },
    },
}

function RunSettings() {
    const form = useSchemaForm(RUN, { initial: { retries: 5 } })
    return (
        <DialogShell
            open
            onOpenChange={() => undefined}
            width="lg"
            title="Run settings"
            description="How send-digest runs in the juniper project."
            count={<SchemaIssueCount form={form} />}
            confirm={{ label: 'Save', onConfirm: () => form.submit() }}
        >
            <SchemaForm form={form} fallbacks />
        </DialogShell>
    )
}

/**
 * Fields left at their schema default show it, muted and marked as the default, without holding it
 * in the value: Queue, Region and the switches, the long name and its note wrapping clear of its
 * switch. Retries is set to 5, so it shows as any value does, and `fallbacks` says under it what
 * clearing it gives; an unset field says its default only in its place. Choosing a default
 * explicitly holds it; Queue's first choice, "Default (standard)", and emptying a box go back to
 * unset. A `null` default says nothing.
 */
export const Defaults: StoryObj = { render: () => <RunSettings /> }

/**
 * `fold` shows the required fields and those already set, here Priority, and puts the rest behind
 * one disclosure that says how many it holds. A folded field with an issue to show opens it.
 */
export const Folded: StoryObj = { render: () => <NewJob fold initial={{ priority: 'high' }} /> }

/**
 * Create is shut quietly, its reason on hover, while `blocking` says the value would be refused,
 * before any field has said why: nothing is marked until a field is left or Create is pressed.
 */
export const QuietVerb: StoryObj = { name: 'Quiet verb', render: () => <NewJob quiet initial={{ code: 'send-digest' }} /> }

/** Values typed in and Create pressed: the marks, the count beside the verb, and the first mark open with its fix. */
export const AfterCreate: StoryObj = {
    name: 'After Create',
    render: () => <NewJob initial={TYPED} submitted open={['code']} />,
}

const REFUSED: readonly ServerIssue[] = [
    {
        path: ['endpoint'],
        text: 'Couldn’t reach hooks.example.org',
        detail: 'It did not answer within 10 seconds. Check the address, or that it accepts connections from this server.',
        actions: [{ label: 'Check again', icon: <RotateCw aria-hidden />, onClick: () => undefined }],
    },
]

/** The server refused the endpoint: its words land on the field, with Check again, until the field is changed. */
export const ServerRefusal: StoryObj = {
    name: 'Server refusal',
    render: () => (
        <NewJob
            initial={{
                ...TYPED,
                code: 'nightly-export',
                name: 'Nightly export',
                endpoint: 'https://hooks.example.org/larkspur/export',
                timeout: 900,
            }}
            issues={REFUSED}
            open={['endpoint']}
        />
    ),
}

/**
 * Create sent through `useSubmit`: the checks run first, a second press while it is sent is
 * ignored, and the server's refusal comes back at its field, here a code that is taken.
 */
export const Sending: StoryObj = { name: 'Sending', render: () => <SendingJob /> }

const PIPELINE: JsonSchema = {
    type: 'object',
    required: ['code', 'steps'],
    properties: {
        code: { type: 'string', title: 'Code', pattern: '^[a-z][a-z0-9-]*$' },
        owner: { type: 'string', title: 'Owner', format: 'email' },
        retry: {
            type: 'object',
            title: 'Retry',
            description: 'What happens when a step fails.',
            properties: {
                attempts: { type: 'integer', title: 'Attempts', minimum: 0, maximum: 10, default: 3 },
                backoff: { type: 'string', title: 'Backoff', enum: ['none', 'linear', 'exponential'], default: 'exponential' },
            },
        },
        notify: { type: 'array', title: 'Notify on', items: { enum: ['failed', 'succeeded', 'cancelled'] }, uniqueItems: true },
        tags: { type: 'array', title: 'Tags', items: { type: 'string', minLength: 2 }, maxItems: 4 },
        steps: {
            type: 'array',
            title: 'Steps',
            minItems: 1,
            items: {
                type: 'object',
                required: ['code', 'run'],
                properties: {
                    code: { type: 'string', title: 'Code', pattern: '^[a-z][a-z0-9-]*$' },
                    run: { type: 'string', title: 'Run', description: 'The block it runs.' },
                },
            },
        },
        headers: {
            type: 'object',
            title: 'Headers',
            additionalProperties: { type: 'string' },
            description: 'Sent with every call.',
        },
    },
}

function NewPipeline() {
    const form = useSchemaForm(PIPELINE, {
        initial: {
            code: 'harbor-orders',
            owner: 'ada@example.org',
            retry: { attempts: 3, backoff: 'exponential' },
            notify: ['failed'],
            tags: ['orders', 'x'],
            steps: [{ code: 'fetch', run: 'http.get' }, { code: 'Load rows' }],
            headers: { 'x-team': 'harbor' },
        },
        defaultSubmitted: true,
    })
    return (
        <DialogShell
            open
            onOpenChange={() => undefined}
            width="lg"
            title="New pipeline"
            count={<SchemaIssueCount form={form} />}
            confirm={{ label: 'Create', onConfirm: () => form.submit() }}
        >
            <SchemaForm form={form} />
        </DialogShell>
    )
}

/** A nested object, a set of choices, a list of values, a list of objects, and a map of headers; the strip beside the body marks where each issue sits down the form. */
export const NestedAndLists: StoryObj = { name: 'Nested and lists', render: () => <NewPipeline /> }

const REQUEST: JsonSchema = {
    type: 'object',
    required: ['url'],
    properties: {
        url: { type: 'string', title: 'Address', format: 'uri' },
        query: { type: 'object', title: 'Query', additionalProperties: { type: 'string' }, description: 'Added to the address.' },
        environment: {
            type: 'object',
            title: 'Environment',
            additionalProperties: { type: 'string', pattern: '^[^\\s]*$' },
            description: 'Set for the worker, by name.',
        },
        limits: { type: 'object', title: 'Limits', additionalProperties: { type: 'integer', minimum: 1 } },
        buffer: {
            title: 'Buffer',
            anyOf: [
                { type: 'string', pattern: '^\\d+(KB|MB)$' },
                { type: 'integer', minimum: 1024 },
            ],
            description: 'In bytes, or as 16KB.',
        },
        timeout: {
            title: 'Timeout',
            anyOf: [
                { type: 'integer', minimum: 1 },
                { type: 'string', enum: ['none'] },
            ],
            default: 30,
        },
    },
}

function FetchStep() {
    const form = useSchemaForm(REQUEST, {
        initial: {
            url: 'https://api.example.org/orders',
            query: { project: 'harbor', state: 'succeeded' },
            environment: { REGION: 'europe', TOKEN_FILE: '/run/secrets/token' },
            limits: { rows: 5000, pages: 0 },
            buffer: '16KB',
        },
        defaultSubmitted: true,
    })
    return (
        <DialogShell
            open
            onOpenChange={() => undefined}
            width="lg"
            title="fetch step"
            description="The request import-orders makes to the api."
            count={<SchemaIssueCount form={form} />}
            confirm={{ label: 'Save', onConfirm: () => form.submit() }}
        >
            <SchemaForm form={form} />
        </DialogShell>
    )
}

/**
 * Maps of scalars as key and value tables (query parameters, environment variables, integer
 * limits): Add puts a row in, each row has Remove, and a key given twice is refused at the table.
 * Each row's boxes and Remove are named by the map ("Query key 1", "Remove Query project"), so two
 * maps on one form are told apart.
 * Buffer takes text or a number in one box with no quotes: 16KB is held as text, 16384 as a number.
 * A limit below its minimum is marked on its value.
 */
export const KeysAndValues: StoryObj = { name: 'Keys and values', render: () => <FetchStep /> }

const CONNECTION: JsonSchema = {
    type: 'object',
    required: ['host', 'token'],
    properties: {
        host: { type: 'string', title: 'Host', format: 'hostname' },
        user: { type: 'string', title: 'User', maxLength: 64 },
        token: {
            type: 'string',
            title: 'API token',
            writeOnly: true,
            minLength: 16,
            description: 'Kept by the server and never shown again.',
        },
        signing: { type: 'string', title: 'Signing secret', writeOnly: true, description: 'Checks the webhooks the api sends back.' },
    },
}

function EditConnection() {
    const form = useSchemaForm(CONNECTION, {
        initial: { host: 'api.example.org', user: 'grace' },
        sealed: [{ path: ['token'], setAt: '2026-11-06T08:30:00Z' }],
        now: new Date('2026-11-09T10:00:00Z'),
    })
    return (
        <DialogShell
            open
            onOpenChange={() => undefined}
            title="sync-inventory connection"
            description="How sync-inventory reaches the api for the harbor project."
            count={<SchemaIssueCount form={form} />}
            confirm={{ label: 'Save', onConfirm: () => form.submit() }}
        >
            <SchemaForm form={form} />
        </DialogShell>
    )
}

/**
 * Secrets marked `writeOnly`: the API token is set, so it shows as set three days ago and stays out
 * of the value (and what Save sends) until Replace; the signing secret is not set, so it is a masked
 * input. The required token asks for nothing more while it is set.
 */
export const Secrets: StoryObj = { render: () => <EditConnection /> }

const STEP: JsonSchema = {
    type: 'object',
    required: ['code', 'script'],
    properties: {
        code: { type: 'string', title: 'Code', pattern: '^[a-z][a-z-]*$' },
        script: {
            type: 'string',
            title: 'Script',
            contentMediaType: 'text/x-shellscript',
            description: 'Runs on the worker, in the step folder.',
        },
        query: { type: 'string', title: 'Query', contentMediaType: 'application/sql', description: 'Picks the rows the step uploads.' },
    },
}

/**
 * A field that names the media type it holds is edited as code in that language, with the language
 * beside its label and its size under it; every other field is the form's own.
 */
const codeFields: SchemaFieldRenderer = (field) => {
    const type = field.schema.contentMediaType
    if (typeof type !== 'string') return undefined
    const text = typeof field.value === 'string' ? field.value : ''
    return {
        note: <Badge variant="secondary">{languageForMediaType(type)}</Badge>,
        below: <MetaLine items={[`${String(text.split('\n').length)} lines`, `${String(text.length)} characters`]} />,
        control: (
            <CodeEditor
                label={field.label ?? String(field.path[field.path.length - 1])}
                id={field.id}
                onBlur={field.touch}
                language={languageForMediaType(type)}
                value={typeof field.value === 'string' ? field.value : ''}
                onValueChange={field.set}
                readOnly={field.readOnly}
                invalid={field.invalid}
                className="h-32"
            />
        ),
    }
}

function NewStep() {
    const form = useSchemaForm(STEP, {
        initial: {
            code: 'upload',
            script: '#!/usr/bin/env bash\nset -euo pipefail\naws s3 cp out/orders.csv "s3://larkspur-exports/$(date +%F)/"',
            query: "select id, total from orders\nwhere state = 'succeeded'",
        },
    })
    return (
        <DialogShell
            open
            onOpenChange={() => undefined}
            width="lg"
            title="New step"
            count={<SchemaIssueCount form={form} />}
            confirm={{ label: 'Create', onConfirm: () => form.submit() }}
        >
            <SchemaForm form={form} field={codeFields} />
        </DialogShell>
    )
}

/**
 * The app's own control for some fields through `field`: a string whose schema names its
 * `contentMediaType` is edited in `CodeEditor` in that language, here shell and SQL, while the
 * form keeps the label, the help and the issue marks around it. The hook answers in parts: the
 * language as a `note` beside the label, the size as a row `below` the editor, and the `control`
 * the issue mark sits on.
 */
export const OwnControls: StoryObj = { name: 'Own controls', render: () => <NewStep /> }

/** The lighthouse's beam light: a vector, a color with its alpha, a slider and a reference, each picked by the schema. */
const BEAM: JsonSchema = {
    type: 'object',
    properties: {
        position: { type: 'array', title: 'Position', items: { type: 'number' }, minItems: 3, maxItems: 3 },
        color: { type: 'string', title: 'Color', format: 'color', 'x-alpha': true, description: 'The beam’s color and how much it shows' },
        intensity: { type: 'number', title: 'Intensity', minimum: 0, maximum: 8, multipleOf: 0.1, 'x-widget': 'slider' },
        range: { type: 'number', title: 'Range', minimum: 0, maximum: 500, description: 'How far the beam reaches, in meters' },
        cookie: { type: 'string', title: 'Cookie', 'x-widget': 'reference', 'x-accept': 'texture' },
        flicker: { type: 'boolean', title: 'Flicker' },
    },
}

const COOKIES = [
    { id: 'beam_cookie', label: 'beam_cookie', kind: 'texture' },
    { id: 'ripple', label: 'ripple', kind: 'texture' },
]

const BEAM_VALUE = {
    position: [12.4, 0, -3.75],
    color: fromHsv({ h: 42, s: 0.6, v: 1, a: 0.8 }),
    intensity: 2.4,
    range: 140,
    cookie: 'beam_cookie',
}

function BeamLight({ layout }: { layout?: 'grid' | 'inline' }) {
    const form = useSchemaForm(BEAM, { initial: BEAM_VALUE })
    return <SchemaForm form={form} layout={layout} references={COOKIES} className="max-w-2xl" />
}

/**
 * The built-in widgets in the form's grid: a list of three numbers is a `VectorField`, a string of
 * `format: "color"` with `x-alpha` a `ColorField` with its alpha, a number with both bounds and
 * `x-widget: "slider"` an editable `SliderField`, and `x-widget: "reference"` a `ReferenceField`
 * narrowed to the kinds in `x-accept`.
 */
export const Widgets: StoryObj = { render: () => <BeamLight /> }

/**
 * `layout="inline"`: the same fields as an inspector's compact rows, every label in one column, the
 * controls small, and the range scrubbed by dragging its label.
 */
export const Inline: StoryObj = { render: () => <BeamLight layout="inline" /> }

/** The buoy's light: its color's alpha told by an eight-digit `pattern`, its cookie searched for. */
const BUOY: JsonSchema = {
    type: 'object',
    properties: {
        color: { type: 'string', title: 'Color', format: 'color', pattern: '^#[0-9a-fA-F]{8}$' },
        cookie: { type: 'string', title: 'Cookie', 'x-widget': 'reference', 'x-accept': 'texture' },
    },
}

const TEXTURES = [...COOKIES, { id: 'wood_albedo', label: 'wood_albedo', kind: 'texture' }, { id: 'foam', label: 'foam', kind: 'texture' }]

function BuoyLight() {
    const form = useSchemaForm(BUOY, { initial: { color: fromHsv({ h: 4, s: 0.7, v: 0.9, a: 0.6 }), cookie: 'ripple' } })
    return (
        <SchemaForm
            form={form}
            layout="inline"
            loadReferences={(query) =>
                Promise.resolve(TEXTURES.filter((texture) => texture.label.toLowerCase().includes(query.toLowerCase())))
            }
            className="max-w-2xl"
        />
    )
}

/**
 * A reference whose choices come from a search the app answers (`loadReferences`), here from a
 * fixed list, and a color that carries its alpha because its `pattern` takes eight hex digits.
 */
export const LoadedReferences: StoryObj = { name: 'Loaded references', render: () => <BuoyLight /> }

const SCHEDULE: JsonSchema = {
    type: 'object',
    required: ['job', 'cron'],
    properties: {
        job: { type: 'string', title: 'Job', enum: ['nightly-export', 'sync-inventory', 'rebuild-index'] },
        cron: { type: 'string', title: 'Schedule', pattern: '^(\\S+\\s){4}\\S+$', description: 'Five cron fields, in UTC.' },
        paused: { type: 'boolean', title: 'Paused' },
    },
}

function ScheduleDocument() {
    const [text, setText] = useState('{\n  "job": "nightly-export",\n  "cron": "0 2 * * *"\n}\n')
    let parsed: unknown
    try {
        parsed = JSON.parse(text)
    } catch {
        parsed = undefined
    }
    // The form follows the last document that parsed, and writes its changes back into the text.
    const [value, setValue] = useState<unknown>(parsed)
    if (parsed !== undefined && JSON.stringify(parsed) !== JSON.stringify(value)) setValue(parsed)
    const form = useSchemaForm(SCHEDULE, {
        value,
        onValueChange: (next) => {
            setValue(next)
            setText(`${JSON.stringify(next, null, 2)}\n`)
        },
    })
    return (
        <Columns>
            <CodeEditor label="Schedule document" language="json" value={text} onValueChange={setText} className="h-64" />
            <SchemaForm form={form} />
        </Columns>
    )
}

/**
 * A form held from outside with `value` and `onChange`: the document is edited as JSON on the left
 * and in the form on the right, each following the other with no adapter between them.
 */
export const HeldFromOutside: StoryObj = { name: 'Held from outside', render: () => <ScheduleDocument /> }

const BROKEN: JsonSchema = {
    type: 'object',
    properties: { code: { type: 'string', title: 'Code', pattern: '[' }, name: { type: 'string', title: 'Name' } },
}

function Unchecked() {
    const form = useSchemaForm(BROKEN)
    return (
        <DialogShell
            open
            onOpenChange={() => undefined}
            title="New job"
            count={<SchemaIssueCount form={form} />}
            confirm={{ label: 'Create', onConfirm: () => form.submit() }}
        >
            <SchemaForm form={form} />
        </DialogShell>
    )
}

/** A schema that cannot be compiled, here a broken pattern: the form says so and refuses to send, rather than letting everything through. */
export const CannotCheck: StoryObj = { name: 'Cannot check', render: () => <Unchecked /> }
