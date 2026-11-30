/**
 * Search across every case: the entities, the captures, the notes and the findings that hold every
 * word of a query, each result carrying the route it opens.
 */
import { queryWords, type SearchGroup, type SearchResult } from '@winterop-com/sokkel-ui/lib/search'
import { BookOpenText, FileSearch, Scale } from 'lucide-react'

import type { Desk } from './desk'
import { ENTITY_ICONS, ENTITY_WORDS, SOURCE_WORDS } from './model'
import { formatWhen } from './format'

/** The line of a text around where a word first stands in it. */
function around(text: string, word: string, room = 100): string {
    const flat = text.replaceAll(/\s+/g, ' ')
    const at = flat.toLowerCase().indexOf(word)
    if (at === -1) return flat.slice(0, room)
    const start = Math.max(0, at - room / 2)
    return `${start > 0 ? '…' : ''}${flat.slice(start, start + room).trim()}${start + room < flat.length ? '…' : ''}`
}

/** The route a result opens, from its id: `entities/harbor/silver-tern` opens that entity. */
export function routeOf(result: Pick<SearchResult, 'id'>): string {
    const [section, caseId, item] = result.id.split('/')
    return `/cases/${caseId ?? ''}/${section ?? ''}${item === undefined ? '' : `/${item}`}`
}

/** Every entity, capture, note and finding holding every word of `query`, grouped by kind, faceted by case. */
export function searchDesk(desk: Pick<Desk, 'cases' | 'entities' | 'captures' | 'notes' | 'findings'>, query: string): SearchGroup[] {
    const words = queryWords(query)
    if (words.length === 0) return []
    const caseName = new Map(desk.cases.map((row) => [row.id, row.name]))
    const holds = (...texts: readonly string[]) => {
        const all = texts.join(' ').toLowerCase()
        return words.every((word) => all.includes(word))
    }
    const first = words[0] ?? ''
    const entityResults: SearchResult[] = desk.entities
        .filter((row) => holds(row.name, row.summary, row.tags.join(' '), row.facts.map((fact) => fact.value).join(' ')))
        .map((row) => ({
            id: `entities/${row.case}/${row.id}`,
            title: row.name,
            detail: row.summary,
            meta: ENTITY_WORDS[row.kind],
            icon: ENTITY_ICONS[row.kind],
            facets: { case: caseName.get(row.case) ?? row.case },
        }))
    const captureResults: SearchResult[] = desk.captures
        .filter((row) => holds(row.name, row.hash, row.text ?? '', (row.marks ?? []).map((mark) => mark.label ?? '').join(' ')))
        .slice(0, 50)
        .map((row) => ({
            id: `evidence/${row.case}/${row.id}`,
            title: row.name,
            detail:
                row.text === undefined
                    ? `${row.kind === 'file' ? 'Added file' : SOURCE_WORDS[row.kind]}, ${formatWhen(row.at)}`
                    : around(row.text, first),
            meta: row.hash.slice(0, 12),
            icon: FileSearch,
            facets: { case: caseName.get(row.case) ?? row.case },
        }))
    const noteResults: SearchResult[] = desk.notes
        .filter((row) => holds(row.title, row.body))
        .map((row) => ({
            id: `notes/${row.case}/${row.id}`,
            title: row.title,
            detail: around(row.body, first),
            meta: row.author,
            icon: BookOpenText,
            facets: { case: caseName.get(row.case) ?? row.case },
        }))
    const findingResults: SearchResult[] = desk.findings
        .filter((row) => holds(row.statement))
        .map((row) => ({
            id: `report/${row.case}/${row.id}`,
            title: row.statement,
            detail: caseName.get(row.case),
            meta: row.author,
            icon: Scale,
            facets: { case: caseName.get(row.case) ?? row.case },
        }))
    return [
        { kind: 'entities', title: 'Entities', results: entityResults },
        { kind: 'evidence', title: 'Evidence', results: captureResults },
        { kind: 'notes', title: 'Notes', results: noteResults },
        { kind: 'findings', title: 'Findings', results: findingResults },
    ].filter((group) => group.results.length > 0)
}
