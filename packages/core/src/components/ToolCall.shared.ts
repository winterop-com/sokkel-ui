import type { WordsPart } from '../lib/words'
import type { ToolCallsWords } from './ToolCall'

function clip(text: string, max: number): string {
    return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/** One value inside a digest: a string clipped, a list counted, an object elided. */
function brief(value: unknown): string {
    if (Array.isArray(value)) return `[${value.length}]`
    if (value !== null && typeof value === 'object') return '{…}'
    if (typeof value === 'string') return JSON.stringify(clip(value, 32))
    return String(value)
}

/**
 * A payload said in one line: the first three `key: value` pairs of an object, the length of a
 * list, a scalar as itself. `{ code: 'import-orders', limit: 20, since: '…' }` reads
 * `code: "import-orders", limit: 20, since: "…"`.
 */
export function digest(payload: unknown, pairs = 3): string {
    if (payload === undefined) return ''
    if (Array.isArray(payload)) return `[${payload.length} items]`
    if (payload === null || typeof payload !== 'object') return brief(payload)
    const entries = Object.entries(payload as Record<string, unknown>)
    const shown = entries.slice(0, pairs).map(([key, value]) => `${key}: ${brief(value)}`)
    return entries.length > pairs ? `${shown.join(', ')}, …` : shown.join(', ')
}

export const TOOL_CALLS_WORDS: ToolCallsWords = {
    args: 'Arguments',
    result: 'Result',
}

/** Where a catalog holds a list of tool calls' words. */
export const TOOL_CALLS_PART: WordsPart<ToolCallsWords> = { id: 'toolCalls', words: TOOL_CALLS_WORDS }
