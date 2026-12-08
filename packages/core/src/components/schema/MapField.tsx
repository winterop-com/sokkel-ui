'use client'

/**
 * `SchemaForm`'s key/value table for an object of any keys whose values are each one scalar, such
 * as headers, query parameters or environment variables.
 */
import { X } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { IconButton } from '../IconButton'
import { ISSUE_EDGE } from '../IssueMark'
import { Input } from '../ui/input'
import { fieldSchema, types, valueAt, type Path } from './issues'
import type { JsonSchema } from './read'
import type { SchemaFormState } from './SchemaForm'
import { nextRowId, objectOf, repeatedKeys, rowsOf } from './MapField.shared'

export { objectOf, repeatedKeys, rowsOf } from './MapField.shared'

/** One row of a map: its key as typed and its value. */
export interface MapRow {
    id: number
    key: string
    value: unknown
}

/** What a row holds before it is given a value: '' for text, its default or false for a switch, else nothing. */
function blankOf(item: JsonSchema): unknown {
    if (item.anyOf !== undefined || item.oneOf !== undefined) return undefined
    const main = types(item).main[0]
    if (main === 'string') return ''
    if (main === 'boolean' && item.enum === undefined) return item.default === true
    return undefined
}

export interface MapFieldProps {
    form: SchemaFormState
    path: Path
    at: JsonSchema
    /** The map's label, which names each row's boxes and its Remove. */
    label: string
    readOnly: boolean
    /** The map's head, with Add when rows can be added. */
    head: (onAdd?: () => void) => ReactNode
    /** A row's value control, at the value's path while its key is settled. */
    control: (path: Path, held: { value: unknown; set: (value: unknown) => void }, name: string) => ReactNode
}

/** A map's rows, each a key and a value, with Add in its head and Remove on each row. */
export function MapField({ form, path, at, label, readOnly, head, control }: MapFieldProps) {
    const item = typeof at.additionalProperties === 'object' ? fieldSchema(at.additionalProperties, form.schema) : {}
    const blank = blankOf(item)
    const current = valueAt(form.value, path)
    const [rows, setRows] = useState(() => rowsOf(current))
    const [seen, setSeen] = useState(current)
    // A value changed from outside the table, not by its own rows, draws its rows again.
    if (seen !== current) {
        setSeen(current)
        if (JSON.stringify(objectOf(rows, blank)) !== JSON.stringify(current ?? {})) setRows(rowsOf(current))
    }
    const repeated = repeatedKeys(rows)
    const message = repeated.size > 0 ? form.words.repeatedKey : undefined
    const hold = useRef(form.hold)
    hold.current = form.hold
    useEffect(() => {
        hold.current(path, message)
        return () => hold.current(path, undefined)
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- the path is the same for the field's life
    }, [message])
    const update = (next: MapRow[]) => {
        setRows(next)
        form.set(path, objectOf(next, blank))
    }
    const change = (id: number, part: Partial<MapRow>) => update(rows.map((row) => (row.id === id ? { ...row, ...part } : row)))
    const flagged = form.shown(path).length > 0
    const base = form.id(path)
    return (
        <>
            {head(readOnly ? undefined : () => update([...rows, { id: nextRowId(), key: '', value: undefined }]))}
            {rows.length > 0 && (
                <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-x-1.5 gap-y-2">
                    <span className="text-help text-muted-foreground">{form.words.key}</span>
                    <span className="text-help text-muted-foreground">{form.words.value}</span>
                    <span />
                    {rows.map((row, index) => {
                        const twice = repeated.has(row.id)
                        const settled = row.key !== '' && !twice
                        const place = index + 1
                        return (
                            <Fragment key={row.id}>
                                <Input
                                    id={`${base}-key${String(row.id)}`}
                                    aria-label={form.words.mapKey(label, place)}
                                    aria-invalid={(twice && flagged) || undefined}
                                    value={row.key}
                                    readOnly={readOnly}
                                    spellCheck={false}
                                    onChange={(event) => change(row.id, { key: event.target.value })}
                                    onBlur={() => form.touch(path)}
                                    className={cn('font-mono', twice && flagged && ISSUE_EDGE.critical)}
                                />
                                {control(
                                    // A row whose key is not settled holds its value apart, at a place no issue reaches.
                                    settled ? [...path, row.key] : [...path, `#${String(row.id)}`],
                                    { value: row.value, set: (value) => change(row.id, { value }) },
                                    form.words.mapValue(label, place),
                                )}
                                {readOnly ? (
                                    <span />
                                ) : (
                                    <IconButton
                                        label={settled ? form.words.removeEntry(label, row.key) : form.words.removeRow(label, place)}
                                        type="button"
                                        size="md"
                                        onClick={() => update(rows.filter((one) => one.id !== row.id))}
                                    >
                                        <X aria-hidden />
                                    </IconButton>
                                )}
                            </Fragment>
                        )
                    })}
                </div>
            )}
        </>
    )
}
