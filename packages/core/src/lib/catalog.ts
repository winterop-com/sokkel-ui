/**
 * The words of a part and a catalog: the message id of each word, and the translation of the words
 * from a catalog of ICU messages in a locale. `LocaleProvider` translates with it, and
 * `bun run messages` lists the ids with it.
 */
import { createElement, Fragment, isValidElement, type ReactNode } from 'react'

import { compileMessage, type CompiledMessage, type MessageValues } from './message-format'
import type { WordsPart } from './words'

/** The part a word of `part` is held under in a catalog: the part it was taken from, unchanged, or `part` itself. */
function owner(part: WordsPart<object>, key: string): WordsPart<object> {
    const value = (part.words as Record<string, unknown>)[key]
    for (const from of part.from ?? []) {
        if (key in from.words && (from.words as Record<string, unknown>)[key] === value) return owner(from, key)
    }
    return part
}

function compiled(id: string, message: string): CompiledMessage | null {
    try {
        return compileMessage(message)
    } catch (error) {
        console.error(`The message ${id} cannot be read: ${(error as Error).message}`)
        return null
    }
}

/** Marks a node's place in a formatted message: private-use characters no catalog writes. */
const NODE_MARK = /\uE000(\d+)\uE001/

/**
 * A message formatted with its values, where a value may be a node (a live time, a code in its face):
 * each node is formatted as a mark and put back in its place, so the result is the nodes in the
 * message's order; text alone where no value is a node.
 */
function formatWithNodes(read: CompiledMessage, values: MessageValues, locale: string): ReactNode {
    const nodes: ReactNode[] = []
    const marked = Object.fromEntries(
        Object.entries(values).map(([name, value]) => {
            if (!isValidElement(value)) return [name, value]
            nodes.push(value)
            return [name, `\uE000${String(nodes.length - 1)}\uE001`]
        }),
    )
    const text = read.format(marked, locale)
    if (nodes.length === 0) return text
    const pieces = text.split(NODE_MARK).map((piece, index) => (index % 2 === 0 ? piece : nodes[Number(piece)]))
    return createElement(Fragment, null, ...pieces.filter((piece) => piece !== ''))
}

/** A part's argument names for each phrase, by its path inside the words: its key at the top, `alerts.banner` below. */
function argsOf(part: WordsPart<object>): Readonly<Record<string, string | undefined>> {
    return (part.args ?? {}) as Readonly<Record<string, string | undefined>>
}

/**
 * The message id and the English value of each word of a part, in the form of a catalog. The words
 * from the `from` parts are not included.
 */
export function partMessageIds(part: WordsPart<object>): [id: string, value: unknown, args: string | undefined][] {
    const out: [string, unknown, string | undefined][] = []
    const args = argsOf(part)
    const walk = (value: unknown, path: string) => {
        if (value !== null && typeof value === 'object') {
            for (const [key, inner] of Object.entries(value)) walk(inner, `${path}.${key}`)
        } else out.push([`${part.id}.${path}`, value, args[path]])
    }
    for (const [key, value] of Object.entries(part.words)) {
        if (owner(part, key) !== part) continue
        walk(value, key)
    }
    return out
}

/** Translates the words of a part from a catalog in a locale. A word that is not in the catalog stays as it is. */
export function translateWords<W extends object>(part: WordsPart<W>, messages: Readonly<Record<string, string>>, locale: string): W {
    const allArgs = argsOf(part as WordsPart<object>)
    const translate = (value: unknown, path: string): unknown => {
        if (Array.isArray(value)) return value.map((inner, index) => translate(inner, `${path}.${String(index)}`))
        if (value !== null && typeof value === 'object') {
            return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, translate(inner, `${path}.${key}`)]))
        }
        const id = `${part.id}.${path}`
        const message = messages[id]
        if (message === undefined) return value
        if (typeof value === 'function') {
            const args = allArgs[path]
            if (args === undefined) return value
            const names = args.split(' ').filter(Boolean)
            const read = compiled(id, message)
            if (read === null) return value
            return (...given: unknown[]) =>
                formatWithNodes(read, Object.fromEntries(names.map((name, index) => [name, given[index]])), locale)
        }
        const read = compiled(id, message)
        return read === null ? value : read.format({}, locale)
    }
    const words: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(part.words)) {
        const from = owner(part as WordsPart<object>, key)
        if (from !== part) {
            words[key] = (translateWords(from, messages, locale) as Record<string, unknown>)[key]
            continue
        }
        words[key] = translate(value, key)
    }
    return words as W
}
