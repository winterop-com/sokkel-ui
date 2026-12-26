'use client'

import { IconButton } from '../IconButton'
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import { Suspense, createContext, lazy, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { useLocale, useWords, type WordsPart } from '../../lib/words'
import { Banner } from '../Banner'
import { PropertyGroup, PropertyRow } from '../PropertyRow'
import type { AsyncLoad, Reference } from '../ReferenceField'
import { Field, type RequiredMark } from '../Field'
import { IssueMarks } from '../IssueMarks'
import {
    ISSUE_EDGE,
    IssueCount,
    IssueMark,
    type Issue,
    type IssueAction,
    type IssueCountWords,
    type IssueEntry,
    type IssueWords,
} from '../IssueMark'
import { worst } from '../IssueMark.shared'
import { NumberField } from '../NumberField'
import { RepeatedGroup } from '../RepeatedGroup'
import { SecretField, type SecretFieldWords } from '../SecretField'
import { SwitchField } from '../SwitchField'
import { Button } from '../ui/button'
import { PlainCheckbox } from '../ui/checkbox-look'
import { Input } from '../ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Switch } from '../ui/switch'
import { Textarea } from '../ui/textarea'
import { MapField } from './MapField'
import { childSchema, literal, resolve, type JsonSchema } from './read'
import { loadedValidate, loadValidate } from './checker'
import {
    fieldSchema,
    given,
    pointer,
    readPointer,
    shiftKey,
    shiftRecord,
    readScalar,
    scalarUnion,
    shiftSet,
    types,
    valueAt,
    withoutDeferred,
    type DeferredValue,
    type Path,
    type SchemaIssue,
    SCHEMA_ISSUE_PART,
    type SchemaIssueWords,
} from './issues'
import {
    SCHEMA_FORM_PART,
    SCHEMA_FORM_WORDS,
    acceptOf,
    blankItem,
    colorAlpha,
    initialValue,
    sayIn,
    unsetChoice,
    vectorLength,
    widgetOf,
    type SchemaWidget,
} from './SchemaForm.shared'

export {
    SCHEMA_FORM_MESSAGES,
    SCHEMA_FORM_PART,
    SCHEMA_FORM_WORDS,
    acceptOf,
    blankItem,
    colorAlpha,
    initialValue,
    loadSchemaChecks,
    unsetChoice,
    vectorLength,
    widgetOf,
    type SchemaWidget,
} from './SchemaForm.shared'

export type { AsyncLoad, Reference } from '../ReferenceField'

// The widgets and the inline layout's sections load the first time a form draws one, so a form without them carries none of their code.
const ColorField = lazy(() => import('../ColorField').then((module) => ({ default: module.ColorField })))
const ComponentSection = lazy(() => import('../Inspector').then((module) => ({ default: module.ComponentSection })))
const ReferenceField = lazy(() => import('../ReferenceField').then((module) => ({ default: module.ReferenceField })))
const SliderField = lazy(() => import('../SliderField').then((module) => ({ default: module.SliderField })))
const VectorField = lazy(() => import('../VectorField').then((module) => ({ default: module.VectorField })))

/** The message of a server about a value that it refused, with the path of the value. */
export interface ServerIssue {
    path: Path
    text: string
    detail?: string
    tone?: Issue['tone']
    actions?: readonly IssueAction[]
}

/**
 * A secret that is already set in the app's own storage, for a `writeOnly` property. The form never
 * reads it back, and can only replace it.
 */
export interface SealedSecret {
    path: Path
    /** When the secret was set. */
    setAt?: Date | string
}

/** The words of a schema form. `issueCritical` and `issueWarning` apply to every issue mark in the form. */
export interface SchemaFormWords extends IssueWords {
    /**
     * An issue in words: the message, and what to do when the message alone does not tell it. By
     * default, the form uses its issue words in `issues`, which a catalog translates.
     */
    say: (issue: SchemaIssue, schema: JsonSchema) => { text: string; detail?: string }
    /** The words for each issue, when there is no `say`. */
    issues?: Partial<SchemaIssueWords>
    /**
     * The action that applies the value of a fix. It gets the value as the schema writes it, or
     * undefined for a list without its extra items.
     */
    use: (fix: string | undefined) => string
    add: string
    remove: string
    choose: string
    none: string
    notJson: string
    /** The name of a list's entry, from its place. The first place is 1. */
    item: (place: number) => string
    /** The name of a control of a list entry, with its action and the entry: "Move up: Item 2". */
    itemAction: (action: string, item: string) => string
    moveUp: string
    moveDown: string
    /** Why Move up is disabled on the first entry. */
    first: string
    /** Why Move down is disabled on the last entry. */
    last: string
    /** The word after a required field's label, when the form marks required fields with `requiredMark="word"`. */
    required: string
    /**
     * The value that applies when a field with a schema `default` is empty, for a form with `fallbacks`.
     * It gets the default as a string or as the schema writes it.
     */
    fallback: (value: string) => string
    /** Marks the value of an unset field as its schema `default`, which applies until the user selects a value. */
    default: string
    /** The column heads of a map. */
    key: string
    value: string
    /** The names of the key box and the value box in a map row, with the map's label and the row's place. The first place is 1. */
    mapKey: (field: string, row: number) => string
    mapValue: (field: string, row: number) => string
    /** The name of Remove in a map row, with the map's label and the row's key. */
    removeEntry: (field: string, key: string) => string
    /** The name of Remove in a map row without a key, with the map's label and the row's place. The first place is 1. */
    removeRow: (field: string, row: number) => string
    /** The choice that returns a select to its schema default. It gets the default as the select shows it. */
    useDefault: (value: string) => string
    /** The message at a map that has the same key two times. The map does not take the second one. */
    repeatedKey: string
    /** The button that shows the other fields of a folded form, and its words when they are open. */
    more: (count: number) => string
    fewer: string
    /** The words of the `SecretField` of a `writeOnly` field: Set, Replace and the others. */
    secret?: Partial<SecretFieldWords>
    /** The name of the strip that marks the place of each issue (`IssueMarks`), for a screen reader. */
    marks: string
    /** The words of `SchemaIssueCount` for a screen reader: the number of errors and warnings. */
    count?: Partial<IssueCountWords>
}

/** The form's words in each locale an app has drawn it in: its English counts in that locale's figures, under the same ids. */
const LOCALE_PARTS = new Map<string, WordsPart<SchemaFormWords>>()

/** Where a catalog holds a schema form's words in `locale`, the English counts it leaves untranslated written in its figures ("1 234 more fields"). */
function schemaFormPart(locale: string): WordsPart<SchemaFormWords> {
    if (locale === 'en-US') return SCHEMA_FORM_PART
    let part = LOCALE_PARTS.get(locale)
    if (part === undefined) {
        const figures = new Intl.NumberFormat(locale)
        const n = (value: number) => figures.format(value)
        const words: SchemaFormWords = {
            ...SCHEMA_FORM_WORDS,
            item: (place) => `Item ${n(place)}`,
            removeRow: (field, row) => `Remove ${field} row ${n(row)}`,
            more: (count) => `${n(count)} more ${count === 1 ? 'field' : 'fields'}`,
        }
        part = { ...SCHEMA_FORM_PART, words }
        LOCALE_PARTS.set(locale, part)
    }
    return part
}

/** The value with every empty string in a list read as unset, so an empty item is checked as one with nothing in it. */
function emptied(value: unknown): unknown {
    if (Array.isArray(value)) return value.map((item) => (item === '' ? undefined : emptied(item)))
    if (value !== null && typeof value === 'object')
        return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, child]) => [key, emptied(child)]))
    return value
}

/** The value with the one at a path replaced; an undefined value takes the key out of its object. */
function setAt(value: unknown, path: Path, next: unknown): unknown {
    if (path.length === 0) return next
    const [head, ...rest] = path
    if (Array.isArray(value)) {
        const copy = [...value]
        copy[head as number] = setAt(copy[head as number], rest, next)
        return copy
    }
    const copy: Record<string, unknown> = { ...(value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {}) }
    const child = setAt(Object.hasOwn(copy, head) ? copy[head] : undefined, rest, next)
    // Set as the object's own key, so `__proto__` or `constructor` is a key like any other.
    if (child === undefined) delete copy[head]
    else Object.defineProperty(copy, head, { value: child, enumerable: true, writable: true, configurable: true })
    return copy
}

