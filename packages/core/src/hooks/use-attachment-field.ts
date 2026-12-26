'use client'

import { useState } from 'react'

import type { FileFieldProps, StoredFile } from '../components/FileField'
import { UPLOAD_PART, type UploadOptions } from '../lib/uploads'
import { useUploads } from './use-uploads'
import { useWords } from '../lib/words'

/**
 * The changes to the attachments of a field: the stored files that stay, the stored files that the
 * user removed, and the result of each new upload.
 */
export interface AttachmentChanges<R> {
    kept: readonly string[]
    removed: readonly string[]
    added: readonly R[]
}

/** The props that `useAttachmentField` gives for a `FileField`, in addition to its id and label. */
export type AttachmentFieldProps = Pick<
    FileFieldProps,
    'value' | 'onValueChange' | 'stored' | 'onRemoveStored' | 'onCancel' | 'progress' | 'failed' | 'accept' | 'maxSize' | 'maxFiles'
>

/**
 * The attachments of one file field in the form of a record. They are the files `stored` on the
 * server, which the user can remove, and the new files. `upload` sends each new file immediately
 * after the user chooses it.
 *
 * Spread `field` into a `FileField`. A new file shows its progress, and its cancel button aborts
 * the upload. A failed file shows the failure in place of its size. `maxFiles` also counts the
 * stored files.
 *
 * `changes` is the data to save: the ids of the stored files that stay and that are removed, and
 * the result of each complete upload. `busy` is true while a file is in upload, so that the app can
 * hold a submit. `failed` is true when an upload failed.
 */
export function useAttachmentField<R = unknown>({
    stored: initial = [],
    accept,
    maxSize,
    maxFiles,
    ...options
}: UploadOptions<R> & {
    /** The files that the record already holds. */
    stored?: readonly StoredFile[]
}) {
    // The field checks the limits, counting the stored files; the uploads take what it lets through.
    const uploads = useUploads<R>(options)
    const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set())
    const stored = initial.filter((file) => !removed.has(file.id))
    const files = uploads.uploads.map((upload) => upload.file)
    const uploadOf = (file: File) => uploads.uploads.find((upload) => upload.file === file)
    const said = useWords(UPLOAD_PART, options.words).failed
    const field: AttachmentFieldProps = {
        value: files,
        onValueChange: (next) => {
            for (const file of files) {
                const upload = next.includes(file) ? undefined : uploadOf(file)
                if (upload !== undefined) uploads.remove(upload.id)
            }
            const added = next.filter((file) => !files.includes(file))
            if (added.length > 0) uploads.add(added)
        },
        stored,
        onRemoveStored: (id) => setRemoved((current) => new Set(current).add(id)),
        onCancel: (file) => {
            const upload = uploadOf(file)
            if (upload !== undefined) uploads.cancel(upload.id)
        },
        progress: (file) => {
            const upload = uploadOf(file)
            return upload?.state === 'uploading' ? (upload.progress ?? 0) : undefined
        },
        failed: (file) => {
            const upload = uploadOf(file)
            if (upload?.state !== 'failed') return undefined
            return upload.error instanceof Error ? upload.error.message : said
        },
        accept,
        maxSize,
        maxFiles,
    }
    const changes: AttachmentChanges<R> = {
        kept: stored.map((file) => file.id),
        removed: initial.filter((file) => removed.has(file.id)).map((file) => file.id),
        added: uploads.uploads.flatMap((upload) => (upload.state === 'done' ? [upload.result as R] : [])),
    }
    return {
        field,
        changes,
        busy: uploads.busy,
        failed: uploads.uploads.some((upload) => upload.state === 'failed'),
        /** Sends every failed file again. */
        retry: () => {
            for (const upload of uploads.uploads) if (upload.state === 'failed') uploads.retry(upload.id)
        },
    }
}
