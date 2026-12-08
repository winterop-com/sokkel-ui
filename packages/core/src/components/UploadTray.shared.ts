import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { UploadTrayWords, DropZoneWords } from './UploadTray'

export const UPLOAD_TRAY_WORDS: UploadTrayWords = {
    uploading: (count) => `Uploading ${count.toLocaleString('en-US')} ${count === 1 ? 'file' : 'files'}`,
    finished: (done, failed) =>
        failed === 0
            ? `${writeCount(done)} ${done === 1 ? 'upload' : 'uploads'} done`
            : `${writeCount(done)} done, ${writeCount(failed)} failed`,
    done: 'Done',
    retry: 'Retry',
    cancel: 'Cancel the upload',
    close: 'Close',
    fold: 'Fold the uploads',
    unfold: 'Unfold the uploads',
}

/** Where a catalog holds an upload tray's words, and the arguments its phrases name. */
export const UPLOAD_TRAY_PART: WordsPart<UploadTrayWords> = {
    id: 'uploadTray',
    words: UPLOAD_TRAY_WORDS,
    args: { uploading: 'count', finished: 'done failed' },
}

/** An upload tray's phrases as ICU messages in English, for the catalog. */
export const UPLOAD_TRAY_MESSAGES: WordMessages<UploadTrayWords> = {
    uploading: 'Uploading {count, plural, one {# file} other {# files}}',
    finished: '{failed, plural, =0 {{done, plural, one {# upload done} other {# uploads done}}} other {{done} done, {failed} failed}}',
}

export const DROP_ZONE_WORDS: DropZoneWords = { title: 'Drop to upload', detail: 'The files go into this folder.' }

/** Where a catalog holds a drop zone's words. */
export const DROP_ZONE_PART: WordsPart<DropZoneWords> = { id: 'dropZone', words: DROP_ZONE_WORDS }
