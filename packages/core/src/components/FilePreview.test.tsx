import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { FilePreview, framable, parseCsv } from './FilePreview'

describe('FilePreview', () => {
    it('stops reading a CSV at the rows it shows', () => {
        expect(parseCsv('a\n1\n2\n3\n4\n', 3)).toEqual([['a'], ['1'], ['2']])
    })

    it('says a table goes on without counting the rest', () => {
        const text = ['job', ...Array.from({ length: 50 }, (_, at) => `run-${String(at)}`)].join('\n')
        const html = renderToStaticMarkup(<FilePreview name="runs.csv" kind="table" text={text} maxRows={3} />)
        expect(html).toContain('First 3 rows')
        expect(html).not.toContain('run-3<')
    })

    it('counts a table that ends within its rows', () => {
        const html = renderToStaticMarkup(<FilePreview name="runs.csv" kind="table" text={'job\nfetch\nupload\n'} />)
        expect(html).toContain('2 rows')
    })

    it('reads only the start of a file past its length, and says so', () => {
        const html = renderToStaticMarkup(
            <FilePreview name="out.json" kind="json" text={'{"a": "' + 'x'.repeat(50) + '"}'} maxLength={10} />,
        )
        expect(html).toContain('Only the start of this file is shown.')
        expect(html).not.toContain('does not parse')
    })

    it('shows a PDF in a frame, with a link that opens it in a new tab', () => {
        const html = renderToStaticMarkup(<FilePreview name="run-report.pdf" kind="pdf" src="/files/run-report.pdf" />)
        expect(html).toMatch(/<iframe [^>]*src="\/files\/run-report.pdf"[^>]*title="run-report.pdf"/)
        expect(html).toMatch(/<a [^>]*href="\/files\/run-report.pdf"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/)
        expect(html).toContain('(opens in a new tab)')
    })

    it('frames only a relative, http(s) or blob address', () => {
        expect(framable('/files/a.pdf')).toBe(true)
        expect(framable('https://files.example.org/a.pdf')).toBe(true)
        expect(framable('blob:https://example.org/5f1c')).toBe(true)
        expect(framable('javascript:alert(1)')).toBe(false)
        expect(framable('java\tscript:alert(1)')).toBe(false)
        expect(framable(' JavaScript:alert(1)')).toBe(false)
        expect(framable('data:text/html,<p>hi</p>')).toBe(false)
        const html = renderToStaticMarkup(<FilePreview name="a.pdf" kind="pdf" src="javascript:alert(1)" />)
        expect(html).not.toContain('<iframe')
        expect(html).not.toContain('javascript:')
        expect(html).toContain('No preview')
    })

    it('opens an image full screen when pressed', () => {
        const html = renderToStaticMarkup(<FilePreview name="harbor.png" kind="image" src="/files/harbor.png" />)
        expect(html).toMatch(/<button[^>]*aria-label="Open the image full screen"/)
        expect(html).toMatch(/<img [^>]*src="\/files\/harbor.png"[^>]*alt="harbor.png"/)
    })

    it('caps a text body at 28rem, or fills its container', () => {
        expect(renderToStaticMarkup(<FilePreview name="a.txt" kind="text" text="hello" />)).toContain('max-h-[28rem]')
        const filled = renderToStaticMarkup(<FilePreview name="a.txt" kind="text" text="hello" fill />)
        expect(filled).toContain('flex-1')
        expect(filled).not.toContain('max-h-[28rem]')
    })
})
