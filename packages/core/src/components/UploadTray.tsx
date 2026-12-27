'use client'

import { Check, ChevronDown, CircleAlert, CloudUpload, RotateCw, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { useFileDrop } from '../hooks/use-file-drop'
import { cn } from '../lib/cn'
import { checkFiles, type CheckedRefusal, type UploadOptions } from '../lib/uploads'
import { formatSize } from './FileList.shared'
import { useLocale, useWords } from '../lib/words'
import { DROP_ZONE_PART, UPLOAD_TRAY_PART } from './UploadTray.shared'

export { DROP_ZONE_PART, DROP_ZONE_WORDS, UPLOAD_TRAY_MESSAGES, UPLOAD_TRAY_PART, UPLOAD_TRAY_WORDS } from './UploadTray.shared'

/** One file in an upload. */
export interface Upload {
    id: string
    name: string
    /** The size in bytes. */
    size: number
    state: 'uploading' | 'done' | 'failed'
    /** The progress of the upload, from 0 to 1. */
    progress?: number
    /** Why the upload failed, in one line. */
    error?: string
}

export interface UploadTrayWords {
    uploading: (count: number) => string
    finished: (done: number, failed: number) => string
    done: string
    retry: string
    cancel: string
    close: string
    fold: string
    unfold: string
}

function Row({
    upload,
    onRetry,
    onCancel,
    words,
}: {
    upload: Upload
    onRetry?: (id: string) => void
    onCancel?: (id: string) => void
    words: UploadTrayWords
}) {
    const locale = useLocale()
    const percent = Math.round((upload.progress ?? 0) * 100)
    return (
        <li className="flex flex-col gap-1.5 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{upload.name}</span>
                {upload.state === 'uploading' && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{percent}%</span>}
                {upload.state === 'done' && (
                    <span className="flex shrink-0 items-center gap-1 text-xs text-good-ink">
                        <Check aria-hidden className="size-3.5" />
                        {words.done}
                    </span>
                )}
                {upload.state === 'failed' && onRetry !== undefined && (
                    <button
                        type="button"
                        className="flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs text-foreground outline-none hover:bg-hover focus-visible:ring-focus focus-visible:ring-ring"
                        onClick={() => onRetry(upload.id)}
                    >
                        <RotateCw aria-hidden className="size-3" />
                        {words.retry}
                    </button>
                )}
                {upload.state === 'uploading' && onCancel !== undefined && (
                    <button
                        type="button"
                        aria-label={`${words.cancel} ${upload.name}`}
                        title={words.cancel}
                        className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-focus focus-visible:ring-ring"
                        onClick={() => onCancel(upload.id)}
                    >
                        <X aria-hidden className="size-3.5" />
                    </button>
                )}
            </div>
            {upload.state === 'uploading' && (
                <div
                    role="progressbar"
                    aria-label={upload.name}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    className="h-1 overflow-hidden rounded-full bg-muted"
                >
                    <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                </div>
            )}
            <div
                className={cn(
                    'flex min-w-0 items-center gap-1.5 text-xs',
                    upload.state === 'failed' ? 'text-critical-ink' : 'text-muted-foreground',
                )}
            >
                {upload.state === 'failed' && <CircleAlert aria-hidden className="size-3.5 shrink-0" />}
                <span className="truncate">
                    {upload.state === 'failed' && upload.error !== undefined
                        ? upload.error
                        : upload.state === 'uploading'
                          ? `${formatSize(Math.round(upload.size * (upload.progress ?? 0)), locale)} / ${formatSize(upload.size, locale)}`
                          : formatSize(upload.size, locale)}
                </span>
            </div>
        </li>
    )
}

export interface UploadTrayProps {
    uploads: readonly Upload[]
    onRetry?: (id: string) => void
    onCancel?: (id: string) => void
    /** Clears the tray. The button shows when every upload is finished. */
    onClear?: () => void
    /** Whether the rows show. Without it, the tray keeps the state itself. */
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    className?: string
    words?: Partial<UploadTrayWords>
}

/**
 * The files in upload, in a card over the corner of the page. The head shows the number of files in
 * progress, or of finished files when none are in progress. Each file has a row with its progress, a
 * done mark, or the reason of its failure and a retry. The head folds the rows, and the close button
 * shows when no file is in progress.
 */
export function UploadTray({
    uploads,
    onRetry,
    onCancel,
    onClear,
    open,
    defaultOpen = true,
    onOpenChange,
    className,
    words: given,
}: UploadTrayProps) {
    const words = useWords(UPLOAD_TRAY_PART, given)
    const [ownOpen, setOwnOpen] = useState(defaultOpen)
    const unfolded = open ?? ownOpen
    const toggle = () => {
        if (open === undefined) setOwnOpen(!unfolded)
        onOpenChange?.(!unfolded)
    }
    const going = uploads.filter((upload) => upload.state === 'uploading')
    const done = uploads.filter((upload) => upload.state === 'done').length
    const failed = uploads.filter((upload) => upload.state === 'failed').length
    const total = uploads.reduce((sum, upload) => sum + upload.size, 0)
    const sent = uploads.reduce(
        (sum, upload) => sum + (upload.state === 'uploading' ? upload.size * (upload.progress ?? 0) : upload.size),
        0,
    )
    return (
        <section
            className={cn(
                'flex w-80 max-w-full flex-col overflow-hidden rounded-surface border border-border-strong bg-popover text-popover-foreground shadow-pop',
                className,
            )}
        >
            <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border pr-1.5 pl-3">
                {going.length > 0 ? (
                    <CloudUpload aria-hidden className="size-4 shrink-0 text-primary-ink" />
                ) : failed > 0 ? (
                    <CircleAlert aria-hidden className="size-4 shrink-0 text-critical-ink" />
                ) : (
                    <Check aria-hidden className="size-4 shrink-0 text-good-ink" />
                )}
                <h2 className="ml-1 min-w-0 flex-1 truncate text-sm font-medium">
                    {going.length > 0 ? words.uploading(going.length) : words.finished(done, failed)}
                </h2>
                <button
                    type="button"
                    aria-expanded={unfolded}
                    aria-label={unfolded ? words.fold : words.unfold}
                    title={unfolded ? words.fold : words.unfold}
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-focus focus-visible:ring-ring"
                    onClick={toggle}
                >
                    <ChevronDown aria-hidden className={cn('size-4 transition-transform', !unfolded && 'rotate-180')} />
                </button>
                {going.length === 0 && onClear !== undefined && (
                    <button
                        type="button"
                        aria-label={words.close}
                        title={words.close}
                        className="flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-focus focus-visible:ring-ring"
                        onClick={onClear}
                    >
                        <X aria-hidden className="size-4" />
                    </button>
                )}
            </div>
            {going.length > 0 && (
                <div className="h-0.5 shrink-0 bg-muted">
                    <div className="h-full bg-primary" style={{ width: `${total === 0 ? 0 : Math.round((sent / total) * 100)}%` }} />
                </div>
            )}
            {unfolded && (
                <ul className="max-h-[min(24rem,50svh)] divide-y divide-border overflow-y-auto">
                    {uploads.map((upload) => (
                        <Row key={upload.id} upload={upload} onRetry={onRetry} onCancel={onCancel} words={words} />
                    ))}
                </ul>
            )}
        </section>
    )
}

export interface DropZoneWords {
    title: string
    detail: string
}

export interface DropZoneProps extends Pick<UploadOptions, 'accept' | 'maxSize' | 'maxFiles'> {
    /**
     * Called with the dropped files. `checkFiles` puts those that break `accept`, `maxSize` or
     * `maxFiles` in `refused`, each with its reason.
     */
    onFiles: (files: File[], refused: CheckedRefusal[]) => void
    /** The number of files that the app already has, which counts toward `maxFiles`, as in the `FileField` that gets the drop. */
    held?: number
    /** Shows the drop frame, whether a person drags files or not. */
    open?: boolean
    children: ReactNode
    className?: string
    words?: Partial<DropZoneWords>
}

/**
 * An area that takes files that a person drags onto it from the desktop. While files are over it, a
 * dashed frame covers it with a line that tells where they go. On the drop, `onFiles` gets them.
 * `open` shows the frame without a drag.
 *
 * With `accept`, `maxSize` or `maxFiles`, the area checks the files as a `FileField` does. Thus a
 * drop anywhere on a page can go to a field, with the files that it refused. Give both the same
 * limits, and give the files to `value` of the field and the refused ones to its `refused`.
 */
export function DropZone({ onFiles, accept, maxSize, maxFiles, held = 0, open, children, className, words: given }: DropZoneProps) {
    const words = useWords(DROP_ZONE_PART, given)
    const drop = useFileDrop((files) => {
        const checked = checkFiles(files, { accept, maxSize, maxFiles }, held)
        onFiles(checked.taken, checked.refused)
    })
    const shown = open ?? drop.over
    return (
        <div className={cn('relative', className)} {...drop.handlers}>
            {children}
            {shown && (
                <div className="pointer-events-none absolute inset-2 z-20 flex flex-col items-center justify-center gap-2 rounded-surface border-2 border-dashed border-primary bg-primary/8 text-center backdrop-blur-xs">
                    <CloudUpload aria-hidden className="size-8 text-primary-ink" />
                    <p className="text-sm font-medium">{words.title}</p>
                    <p className="text-xs text-muted-foreground">{words.detail}</p>
                </div>
            )}
        </div>
    )
}
