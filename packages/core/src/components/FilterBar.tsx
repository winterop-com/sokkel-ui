'use client'

import { ListFilter, Plus } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import {
    FILTER_OPERATORS,
    filterComplete,
    newFilter,
    withOperator,
    type Filter,
    type FilterOperator,
    type FilterRule,
    type FilterType,
} from '../lib/filters'
import { returnFocusOnKeyboard } from '../lib/focus'
import { composing, type ComposingPress } from '../lib/keys'
import { FilterChip, type FilterOption } from './FilterChip'
import { OptionList } from './option-list'
import { Segmented } from './Segmented'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { useLocale, useWords } from '../lib/words'
import { FILTER_BAR_PART, saidFilter, sayDate, sayNumber } from './FilterBar.shared'

export { FILTER_BAR_MESSAGES, FILTER_BAR_PART, FILTER_BAR_WORDS, saidFilter } from './FilterBar.shared'

export type { Filter, FilterOperator, FilterOption, FilterType }

/** One field that a listing filters on: its name, the type of its values, and how to read it from a row. */
export interface FilterField<T = unknown> extends FilterRule<T> {
    id: string
    label: string
    type: FilterType
    /** The values of a set. The editor lists them with checkboxes, and adds a search field over a long list. */
    options?: readonly FilterOption[]
    /** The operators to offer, in order. A new filter starts with the first one. The default is the operators of the type. */
    operators?: readonly FilterOperator[]
    /** The icon before the label in the menu of fields and on the chip. */
    icon?: ReactNode
    /** A number's unit, shown after the number on the chip and in its field: `s`, `rows`. */
    unit?: string
    /**
     * Writes one of the field's values for the chip, such as a number in its own format. A date and
     * a number have defaults in the words.
     */
    format?: (value: string) => string
}

export interface FilterBarWords {
    /** The button that adds the first filter. */
    add: string
    /** The same button after filters are set, drawn as an icon. */
    addMore: string
    /** The search field over the menu of fields. */
    fields: string
    /** The text when the search matches no field. */
    noField: string
    /** Removes all filters. */
    clear: string
    /** A chip's remove button. */
    remove: (field: string) => string
    /** The bar's accessible name. */
    label: string
    /** The text of each operator, in the editor and on the chip. */
    operators: Readonly<Record<FilterOperator, string>>
    /** The editor's operator choice, for a screen reader. */
    operator: string
    /** The value's field, for a screen reader. */
    value: string
    /** The two fields of a range. */
    from: string
    to: string
    /** A date range with no end or no start, as the chip shows it: `from Nov 2`, `until Nov 8`. */
    since: string
    until: string
    /** The search field over the values of a set. */
    search: string
    /** The text when the search matches no value. */
    empty: string
    /** The text after the first value when more than two are chosen: `failed +2`. */
    more: (count: number) => string
    /** A number as the chip shows it, with the field's unit. */
    number: (value: string, unit?: string) => string
    /** A day (`YYYY-MM-DD`) as the chip shows it. */
    date: (value: string) => string
    /** The two ends of a range as the chip shows them. */
    range: (from: string, to: string) => string
}

export interface FilterBarProps<T = unknown> {
    fields: readonly FilterField<T>[]
    /**
     * The filters that the app controls, one for each field. While the editor of a filter without a
     * value is open, that filter is also in the list.
     */
    filters?: readonly Filter[]
    defaultFilters?: readonly Filter[]
    onFiltersChange?: (filters: Filter[]) => void
    /** Opens the menu of fields at the start. */
    defaultMenuOpen?: boolean
    /** The field whose filter editor is open at the start. */
    defaultEditing?: string
    /** The bar's words. Give only those that you want to change, and the operators one by one. */
    words?: Partial<Omit<FilterBarWords, 'operators'> & { operators: Partial<FilterBarWords['operators']> }>
    className?: string
}

