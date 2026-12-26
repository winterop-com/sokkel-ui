'use client'

import { useContext, useEffect, useMemo, useState } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import {
    PERIOD_TYPES,
    parsePeriod,
    periodIssue,
    recentPeriods,
    type PeriodIssueWords,
    type PeriodLabelWords,
    type PeriodType,
} from '../lib/periods'
import { ISSUE_EDGE, IssueMark, type IssueWords } from './IssueMark'
import { FieldTone } from './field-rows'
import { Input } from './ui/input'
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from './ui/select'
import { PERIOD_PICKER_PART } from './PeriodPicker.shared'

export { PERIOD_PICKER_PART, PERIOD_PICKER_WORDS } from './PeriodPicker.shared'

export type { Period, PeriodType } from '../lib/periods'

/** The words of a period picker. */
export interface PeriodPickerWords extends PeriodIssueWords, PeriodLabelWords, IssueWords {
    /** The last row of the list. It opens the field in which a person types an id. */
    other: string
    /** The typed field's name. */
    typed: string
    /** The text of the trigger before a person chooses a period. */
    placeholder: string
}

/** The list's value for its last row, which no period id can be. */
const OTHER = '\u0000other'

export interface PeriodPickerProps {
    /** The type of period of the report. The list shows the recent periods of that type. */
    type: PeriodType
    /** The chosen period's id, or null for none. */
    value: string | null
    onValueChange: (id: string | null) => void
    /** The day from which the recent periods count back, as `YYYY-MM-DD`. The default is today. */
    today?: string
    /** The number of recent periods in the list. The default is the type's own number (`PERIOD_TYPES`). */
    count?: number
    /** The trigger's id, for a `Field`'s label. */
    id?: string
    /** Called with the issue of a typed id, or with null when the id is correct, so that a form can count the issue. */
    onIssueChange?: (issue: string | null) => void
    disabled?: boolean
    className?: string
    words?: Partial<PeriodPickerWords>
}

const pad = (value: number) => String(value).padStart(2, '0')

/** Today as `YYYY-MM-DD` in the page's own zone. */
function localToday(): string {
    const now = new Date()
    return `${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/**
 * The period of a report, which a person picks from a list or types as an id. The list has the
 * recent periods of its type, newest first, each with its id in the code face. The last row, Other
 * period, opens a field in which a person can type any id. The field reads a typed id by its shape
 * (`parsePeriod`). Until it is a period of the type, the issue mark refuses it and shows what the
 * type looks like. The value changes only when the id is correct.
 *
 * A value that is not in the list, such as an older period, opens with the field for a typed id.
 * Ids have the format of `lib/periods`: `20261108`, `2026W45`, `202611`, `202611B`, `2026Q4`,
 * `2026S2`, `2026`.
 */
export function PeriodPicker({
    type,
    value,
    onValueChange,
    today,
    count,
    id,
    onIssueChange,
    disabled,
    className,
    words: given,
}: PeriodPickerProps) {
    const own = useWords(PERIOD_PICKER_PART)
    const words = { ...own, ...given }
    const day = today ?? localToday()
    // Labeled again when the app passes new words; the ids alone decide what the list holds.
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `words` is made from `own` and `given` each render
    const periods = useMemo(() => recentPeriods(type, day, count, words), [type, day, count, own, given])
    const ids = periods.map((period) => period.id).join(' ')
    const listed = value !== null && periods.some((period) => period.id === value)
    const [typing, setTyping] = useState(value !== null && !listed)
    const [text, setText] = useState(value !== null && !listed ? value : '')
    const issue = typing ? periodIssue(text, type, words) : null
    const shown = typing && text.trim() !== '' ? issue : null

    // A value set from outside that the list does not hold opens the typed field on it.
    useEffect(() => {
        if (value !== null && !periods.some((period) => period.id === value) && value !== text.trim()) {
            setTyping(true)
            setText(value)
        }
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- only a new value from outside is followed; the text follows typing
    }, [value, ids])

    useEffect(() => onIssueChange?.(shown), [shown, onIssueChange])

    const items = [...periods.map((period) => ({ value: period.id, label: period.label })), { value: OTHER, label: words.other }]
    const selected = typing ? OTHER : listed ? value : null
    const typedId = id === undefined ? undefined : `${id}-typed`

    // In a Field, the trigger wears the field's issue edge and keeps the mark's room, not the whole picker.
    const tone = useContext(FieldTone)
    return (
        <div data-field-edge="own" className={cn('flex min-w-0 flex-col gap-1.5', className)}>
            <Select
                items={items}
                value={selected}
                disabled={disabled}
                onValueChange={(next) => {
                    if (next === null) return
                    if (next === OTHER) {
                        setTyping(true)
                        const read = parsePeriod(text, type, words)
                        if (read !== null) onValueChange(read.id)
                        return
                    }
                    setTyping(false)
                    onValueChange(next)
                }}
            >
                <SelectTrigger id={id} className={cn('w-full', tone !== null && ['pr-9', ISSUE_EDGE[tone]])}>
                    <SelectValue placeholder={words.placeholder}>
                        {(chosen: string | null) => {
                            if (chosen === OTHER) return words.other
                            const period = periods.find((one) => one.id === chosen)
                            return period === undefined ? words.placeholder : <PeriodRow label={period.label} id={period.id} />
                        }}
                    </SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} className="max-h-80">
                    {periods.map((period) => (
                        <SelectItem key={period.id} value={period.id}>
                            <PeriodRow label={period.label} id={period.id} />
                        </SelectItem>
                    ))}
                    <SelectSeparator />
                    <SelectItem value={OTHER}>{words.other}</SelectItem>
                </SelectContent>
            </Select>
            {typing && (
                <div className="relative min-w-0">
                    <Input
                        id={typedId}
                        aria-label={words.typed}
                        aria-invalid={shown !== null || undefined}
                        placeholder={PERIOD_TYPES[type].example}
                        value={text}
                        disabled={disabled}
                        autoComplete="off"
                        spellCheck={false}
                        className={cn('font-mono', shown !== null && cn('pr-9', ISSUE_EDGE.critical))}
                        onChange={(event) => {
                            const next = event.target.value
                            setText(next)
                            const read = parsePeriod(next, type, words)
                            onValueChange(read === null ? null : read.id)
                        }}
                    />
                    {shown !== null && <IssueMark issues={[{ tone: 'critical', text: shown }]} words={words} />}
                </div>
            )}
        </div>
    )
}

function PeriodRow({ label, id }: { label: string; id: string }) {
    return (
        <span className="flex min-w-0 items-baseline gap-2">
            <span className="truncate">{label}</span>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">{id}</span>
        </span>
    )
}
