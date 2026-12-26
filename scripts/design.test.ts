import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { differences, local } from './design'

const made: string[] = []

/** A copy of the contract in a new folder, with each file at its path. */
function copy(files: Record<string, string>): string {
    const dir = mkdtempSync(join(tmpdir(), 'design-copy-'))
    made.push(dir)
    for (const [path, text] of Object.entries(files)) {
        mkdirSync(join(dir, path, '..'), { recursive: true })
        writeFileSync(join(dir, path), text)
    }
    return dir
}

afterEach(() => {
    for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const contract = new Map([
    ['index.json', Buffer.from('{}')],
    ['parts/table.json', Buffer.from('{"id":"table"}')],
])

describe('the check of the design copy', () => {
    it('finds nothing in a copy that is the contract, with its pin', () => {
        const dir = copy({ 'index.json': '{}', 'parts/table.json': '{"id":"table"}', 'pin.json': '{}' })
        expect(differences(local(dir), contract)).toEqual([])
    })

    it('fails a file that the contract does not have, in the copy or in a folder of it', () => {
        const dir = copy({
            'index.json': '{}',
            'parts/table.json': '{"id":"table"}',
            'glyphs.json': '{}',
            'parts/table.md': '# Table',
            'notes/old/draft.json': '{}',
        })
        expect(differences(local(dir), contract)).toEqual([
            'design/glyphs.json is not in the contract',
            'design/notes/old/draft.json is not in the contract',
            'design/parts/table.md is not in the contract',
        ])
    })

    it('fails a file that is missing or changed', () => {
        const dir = copy({ 'parts/table.json': '{"id":"other"}' })
        expect(differences(local(dir), contract)).toEqual(['design/index.json is missing', 'design/parts/table.json differs'])
    })

    it('does not count a hidden file of the computer', () => {
        const dir = copy({ 'index.json': '{}', 'parts/table.json': '{"id":"table"}', '.DS_Store': 'x', 'parts/.DS_Store': 'x' })
        expect(differences(local(dir), contract)).toEqual([])
    })
})
