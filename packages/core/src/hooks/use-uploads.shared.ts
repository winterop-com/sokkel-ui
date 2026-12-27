import type { Upload } from '../lib/uploads'
import type { AttachmentFile } from '../components/AttachmentList'
import { formatSize } from '../components/FileList.shared'
import type { ComposerAttachment } from '../components/Composer'

export { accepts, UPLOAD_WORDS } from '../lib/uploads'

/**
 * An upload in the form that `AttachmentList` draws: in upload with its progress, complete with its
 * size, or failed. `locale` gives the decimal mark of the size.
 */
export function attachmentOf(upload: Upload, failed: string, locale?: string): AttachmentFile {
    const uploading = upload.state === 'uploading'
    return {
        id: upload.id,
        name: upload.file.name,
        detail: upload.state === 'failed' ? failed : formatSize(upload.file.size, locale),
        uploading,
        progress: uploading ? upload.progress : undefined,
    }
}

/**
 * An attachment in the form that `Composer` lists: a picture is an image, a recording or a video
 * can play, and any other is a file.
 */
export function composerFileOf(file: AttachmentFile): ComposerAttachment {
    return {
        id: file.id,
        name: file.name,
        kind: file.image !== undefined ? 'image' : (file.kind ?? 'file'),
        url: file.image ?? file.src,
        detail: typeof file.detail === 'string' ? file.detail : undefined,
        uploading: file.uploading,
        progress: file.progress,
        waveform: file.waveform,
        duration: file.duration,
    }
}
