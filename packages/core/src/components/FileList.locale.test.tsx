import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { attachmentOf } from '../hooks/use-uploads'
import { UploadStore } from '../lib/uploads'
import { FileField, refusalText } from './FileField'
import { FileGrid, FileList, type FileEntry } from './FileList'
import { LocaleProvider } from './LocaleProvider'
import { UploadTray } from './UploadTray'

const drawn = (element: ReactElement, locale?: string) => renderToStaticMarkup(<LocaleProvider locale={locale}>{element}</LocaleProvider>)

const ENTRIES: FileEntry[] = [{ id: 'a', name: 'plan.pdf', kind: 'text', size: 3_140_000, modified: '' }]

describe('the size of a file', () => {
    const parts: [string, ReactElement][] = [
        ['a list', <FileList entries={ENTRIES} />],
        ['a grid', <FileGrid entries={ENTRIES} />],
        ['an upload tray', <UploadTray uploads={[{ id: 'a', name: 'plan.pdf', size: 3_140_000, state: 'done' }]} />],
        ['the limit of a file field', <FileField id="file" label="File" value={[]} onValueChange={() => undefined} maxSize={3_140_000} />],
        [
            'a stored file of a file field',
            <FileField
                id="file"
                label="File"
                value={[]}
                onValueChange={() => undefined}
                stored={[{ id: 'a', name: 'plan.pdf', size: 3_140_000 }]}
            />,
        ],
    ]

    it.each(parts)('has the decimal mark of the app’s locale in %s', (_, element) => {
        expect(drawn(element)).toContain('3.1 MB')
        expect(drawn(element, 'nb-NO')).toContain('3,1 MB')
        expect(drawn(element, 'nb-NO')).not.toContain('3.1 MB')
    })
    it('has the decimal mark of the locale in a refusal and in an attachment', () => {
        const file = new File([new Uint8Array(3_140_000)], 'plan.csv')
        expect(refusalText('size', file, { maxSize: 1_500_000 }, undefined, 'nb-NO')).toBe('too large: 3,1 MB, at most 1,5 MB')
        const store = new UploadStore({ upload: () => Promise.resolve(), maxSize: 1_500_000, locale: 'nb-NO' })
        expect(store.add([file])[0].message).toBe('plan.csv is larger than 1,5 MB.')
        expect(attachmentOf({ id: 'a', file, state: 'done' }, 'Failed', 'nb-NO').detail).toBe('3,1 MB')
    })
})
