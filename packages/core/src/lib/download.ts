/** The content of a file for a download: its bytes, its text, or its address (a `data:` or `blob:` URL). */
export type DownloadContent = Blob | string | { href: string }

/** How long a blob address made for a download is kept, in milliseconds, so a large file has time to start. */
const KEPT_FOR = 10_000

/**
 * Gives the person a file to save with the name `name`, as the browser's own download does. Text
 * becomes a file of the type `type`. The default is plain UTF-8 text, and `text/csv;charset=utf-8`
 * is for a table. A blob keeps its own type. `{ href }` gives a file that already has an address,
 * such as the PNG of a chart as a `data:` URL.
 *
 * The function releases a blob address that it made, after enough time for the download to start.
 */
export function download(name: string, content: DownloadContent, type = 'text/plain;charset=utf-8'): void {
    const made = typeof content === 'string' ? new Blob([content], { type }) : content instanceof Blob ? content : null
    const href = made === null ? (content as { href: string }).href : URL.createObjectURL(made)
    const link = document.createElement('a')
    link.href = href
    link.download = name
    link.rel = 'noopener'
    link.hidden = true
    document.body.append(link)
    link.click()
    link.remove()
    if (made !== null) window.setTimeout(() => URL.revokeObjectURL(href), KEPT_FOR)
}

/**
 * Makes a file name from a title. The letters and digits are in lower case, each run of other
 * characters becomes one dash, and `extension` comes after it. The name is `fallback` when the title
 * has no letters or digits.
 */
export function fileName(title: string, extension: string, fallback = 'file'): string {
    const slug = title
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
        .replace(/^-|-$/g, '')
    return `${slug === '' ? fallback : slug}.${extension.replace(/^\./, '')}`
}