/**
 * The change after an item of a list is removed or moved. It has the place of the list, and the new
 * index for each old one, or null for a removed item.
 */
interface Move {
    list: string
    map: (index: number) => number | null
}

/** A place carried through removals and moves to where its item is now, or null once its item was taken out. */
function shifted(at: string, moves: readonly Move[]): string | null {
    let now: string | null = at
    for (const move of moves) now = now === null ? null : shiftKey(now, move.list, move.map)
    return now
}

const NONE: readonly ServerIssue[] = []
const NO_SECRETS: readonly SealedSecret[] = []

/**
 * What the schema finds wrong with the value: undefined while the checker loads, and one
 * `unchecked` issue at the root when it cannot be fetched, so the form fails closed.
 */
function useChecked(schema: JsonSchema, value: unknown, deferred?: DeferredValue): readonly SchemaIssue[] | undefined {
    const [check, setCheck] = useState(loadedValidate)
    // Why the checker failed to load, and the schema and value it failed at: a change to either tries again.
    const [failed, setFailed] = useState<{ reason: string; schema: JsonSchema; value: unknown } | null>(null)
    useEffect(() => {
        if (check !== undefined) return
        if (failed !== null && failed.schema === schema && failed.value === value) return
        let live = true
        loadValidate().then(
            (loaded) => {
                if (live) setCheck(() => loaded)
            },
            (error: unknown) => {
                if (live) setFailed({ reason: error instanceof Error ? error.message : String(error), schema, value })
            },
        )
        return () => {
            live = false
        }
    }, [check, failed, schema, value])
    return useMemo((): readonly SchemaIssue[] | undefined => {
        if (check !== undefined) return withoutDeferred(check(schema, emptied(value)), value, deferred)
        if (failed !== null) return [{ kind: 'unchecked', reason: failed.reason, path: [], tone: 'critical' }]
        return undefined
    }, [check, failed, schema, value, deferred])
}

/** The full state of a form: the value, the fields the user touched, the issues from the server, and the open issue. */
export interface SchemaFormState {
    schema: JsonSchema
    value: unknown
    setValue: (value: unknown) => void
    set: (path: Path, value: unknown) => void
    /**
     * The typed text of a field with JSON or a choice of scalar types. The form keeps it as the user
     * typed it while the value under it stays the same. If the value changes from another place, that
     * value shows instead.
     */
    draft: (path: Path) => string | undefined
    /** Keeps the typed text at a path for the current value there, so set the value first. With undefined, removes the text. */
    setDraft: (path: Path, text: string | undefined) => void
    /** Marks a number field whose typed text is not a number. The form shows this and stops the submit until the text is a number. */
    setUnread: (path: Path, unread: boolean) => void
    /**
     * A field's own refusal of the typed text, such as the same key two times in a map. It shows at the
     * field and stops the submit until a call with undefined clears it.
     */
    hold: (path: Path, text: string | undefined) => void
    /** Marks that the user left a field, so that its issues show from now on. */
    touch: (path: Path) => void
    /** The issues that a field shows now, the worst first. */
    shown: (path: Path) => Issue[]
    /** The number of shown issues that stop the submit, and the number of warnings. */
    count: { critical: number; warning: number }
    /**
     * Shows every issue. It returns true when nothing stops the submit. Otherwise it returns false, and
     * moves the focus to the first field with an issue that stops it. While the checker loads, it
     * returns false, and every issue shows after the load.
     */
    submit: () => boolean
    /** Whether the schema checker still loads, so that no issue is known yet. */
    checking: boolean
    /**
     * Whether the value has an issue that stops the submit, shown or not, or the checker still loads.
     * Use it to disable a submit button without a message.
     */
    blocking: boolean
    /** Moves the focus to the first field with an issue, and opens its message. */
    goToFirst: () => void
    /** Every shown issue with the title of its field, in the order of the fields, for the list of the count. */
    list: IssueEntry[]
    open: string | null
    setOpen: (at: string | null) => void
    /** The id of a field's control. */
    id: (path: Path) => string
    /**
     * Removes an item from a list. The marks by place (a field that the user left, a draft, a changed
     * value that the server refused) move with the items after it. Thus no mark goes to the wrong item.
     */
    removeItem: (path: Path, index: number) => void
    /** Moves an item of a list to another place, with its marks. */
    moveItem: (path: Path, from: number, to: number) => void
    /** A key for each item of the list at `path`. The key stays with the item when items are removed and moved. */
    itemKeys: (path: Path, length: number) => readonly string[]
    /** The secret that is already set at a path, if there is one. */
    sealed: (path: Path) => SealedSecret | undefined
    /** The time from which the `setAt` of a sealed secret counts. The default is the clock. */
    now?: Date
    words: SchemaFormWords
}

/**
 * The state of a form that comes from a JSON Schema. The issues of a field show after the user leaves it
 * with a value, or after a submit of the form. An issue goes when the value becomes valid. Give the
 * refusals of the server as `issues`: each one shows at its field until the user changes that field.
 *
 * The checker, ajv, loads when the first form shows. The form takes input at once, and its issues show
 * when the checker is ready.
 */
