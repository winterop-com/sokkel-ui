import type { MailFile } from './data'
import { pictureOf } from './pictures'

const TYPES: Partial<Record<MailFile['kind'], string>> = {
    table: 'text/csv',
    json: 'application/json',
    text: 'text/plain',
    code: 'text/plain',
}

/** A data URI's bytes as a blob of its own type. */
function fromDataUri(uri: string): Blob {
    const [head, body = ''] = uri.split(',', 2)
    const type = /^data:([^;,]*)/.exec(head)?.[1] ?? 'application/octet-stream'
    if (!head.includes(';base64')) return new Blob([decodeURIComponent(body)], { type })
    const bytes = Uint8Array.from(atob(body), (char) => char.charCodeAt(0))
    return new Blob([bytes], { type })
}

/** A file's contents as a blob: its text, or the data it was attached with; null for one kept without them. */
export function blobOf(file: MailFile): Blob | null {
    if (file.text !== undefined) return new Blob([file.text], { type: TYPES[file.kind] ?? 'text/plain' })
    const uri = file.kind === 'image' ? pictureOf(file) : file.src
    return uri === undefined || uri === '' ? null : fromDataUri(uri)
}

/** Saves a file to the reader's disk under its name; false when it holds nothing to save. */
export function saveFile(file: MailFile): boolean {
    const blob = blobOf(file)
    if (blob === null) return false
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return true
}

/** Opens a file in a new tab, as the browser shows its type; false when it holds nothing to open. */
export function openFile(file: MailFile): boolean {
    const blob = blobOf(file)
    if (blob === null) return false
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank', 'noopener')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return true
}
