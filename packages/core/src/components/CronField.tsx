'use client'

import { useId, useState, type HTMLAttributes } from 'react'

import { cn } from '../lib/cn'
import { CRON_PART, describeCron, knownZone, nextRuns, parseCron, zonedTime, zoneOffset } from '../lib/cron'
import { useWords } from '../lib/words'
import { type FieldWords, type RequiredMark } from './Field'
import { ISSUE_EDGE, IssueMark } from './IssueMark'
import { Input } from './ui/input'
import { CRON_FIELD_PART } from './CronField.shared'

export { CRON_FIELD_MESSAGES, CRON_FIELD_PART, CRON_FIELD_WORDS } from './CronField.shared'

export interface CronFieldWords extends FieldWords {
    label: string
    invalid: string
    invalidDetail: string
    next: (count: number) => string
    /** The name of the time zone for the expression and its runs. The default is the `timeZone` itself, and an empty text shows no name. */
    zone: string
    /** The text when the expression never makes a run. */
    never: string
    /** The text beside the runs while the app's server calculates them. */
    checking: string
    /** The text in place of the runs while the schedule is paused. An empty text shows nothing. */
    paused: string
    /** The text for a required field that is empty, after the user leaves it. */
    missing: string
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const pad = (number: number) => String(number).padStart(2, '0')

function offsetOf(date: Date, timeZone: string): string {
    const minutes = zoneOffset(date, timeZone) / 60_000
    const size = Math.abs(minutes)
    return `${minutes < 0 ? '-' : '+'}${pad(Math.floor(size / 60))}:${pad(size % 60)}`
}

/**
 * A run's time as `Fri 2026-11-06 02:00`, on the wall clock of `timeZone`. Outside UTC it ends in
 * the zone's offset at that time, `+02:00`, so a change of clocks shows. In a zone the runtime does
 * not know it is the instant in UTC, as `2026-11-06T01:00:00.000Z`.
 */
function formatRun(date: Date, timeZone: string): string {
    if (!knownZone(timeZone)) return date.toISOString()
    const at = zonedTime(date, timeZone)
    const time = `${DAYS[at.weekday]} ${String(at.year)}-${pad(at.month)}-${pad(at.day)} ${pad(at.hour)}:${pad(at.minute)}`
    return timeZone === 'UTC' ? time : `${time} ${offsetOf(date, timeZone)}`
}

export interface CronFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onChange' | 'className' | 'children'> {
    id?: string
    value: string
    onValueChange: (value: string) => void
    /** The start time for the next runs. In an app, this is the current time. */
    from: Date
    count?: number
    /**
     * The IANA zone of the expression, such as Europe/Oslo. The default is UTC. The field calculates and
     * shows the runs on the wall clock of the zone, with its changes of clocks.
     */
    timeZone?: string
    /**
     * The next runs from the app's server. They replace those of the field. With null or without it, the
     * field calculates the runs itself.
     */
    runs?: readonly Date[] | null
    /**
     * The app waits for the runs from its server. The field shows its own runs muted, and the words say that
     * it checks. During this time, the field shows no issue of its own.
     */
    runsPending?: boolean
    /**
     * The message of the app's server when it refuses the expression. It shows as the issue of the field, and
     * the field then does not describe the expression in words.
     *
     * When the app gives `runs` or `invalid`, the result of the server replaces that of the field. Thus an
     * expression that the server accepts is valid, also when the field does not know its syntax (an offset
     * from the end of the month, `L-3`).
     */
    invalid?: string
    /**
     * Marks the field with a star after the label, as in a required `Field`. The input has `aria-required`.
     * When the user leaves it empty, it shows `words.missing` with its issue mark.
     */
    required?: boolean
    /** How the field shows `required`: a star in the label, or the word after the label and outside it. */
    requiredMark?: RequiredMark
    /** An example expression in the empty input, such as `0 2 * * *`. */
    placeholder?: string
    /** Shows the expression, its description and its next runs, with no input and no presets. */
    readOnly?: boolean
    /** The schedule is paused. The field still describes the expression in words, and shows `words.paused` in place of the runs. */
    paused?: boolean
    presets?: readonly { label: string; value: string }[]
    /**
     * Describes an expression in words, with its hours on the wall clock of the zone. The default is
     * `describeCron` in English, which accepts words for another language. Null leaves the line empty. For an
     * expression that `describeCron` cannot read (`L-3`), return the description from the server:
     * `(expression) => describeCron(expression) ?? serverReading`.
     */
    describe?: (expression: string, timeZone: string) => string | null
    /** Writes the time of a run, from the time and its zone. */
    format?: (date: Date, timeZone: string) => string
    /** Whether the message of the issue mark is open. The issue count of a form can open it. */
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    className?: string
    words?: Partial<CronFieldWords>
}

/**
 * A field for a cron expression. Below the input, it describes the expression in words and lists the next
 * runs after a given time, in a time zone. Presets fill in an expression with one press. An expression that
 * is not valid, or that the app's server refuses, gets the issue mark. The list keeps its rows, so the height
 * of the field never changes. An empty field shows no issue yet.
 *
 * An app whose server calculates the runs passes them in, and says when it waits for them. After that, the
 * result of the server is the one that counts, and the field itself only describes the expression in words.
 *
 * `readOnly` shows a saved schedule with no input, `paused` shows one that will not run, and `count={0}`
 * lists no runs. `required` marks the label as in a required `Field`, and a required field shows an issue
 * when the user leaves it empty. Other attributes go to the root.
 */
