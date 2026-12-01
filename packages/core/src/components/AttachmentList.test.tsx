import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { AttachmentList, type AttachmentFile } from './AttachmentList'

const FILES: AttachmentFile[] = [
    { id: 'orders', name: 'orders.csv' },
    { id: 'config', name: 'nightly-export.yaml', uploading: true },
]

describe('AttachmentList buttons', () => {
    it('puts no remove button on a file still uploading', () => {
        const html = renderToStaticMarkup(<AttachmentList files={FILES} onRemove={() => undefined} />)
        expect(html).toContain('Remove orders.csv')
        expect(html).not.toContain('Remove nightly-export.yaml')
        expect(html).not.toContain('Cancel upload')
    })

    it('gives a file still uploading a cancel button with onCancel', () => {
        const html = renderToStaticMarkup(<AttachmentList files={FILES} onRemove={() => undefined} onCancel={() => undefined} />)
        expect(html).toContain('Cancel upload nightly-export.yaml')
        expect(html).not.toContain('Remove nightly-export.yaml')
    })
})

describe('AttachmentList open and download', () => {
    it('gives a file a press that opens it and a download button, but not one still uploading', () => {
        const html = renderToStaticMarkup(<AttachmentList files={FILES} onOpen={() => undefined} onDownload={() => undefined} />)
        expect(html).toContain('Open orders.csv')
        expect(html).toContain('Download orders.csv')
        expect(html).not.toContain('Open nightly-export.yaml')
        expect(html).not.toContain('Download nightly-export.yaml')
    })

    it('says its words as given', () => {
        const html = renderToStaticMarkup(
            <AttachmentList files={FILES} onDownload={() => undefined} words={{ download: (name) => `Save ${name}` }} />,
        )
        expect(html).toContain('Save orders.csv')
        expect(html).not.toContain('Open orders.csv')
    })
})
