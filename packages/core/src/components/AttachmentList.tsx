import { AudioLines, Download, FileText, Film, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import type { DragData } from './DragDrop'
import { DRAG_GROUP, DragSource, DragSourceGrip, GRIP_ON_HOVER } from './DragSource'
import { AudioPlayer } from './media/AudioPlayer'
import { VideoPlayer, type VideoPlayerWords } from './media/VideoPlayer'
import { ProgressRing } from './ui/progress-ring'
import { Spinner } from './ui/spinner'
import {
    Attachment,
    AttachmentAction,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
    AttachmentTrigger,
} from './ui/attachment'
import { useWords, type WordMessages, type WordsPart } from '../lib/words'

/** One file in an attachment list. */
export interface AttachmentFile {
    id: string
    name: string
    /** A short fact under the name: `CSV, 2.1 MB`. */
    detail?: ReactNode
    /** The glyph in the tile; a document by default. */
    icon?: ReactNode
    /** A picture for the tile instead of the glyph, for an image. */
    image?: string
    /** A recording plays in one line under its name, and a video in the library's player; a file by default. */
    kind?: 'file' | 'audio' | 'video'
    /** The recording or the video to play. */
    src?: string
    /** A recording's levels from start to end, each from 0 to 1, drawn as its scrubber. */
    waveform?: readonly number[]
    /** A recording's length in seconds, shown before it has loaded. */
    duration?: number
    /**
     * Still on its way up: the tile takes a spinner, or a ring filled to `progress` when that is
     * known, and the name dims. A recording or a video plays only once it is up.
     */
    uploading?: boolean
    /** How much has gone up, from 0 to 1. */
    progress?: number
}

export interface AttachmentListWords {
    /** The remove button's accessible name. */
    remove: (name: string) => string
    /** The cancel button's accessible name, on a file still uploading when `onCancel` is given. */
    cancel: (name: string) => string
    /** The players' words, for a recording or a video: play, pause, seek, speed, captions, fullscreen and the rest. */
    player: Partial<VideoPlayerWords>
    /** Said for a file still uploading. */
    uploading: string
    /** A file's grip, with `drag`: what the keyboard picks the file up by. */
    drag: (name: string) => string
    /** The name of the press on a file's tile that opens it, with `onOpen`. */
    open: (name: string) => string
    /** The download button's accessible name, with `onDownload`. */
    download: (name: string) => string
}

export const ATTACHMENT_LIST_WORDS: AttachmentListWords = {
    remove: (name) => `Remove ${name}`,
    cancel: (name) => `Cancel upload ${name}`,
    player: {},
    uploading: 'Uploading',
    drag: (name) => `Drag ${name}`,
    open: (name) => `Open ${name}`,
    download: (name) => `Download ${name}`,
}

/** Where a catalog holds an attachment list's words, and the arguments its phrases name; its players' are the video player's own. */
export const ATTACHMENT_LIST_PART: WordsPart<AttachmentListWords> = {
    id: 'attachmentList',
    words: ATTACHMENT_LIST_WORDS,
    args: { remove: 'name', cancel: 'name', drag: 'name', open: 'name', download: 'name' },
}

/** An attachment list's phrases as ICU messages in English, for the catalog. */
export const ATTACHMENT_LIST_MESSAGES: WordMessages<AttachmentListWords> = {
    remove: 'Remove {name}',
    cancel: 'Cancel upload {name}',
    drag: 'Drag {name}',
    open: 'Open {name}',
    download: 'Download {name}',
}

/** A file's drag with a small card at the pointer, unless its data says otherwise. */
const withCompact = (drag: DragData | undefined): DragData | undefined => (drag === undefined ? undefined : { compact: true, ...drag })

/** What an uploading file says under its name: its share done, or Uploading. */
function uploadNote(file: AttachmentFile, words: AttachmentListWords): string {
    if (file.progress === undefined) return words.uploading
    return `${words.uploading} · ${String(Math.round(Math.min(1, Math.max(0, file.progress)) * 100))}%`
}

export interface AttachmentListProps {
    files: readonly AttachmentFile[]
    /** Removes a file by its id; no remove buttons without it. */
    onRemove?: (id: string) => void
    /** Stops a file's upload and drops it; a file still uploading has no button without it. */
    onCancel?: (id: string) => void
    /** Opens a file by its id, as a press on its tile; a file still uploading and a recording do not open. */
    onOpen?: (id: string) => void
    /** Saves a file by its id, from a download button on its tile; a file still uploading has none. */
    onDownload?: (id: string) => void
    size?: 'default' | 'sm' | 'xs'
    /**
     * What a file carries when it is dragged to a target elsewhere on the page, such as onto another
     * conversation; a file with none, one still uploading and a video in its player do not drag.
     */
    drag?: (file: AttachmentFile) => DragData | undefined
    words?: Partial<AttachmentListWords>
    className?: string
}

/**
 * Files attached to a letter or a message, each an `Attachment` with its tile, name and detail, in
 * a row that wraps onto more lines when it runs out of room, so every file stays in view. With
 * `onRemove` each file gets a remove button, for files waiting to be sent. Inside an end-aligned
 * `Message` it lines up with the bubble.
 *
 * A recording (`kind: 'audio'`) plays in place, in one line under its name, and a video in the
 * library's player, at the width of a message; a video waiting to be sent stays a tile, so it can
 * be removed.
 *
 * A file with `uploading` shows a spinner in its tile, or a ring when its `progress` is known, and
 * says how far it has got under its name. It takes a cancel button only with `onCancel`, never
 * the remove button.
 *
 * With `onOpen` a press on a file's tile opens it, as the app shows it: a preview, a viewer, a
 * new tab. With `onDownload` each file takes a download button before its remove button. Neither
 * reaches a file still uploading, nor `onOpen` a recording, which plays in place.
 *
 * With `drag` a file drags as a whole to a target elsewhere on the page, and from the keyboard by
 * the grip at its end, shown on hover or focus; a recording's player keeps its own press.
 */
export function AttachmentList({
    files,
    onRemove,
    onCancel,
    onOpen,
    onDownload,
    size = 'sm',
    drag,
    words: given,
    className,
}: AttachmentListProps) {
    const words = useWords(ATTACHMENT_LIST_PART, given)
    return (
        <ul data-slot="attachment-list" className={cn('flex min-w-0 flex-wrap items-stretch gap-2', className)}>
            {files.map((file) => {
                const uploading = file.uploading === true
                const drop = uploading ? onCancel : onRemove
                const video = file.kind === 'video' && file.src !== undefined && onRemove === undefined && !uploading
                const audio = file.kind === 'audio' && file.src !== undefined && !uploading
                const opens = onOpen !== undefined && !uploading && !audio
                const above = opens && 'relative z-20'
                const glyph =
                    file.kind === 'audio' ? (
                        <AudioLines aria-hidden />
                    ) : file.kind === 'video' ? (
                        <Film aria-hidden />
                    ) : (
                        <FileText aria-hidden />
                    )
                return (
                    <li key={file.id} className={cn('flex min-w-0', video && 'w-full max-w-sm')}>
                        {video && file.src !== undefined ? (
                            <VideoPlayer src={file.src} title={file.name} preload="metadata" words={words.player} />
                        ) : (
                            <DragSource drag={uploading ? undefined : withCompact(drag?.(file))}>
                                {(source) => (
                                    <Attachment
                                        ref={source.ref}
                                        {...source.press}
                                        size={size}
                                        data-dragging={source.dragging || undefined}
                                        className={cn(DRAG_GROUP, 'min-w-0', audio && 'w-80 max-w-full', source.dragging && 'opacity-40')}
                                    >
                                        {opens && (
                                            <AttachmentTrigger
                                                aria-label={words.open(file.name)}
                                                title={words.open(file.name)}
                                                className="rounded-surface"
                                                onClick={() => onOpen?.(file.id)}
                                            />
                                        )}
                                        <AttachmentMedia variant={file.image === undefined || uploading ? 'icon' : 'image'}>
                                            {uploading ? (
                                                file.progress === undefined ? (
                                                    <Spinner aria-label={words.uploading} />
                                                ) : (
                                                    <ProgressRing value={file.progress} label={words.uploading} />
                                                )
                                            ) : file.image === undefined ? (
                                                (file.icon ?? glyph)
                                            ) : (
                                                <img src={file.image} alt="" />
                                            )}
                                        </AttachmentMedia>
                                        <AttachmentContent>
                                            <AttachmentTitle className={cn(uploading && 'text-muted-foreground')}>
                                                {file.name}
                                            </AttachmentTitle>
                                            {uploading ? (
                                                <AttachmentDescription className="tabular-nums">
                                                    {uploadNote(file, words)}
                                                </AttachmentDescription>
                                            ) : audio && file.src !== undefined ? (
                                                <div data-no-drag>
                                                    <AudioPlayer
                                                        src={file.src}
                                                        waveform={file.waveform}
                                                        duration={file.duration}
                                                        label={file.name}
                                                        words={words.player}
                                                        className="mt-1 -ml-1"
                                                    />
                                                </div>
                                            ) : (
                                                file.detail !== undefined && <AttachmentDescription>{file.detail}</AttachmentDescription>
                                            )}
                                        </AttachmentContent>
                                        <DragSourceGrip
                                            source={source}
                                            size="icon-xs"
                                            label={words.drag(file.name)}
                                            className={cn('self-center', GRIP_ON_HOVER, above)}
                                        />
                                        {onDownload !== undefined && !uploading && (
                                            <AttachmentAction
                                                aria-label={words.download(file.name)}
                                                title={words.download(file.name)}
                                                className={cn(above)}
                                                onClick={() => onDownload(file.id)}
                                            >
                                                <Download aria-hidden />
                                            </AttachmentAction>
                                        )}
                                        {drop !== undefined && (
                                            <AttachmentAction
                                                aria-label={uploading ? words.cancel(file.name) : words.remove(file.name)}
                                                className={cn(above)}
                                                onClick={() => drop(file.id)}
                                            >
                                                <X aria-hidden />
                                            </AttachmentAction>
                                        )}
                                    </Attachment>
                                )}
                            </DragSource>
                        )}
                    </li>
                )
            })}
        </ul>
    )
}
