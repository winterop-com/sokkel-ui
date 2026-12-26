'use client'

import { AudioLines, Download, FileText, Film, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import type { DragData } from './DragDrop'
import { DragSource, DragSourceGrip } from './DragSource'
import { DRAG_GROUP, GRIP_ON_HOVER } from './DragSource.shared'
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
import { useWords } from '../lib/words'
import { ATTACHMENT_LIST_PART } from './AttachmentList.shared'

export { ATTACHMENT_LIST_MESSAGES, ATTACHMENT_LIST_PART, ATTACHMENT_LIST_WORDS } from './AttachmentList.shared'

/** One file in an attachment list. */
export interface AttachmentFile {
    id: string
    name: string
    /** A short fact under the name: `CSV, 2.1 MB`. */
    detail?: ReactNode
    /** The icon in the tile. The default is a document. */
    icon?: ReactNode
    /** A picture for the tile in place of the icon, for an image. */
    image?: string
    /**
     * The type of the file. An audio file plays in one line under its name, and a video plays in the
     * library's player. The default is `file`.
     */
    kind?: 'file' | 'audio' | 'video'
    /** The recording or the video to play. */
    src?: string
    /** The levels of a recording from start to end, each from 0 to 1. They draw its scrubber. */
    waveform?: readonly number[]
    /** The length of a recording in seconds, which shows before the recording loads. */
    duration?: number
    /**
     * The upload is still in progress. The tile shows a spinner, or a ring filled to `progress` when
     * that is known, and the name is dim. A recording or a video plays only after the upload.
     */
    uploading?: boolean
    /** The part of the file that is uploaded, from 0 to 1. */
    progress?: number
}

export interface AttachmentListWords {
    /** The remove button's accessible name. */
    remove: (name: string) => string
    /** The cancel button's accessible name, on a file in upload when the app gives `onCancel`. */
    cancel: (name: string) => string
    /** The words of the players for a recording or a video: play, pause, seek, speed, captions, fullscreen and the others. */
    player: Partial<VideoPlayerWords>
    /** The text for a file in upload. */
    uploading: string
    /** The name of a file's grip, with `drag`. The grip lets the keyboard pick up the file. */
    drag: (name: string) => string
    /** The name of the control on a file's tile that opens the file, with `onOpen`. */
    open: (name: string) => string
    /** The download button's accessible name, with `onDownload`. */
    download: (name: string) => string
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
    /** Removes a file by its id. Without it there are no remove buttons. */
    onRemove?: (id: string) => void
    /** Stops the upload of a file and removes the file. Without it, a file in upload has no button. */
    onCancel?: (id: string) => void
    /** Opens a file by its id, on a press on its tile. A file in upload and a recording do not open. */
    onOpen?: (id: string) => void
    /** Saves a file by its id, from a download button on its tile. A file in upload has no such button. */
    onDownload?: (id: string) => void
    size?: 'md' | 'sm' | 'xs'
    /**
     * The data of a file that the user drags to a target elsewhere on the page, such as another
     * conversation. These do not drag: a file without data, a file in upload, and a video in its
     * player.
     */
    drag?: (file: AttachmentFile) => DragData | undefined
    words?: Partial<AttachmentListWords>
    className?: string
}

/**
 * The files attached to a letter or a message. Each one is an `Attachment` with its tile, name and
 * detail. The row wraps onto more lines when it has no more space, so every file stays in view. With
 * `onRemove` each file has a remove button, for files that are not sent yet. Inside an end-aligned
 * `Message`, the list aligns with the bubble.
 *
 * A recording (`kind: 'audio'`) plays in place, in one line under its name. A video plays in the
 * library's player, at the width of a message. A video that is not sent yet stays a tile, so that
 * the user can remove it.
 *
 * A file with `uploading` shows a spinner in its tile, or a ring when its `progress` is known. The
 * text under its name gives the progress. It has a cancel button only with `onCancel`, and never the
 * remove button.
 *
 * With `onOpen`, a press on a file's tile opens the file in the app's own way: a preview, a viewer
 * or a new tab. With `onDownload`, each file has a download button before its remove button. A file
 * in upload has neither. `onOpen` also does not apply to a recording, because it plays in place.
 *
 * With `drag`, the user can drag a full file to a target elsewhere on the page. From the keyboard,
 * the user drags it by the grip at its end, which shows on hover or focus. A press on the player of
 * a recording does not start a drag.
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
                                            size="xs"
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
