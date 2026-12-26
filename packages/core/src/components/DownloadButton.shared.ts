import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { DownloadButtonWords } from './DownloadButton'

export const DOWNLOAD_BUTTON_WORDS: DownloadButtonWords = {
    download: 'Download',
    progress: (count, total) => `${writeCount(count)} of ${writeCount(total)}`,
    share: (value, edge) =>
        edge === 'low' ? '<1%' : edge === 'high' ? '>99%' : value.toLocaleString('en-US', { style: 'percent', maximumFractionDigits: 0 }),
    running: 'Downloading',
    paused: 'Paused',
    pause: 'Pause the download',
    resume: 'Resume the download',
    cancel: 'Cancel the download',
    kept: 'Kept',
    remove: 'Remove?',
    removeLabel: 'Kept on this device. Remove it',
    removeArmedLabel: 'Press again to remove this download',
}

/** Where a catalog holds a download button's words, and the arguments its phrases name. */
export const DOWNLOAD_BUTTON_PART: WordsPart<DownloadButtonWords> = {
    id: 'downloadButton',
    words: DOWNLOAD_BUTTON_WORDS,
    args: { progress: 'count total', share: 'value edge' },
}

/** A download button's phrases as ICU messages in English, for the catalog. */
export const DOWNLOAD_BUTTON_MESSAGES: WordMessages<DownloadButtonWords> = {
    progress: '{count} of {total}',
    share: '{edge, select, low {<1%} high {>99%} other {{value, number, ::percent}}}',
}

/** The progress of a download, from 0 to 1. It is the given share, or else the count divided by the total. */
export function downloadShare({ value, count, total }: { value?: number; count?: number; total?: number }): number {
    if (value !== undefined) return Math.min(1, Math.max(0, value))
    if (count === undefined || total === undefined || total <= 0) return 0
    return Math.min(1, Math.max(0, count / total))
}
