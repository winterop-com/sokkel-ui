// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import type { StoredFile } from '../components/FileField'
import type { UploadContext } from '../lib/uploads'
import { useAttachmentField } from './use-attachment-field'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    root = undefined
})

interface Sent {
    file: File
    context: UploadContext
    answer: (id: string) => void
    fail: (error: unknown) => void
}

/** An uploader whose every send waits to be answered from the test. */
function uploader() {
    const sent: Sent[] = []
    const upload = (file: File, context: UploadContext) =>
        new Promise<string>((answer, fail) => {
            sent.push({ file, context, answer, fail })
        })
    return { sent, upload }
}

const STORED: StoredFile[] = [
    { id: 'export-1', name: 'nightly-export.csv' },
    { id: 'export-2', name: 'import-orders.csv' },
]

function field(upload: (file: File, context: UploadContext) => Promise<string>, stored = STORED) {
    const seen = { current: undefined as unknown as ReturnType<typeof useAttachmentField<string>> }
    function Probe() {
        seen.current = useAttachmentField<string>({ stored, upload })
        return null
    }
    root = createRoot(document.createElement('div'))
    act(() => root?.render(<Probe />))
    return seen
}

const file = (name: string) => new File(['x'], name, { type: 'text/csv' })
const settle = () => act(async () => new Promise((done) => setTimeout(done, 0)))

describe('useAttachmentField', () => {
    it('sends a chosen file at once, busy until it is up, then counts what the uploader answered as added', async () => {
        const { sent, upload } = uploader()
        const seen = field(upload)
        const report = file('report.csv')
        act(() => seen.current.field.onValueChange?.([report]))
        expect(sent.map((one) => one.file)).toEqual([report])
        expect(seen.current.busy).toBe(true)
        act(() => sent[0].context.onProgress?.(0.5))
        expect(seen.current.field.progress?.(report)).toBe(0.5)
        sent[0].answer('blob-1')
        await settle()
        expect(seen.current.busy).toBe(false)
        expect(seen.current.field.progress?.(report)).toBeUndefined()
        expect(seen.current.changes).toEqual({ kept: ['export-1', 'export-2'], removed: [], added: ['blob-1'] })
    })

    it('takes a stored file out of what is kept, and says it as removed', () => {
        const seen = field(uploader().upload)
        act(() => seen.current.field.onRemoveStored?.('export-1'))
        expect(seen.current.field.stored?.map((one) => one.id)).toEqual(['export-2'])
        expect(seen.current.changes.kept).toEqual(['export-2'])
        expect(seen.current.changes.removed).toEqual(['export-1'])
    })

    it('cancels an upload by aborting its signal, and drops a file taken out of the value', async () => {
        const { sent, upload } = uploader()
        const seen = field(upload)
        const [one, two] = [file('one.csv'), file('two.csv')]
        act(() => seen.current.field.onValueChange?.([one, two]))
        act(() => seen.current.field.onCancel?.(one))
        expect(sent[0].context.signal.aborted).toBe(true)
        expect(seen.current.field.value).toEqual([two])
        act(() => seen.current.field.onValueChange?.([]))
        expect(sent[1].context.signal.aborted).toBe(true)
        sent[1].answer('late')
        await settle()
        expect(seen.current.changes.added).toEqual([])
    })

    it('says a failed file, and sends every failed one again on retry', async () => {
        const { sent, upload } = uploader()
        const seen = field(upload)
        const report = file('report.csv')
        act(() => seen.current.field.onValueChange?.([report]))
        sent[0].fail(new Error('The server is busy'))
        await settle()
        expect(seen.current.failed).toBe(true)
        expect(seen.current.field.failed?.(report)).toBe('The server is busy')
        act(() => seen.current.retry())
        expect(sent).toHaveLength(2)
        expect(seen.current.failed).toBe(false)
        sent[1].answer('blob-2')
        await settle()
        expect(seen.current.changes.added).toEqual(['blob-2'])
    })
})