export function useSchemaForm(
    schema: JsonSchema,
    {
        initial,
        issues: server = NONE,
        defaultSubmitted = false,
        defaultOpen,
        deferred,
        sealed = NO_SECRETS,
        now,
        words: given_,
        value: outside,
        onValueChange,
    }: {
        initial?: unknown
        /**
         * The value, when the app controls it, as for a document that is also edited in another place.
         * The form shows it and reports each change through `onValueChange`, and does not keep its own
         * value. Leave it undefined for a form that keeps its own value from `initial`.
         */
        value?: unknown
        /** Called for each change to the value, whether the app controls it or not. */
        onValueChange?: (value: unknown) => void
        issues?: readonly ServerIssue[]
        /** Starts the form as after a first submit, with every issue shown. */
        defaultSubmitted?: boolean
        /** The field whose issues are open at the start. */
        defaultOpen?: Path
        /**
         * Excludes a value, and anything inside it, from the checks. An example is a value with a
         * reference that is filled in later (`${steps.fetch.rows}` in place of a number). Give the same
         * function on each render.
         */
        deferred?: DeferredValue
        /**
         * The secrets that are already set, by path. Each `writeOnly` property in this list shows as
         * set. It is not in the value until the user replaces it, so a submit leaves it unchanged. A
         * required secret that is set needs no input. When an item of a list is removed or moved, its
         * secrets move with it, until `sealed` changes.
         */
        sealed?: readonly SealedSecret[]
        /** The time from which the `setAt` of a sealed secret counts. The default is the clock. */
        now?: Date
        words?: Partial<SchemaFormWords>
    } = {},
): SchemaFormState {
    const formWords = useWords(schemaFormPart(useLocale()), given_)
    const issueWords = useWords(SCHEMA_ISSUE_PART, given_?.issues)
    const words: SchemaFormWords =
        given_?.say === undefined ? { ...formWords, say: (issue, at) => sayIn(issueWords, issue, at) } : formWords
    const base = useId()
    const [own, setOwn] = useState<unknown>(() => initial ?? initialValue(schema))
    const value = outside === undefined ? own : outside
    // The value as of the last change, so changes made in one event build on each other.
    const latest = useRef(value)
    latest.current = value
    const setValue = (next: unknown) => {
        latest.current = typeof next === 'function' ? (next as (current: unknown) => unknown)(latest.current) : next
        if (outside === undefined) setOwn(latest.current)
        onValueChange?.(latest.current)
    }
    // Each draft with the value it was typed over, so a value changed from elsewhere since shows in its place.
    const [drafts, setDrafts] = useState<Record<string, { text: string; over: string | undefined }>>({})
    const draftAt = (at: string): string | undefined => {
        const draft = drafts[at]
        return draft !== undefined && JSON.stringify(valueAt(value, readPointer(at, value))) === draft.over ? draft.text : undefined
    }
    const [unread, setUnread] = useState<ReadonlySet<string>>(new Set())
    const [held, setHeld] = useState<Record<string, string>>({})
    const [touched, setTouched] = useState<ReadonlySet<string>>(new Set())
    const [submitted, setSubmitted] = useState(defaultSubmitted)
    const [open, setOpen] = useState<string | null>(defaultOpen === undefined ? null : pointer(defaultOpen))
    // The server's issues by what they say, so an equal array made anew each render counts as the same.
    const serverKey = JSON.stringify(server.map((issue) => [pointer(issue.path), issue.text, issue.detail ?? null, issue.tone ?? null]))
    const [seen, setSeen] = useState(serverKey)
    const [changed, setChanged] = useState<ReadonlySet<string>>(new Set())
    // The removals and moves made since the server's issues came, which carry each issue to its item's place now.
    const [moves, setMoves] = useState<readonly Move[]>([])
    if (seen !== serverKey) {
        setSeen(serverKey)
        setChanged(new Set())
        setMoves([])
    }
    // The removals and moves made since the sealed secrets came, which carry each to its item's place now.
    const sealedKey = JSON.stringify(sealed.map((secret) => [pointer(secret.path), secret.setAt ?? null]))
    const [sealedSeen, setSealedSeen] = useState(sealedKey)
    const [sealedMoves, setSealedMoves] = useState<readonly Move[]>([])
    if (sealedSeen !== sealedKey) {
        setSealedSeen(sealedKey)
        setSealedMoves([])
    }

    const rowKeys = useRef(new Map<string, string[]>())
    const rowCount = useRef(0)
    const keysAt = (at: string, length: number): string[] => {
        const held = rowKeys.current.get(at) ?? []
        while (held.length < length) held.push(`row-${String((rowCount.current += 1))}`)
        held.length = length
        rowKeys.current.set(at, held)
        return held
    }
    const reorder = (path: Path, map: (index: number) => number | null, items: unknown[]) => {
        const at = pointer(path)
        const keys = keysAt(at, items.length)
        const nextKeys: string[] = []
        const nextItems: unknown[] = []
        items.forEach((item, index) => {
            const to = map(index)
            if (to === null) return
            nextKeys[to] = keys[index]
            nextItems[to] = item
        })
        // The keys of lists inside the items move with their items, as the items' own keys do.
        const nextRows = new Map<string, string[]>()
        for (const [list, held] of rowKeys.current) {
            if (list === at) continue
            const moved = shiftKey(list, at, map)
            if (moved !== null) nextRows.set(moved, held)
        }
        nextRows.set(at, nextKeys)
        rowKeys.current = nextRows
        setMoves((current) => [...current, { list: at, map }])
        setSealedMoves((current) => [...current, { list: at, map }])
        setValue((current: unknown) => setAt(current, path, nextItems))
        setTouched((current) => shiftSet(current, at, map))
        setUnread((current) => shiftSet(current, at, map))
        setChanged((current) => new Set([...shiftSet(current, at, map), at]))
        setDrafts((current) => shiftRecord(current, at, map))
        setHeld((current) => shiftRecord(current, at, map))
        setOpen((current) => (current === null ? null : shiftKey(current, at, map)))
    }

    const checked = useChecked(schema, value, deferred)
    const found = checked ?? []
    const id = (path: Path) => `${base}-f${pointer(path).replace(/[^a-zA-Z0-9_-]/g, '_')}`

    const set = (path: Path, next: unknown) => {
        setValue((current: unknown) => setAt(current, path, next))
        const at = pointer(path)
        setDrafts(({ [at]: _gone, ...rest }) => rest)
        setChanged((current) => new Set(current).add(at))
    }
    const focus = (at: string) => {
        const element = document.getElementById(`${base}-f${at.replace(/[^a-zA-Z0-9_-]/g, '_')}`)
        element?.scrollIntoView({ block: 'nearest' })
        element?.focus({ preventScroll: true })
    }

    const asIssue = (issue: SchemaIssue): Issue => {
        const said = words.say(issue, fieldSchema(schemaAt(schema, issue.path), schema))
        const actions: IssueAction[] = []
        if (issue.fix !== undefined)
            actions.push({
                label: words.use(Array.isArray(issue.fix) ? undefined : typeof issue.fix === 'string' ? issue.fix : literal(issue.fix)),
                onClick: () => {
                    set(issue.path, issue.fix)
                    focus(pointer(issue.path))
                },
            })
        return { tone: issue.tone, ...said, actions }
    }

    const sealedAt = new Map(
        sealed.flatMap((secret) => {
            const at = shifted(pointer(secret.path), sealedMoves)
            return at === null ? [] : [[at, secret] as const]
        }),
    )
    const all = new Map<string, Issue[]>()
    const add = (at: string, issue: Issue) => all.set(at, [...(all.get(at) ?? []), issue])
    for (const issue of found) {
        const at = pointer(issue.path)
        if (issue.kind === 'required' && ((draftAt(at) ?? '').trim() !== '' || unread.has(at) || sealedAt.has(at))) continue
        add(at, asIssue(issue))
    }
    // Text typed into a number or JSON field that does not parse leaves the value as it was, and says so.
    for (const at of unread) {
        const field = schemaAt(schema, readPointer(at, value))
        add(at, { tone: 'critical', ...words.say({ kind: 'type', expected: types(field).main[0], path: [], tone: 'critical' }, field) })
    }
    for (const [at, text] of Object.entries(held)) add(at, { tone: 'critical', text })
    for (const at of Object.keys(drafts)) {
        const text = draftAt(at)
        if (text === undefined || text.trim() === '' || kindOf(schemaAt(schema, readPointer(at, value)), schema) !== 'json') continue
        try {
            JSON.parse(text)
        } catch {
            add(at, { tone: 'critical', text: words.notJson })
        }
    }
    // Each refusal at its item's place now, gone with an item that was taken out.
    const refused = server.flatMap((issue) => {
        const at = shifted(pointer(issue.path), moves)
        return at === null ? [] : [{ issue, at }]
    })
    const refusedAt = (at: string): Issue[] =>
        changed.has(at)
            ? []
            : refused
                  .filter((one) => one.at === at)
                  .map(({ issue }) => ({ tone: issue.tone ?? 'critical', text: issue.text, detail: issue.detail, actions: issue.actions }))
    const pending = (at: string): Issue[] =>
        [...refusedAt(at), ...(all.get(at) ?? [])].sort((a, b) => (a.tone === b.tone ? 0 : a.tone === 'critical' ? -1 : 1))
    // What is wrong with the form as a whole, such as a schema that cannot be checked, shows at once.
    const shownAt = (at: string): Issue[] => (at === '' || submitted || touched.has(at) ? pending(at) : refusedAt(at))
    const places = [...new Set([...all.keys(), ...refused.map((one) => one.at)])]
    const count = { critical: 0, warning: 0 }
    for (const at of places) for (const issue of shownAt(at)) count[issue.tone] += 1
    /** The first place, in the order the fields are drawn, whose issues pass the test. */
    const first = (test: (issues: Issue[]) => boolean): string | undefined => {
        const drawn = [...document.querySelectorAll(`[id^="${base}-f"]`)].map((element) => element.id)
        const rank = (at: string) => {
            const index = drawn.indexOf(id(readPointer(at, value)))
            return index === -1 ? Number.MAX_SAFE_INTEGER : index
        }
        return places.filter((at) => test(pending(at))).sort((a, b) => rank(a) - rank(b))[0]
    }
    const critical = (issues: Issue[]) => issues.some((issue) => issue.tone === 'critical')
    /** A field's title from its schema, or its key when the schema gives none. */
    const titleAt = (at: string): string => {
        let node: JsonSchema | undefined = schema
        const keys = readPointer(at, value)
        for (const key of keys) {
            const here: JsonSchema = resolve(node ?? {}, schema)
            node = typeof key === 'number' ? (childSchema(here, schema) ?? undefined) : here.properties?.[key]
        }
        const found = node === undefined ? undefined : resolve(node, schema).title
        return found ?? String(keys[keys.length - 1] ?? '')
    }

    return {
        schema,
        value,
        setValue,
        set,
        draft: (path) => draftAt(pointer(path)),
        setDraft: (path, text) => {
            const over = JSON.stringify(valueAt(latest.current, path))
            setDrafts(({ [pointer(path)]: _gone, ...rest }) => (text === undefined ? rest : { ...rest, [pointer(path)]: { text, over } }))
        },
        setUnread: (path, now) =>
            setUnread((current) => {
                const at = pointer(path)
                if (current.has(at) === now) return current
                const next = new Set(current)
                if (now) next.add(at)
                else next.delete(at)
                return next
            }),
        hold: (path, text) =>
            setHeld(({ [pointer(path)]: _gone, ...rest }) => (text === undefined ? rest : { ...rest, [pointer(path)]: text })),
        touch: (path) => {
            const at = pointer(path)
            if (given(valueAt(value, path)) || draftAt(at) !== undefined || unread.has(at))
                setTouched((current) => new Set(current).add(at))
        },
        shown: (path) => shownAt(pointer(path)),
        count,
        submit: () => {
            setSubmitted(true)
            if (checked === undefined) return false
            const blocking = first(critical)
            if (blocking === undefined) return true
            focus(blocking)
            return false
        },
        list: places
            .flatMap((at) => shownAt(at).map((issue) => ({ at, issue })))
            .map(({ at, issue }) => ({
                label: titleAt(at),
                issue,
                target: `${base}-f${at.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
                onGo: () => {
                    focus(at)
                    setOpen(at)
                },
            })),
        goToFirst: () => {
            const at = first(count.critical > 0 ? critical : (issues) => issues.length > 0)
            if (at === undefined) return
            focus(at)
            setOpen(at)
        },
        checking: checked === undefined,
        blocking: checked === undefined || places.some((at) => critical(pending(at))),
        open,
        setOpen,
        id,
        removeItem: (path, index) => {
            const items = valueAt(value, path)
            if (!Array.isArray(items)) return
            reorder(path, (at) => (at === index ? null : at > index ? at - 1 : at), items)
        },
        moveItem: (path, from, to) => {
            const items = valueAt(value, path)
            if (!Array.isArray(items) || from === to || to < 0 || to >= items.length) return
            reorder(
                path,
                (at) => (at === from ? to : from < to && at > from && at <= to ? at - 1 : from > to && at >= to && at < from ? at + 1 : at),
                items,
            )
        },
        itemKeys: (path, length) => keysAt(pointer(path), length),
        sealed: (path) => sealedAt.get(pointer(path)),
        now,
        words,
    }
}

/** The schema that describes the value at a path. */
function schemaAt(schema: JsonSchema, path: Path, root: JsonSchema = schema): JsonSchema {
    let at = fieldSchema(schema, root)
    for (const part of path) {
        const next =
            typeof part === 'number'
                ? at.items
                : (at.properties?.[part] ?? (typeof at.additionalProperties === 'object' ? at.additionalProperties : undefined))
        if (next === undefined) return {}
        at = fieldSchema(next, root)
    }
    return at
}

type Kind = 'object' | 'records' | 'list' | 'choices' | 'map' | 'enum' | 'boolean' | 'number' | 'scalars' | 'text' | 'longtext' | 'json'

function kindOf(at: JsonSchema, root: JsonSchema): Kind {
    const main = types(at).main
    if (at.properties !== undefined) return 'object'
    if (main[0] === 'array' && at.items !== undefined) {
        const items = fieldSchema(at.items, root)
        if (items.enum !== undefined) return 'choices'
        if (items.properties !== undefined) return 'records'
        const kind = kindOf(items, root)
        return kind === 'json' || kind === 'object' || kind === 'map' ? 'json' : 'list'
    }
    // An object of any keys whose values are each one scalar, such as headers or environment variables.
    if (typeof at.additionalProperties === 'object' && (main.length === 0 || main[0] === 'object')) {
        const kind = kindOf(fieldSchema(at.additionalProperties, root), root)
        return kind === 'enum' || kind === 'boolean' || kind === 'number' || kind === 'scalars' || kind === 'text' ? 'map' : 'json'
    }
    if (at.enum !== undefined) return 'enum'
    if (scalarUnion(at, root) !== undefined) return 'scalars'
    if (main.length > 1) return 'json'
    switch (main[0]) {
        case 'boolean':
            return 'boolean'
        case 'number':
        case 'integer':
            return 'number'
        case 'string':
            return (at.maxLength ?? 0) > 200 || at.format === 'markdown' || at.contentMediaType !== undefined ? 'longtext' : 'text'
        default:
            return 'json'
    }
}

/** Whether a field takes half a row: numbers, choices, switches, dates and short text. */
function short(at: JsonSchema, kind: Kind): boolean {
    if (kind === 'number' || kind === 'enum' || kind === 'boolean' || kind === 'scalars') return true
    if (kind !== 'text') return false
    return at.format === 'date' || at.format === 'email' || (at.maxLength !== undefined && at.maxLength <= 64) || at.pattern !== undefined
}

/** A control's frame: the input, and the mark at its end once it has something to say. */
function Marked({
    form,
    path,
    children,
    top = false,
    onBlur,
}: {
    form: SchemaFormState
    path: Path
    children: ReactNode
    top?: boolean
    /** Hears focus leaving anything inside, for a control of several inputs. */
    onBlur?: () => void
}) {
    const at = pointer(path)
    return (
        <div className="relative min-w-0" onBlur={onBlur}>
            {children}
            <IssueMark
                issues={form.shown(path)}
                open={form.open === at}
                onOpenChange={(open) => form.setOpen(open ? at : null)}
                words={form.words}
                className={top ? 'top-1 bottom-auto my-0' : undefined}
            />
        </div>
    )
}

function edge(form: SchemaFormState, path: Path): string | undefined {
    const tone = worst(form.shown(path))
    return tone === null ? undefined : cn('pr-9', ISSUE_EDGE[tone])
}

/** The schema default an unset field shows as what applies, or undefined when it has none to show. */
function shownDefault(at: JsonSchema, value: unknown): unknown {
    return value === undefined && at.default !== null ? at.default : undefined
}

/** Whether the form's own control shows an unset field's default in its place, so it need not be said again under it. */
function showsDefault(at: JsonSchema, kind: Kind, value: unknown): boolean {
    if (shownDefault(at, value) === undefined || at.writeOnly === true) return false
    return kind === 'enum' || kind === 'number' || kind === 'longtext' || kind === 'scalars' || kind === 'text'
}

/** The props of the app's own control for a schema field: its place, its value, and how to change it. */
export interface SchemaFieldControl {
    path: Path
    /** The schema of the field, with its references resolved. */
    schema: JsonSchema
    value: unknown
    set: (value: unknown) => void
    /** Marks that the user left the field, so that its issues show. Call it on blur. */
    touch: () => void
    /** The id that the field's label refers to. Give it to the input of the control. */
    id: string
    invalid: boolean
    readOnly: boolean
    /** The name of the field, for a control without its own label, such as an item of a list. */
    label?: string
}

/**
 * The parts of the app's own field. The `control` has the issue mark at its end. The row `below` it is
 * for a preview or a hint from the app. The `note` is beside the label.
 */
export interface SchemaFieldParts {
    control: ReactNode
    below?: ReactNode
    note?: ReactNode
}

/** The app's own control for a field, or its parts, or undefined for the form's own control. */
export type SchemaFieldRenderer = (field: SchemaFieldControl) => ReactNode | SchemaFieldParts | undefined

/** An app's answer as parts, a bare control taken as the control alone. */
function partsOf(answer: ReactNode | SchemaFieldParts): SchemaFieldParts {
    return answer !== null && typeof answer === 'object' && 'control' in answer ? answer : { control: answer }
}

/** A text input as small as an inspector row's controls. */
const SMALL_INPUT = 'h-(--density-control-sm) px-2 md:text-xs'

const FieldRendererContext = createContext<SchemaFieldRenderer | undefined>(undefined)

/** How the form marks its fields: required ones by a star or the word, and whether a default is said under its field. */
interface FieldLook {
    requiredMark: RequiredMark
    fallbacks: boolean
    /** The word a required field is marked by. */
    required: string
    layout: SchemaFormLayout
}

const FieldLookContext = createContext<FieldLook>({
    requiredMark: 'star',
    fallbacks: false,
    required: SCHEMA_FORM_WORDS.required,
    layout: 'grid',
})

/** Where a reference widget finds the things it can point at, and how it draws their icons. */
interface References {
    options?: readonly Reference[]
    load?: AsyncLoad<Reference>
    renderIcon?: (reference: Reference) => ReactNode
}

const ReferencesContext = createContext<References>({})

/** A built-in widget's control, in the form's frame. */
function WidgetControl({
    form,
    path,
    at,
    widget,
    label,
    value,
    set,
    required,
    placeholder,
}: {
    form: SchemaFormState
    path: Path
    at: JsonSchema
    widget: SchemaWidget
    label: string
    value: unknown
    set: (value: unknown) => void
    required: boolean
    placeholder?: string
}) {
    const look = useContext(FieldLookContext)
    const references = useContext(ReferencesContext)
    const size = look.layout === 'inline' ? 'sm' : 'md'
    const id = form.id(path)
    const readOnly = at.readOnly === true
    const integer = types(at).main[0] === 'integer'
    const step = typeof at.multipleOf === 'number' ? at.multipleOf : undefined
    const touch = () => form.touch(path)
    switch (widget) {
        case 'vector': {
            const length = vectorLength(at, form.schema) ?? 3
            const start = Array.isArray(at.default) ? (at.default as unknown[]) : []
            const shown = Array.isArray(value) ? (value as unknown[]) : start
            return (
                <Marked form={form} path={path} onBlur={touch}>
                    <VectorField
                        id={id}
                        label={label}
                        axes={length === 2 ? 'xy' : length === 3 ? 'xyz' : 'xyzw'}
                        value={Array.from({ length }, (_, axis) => (typeof shown[axis] === 'number' ? (shown[axis] as number) : 0))}
                        onValueChange={set}
                        step={step ?? (integer ? 1 : 0.1)}
                        size={size}
                        readOnly={readOnly}
                    />
                </Marked>
            )
        }
        case 'color':
            return (
                <Marked form={form} path={path}>
                    <ColorField
                        bare
                        id={id}
                        label={label}
                        size={size}
                        alpha={colorAlpha(at)}
                        required={required}
                        issues={form.shown(path)}
                        value={typeof value === 'string' && value !== '' ? value : null}
                        onValueChange={(next) => set(next ?? undefined)}
                        onIssueChange={(issue) => form.hold(path, issue?.text)}
                        readOnly={readOnly}
                        placeholder={placeholder}
                        onBlur={touch}
                        className={edge(form, path)}
                    />
                </Marked>
            )
        case 'slider': {
            const min = at.minimum ?? 0
            const max = at.maximum ?? 1
            const start = typeof at.default === 'number' ? at.default : min
            return (
                <Marked form={form} path={path} onBlur={touch}>
                    <SliderField
                        id={id}
                        label={label}
                        inline
                        editable
                        size={size}
                        min={min}
                        max={max}
                        step={step ?? (integer ? 1 : (max - min) / 100)}
                        value={typeof value === 'number' ? value : start}
                        onValueChange={set}
                    />
                </Marked>
            )
        }
        case 'reference': {
            const known = typeof value === 'string' ? references.options?.find((one) => one.id === value) : undefined
            return (
                <Marked form={form} path={path} onBlur={touch}>
                    <ReferenceField
                        id={id}
                        label={label}
                        accept={acceptOf(at)}
                        options={references.load === undefined ? (references.options ?? []) : undefined}
                        loadOptions={references.load}
                        renderIcon={references.renderIcon}
                        size={size}
                        value={typeof value === 'string' && value !== '' ? (known ?? { id: value, label: value }) : null}
                        onValueChange={(next) => set(next === null ? undefined : next.id)}
                        disabled={readOnly}
                        invalid={worst(form.shown(path)) === 'critical'}
                        className={edge(form, path)}
                    />
                </Marked>
            )
        }
    }
}

function Control({
    form,
    path,
    at,
    label,
    name,
    held,
    ask = true,
    required = false,
    empty,
}: {
    form: SchemaFormState
    path: Path
    at: JsonSchema
    label?: string
    /** The field's name where its label is drawn apart, for a control that names a button by it (a secret's Replace). */
    name?: string
    /** The value and its setter where they are held outside the form's value, as a map's row is while its key is unsettled. */
    held?: { value: unknown; set: (value: unknown) => void }
    /** The control says it is required, as its label's mark shows. */
    required?: boolean
    /** Whether to ask the app's `field` for this field, false where its property already did. */
    ask?: boolean
    /** What a text field holds once emptied: unset by default, '' for a list's item. */
    empty?: unknown
}) {
    const kind = kindOf(at, form.schema)
    const value = held === undefined ? valueAt(form.value, path) : held.value
    const set = held === undefined ? (next: unknown) => form.set(path, next) : held.set
    const id = form.id(path)
    const invalid = worst(form.shown(path)) === 'critical' || undefined
    const renderer = useContext(FieldRendererContext)
    const look = useContext(FieldLookContext)
    // Text in a number field that does not read as a number, marked at the field's place while it is drawn there.
    const [unreadable, setUnreadable] = useState(false)
    const where = pointer(path)
    const markUnread = useRef(form.setUnread)
    markUnread.current = form.setUnread
    const pathNow = useRef(path)
    pathNow.current = path
    useEffect(() => {
        if (!unreadable) return
        const place = pathNow.current
        markUnread.current(place, true)
        return () => markUnread.current(place, false)
    }, [where, unreadable])
    const custom = (ask ? renderer : undefined)?.({
        path,
        schema: at,
        value,
        set,
        touch: () => form.touch(path),
        id,
        invalid: invalid === true,
        readOnly: at.readOnly === true,
        label,
    })
    if (custom !== undefined && custom !== null) {
        const { control, below } = partsOf(custom)
        return (
            <>
                <Marked form={form} path={path}>
                    {control}
                </Marked>
                {below}
            </>
        )
    }
    const fallback = shownDefault(at, value)
    // An unset field with a default shows it, muted, as what applies: "normal (default)".
    const placeholder =
        fallback === undefined ? undefined : `${typeof fallback === 'string' ? fallback : literal(fallback)} (${form.words.default})`
    const widget = widgetOf(at, form.schema)
    if (widget !== undefined)
        return (
            <Suspense
                fallback={<div className={look.layout === 'inline' ? 'min-h-(--density-control-sm)' : 'min-h-(--density-control)'} />}
            >
                <WidgetControl
                    form={form}
                    path={path}
                    at={at}
                    widget={widget}
                    label={label ?? name ?? ''}
                    value={value}
                    set={set}
                    required={required}
                    placeholder={placeholder}
                />
            </Suspense>
        )
    const small = look.layout === 'inline'
    const common = {
        id,
        'aria-label': label,
        'aria-invalid': invalid,
        'aria-required': required || undefined,
        onBlur: () => form.touch(path),
        readOnly: at.readOnly === true,
        placeholder,
    }
    switch (kind) {
        case 'enum': {
            const unset = unsetChoice(at, required, form.words)
            const items = [
                ...(unset === undefined ? [] : [{ value: '', label: unset }]),
                ...(at.enum ?? []).map((one) => ({ value: JSON.stringify(one), label: typeof one === 'string' ? one : literal(one) })),
            ]
            return (
                <Marked form={form} path={path}>
                    <Select
                        items={items}
                        // Unset with a default, the trigger shows the default as its placeholder.
                        value={given(value) ? JSON.stringify(value) : fallback === undefined ? '' : null}
                        onValueChange={(next) => {
                            set(next === '' || next === null ? undefined : (JSON.parse(next as string) as unknown))
                            form.touch(path)
                        }}
                        disabled={at.readOnly === true}
                    >
                        <SelectTrigger
                            id={id}
                            size={small ? 'sm' : 'md'}
                            aria-label={label}
                            aria-invalid={invalid}
                            aria-required={required || undefined}
                            className={cn('w-full', small && 'text-xs', edge(form, path))}
                        >
                            <SelectValue placeholder={placeholder ?? form.words.choose} />
                        </SelectTrigger>
                        <SelectContent>
                            {items.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                    {item.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </Marked>
            )
        }
        case 'number': {
            // The field reads, writes and steps within the bounds; a value past them is said by the schema's checks, with their fix.
            const said = (expected: string) => form.words.say({ kind: 'type', expected, path, tone: 'critical' }, at).text
            const unreadableText = [said('number'), said('integer')]
            return (
                <Marked form={form} path={path}>
                    <NumberField
                        bare
                        id={id}
                        label={label ?? ''}
                        required={required}
                        issues={form.shown(path)}
                        value={typeof value === 'number' ? value : null}
                        onValueChange={(next) => set(next ?? undefined)}
                        onIssueChange={(issue) => setUnreadable(issue !== null && unreadableText.includes(issue.text))}
                        integer={types(at).main[0] === 'integer'}
                        min={at.minimum}
                        max={at.maximum}
                        step={typeof at.multipleOf === 'number' ? at.multipleOf : undefined}
                        size={small ? 'sm' : 'md'}
                        scrub={small}
                        readOnly={at.readOnly === true}
                        placeholder={placeholder}
                        onBlur={() => form.touch(path)}
                        className={edge(form, path)}
                        words={{ unreadable: unreadableText[0], whole: unreadableText[1] }}
                    />
                </Marked>
            )
        }
        case 'boolean':
            // A list's item or a map's value; a property draws its own SwitchField with the label beside it.
            return (
                <Marked form={form} path={path}>
                    <div className={cn('flex items-center', small ? 'min-h-(--density-control-sm)' : 'min-h-(--density-control)')}>
                        <Switch
                            id={id}
                            aria-label={label}
                            aria-invalid={invalid}
                            checked={value === undefined ? at.default === true : value === true}
                            onCheckedChange={(checked) => {
                                set(checked)
                                form.touch(path)
                            }}
                            disabled={at.readOnly === true}
                        />
                    </div>
                </Marked>
            )
        case 'longtext':
            return (
                <Marked form={form} path={path} top>
                    <Textarea
                        {...common}
                        rows={4}
                        value={typeof value === 'string' ? value : ''}
                        onChange={(event) => set(event.target.value === '' ? empty : event.target.value)}
                        className={edge(form, path)}
                    />
                </Marked>
            )
        case 'scalars': {
            // Typed text is the narrowest value it reads as, kept as typed while that writes back otherwise ("1." for 1).
            const allowed = scalarUnion(at, form.schema) ?? []
            return (
                <Marked form={form} path={path}>
                    <Input
                        {...common}
                        className={cn(small && SMALL_INPUT, edge(form, path))}
                        value={form.draft(path) ?? (given(value) ? String(value) : '')}
                        onChange={(event) => {
                            set(readScalar(event.target.value, allowed))
                            form.setDraft(path, event.target.value)
                        }}
                    />
                </Marked>
            )
        }
        case 'json': {
            const text = form.draft(path) ?? (value === undefined ? '' : JSON.stringify(value, null, 2))
            return (
                <Marked form={form} path={path} top>
                    <Textarea
                        {...common}
                        placeholder={undefined}
                        rows={4}
                        spellCheck={false}
                        value={text}
                        onChange={(event) => {
                            const raw = event.target.value
                            try {
                                set(raw.trim() === '' ? undefined : (JSON.parse(raw) as unknown))
                            } catch {
                                // The text stays as typed and says it does not parse.
                            }
                            form.setDraft(path, raw)
                        }}
                        className={cn('font-mono text-xs', edge(form, path))}
                    />
                </Marked>
            )
        }
        default: {
            if (at.writeOnly === true) {
                const secret = form.sealed(path)
                return (
                    <Marked form={form} path={path}>
                        <SecretField
                            bare
                            id={id}
                            label={label ?? name ?? ''}
                            issues={form.shown(path)}
                            value={typeof value === 'string' && value !== '' ? value : undefined}
                            onValueChange={set}
                            sealed={secret !== undefined}
                            setAt={secret?.setAt}
                            now={form.now}
                            readOnly={at.readOnly === true}
                            onBlur={() => form.touch(path)}
                            className={edge(form, path)}
                            words={{ issueCritical: form.words.issueCritical, issueWarning: form.words.issueWarning, ...form.words.secret }}
                        />
                    </Marked>
                )
            }
            const mono = at.pattern !== undefined || at.format === 'uri' || at.format === 'uuid' || at.format === 'hostname'
            return (
                <Marked form={form} path={path}>
                    <Input
                        {...common}
                        type={at.format === 'date' ? 'date' : 'text'}
                        value={typeof value === 'string' ? value : value === undefined || value === null ? '' : String(value)}
                        onChange={(event) => set(event.target.value === '' ? empty : event.target.value)}
                        className={cn(mono && 'font-mono', small && SMALL_INPUT, edge(form, path))}
                    />
                </Marked>
            )
        }
    }
}

/** The label a field is drawn with: its title, else its key in mono; the key beside a title that does not already say it. */
function labelOf(at: JsonSchema, name: string): { label: string; mono: boolean; hint?: string } {
    if (at.title === undefined) return { label: name, mono: true }
    const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '')
    return { label: at.title, mono: false, hint: plain(at.title) === plain(name) ? undefined : name }
}

/** A list's head: its label, the mark for what is wrong with the list as a whole, and Add. */
function ListHead({ form, path, title, onAdd }: { form: SchemaFormState; path: Path; title: ReactNode; onAdd?: () => void }) {
    const at = pointer(path)
    return (
        <div className="flex min-h-(--density-control-sm) items-center gap-2">
            <div id={form.id(path)} tabIndex={-1} className="min-w-0 truncate text-sm font-medium outline-none">
                {title}
            </div>
            <span className="relative flex size-(--density-control-sm) shrink-0 items-center">
                <IssueMark
                    issues={form.shown(path)}
                    open={form.open === at}
                    onOpenChange={(open) => form.setOpen(open ? at : null)}
                    words={form.words}
                    className="inset-0 right-0"
                />
            </span>
            {onAdd !== undefined && (
                <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={onAdd}>
                    <Plus aria-hidden />
                    {form.words.add}
                </Button>
            )}
        </div>
    )
}

function Title({ label, mono, hint, required }: { label: string; mono: boolean; hint?: string; required: boolean }) {
    const look = useContext(FieldLookContext)
    return (
        <span className="flex min-w-0 items-baseline gap-2">
            <span className={cn(mono && 'font-mono')}>
                {label}
                {required && look.requiredMark === 'star' && (
                    <span className="text-critical-ink" aria-hidden>
                        {' '}
                        *
                    </span>
                )}
            </span>
            {required && look.requiredMark === 'word' && <span className="text-xs font-normal text-muted-foreground">{look.required}</span>}
            {hint !== undefined && <span className="font-mono text-xs font-normal text-muted-foreground">{hint}</span>}
        </span>
    )
}

/** A read-only schema's own properties marked read-only too, so a locked object or item locks what it holds. */
function lock(schema: JsonSchema): JsonSchema {
    const properties =
        schema.properties === undefined
            ? undefined
            : Object.fromEntries(Object.entries(schema.properties).map(([name, child]) => [name, { ...child, readOnly: true }]))
    return { ...schema, readOnly: true, properties }
}

/** One property of an object: its label, its help, and the control or the fields it opens into. */
function Property({
    form,
    path,
    schema,
    name,
    required,
}: {
    form: SchemaFormState
    path: Path
    schema: JsonSchema
    name: string
    required: boolean
}) {
    const at = fieldSchema(schema, form.schema)
    const widget = widgetOf(at, form.schema)
    const kind = kindOf(at, form.schema)
    const { label, mono, hint } = labelOf(at, name)
    const span = widget !== undefined || short(at, kind) ? undefined : '@lg:col-span-2'
    const value = valueAt(form.value, path)
    const locked = at.readOnly === true
    const look = useContext(FieldLookContext)
    const inline = look.layout === 'inline'
    // A row's label: the title, or the key in mono, its description said on hover.
    const rowLabel = (
        <span title={at.description} className="contents">
            <Title label={label} mono={mono} required={required} />
        </span>
    )
    const row = (control: ReactNode, below?: ReactNode) => (
        <>
            <PropertyRow label={rowLabel} htmlFor={form.id(path)}>
                <div className="min-w-0 flex-1">{control}</div>
            </PropertyRow>
            {below}
        </>
    )
    const fallback =
        look.fallbacks && at.default !== undefined && at.default !== null
            ? form.words.fallback(typeof at.default === 'string' ? at.default : literal(at.default))
            : undefined

    // The app's own control for any field, a whole object, list or choice among them, in the form's frame.
    const custom = useContext(FieldRendererContext)?.({
        path,
        schema: at,
        value,
        set: (next) => form.set(path, next),
        touch: () => form.touch(path),
        id: form.id(path),
        invalid: worst(form.shown(path)) === 'critical',
        readOnly: locked,
        label,
    })
    if (custom !== undefined && custom !== null) {
        const { control, below, note } = partsOf(custom)
        if (inline)
            return row(
                <Marked form={form} path={path}>
                    {control}
                </Marked>,
                below,
            )
        return (
            <Field
                id={form.id(path)}
                label={label}
                mono={mono}
                hint={hint}
                keyHint={hint !== undefined}
                note={note}
                required={required}
                requiredMark={look.requiredMark}
                help={at.description}
                fallback={fallback}
                className={span}
                words={form.words}
            >
                <Marked form={form} path={path}>
                    {control}
                </Marked>
                {below}
            </Field>
        )
    }

    if (
        widget !== undefined ||
        (inline && (kind === 'enum' || kind === 'number' || kind === 'boolean' || kind === 'scalars' || kind === 'text'))
    )
        return inline ? (
            row(<Control form={form} path={path} at={at} name={label} ask={false} required={required} />)
        ) : (
            <Field
                id={form.id(path)}
                label={label}
                mono={mono}
                hint={hint}
                keyHint={hint !== undefined}
                required={required}
                requiredMark={look.requiredMark}
                help={at.description}
                fallback={fallback}
                className={span}
                words={form.words}
            >
                <Control form={form} path={path} at={at} name={label} ask={false} required={required} />
            </Field>
        )

    if (kind === 'object' && inline)
        return (
            <Suspense fallback={null}>
                <ComponentSection title={<Title label={label} mono={mono} required={required} />}>
                    <Fields form={form} path={path} schema={locked ? lock(at) : at} />
                </ComponentSection>
            </Suspense>
        )

    if (kind === 'object')
        return (
            <fieldset className={cn('flex min-w-0 flex-col gap-3 rounded-surface border border-border p-3', '@lg:col-span-2')}>
                <legend className="px-1 text-sm font-medium">
                    <Title label={label} mono={mono} hint={hint} required={required} />
                </legend>
                {at.description !== undefined && <p className="-mt-1 text-xs text-muted-foreground">{at.description}</p>}
                <Fields form={form} path={path} schema={locked ? lock(at) : at} />
            </fieldset>
        )

    if (kind === 'boolean')
        return (
            <div className={cn('flex min-w-0 items-center gap-2', span)}>
                <div className="min-w-0 flex-1">
                    <SwitchField
                        id={form.id(path)}
                        label={label}
                        explain={at.description}
                        checked={value === undefined ? at.default === true : value === true}
                        note={value === undefined && typeof at.default === 'boolean' ? form.words.default : undefined}
                        onCheckedChange={(checked) => form.set(path, checked)}
                        disabled={at.readOnly === true}
                    />
                </div>
                {form.shown(path).length > 0 && (
                    <span className="relative flex size-(--density-control-sm) shrink-0">
                        <IssueMark
                            issues={form.shown(path)}
                            open={form.open === pointer(path)}
                            onOpenChange={(open) => form.setOpen(open ? pointer(path) : null)}
                            words={form.words}
                            className="inset-0 right-0"
                        />
                    </span>
                )}
            </div>
        )

    const items = Array.isArray(value) ? value : []
    const item = kind === 'map' ? at.additionalProperties : at.items
    const resolvedItem = typeof item === 'object' ? fieldSchema(item, form.schema) : {}
    const itemSchema = locked ? lock(resolvedItem) : resolvedItem

    if (kind === 'choices')
        return (
            <div className={cn('flex min-w-0 flex-col gap-2', span)}>
                <ListHead form={form} path={path} title={<Title label={label} mono={mono} hint={hint} required={required} />} />
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {(itemSchema.enum ?? []).map((one) => {
                        const key = JSON.stringify(one)
                        const on = items.some((item) => JSON.stringify(item) === key)
                        return (
                            <label key={key} className="flex items-center gap-2 text-sm">
                                <PlainCheckbox
                                    checked={on}
                                    disabled={locked}
                                    onCheckedChange={(checked) => {
                                        form.set(path, checked ? [...items, one] : items.filter((item) => JSON.stringify(item) !== key))
                                        form.touch(path)
                                    }}
                                />
                                {typeof one === 'string' ? one : literal(one)}
                            </label>
                        )
                    })}
                </div>
                {at.description !== undefined && <p className="text-xs text-muted-foreground">{at.description}</p>}
            </div>
        )

    if (kind === 'records') {
        const keys = form.itemKeys(path, items.length)
        const indexOf = (key: string) => keys.indexOf(key)
        return (
            <RepeatedGroup
                id={form.id(path)}
                label={<Title label={label} mono={mono} hint={hint} required={false} />}
                required={required}
                requiredMark={look.requiredMark}
                description={at.description}
                issues={form.shown(path)}
                issueOpen={form.open === pointer(path)}
                onIssueOpenChange={(open) => form.setOpen(open ? pointer(path) : null)}
                rows={keys.map((key) => ({ key }))}
                onAdd={() => form.set(path, [...items, initialValue(at.items ?? {}, form.schema)])}
                onRemove={(key) => form.removeItem(path, indexOf(key))}
                onMove={(from, to) => form.moveItem(path, from, to)}
                readOnly={locked}
                words={form.words}
                className="@lg:col-span-2"
            >
                {(_, index) => <Fields form={form} path={[...path, index]} schema={itemSchema} />}
            </RepeatedGroup>
        )
    }

    if (kind === 'map') {
        const head = (onAdd?: () => void) => (
            <>
                <ListHead
                    form={form}
                    path={path}
                    title={<Title label={label} mono={mono} hint={hint} required={required} />}
                    onAdd={onAdd}
                />
                {at.description !== undefined && <p className="-mt-1 text-xs text-muted-foreground">{at.description}</p>}
            </>
        )
        return (
            <div className="flex min-w-0 flex-col gap-2 @lg:col-span-2">
                <MapField
                    form={form}
                    path={path}
                    at={at}
                    label={label}
                    readOnly={locked}
                    head={head}
                    control={(where, held, name) => <Control form={form} path={where} at={itemSchema} label={name} held={held} />}
                />
            </div>
        )
    }

    if (kind === 'list') {
        const addOne = () => form.set(path, [...items, blankItem(at.items ?? {}, form.schema)])
        const removeAt = (index: number) => form.removeItem(path, index)
        const keys = form.itemKeys(path, items.length)
        const moves = (index: number) =>
            locked || items.length < 2 ? null : (
                <>
                    <IconButton
                        label={form.words.itemAction(form.words.moveUp, form.words.item(index + 1))}
                        type="button"
                        size="md"
                        reason={index === 0 ? form.words.first : undefined}
                        onClick={() => form.moveItem(path, index, index - 1)}
                    >
                        <ArrowUp aria-hidden />
                    </IconButton>
                    <IconButton
                        label={form.words.itemAction(form.words.moveDown, form.words.item(index + 1))}
                        type="button"
                        size="md"
                        reason={index === items.length - 1 ? form.words.last : undefined}
                        onClick={() => form.moveItem(path, index, index + 1)}
                    >
                        <ArrowDown aria-hidden />
                    </IconButton>
                </>
            )
        return (
            <div className="flex min-w-0 flex-col gap-2 @lg:col-span-2">
                <ListHead
                    form={form}
                    path={path}
                    title={<Title label={label} mono={mono} hint={hint} required={required} />}
                    onAdd={locked ? undefined : addOne}
                />
                {at.description !== undefined && <p className="-mt-1 text-xs text-muted-foreground">{at.description}</p>}
                {items.map((_, index) => (
                    <div key={keys[index]} className="flex min-w-0 items-center gap-1.5">
                        <div className="min-w-0 flex-1">
                            <Control form={form} path={[...path, index]} at={itemSchema} label={`${label} ${String(index + 1)}`} empty="" />
                        </div>
                        {moves(index)}
                        {!locked && (
                            <IconButton
                                label={form.words.itemAction(form.words.remove, form.words.item(index + 1))}
                                type="button"
                                size="md"
                                onClick={() => removeAt(index)}
                            >
                                <X aria-hidden />
                            </IconButton>
                        )}
                    </div>
                ))}
            </div>
        )
    }

    return (
        <Field
            id={form.id(path)}
            label={label}
            mono={mono}
            hint={hint}
            keyHint={hint !== undefined}
            required={required}
            requiredMark={look.requiredMark}
            help={at.description}
            // Said once: the control shows the default while the field is unset, the line once a value is set.
            fallback={showsDefault(at, kind, value) ? undefined : fallback}
            className={span}
            words={form.words}
        >
            <Control form={form} path={path} at={at} name={label} ask={false} required={required} />
        </Field>
    )
}

/** An object's properties laid out in rows: half-width fields pair up when the form is wide enough. */
function Fields({ form, path, schema: raw, fold = false }: { form: SchemaFormState; path: Path; schema: JsonSchema; fold?: boolean }) {
    // A read-only object, the form's root or a list's item among them, locks every field it holds.
    const schema = raw.readOnly === true ? lock(raw) : raw
    const required = new Set(schema.required ?? [])
    const entries = Object.entries(schema.properties ?? {})
    // Folded, the fields that are neither required nor set when the form is first drawn wait behind one disclosure.
    const [folded] = useState(() =>
        fold ? entries.map(([name]) => name).filter((name) => !required.has(name) && !given(valueAt(form.value, [...path, name]))) : [],
    )
    const [open, setOpen] = useState(false)
    const at = (name: string) => form.id([...path, name])
    // A folded field with an issue to show opens the fold, so the count and a submit can reach it.
    const opened =
        open || form.list.some(({ target = '' }) => folded.some((name) => target === at(name) || target.startsWith(`${at(name)}_`)))
    const inline = useContext(FieldLookContext).layout === 'inline'
    const shown = entries
        .filter(([name]) => opened || !folded.includes(name))
        .map(([name, child]) => (
            <Property key={name} form={form} path={[...path, name]} schema={child} name={name} required={required.has(name)} />
        ))
    const more = folded.length > 0 && (
        <Button
            type="button"
            variant="ghost"
            size={inline ? 'xs' : 'sm'}
            aria-expanded={opened}
            className={cn('justify-self-start max-md:min-h-finger @lg:col-span-2', inline ? '-ml-2' : '-ml-2.5')}
            onClick={() => setOpen(!opened)}
        >
            {opened ? form.words.fewer : form.words.more(folded.length)}
        </Button>
    )
    if (inline)
        return (
            <PropertyGroup>
                {shown}
                {more}
            </PropertyGroup>
        )
    return (
        <div className="@container">
            <div className="grid gap-x-5 gap-y-4 @lg:grid-cols-2">
                {shown}
                {more}
            </div>
        </div>
    )
}

export interface SchemaFormProps {
    form: SchemaFormState
    /** Marks each issue on a strip along the edge of the scroll area while the form scrolls (`IssueMarks`). */
    marks?: boolean
    /**
     * The app's own control for a field, such as a file, a typed date, a choice with a search, or code
     * by its `contentMediaType`. The form calls it for each field. It returns a control, or undefined
     * for the form's own control. The form keeps the label, the help and the issue marks around it.
     */
    field?: SchemaFieldRenderer
    /** How required fields are marked: a star in the label, or the word after it (`words.required`). */
    requiredMark?: RequiredMark
    /** Shows a field's schema `default` under it, as the value that applies when the field is empty (`words.fallback`). */
    fallbacks?: boolean
    /**
     * Shows only the required fields and the fields that are already set when the form first shows. One
     * button ("3 more fields", `words.more`) shows the others. The form opens them itself when one of
     * them has an issue to show.
     */
    fold?: boolean
    /**
     * The layout of the fields. `grid` puts them in the rows of a form, with two short fields in a row
     * when the form is wide enough.
     *
     * `inline` uses the compact rows of an inspector (`PropertyGroup` of `PropertyRow`s). Each field's
     * name is in a label column with a small control beside it, and a drag on the label changes a
     * number. Each nested object is a `ComponentSection` that folds. Lists, maps, long text and JSON
     * keep their own blocks.
     */
    layout?: SchemaFormLayout
    /** The things that a `reference` widget can refer to, limited to the kinds in its `x-accept`. */
    references?: readonly Reference[]
    /** Answers the search of a `reference` widget, in place of `references`, as `loadOptions` of `ReferenceField` does. */
    loadReferences?: AsyncLoad<Reference>
    /** The icon of a reference, before its name in a `reference` widget, such as the icon of its kind. */
    renderReferenceIcon?: (reference: Reference) => ReactNode
    className?: string
}

/** The layout of the fields in a schema form: the grid of a form, or the compact rows of an inspector. */
export type SchemaFormLayout = 'grid' | 'inline'

/**
 * A form from a JSON Schema, with its state in `useSchemaForm`. It has a field for each property, in the
 * order of the schema. The label is the title with the key beside it, or only the key in the code face,
 * and the help is the description. An unset field with a schema `default` shows it, muted, as the value
 * that applies.
 *
 * These types have their own controls, and the form edits all others as JSON:
 *
 * - strings, numbers, enums and booleans
 * - nested objects, lists of values, lists of objects and sets of choices
 * - maps of scalars, with a key and a value in each row
 * - choices of scalar types: one text box, read as the narrowest type that the text parses as
 *
 * The form checks the value against the schema and shows a problem as every form in this library does.
 * The edge has a color, and a mark at the end of the input opens the message, with a fix when one is
 * clear. Nothing goes between the fields, so the form keeps its height. Put `SchemaIssueCount` beside
 * the submit button. While the form scrolls, a strip along the edge of the scroll area marks the place
 * of each issue.
 *
 * `requiredMark="word"` marks each required field with the word after its label and not with a star.
 * `fallbacks` shows each field's schema `default` under it, as the value that applies when the field is
 * empty.
 *
 * The schema gives some fields a built-in widget:
 *
 * - a list of two to four numbers whose `minItems` and `maxItems` are the same is a `VectorField`;
 * - a string of `format: "color"` is a `ColorField`, with its alpha (`#rrggbbaa`) when `x-alpha` is true
 *   or the `pattern` takes eight hex digits;
 * - a number with `minimum`, `maximum` and `x-widget: "slider"` is an editable `SliderField`;
 * - a string with `x-widget: "reference"` is a `ReferenceField` with the id of the thing that it refers
 *   to. It takes the kinds in `x-accept` from `references` (or `loadReferences`).
 *
 * `x-widget` (`vector`, `color`, `slider` or `reference`) selects a widget if the schema is correct for
 * it. Any other value keeps the form's own control. The `field` renderer has priority over all widgets.
 *
 * `layout="inline"` shows the fields as the compact rows of an inspector and not as the grid of a form.
 */
export function SchemaForm({
    form,
    marks = true,
    field,
    requiredMark = 'star',
    fallbacks = false,
    fold = false,
    layout = 'grid',
    references,
    loadReferences,
    renderReferenceIcon,
    className,
}: SchemaFormProps) {
    const root = fieldSchema(form.schema, form.schema)
    const whole = form.shown([])
    const look = useMemo(
        () => ({ requiredMark, fallbacks, required: form.words.required, layout }),
        [requiredMark, fallbacks, form.words.required, layout],
    )
    const known = useMemo(
        () => ({ options: references, load: loadReferences, renderIcon: renderReferenceIcon }),
        [references, loadReferences, renderReferenceIcon],
    )
    return (
        <div className={cn('flex min-w-0 flex-col', layout === 'inline' ? 'gap-2' : 'gap-4', className)}>
            {marks && <IssueMarks list={form.list} label={form.words.marks} />}
            {whole.length > 0 && (
                <Banner tone="critical">
                    {whole.map((issue) => (
                        <p key={issue.text}>
                            {issue.text}
                            {issue.detail !== undefined && <span className="block text-xs opacity-80">{issue.detail}</span>}
                        </p>
                    ))}
                </Banner>
            )}
            <FieldLookContext value={look}>
                <ReferencesContext value={known}>
                    <FieldRendererContext value={field}>
                        <Fields form={form} path={[]} schema={root} fold={fold} />
                    </FieldRendererContext>
                </ReferencesContext>
            </FieldLookContext>
        </div>
    )
}

export interface SchemaIssueCountProps {
    form: SchemaFormState
    /** The words of the count. They replace the form's own words (`words.count` in `useSchemaForm`). */
    words?: Partial<IssueCountWords>
}

/** The number of issues that stop the submit, for the footer beside the submit button. A press on it opens the first issue. */
export function SchemaIssueCount({ form, words }: SchemaIssueCountProps) {
    return (
        <IssueCount
            critical={form.count.critical}
            warning={form.count.warning}
            list={form.list}
            words={{ ...form.words.count, ...words }}
        />
    )
}
