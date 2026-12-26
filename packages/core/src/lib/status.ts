/** The states of a run. Every part knows them without a map, and each has its own status color. */
export type RunStatus =
    | 'succeeded'
    | 'failed'
    | 'running'
    | 'queued'
    | 'pending'
    | 'waiting'
    | 'cancelled'
    | 'skipped'
    | 'completed_with_errors'

/** The states of a health check: it passed, it found something to watch, it failed, or it could not run. */
export type HealthStatus = 'ok' | 'warn' | 'fail' | 'error'

/**
 * The color for a state. It is one of the kind colors (good, critical, warning, info, neutral), or the status color of
 * a run state. An example is `cancelled` for something that is set aside.
 */
export type StatusColor = 'good' | 'critical' | 'warning' | 'info' | 'neutral' | RunStatus

/** One state of an app: its words and its color. */
export interface StatusDefinition {
    /** The words, in lower case as in a chip. The default is the name of the state, with spaces for the underscores. */
    label?: string
    color: StatusColor
    /** Whether the state happens now, so that its dot pulses. By default, only a state in the running color does. */
    live?: boolean
}

/** The states of an app, by their values in its data. */
export type StatusMap = Readonly<Record<string, StatusDefinition>>

/** The words and the color of a state after a lookup. */
export interface ResolvedStatus {
    label: string
    color: StatusColor
    live: boolean
}

export const RUN_STATUSES: readonly RunStatus[] = [
    'succeeded',
    'failed',
    'running',
    'queued',
    'pending',
    'waiting',
    'cancelled',
    'skipped',
    'completed_with_errors',
]

/** The run states, each with its own color and its name as its words. */
export const RUN_STATUS_MAP: StatusMap = Object.fromEntries(RUN_STATUSES.map((status) => [status, { color: status }]))

export const HEALTH_STATUSES: readonly HealthStatus[] = ['ok', 'warn', 'fail', 'error']

/** The health states, each with its name as its words. The colors are good for ok, warning for warn, and critical for fail and error. */
export const HEALTH_STATUS_MAP: StatusMap = {
    ok: { color: 'good' },
    warn: { color: 'warning' },
    fail: { color: 'critical' },
    error: { color: 'critical' },
}

/**
 * Each color as a CSS color. It is for a part that draws the color (`Dot`, `Timeline`) or takes one (the `dot` of
 * `Stat` and `Segmented`, a chart series). It is the raw token, and not the `--color-*` name of Tailwind, which exists
 * only when a class uses it.
 */
export const STATUS_CSS: Readonly<Record<StatusColor, string>> = {
    good: 'var(--good)',
    critical: 'var(--critical)',
    warning: 'var(--warning)',
    info: 'var(--info)',
    neutral: 'var(--faint)',
    ...runTokens(''),
}

/** The ink of each color as a CSS color. It is the darker shade, for words and for an outline. */
export const STATUS_INK_CSS: Readonly<Record<StatusColor, string>> = {
    good: 'var(--status-succeeded-ink)',
    critical: 'var(--status-failed-ink)',
    warning: 'var(--status-completed-with-errors-ink)',
    info: 'var(--status-running-ink)',
    neutral: 'var(--muted-foreground)',
    ...runTokens('-ink'),
}

/** Each run state's own token, `--status-<state>` with the suffix, as a CSS color. */
function runTokens(suffix: string): Record<RunStatus, string> {
    return Object.fromEntries(RUN_STATUSES.map((status) => [status, `var(--status-${status.replaceAll('_', '-')}${suffix})`])) as Record<
        RunStatus,
        string
    >
}

/** Whether a value is the name of a color for a state. */
export function isStatusColor(value: string): value is StatusColor {
    return Object.hasOwn(STATUS_CSS, value)
}

/**
 * Looks up a state in the map of the app, then in the run states, then in the health states. An unknown state shows its
 * own name, with spaces for the underscores, in the color `fallback` (neutral by default). Thus a value that the app
 * has not mapped yet is still legible.
 */
export function resolveStatus(status: string, map: StatusMap = RUN_STATUS_MAP, fallback: StatusColor = 'neutral'): ResolvedStatus {
    const found = entry(map, status) ?? entry(RUN_STATUS_MAP, status) ?? entry(HEALTH_STATUS_MAP, status)
    const color = found?.color ?? fallback
    return { label: found?.label ?? status.replaceAll('_', ' '), color, live: found?.live ?? color === 'running' }
}

/** A map's own entry for a state, never one its prototype lends, such as `constructor`. */
function entry(map: StatusMap, status: string): StatusDefinition | undefined {
    return Object.hasOwn(map, status) ? map[status] : undefined
}