export function CronField({
    id: given,
    value,
    onValueChange,
    from,
    count = 5,
    timeZone = 'UTC',
    runs: told,
    runsPending = false,
    invalid,
    required = false,
    requiredMark = 'star',
    placeholder,
    readOnly = false,
    paused = false,
    presets,
    describe: givenDescribe,
    format = formatRun,
    issueOpen,
    onIssueOpenChange,
    className,
    words: said,
    ...rest
}: CronFieldProps) {
    const words = { ...useWords(CRON_FIELD_PART), zone: timeZone, ...said }
    const cronWords = useWords(CRON_PART)
    const describe = givenDescribe ?? ((expression: string) => describeCron(expression, cronWords))
    const own = useId()
    const id = given ?? own
    const empty = value.trim() === ''
    // Whether the input has been left once, so an empty required field is said only after it.
    const [left, setLeft] = useState(false)
    const missing = required && empty && left && !readOnly
    const reading = empty ? null : describe(value, timeZone)
    // Runs, a refusal or a pending answer from the app: the app decides, and the field's own parse only reads the expression in words.
    const appVerdict = told != null || invalid !== undefined || runsPending
    const refused = !empty && invalid !== undefined && !runsPending
    const unread = !empty && !appVerdict && parseCron(value) === null
    const bad = refused || unread || missing
    const runs = empty || refused || unread ? [] : told != null && !runsPending ? told : nextRuns(value, from, count, timeZone)
    const issues = unread
        ? [{ tone: 'critical' as const, text: words.invalid, detail: words.invalidDetail }]
        : refused
          ? [{ tone: 'critical' as const, text: invalid }]
          : missing
            ? [{ tone: 'critical' as const, text: words.missing }]
            : []
    const line = empty || refused ? '' : !paused && !bad && !runsPending && runs.length === 0 ? words.never : (reading ?? '')
    const star = required && requiredMark === 'star' && (
        <>
            <span className="ml-1 text-critical-ink" aria-hidden>
                *
            </span>
            <span className="sr-only">{words.required}</span>
        </>
    )
    return (
        <div {...rest} className={cn('flex flex-col gap-3', className)}>
            <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline gap-2">
                    {readOnly ? (
                        <span id={`${id}-label`} className="text-sm leading-5 font-medium">
                            {words.label}
                            {star}
                        </span>
                    ) : (
                        <label htmlFor={id} className="text-sm leading-5 font-medium">
                            {words.label}
                            {star}
                        </label>
                    )}
                    {required && requiredMark === 'word' && <span className="text-xs text-muted-foreground">{words.required}</span>}
                    {words.zone !== '' && <span className="font-mono text-xs text-muted-foreground">{words.zone}</span>}
                </div>
                {readOnly ? (
                    <p id={id} aria-labelledby={`${id}-label`} className="min-h-5 font-mono text-sm leading-5 break-all">
                        {empty ? <span className="text-faint">—</span> : value}
                    </p>
                ) : (
                    <div className="relative">
                        <Input
                            id={id}
                            value={value}
                            onChange={(event) => onValueChange(event.target.value)}
                            onBlur={() => setLeft(true)}
                            placeholder={placeholder}
                            spellCheck={false}
                            autoCapitalize="off"
                            autoComplete="off"
                            aria-invalid={bad || undefined}
                            aria-required={required || undefined}
                            className={cn('font-mono', bad && cn('pr-9', ISSUE_EDGE.critical))}
                        />
                        <IssueMark issues={issues} open={issueOpen} onOpenChange={onIssueOpenChange} words={words} />
                    </div>
                )}
                {!readOnly && presets !== undefined && presets.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {presets.map((preset) => (
                            <button
                                key={preset.value}
                                type="button"
                                onClick={() => onValueChange(preset.value)}
                                aria-pressed={preset.value === value}
                                className="rounded-chip border border-border px-2 py-0.5 text-xs text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-focus focus-visible:ring-ring/50 aria-pressed:border-primary/50 aria-pressed:bg-primary/10 aria-pressed:text-foreground"
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <p className="min-h-5 text-sm leading-5 text-foreground" aria-live="polite">
                {line}
            </p>
            {paused
                ? words.paused !== '' && <p className="text-xs leading-5 text-muted-foreground">{words.paused}</p>
                : count > 0 && (
                      <div className="flex flex-col gap-1.5">
                          <div className="flex items-baseline gap-2 text-xs">
                              <span className="font-medium text-muted-foreground">{words.next(count)}</span>
                              {runsPending && <span className="animate-pulse text-faint">{words.checking}</span>}
                          </div>
                          <ol
                              aria-busy={runsPending || undefined}
                              className={cn(
                                  'flex flex-col divide-y divide-border rounded-control border border-border',
                                  runsPending && 'text-muted-foreground',
                              )}
                          >
                              {Array.from({ length: count }, (_, index) => (
                                  <li key={index} className="flex h-8 items-center gap-3 px-3 font-mono text-xs tabular-nums">
                                      <span className="w-4 text-right text-faint">{index + 1}</span>
                                      <span className={runs[index] === undefined ? 'text-faint' : undefined}>
                                          {runs[index] === undefined ? '—' : format(runs[index], timeZone)}
                                      </span>
                                  </li>
                              ))}
                          </ol>
                      </div>
                  )}
        </div>
    )
}
