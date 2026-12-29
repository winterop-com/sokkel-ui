// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { parseMarkdown } from '../lib/markdown-tree'
import { Markdown } from './Markdown'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined
const scrolled = vi.fn()

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

beforeEach(() => {
    scrolled.mockReset()
    HTMLElement.prototype.scrollIntoView = scrolled
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
})

function show(view: ReactElement): HTMLElement {
    const made = document.createElement('div')
    document.body.append(made)
    host = made
    root = createRoot(made)
    act(() => root?.render(view))
    return made
}

const NOTE = [
    '# Checks', // 1
    '', // 2
    'The first paragraph.', // 3
    '', // 4
    '- one', // 5
    '- two', // 6
    '- three', // 7
    '', // 8
    'A paragraph', // 9
    'over two lines.', // 10
    '', // 11
    '```json', // 12
    '{"a": 1}', // 13
    '```', // 14
].join('\n')

describe('opening a text at a line', () => {
    it('scrolls to the block written on the line, marks it and gives it the focus', () => {
        const at = show(<Markdown content={NOTE} math={false} line={3} />)
        const block = at.querySelector('p[data-line="3"]')
        expect(block?.textContent).toBe('The first paragraph.')
        expect(scrolled).toHaveBeenCalledTimes(1)
        expect(document.activeElement).toBe(block)
        expect(block?.hasAttribute('data-reached')).toBe(true)
    })

    it('finds the innermost block across the line: a list item, a paragraph over two lines', () => {
        const at = show(<Markdown content={NOTE} math={false} line={6} />)
        expect(document.activeElement?.tagName).toBe('LI')
        expect(document.activeElement?.textContent).toBe('two')
        act(() => root?.render(<Markdown content={NOTE} math={false} line={10} />))
        expect(document.activeElement?.textContent).toBe('A paragraph\nover two lines.')
        expect(at.querySelector('ul')?.getAttribute('data-line-end')).toBe('7')
    })

    it('takes the next block for a line between blocks', () => {
        show(<Markdown content={NOTE} math={false} line={4} />)
        expect(document.activeElement?.tagName).toBe('UL')
    })

    it('shows a code block written on the line', () => {
        show(<Markdown content={NOTE} math={false} line={13} />)
        expect(document.activeElement?.getAttribute('data-slot')).toBe('code-block')
    })

    it('reads the lines of a given tree', () => {
        const tree = parseMarkdown(NOTE, { math: false, positions: true })
        show(<Markdown tree={tree} math={false} line={7} />)
        expect(document.activeElement?.textContent).toBe('three')
    })

    it('stays at the top of a tree without positions, or past the end of the text', () => {
        const at = show(<Markdown tree={parseMarkdown(NOTE, { math: false })} math={false} line={7} />)
        expect(at.querySelector('[data-line]')).toBeNull()
        act(() => root?.render(<Markdown content={NOTE} math={false} line={40} />))
        expect(scrolled).not.toHaveBeenCalled()
    })

    it('keeps the reader where they are while the same text draws again', () => {
        show(<Markdown content={NOTE} math={false} line={3} />)
        act(() => root?.render(<Markdown content={NOTE} math={false} line={3} highlight="first" />))
        expect(scrolled).toHaveBeenCalledTimes(1)
    })

    it('draws every block as it does without lines, so the reading column holds the code too', () => {
        const text = `${NOTE}\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n> [!note]\n> Kept.\n\n![[nightly-export]]\n\n\`\`\`\nlast\n\`\`\``
        const drawn = (line?: number) => {
            const at = show(<Markdown content={text} math={false} line={line} measure measureAlign="center" />)
            for (const block of at.querySelectorAll('*'))
                for (const name of ['data-line', 'data-line-end', 'data-reached', 'tabindex', 'id', 'class'])
                    if (name !== 'class' || block.parentElement === at) block.removeAttribute(name)
            const blocks = [...(at.firstElementChild?.children ?? [])]
            expect(blocks.filter((block) => block.getAttribute('data-slot') === 'code-block')).toHaveLength(2)
            const html = at.innerHTML
            act(() => root?.unmount())
            at.remove()
            return html
        }
        expect(drawn(40)).toBe(drawn())
    })

    it('reads no lines without one', () => {
        const at = show(<Markdown content={NOTE} math={false} />)
        expect(at.querySelector('[data-line]')).toBeNull()
    })
})