/**
 * Filters on a listing, each a chip that shows the field, the operator and the value. The Filter
 * button adds one from a menu of the fields, which has a search field. The choice of a field adds
 * its filter and immediately opens its editor. If the field already has a filter, the choice opens
 * its chip.
 *
 * The editor offers the field's operators above its value:
 * - Text: is, is not and contains.
 * - A set: any of and none of, with a search field and a checkbox for each value.
 * - A number: between, at least and at most.
 * - A date: between, after and before.
 *
 * Each change applies immediately. If a person closes an editor without a value, the bar removes
 * that filter. Clear all removes all filters.
 *
 * The bar does not contain the rows. Use it in the `toolbar` of a `DataTable`. If the browser
 * filters the listing, pass the rows through `filterRows` from `lib/filters` with the same fields.
 * If a server filters it, send the filters to the server. `activeFilters` omits a filter that has
 * no value yet.
 *
 * The app controls the filters through `filters`, or the bar keeps them itself from
 * `defaultFilters`. The chips wrap onto more lines when the bar has no more room.
 */
export function FilterBar<T = unknown>({
    fields,
    filters,
    defaultFilters,
    onFiltersChange,
    defaultMenuOpen = false,
    defaultEditing,
    words: given,
    className,
}: FilterBarProps<T>) {
    const ownWords = useWords(FILTER_BAR_PART)
    const locale = useLocale()
    const words: FilterBarWords = {
        ...ownWords,
        number: (value, unit) => sayNumber(value, unit, locale),
        date: (value) => sayDate(value, locale),
        ...given,
        operators: { ...ownWords.operators, ...given?.operators },
    }
    const [own, setOwn] = useState<readonly Filter[]>(defaultFilters ?? [])
    const held = filters ?? own
    const change = (next: Filter[]) => {
        if (filters === undefined) setOwn(next)
        onFiltersChange?.(next)
    }
    const [menuOpen, setMenuOpen] = useState(defaultMenuOpen)
    const [editing, setEditing] = useState<string | null>(defaultEditing ?? null)
    const picked = useRef(false)
    const fieldOf = (id: string) => fields.find((field) => field.id === id)

    const pick = (id: string) => {
        const field = fieldOf(id)
        if (field === undefined) return
        picked.current = true
        setMenuOpen(false)
        if (!held.some((filter) => filter.field === id)) change([...held, newFilter(field.id, field.type, field.operators)])
        setEditing(id)
    }
    const update = (next: Filter) => change(held.map((filter) => (filter.field === next.field ? next : filter)))
    const remove = (id: string) => change(held.filter((filter) => filter.field !== id))
    const close = (id: string) => {
        setEditing((now) => (now === id ? null : now))
        const filter = held.find((one) => one.field === id)
        if (filter !== undefined && !filterComplete(filter)) remove(id)
    }

    return (
        <div
            role="group"
            aria-label={words.label}
            data-slot="filter-bar"
            className={cn('flex min-w-0 flex-wrap items-center gap-2', className)}
        >
            {held.map((filter) => {
                const field = fieldOf(filter.field)
                if (field === undefined) return null
                const said = filterComplete(filter) ? saidFilter(filter, field, words) : undefined
                return (
                    <FilterChip
                        key={field.id}
                        facet={field.label}
                        icon={field.icon}
                        operator={said?.operator === '' ? undefined : said?.operator}
                        value={said?.value}
                        editor={
                            <FilterEditor field={field} filter={filter} onChange={update} onDone={() => close(field.id)} words={words} />
                        }
                        open={editing === field.id}
                        onOpenChange={(open) => (open ? setEditing(field.id) : close(field.id))}
                        onClear={() => remove(field.id)}
                        words={{ clear: words.remove }}
                    />
                )
            })}
            {/* Add and Clear all wrap onto a line together, after the last chip. */}
            <span className="flex items-center gap-2">
                <Popover
                    open={menuOpen}
                    onOpenChange={(open) => {
                        if (open) picked.current = false
                        setMenuOpen(open)
                    }}
                >
                    <PopoverTrigger
                        render={
                            <Button
                                variant="ghost"
                                size="md"
                                square={held.length > 0}
                                aria-label={held.length === 0 ? undefined : words.addMore}
                                title={held.length === 0 ? undefined : words.addMore}
                                className="size-auto h-(--density-control) min-w-(--density-control) text-muted-foreground"
                            />
                        }
                    >
                        {held.length === 0 ? <ListFilter aria-hidden /> : <Plus aria-hidden />}
                        {held.length === 0 && words.add}
                    </PopoverTrigger>
                    <PopoverContent
                        align="start"
                        aria-label={words.addMore}
                        finalFocus={(type) => !picked.current && returnFocusOnKeyboard(type)}
                        className="w-64 max-w-(--available-width) gap-0 overflow-hidden p-0"
                    >
                        <OptionList
                            options={fields.map((field) => ({ value: field.id, label: field.label, icon: field.icon }))}
                            value={[]}
                            marks="none"
                            onValueChange={([id]) => {
                                if (id !== undefined) pick(id)
                            }}
                            words={{ search: words.fields, empty: words.noField }}
                            className="max-h-[min(24rem,var(--available-height))]"
                        />
                    </PopoverContent>
                </Popover>
                {held.length > 0 && (
                    <Button variant="ghost" className="text-muted-foreground" onClick={() => change([])}>
                        {words.clear}
                    </Button>
                )}
            </span>
        </div>
    )
}

