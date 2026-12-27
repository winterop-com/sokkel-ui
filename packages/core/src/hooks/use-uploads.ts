'use client'

import { useMemo, useRef, useSyncExternalStore } from 'react'

import type { AttachmentFile } from '../components/AttachmentList'
import type { Upload as TrayUpload } from '../components/UploadTray'
import { UPLOAD_PART, UploadStore, type RefusedFile, type Upload, type UploadOptions } from '../lib/uploads'
import { useLocale, useWords } from '../lib/words'
import { attachmentOf, composerFileOf } from './use-uploads.shared'

export { attachmentOf, composerFileOf, accepts, UPLOAD_WORDS } from './use-uploads.shared'

export type { RefusalReason, RefusedFile, Upload, UploadContext, UploadOptions, Uploader, UploadState, UploadWords } from '../lib/uploads'

/**
 * Uploads files, each through the app's `upload(file, { signal, onProgress })`. The upload of each
 * accepted file starts immediately, with its progress and state. `cancel` aborts the signal of a
 * file in upload, and `remove` removes a complete file.
 *
 * The hook refuses some files, with a reason: a file that does not match `accept` (MIME types,
 * `image/*` families, `.csv` extensions), a file larger than `maxSize`, and a file past `maxFiles`.
 *
 * - Give `files`, `onRemove` and `onCancel` to `AttachmentList`. For `Composer`, use
 *   `composerFiles`.
 * - Give `tray`, `onRetry`, `onCancel` and `onClose` to `UploadTray`.
 * - Call `add` with the files from a file input or a drop.
 *
 * `attachment` adds to the tile of a complete file, from the result of the uploader: a picture for
 * an image, or a recording to play. An uploader that cannot stop can ignore the signal, because the
 * hook drops a result that arrives after a cancel.
 */
export function useUploads<R = unknown>(
    options: UploadOptions<R> & {
        /** Additions to the tile of a complete file: its picture, its kind, or the address to play it from. */
        attachment?: (upload: Upload<R>) => Partial<AttachmentFile>
    },
) {
    const words = useWords(UPLOAD_PART, options.words)
    const appLocale = useLocale()
    const locale = options.locale ?? appLocale
    const store = useRef<UploadStore<R> | null>(null)
    if (store.current === null) store.current = new UploadStore({ ...options, words, locale })
    // The latest uploader, limits and words apply to files added from now on.
    store.current.options = { ...options, words, locale }
    const own = store.current
    const { uploads, refused } = useSyncExternalStore(own.subscribe, own.get, own.get)
    const failed = words.failed
    const describe = options.attachment
    const files = useMemo(
        () =>
            uploads.map((upload) => {
                const file = attachmentOf(upload, failed, locale)
                return upload.state === 'done' && describe !== undefined ? { ...file, ...describe(upload), id: file.id } : file
            }),
        [uploads, failed, describe, locale],
    )
    const composerFiles = useMemo(() => files.map(composerFileOf), [files])
    const tray = useMemo(
        (): TrayUpload[] => [
            ...uploads.map((upload) => ({
                id: upload.id,
                name: upload.file.name,
                size: upload.file.size,
                state: upload.state,
                progress: upload.progress,
                error: upload.state === 'failed' ? (upload.error instanceof Error ? upload.error.message : failed) : undefined,
            })),
            ...refused.map((one) => ({
                id: one.id,
                name: one.file.name,
                size: one.file.size,
                state: 'failed' as const,
                error: one.message,
            })),
        ],
        [uploads, refused, failed],
    )
    return {
        uploads,
        refused: refused as readonly RefusedFile[],
        /** Takes files from an input or a drop, and returns the files that it refused. */
        add: (list: Iterable<File> | ArrayLike<File>) => own.add(Array.from(list)),
        cancel: own.cancel,
        remove: own.remove,
        retry: own.retry,
        clear: own.clear,
        clearRefused: own.clearRefused,
        /** Whether a file is in upload. */
        busy: uploads.some((upload) => upload.state === 'uploading'),
        /** The uploads in the form for `AttachmentList`. */
        files,
        onRemove: own.remove,
        onCancel: own.cancel,
        /** The uploads in the form for the `attachments` of `Composer`. Use `onRemove` and `onCancel` with them. */
        composerFiles,
        /** The uploads in the form for `UploadTray`. The refused files show as failed, with their reason. */
        tray,
        onRetry: own.retry,
        /** Closes the tray: stops every upload and removes every file. */
        onClose: own.clear,
    }
}
