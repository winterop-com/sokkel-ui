import { formatSize } from '../components/FileList.shared'
import type { WordMessages, WordsPart } from './words'
import { writeCount } from './numbers'

/**
 * Files on their way up, as a store a hook or a test can drive: what is accepted and what refused
 * with its reason, each upload's progress and state, cancel while uploading, remove when done.
 */

/** The data for an upload: the signal that cancels it, and a function to report its progress. */
export interface UploadContext {
    signal: AbortSignal
    /** Reports the uploaded share of the file, from 0 to 1. */
    onProgress: (share: number) => void
}

/** Sends one file with the app's own request. If the promise is rejected, the upload shows as failed. */
export type Uploader<R = unknown> = (file: File, context: UploadContext) => Promise<R>

export type UploadState = 'uploading' | 'done' | 'failed'

/** One file that is in upload, complete, or failed. */
export interface Upload<R = unknown> {
    id: string
    file: File
    state: UploadState
    /** The uploaded share of the file, from 0 to 1, after the uploader reports it. */
    progress?: number
    /** The result of the uploader, when the upload is complete. */
    result?: R
    /** Why the upload failed. */
    error?: unknown
}

export type RefusalReason = 'type' | 'size' | 'count'

/** A file that was refused, and the reason. */
export interface RefusedFile {
    id: string
    file: File
    reason: RefusalReason
    /** The reason in words, for a toast or a line below a drop zone. */
    message: string
}

export interface UploadWords {
    type: (name: string) => string
    size: (name: string, limit: string) => string
    count: (name: string, limit: number) => string
    failed: string
}

export const UPLOAD_WORDS: UploadWords = {
    type: (name) => `${name} is not a type that can be added.`,
    size: (name, limit) => `${name} is larger than ${writeCount(limit)}.`,
    count: (name, limit) => `${name} was not added: at most ${writeCount(limit)} files.`,
    failed: 'Failed',
}

/** Where a catalog holds what uploads say of a file refused or failed, and the arguments its phrases name. */
export const UPLOAD_PART: WordsPart<UploadWords> = {
    id: 'upload',
    words: UPLOAD_WORDS,
    args: { type: 'name', size: 'name limit', count: 'name limit' },
}

/** The upload phrases as ICU messages in English, for the catalog. */
export const UPLOAD_MESSAGES: WordMessages<UploadWords> = {
    type: '{name} is not a type that can be added.',
    size: '{name} is larger than {limit}.',
    count: '{name} was not added: at most {limit} files.',
}

export interface UploadOptions<R = unknown> {
    upload: Uploader<R>
    /**
     * The accepted files, in the form of `accept` on a file input: MIME types (`image/png`),
     * families (`image/*`) and extensions (`.csv`), as a list or with commas between them. Without
     * it, every file is accepted.
     */
    accept?: string | readonly string[]
    /** The maximum size of a file, in bytes. */
    maxSize?: number
    /** The maximum number of files at the same time, in upload or complete. */
    maxFiles?: number
    words?: Partial<UploadWords>
    /** The locale of the sizes in the messages. `useUploads` uses the locale of the app. */
    locale?: string
}

/** The parts of an `accept` value, trimmed and lowercased. */
export function acceptList(accept: string | readonly string[] | undefined): string[] {
    if (accept === undefined) return []
    const parts = typeof accept === 'string' ? accept.split(',') : accept
    return parts.map((part) => part.trim().toLowerCase()).filter((part) => part !== '')
}

/** Whether the type or the name of a file matches an `accept` value. An empty value matches every file. */
export function accepts(file: { name: string; type: string }, accept: string | readonly string[] | undefined): boolean {
    const list = acceptList(accept)
    if (list.length === 0) return true
    const name = file.name.toLowerCase()
    const type = file.type.toLowerCase()
    return list.some((part) => {
        if (part.startsWith('.')) return name.endsWith(part)
        if (part.endsWith('/*')) return type.startsWith(part.slice(0, -1))
        return type === part
    })
}

/** Why a file is refused, or undefined when it is taken. */
export function refusal(
    file: { name: string; type: string; size: number },
    options: Pick<UploadOptions, 'accept' | 'maxSize'>,
): RefusalReason | undefined {
    if (!accepts(file, options.accept)) return 'type'
    if (options.maxSize !== undefined && file.size > options.maxSize) return 'size'
    return undefined
}

/** A file that `checkFiles` refused, and the reason. */
export interface CheckedRefusal<F = File> {
    file: F
    reason: RefusalReason
    /**
     * The reason in the app's own words, in place of the words that a field makes from `reason`. An
     * example is a file that the field accepted and the server refused. Then `reason` is the nearest
     * type of refusal.
     */
    message?: string
}

/** The accepted files and the refused files, each refused one with its reason. */
export interface CheckedFiles<F> {
    taken: F[]
    refused: CheckedRefusal<F>[]
}

