import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { cn } from './cn'

describe('cn', () => {
    it('keeps a token text size beside a text color', () => {
        expect(cn('text-page', 'text-muted-foreground')).toBe('text-page text-muted-foreground')
        expect(cn('text-title font-medium', 'text-primary-ink')).toBe('text-title font-medium text-primary-ink')
        expect(cn('text-display', 'text-foreground')).toBe('text-display text-foreground')
    })

    it('lets a later text size win over an earlier one', () => {
        expect(cn('text-xs', 'text-stat')).toBe('text-stat')
        expect(cn('text-graph-title', 'text-sm')).toBe('text-sm')
        expect(cn('text-stat', 'text-display')).toBe('text-display')
    })

    it('lets a later shadow win over each shadow the tokens define', () => {
        const css = readFileSync(join(import.meta.dirname, '../styles/tokens.css'), 'utf8')
        const names = [...new Set([...css.matchAll(/--shadow-([a-z]+):/g)].map((found) => found[1]))]
        expect(names).toContain('pop')
        for (const name of names) {
            expect(cn(`shadow-${String(name)}`, 'shadow-none')).toBe('shadow-none')
            expect(cn('shadow-none', `shadow-${String(name)}`)).toBe(`shadow-${String(name)}`)
        }
    })

    it('knows every text size the tokens define, so none is dropped beside a color', () => {
        const css = readFileSync(join(import.meta.dirname, '../styles/tokens.css'), 'utf8')
        const sizes = [...new Set([...css.matchAll(/^\s*--text-([a-z0-9]+(?:-[a-z0-9]+)*):/gm)].map((match) => match[1]))]
        expect(sizes.length).toBeGreaterThan(20)
        const dropped = sizes.filter((size) => cn(`text-${size}`, 'text-foreground') !== `text-${size} text-foreground`)
        expect(dropped).toEqual([])
    })
})
