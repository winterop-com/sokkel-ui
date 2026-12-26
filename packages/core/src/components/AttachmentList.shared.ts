import type { WordsPart, WordMessages } from '../lib/words'
import type { AttachmentListWords } from './AttachmentList'

export const ATTACHMENT_LIST_WORDS: AttachmentListWords = {
    remove: (name) => `Remove ${name}`,
    cancel: (name) => `Cancel upload ${name}`,
    player: {},
    uploading: 'Uploading',
    drag: (name) => `Drag ${name}`,
    open: (name) => `Open ${name}`,
    download: (name) => `Download ${name}`,
}

/**
 * Where a catalog holds an attachment list's words, and the arguments its phrases name. The words
 * of its players are those of the video player.
 */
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