/**
 * Splits files into accepted and refused ones. It checks the type and the size first, and then the
 * count. `held` is the number of files that are already there. Thus the first files that fit are
 * accepted, and those past the count are refused, in their order.
 */
export function checkFiles<F extends { name: string; type: string; size: number }>(
    files: Iterable<F>,
    options: Pick<UploadOptions, 'accept' | 'maxSize' | 'maxFiles'>,
    held = 0,
): CheckedFiles<F> {
    const taken: F[] = []
    const refused: CheckedFiles<F>['refused'] = []
    for (const file of files) {
        const reason =
            refusal(file, options) ?? (options.maxFiles !== undefined && held + taken.length >= options.maxFiles ? 'count' : undefined)
        if (reason === undefined) taken.push(file)
        else refused.push({ file, reason })
    }
    return { taken, refused }
}

export interface UploadsSnapshot<R = unknown> {
    uploads: readonly Upload<R>[]
    refused: readonly RefusedFile[]
}

/** The store behind `useUploads`. */
export class UploadStore<R = unknown> {
    private snapshot: UploadsSnapshot<R> = { uploads: [], refused: [] }
    private readonly listeners = new Set<() => void>()
    private readonly controllers = new Map<string, AbortController>()
    private count = 0

    constructor(public options: UploadOptions<R>) {}

    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener)
        return () => this.listeners.delete(listener)
    }

    get = (): UploadsSnapshot<R> => this.snapshot

    private set(next: Partial<UploadsSnapshot<R>>): void {
        this.snapshot = { ...this.snapshot, ...next }
        for (const listener of this.listeners) listener()
    }

    private change(id: string, change: Partial<Upload<R>>): void {
        if (!this.snapshot.uploads.some((upload) => upload.id === id)) return
        this.set({ uploads: this.snapshot.uploads.map((upload) => (upload.id === id ? { ...upload, ...change } : upload)) })
    }

    /** Takes files, starting an upload for each one accepted; answers with those refused this time. */
    add = (files: Iterable<File>): RefusedFile[] => {
        const words = { ...UPLOAD_WORDS, ...this.options.words }
        const { maxSize, maxFiles } = this.options
        const checked = checkFiles(files, this.options, this.snapshot.uploads.length)
        const refused: RefusedFile[] = checked.refused.map(({ file, reason }) => {
            const message =
                reason === 'type'
                    ? words.type(file.name)
                    : reason === 'size'
                      ? words.size(file.name, formatSize(maxSize ?? 0, this.options.locale))
                      : words.count(file.name, maxFiles ?? 0)
            this.count += 1
            return { id: `refused-${String(this.count)}`, file, reason, message }
        })
        const taken: Upload<R>[] = checked.taken.map((file) => {
            this.count += 1
            return { id: `upload-${String(this.count)}`, file, state: 'uploading' }
        })
        this.set({ uploads: [...this.snapshot.uploads, ...taken], refused: [...this.snapshot.refused, ...refused] })
        for (const upload of taken) this.start(upload)
        return refused
    }

    private start(upload: Upload<R>): void {
        const controller = new AbortController()
        this.controllers.set(upload.id, controller)
        const onProgress = (share: number) => {
            if (!controller.signal.aborted) this.change(upload.id, { progress: Math.min(1, Math.max(0, share)) })
        }
        // An uploader that throws at once fails its file like one that rejects later, and the next files still start.
        let sent: Promise<R>
        try {
            sent = Promise.resolve(this.options.upload(upload.file, { signal: controller.signal, onProgress }))
        } catch (error) {
            sent = Promise.reject(error)
        }
        sent.then(
            (result) => {
                if (controller.signal.aborted) return
                this.controllers.delete(upload.id)
                this.change(upload.id, { state: 'done', progress: 1, result })
            },
            (error: unknown) => {
                if (controller.signal.aborted) return
                this.controllers.delete(upload.id)
                this.change(upload.id, { state: 'failed', error })
            },
        )
    }

    /** Stops an upload under way and drops it. */
    cancel = (id: string): void => {
        this.controllers.get(id)?.abort()
        this.controllers.delete(id)
        this.set({ uploads: this.snapshot.uploads.filter((upload) => upload.id !== id) })
    }

    /** Drops a file, stopping its upload first if it is still going. */
    remove = (id: string): void => this.cancel(id)

    /** Sends a failed file again. */
    retry = (id: string): void => {
        const upload = this.snapshot.uploads.find((one) => one.id === id)
        if (upload?.state !== 'failed') return
        const again: Upload<R> = { id, file: upload.file, state: 'uploading' }
        this.set({ uploads: this.snapshot.uploads.map((one) => (one.id === id ? again : one)) })
        this.start(again)
    }

    /** Forgets the refused files, once they have been said. */
    clearRefused = (): void => this.set({ refused: [] })

    /** Stops every upload and drops every file. */
    clear = (): void => {
        for (const controller of this.controllers.values()) controller.abort()
        this.controllers.clear()
        this.set({ uploads: [], refused: [] })
    }
}