interface FilterEditorProps<T> {
    field: FilterField<T>
    filter: Filter
    onChange: (filter: Filter) => void
    onDone: () => void
    words: FilterBarWords
}

/** A filter's editor: its operators over its value, which applies as it is changed. */
function FilterEditor<T>({ field, filter, onChange, onDone, words }: FilterEditorProps<T>) {
    const operators = field.operators ?? FILTER_OPERATORS[field.type]
    const setValues = (values: readonly string[]) => onChange({ ...filter, values })
    const done = (event: ComposingPress & { key: string; preventDefault: () => void }) => {
        if (event.key !== 'Enter' || composing(event)) return
        event.preventDefault()
        onDone()
    }
    const input = (at: number, label: string, first: boolean) => {
        const value = filter.values[at] ?? ''
        const number = field.type === 'number'
        const invalid = number && value.trim() !== '' && !Number.isFinite(Number(value))
        const control = (
            <Input
                data-autofocus={first ? '' : undefined}
                type={field.type === 'date' ? 'date' : 'text'}
                inputMode={number ? 'decimal' : undefined}
                aria-label={label}
                aria-invalid={invalid || undefined}
                placeholder={operators.includes('between') && filter.operator === 'between' ? label : undefined}
                value={value}
                onChange={(event) => {
                    const next = [...filter.values]
                    while (next.length <= at) next.push('')
                    next[at] = event.target.value
                    setValues(next)
                }}
                onKeyDown={done}
                className={cn('min-w-0 flex-1', number && field.unit !== undefined && 'pr-8')}
            />
        )
        if (!number || field.unit === undefined) return control
        return (
            <span className="relative flex min-w-0 flex-1 items-center">
                {control}
                <span aria-hidden className="pointer-events-none absolute right-2.5 text-sm text-muted-foreground">
                    {field.unit}
                </span>
            </span>
        )
    }
    let body: ReactNode
    if (field.type === 'set') {
        body = (
            <OptionList
                options={field.options ?? []}
                multiple
                value={filter.values}
                onValueChange={setValues}
                words={{ search: words.search, empty: words.empty }}
                className="max-h-[min(20rem,calc(var(--available-height)-3rem))]"
            />
        )
    } else if (filter.operator === 'between') {
        body = (
            <div className="flex items-center gap-2 p-2">
                {input(0, words.from, true)}
                <span aria-hidden className="text-muted-foreground">
                    –
                </span>
                {input(1, words.to, false)}
            </div>
        )
    } else {
        body = <div className="p-2">{input(0, words.value, true)}</div>
    }
    return (
        <div className="flex min-h-0 flex-col">
            {operators.length > 1 && (
                <div className="border-b border-border p-2">
                    <Segmented
                        label={words.operator}
                        value={filter.operator}
                        options={operators.map((operator) => ({ value: operator, label: words.operators[operator] }))}
                        onValueChange={(operator) => onChange(withOperator(filter, operator))}
                        fill
                    />
                </div>
            )}
            {body}
        </div>
    )
}
