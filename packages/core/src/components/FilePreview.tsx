'use client'

import { useMemo, useSyncExternalStore, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Code } from './Code'
import { DataTable, type DataColumn } from './DataTable'
import { FileTypeIcon, type FileKind } from './FileList'
import { ImageLightbox } from './ImageLightbox'
import { CHECKERED_GROUND } from './ImageLightbox.shared'
import { JsonTree } from './JsonTree'
import { TextLink } from './TextLink'
import { useWords } from '../lib/words'
import { FILE_PREVIEW_PART, framable, parseCsv } from './FilePreview.shared'

export { FILE_PREVIEW_MESSAGES, FILE_PREVIEW_PART, FILE_PREVIEW_WORDS, framable, parseCsv } from './FilePreview.shared'

export type { FileKind } from './FileList'

export interface FilePreviewWords {
    /** The text under a table that shows all its rows, or the first `shown` of them. `all` tells which. */
    rows: (shown: number, total: number, all: boolean) => string
    /** The text under a table that stops at `maxRows`, when the total number of rows is not counted. */
    firstRows: (shown: number) => string
    unreadable: string
    none: string
    /** The text above a file longer than `maxLength`, which shows only its start. */
    cut: string
    /** The link under a PDF, and in its fallback, that opens the PDF in a new tab. */
    open: string
    /** The text in place of a PDF when the browser has no viewer of its own, as on most phones. */
    noViewer: string
}

const NUMBER = /^-?[\d.,]+$/

/** One line of a CSV, keyed by its place among the lines. */
interface CsvLine {
    at: number
    cells: readonly string[]
}

function CsvTable({ text, cut, maxRows, words }: { text: string; cut: boolean; maxRows: number; words: FilePreviewWords }) {
    // One row past the head and the rows shown says whether more follow, without reading the rest.
    const parsed = parseCsv(text, maxRows + 2)
    const read = cut && parsed.length < maxRows + 2 ? parsed.slice(0, -1) : parsed
    const [head = [], ...body] = read
    const more = body.length > maxRows || cut
    const shown: CsvLine[] = body.slice(0, maxRows).map((cells, at) => ({ at, cells }))
    // A column whose every filled cell is a number lines up at its end.
    const columns: DataColumn<CsvLine>[] = head.map((name, index) => ({
        id: String(index),
        header: name,
        width: 'minmax(7rem,1fr)',
        align:
            shown.some((line) => (line.cells[index] ?? '') !== '') &&
            shown.every((line) => (line.cells[index] ?? '') === '' || NUMBER.test(line.cells[index] ?? ''))
                ? 'end'
                : 'start',
        cell: (line) => line.cells[index],
    }))
    return (
        <DataTable
            columns={columns}
            rows={shown}
            rowKey={(line) => String(line.at)}
            variant="list"
            stackBelow={false}
            foot={
                <span className="font-mono text-xs">
                    {more ? words.firstRows(shown.length) : words.rows(shown.length, body.length, shown.length === body.length)}
                </span>
            }
        />
    )
}

function Json({ text, cut, room, words }: { text: string; cut: boolean; room: string; words: FilePreviewWords }) {
    // Read once per text, not each time the parent draws: a file may be a megabyte of JSON.
    const read = useMemo((): { value: unknown } | null => {
        if (cut) return null
        try {
            return { value: JSON.parse(text) as unknown }
        } catch {
            return null
        }
    }, [text, cut])
    if (read === null) {
        return (
            <div className={cn('flex flex-col gap-2', room === FILL && FILL)}>
                {!cut && <p className="text-xs text-muted-foreground">{words.unreadable}</p>}
                <Code value={text} language={cut ? 'json' : undefined} size="sm" className={room} />
            </div>
        )
    }
    return (
        <div className={cn('overflow-auto rounded-surface border border-border-strong bg-card p-3 font-mono text-xs', room)}>
            <JsonTree value={read.value} />
        </div>
    )
}

/** Whether the browser shows a PDF itself: true on a server and where it does not say. */
function usePdfViewer(): boolean {
    return useSyncExternalStore(
        () => () => undefined,
        () => (navigator as { pdfViewerEnabled?: boolean }).pdfViewerEnabled !== false,
        () => true,
    )
}

/** A PDF in the browser's own viewer, with a link that opens it in a new tab, or the link alone where it has none. */
function Pdf({ name, src, fill, words }: { name: string; src: string; fill: boolean; words: FilePreviewWords }) {
    const viewer = usePdfViewer()
    const link = (
        <TextLink href={src} external variant="aside" className="text-xs">
            {words.open}
        </TextLink>
    )
    if (!viewer) {
        return (
            <div className="flex flex-col items-center gap-2 rounded-surface border border-dashed border-border-strong px-4 py-8 text-center text-sm text-muted-foreground">
                <FileTypeIcon kind="pdf" className="size-8 stroke-[1.25]" />
                {words.noViewer}
                {link}
            </div>
        )
    }
    return (
        <div className={cn('flex flex-col overflow-hidden rounded-surface border border-border-strong', fill ? FILL : undefined)}>
            {/* No sandbox: a sandboxed frame shows no PDF in Chromium. `framable` lets only a relative, http(s) or blob URL in. */}
            <iframe
                src={src}
                title={name}
                referrerPolicy="no-referrer"
                className={cn('block w-full border-0 bg-muted', fill ? FILL : 'h-[28rem]')}
            />
            <div className="flex shrink-0 justify-end border-t border-border px-3 py-1.5">{link}</div>
        </div>
    )
}

/** The room a JSON or text body takes: up to 28rem, scrolling past it, or its container's height. */
const CAPPED = 'max-h-[28rem]'
const FILL = 'min-h-0 flex-1'

export interface FilePreviewProps {
    name: string
    kind: FileKind
    /**
     * The address or data URI of an image, or the address of a PDF. A PDF shows in a frame without
     * a sandbox, because the browser's viewer needs that. Thus its URL must be relative, http(s) or
     * blob, and any other URL shows no preview. The server must send the PDF as `application/pdf`,
     * and nobody must be able to make the page's own origin serve it as HTML. For a file that a
     * person uploaded, the safest address is a blob URL made from its bytes with
     * `type: 'application/pdf'`.
     */
    src?: string
    /** The contents of a table, or of a JSON, text or code file. */
    text?: string
    /** The language for the highlighting of text or code. Without it, the extension of the name decides, or the full name of a file such as `Dockerfile`. */
    language?: string
    /** The number of CSV rows that the table shows. The preview does not read the rest of the file. */
    maxRows?: number
    /**
     * The maximum number of characters of `text` to read. The default is 1,000,000. A longer file
     * shows only its start, with JSON as text, and a note that it is cut.
     */
    maxLength?: number
    /** Makes JSON, text and code fill the container's height and scroll in it. Without it, they stop at 28rem. */
    fill?: boolean
    /** The content for a kind with no preview. */
    fallback?: ReactNode
    className?: string
    words?: Partial<FilePreviewWords>
}

/**
 * The contents of a file, drawn for the kind of the file. Each kind has its own look:
 * - An image shows in full on a checkered background. A press opens it in full screen with zoom, as
 *   `ImageLightbox` does.
 * - A PDF shows in the browser's own viewer, 28rem tall, with a link that opens it in a new tab.
 *   Only the link shows when the browser has no viewer, as on most phones.
 * - A CSV shows as a small table of its first rows.
 * - JSON shows as a tree that a person can open, and text or code shows with highlighting. Both are
 *   up to 28rem tall and scroll past that.
 * - All other kinds show their icon and a text that there is no preview.
 *
 * With `fill`, a PDF, JSON, text and code fill the container. The preview reads only the first
 * `maxLength` characters.
 */
export function FilePreview({
    name,
    kind,
    src,
    text: whole,
    language,
    maxRows = 12,
    maxLength = 1_000_000,
    fill = false,
    fallback,
    className,
    words: given,
}: FilePreviewProps) {
    const words = useWords(FILE_PREVIEW_PART, given)
    const cut = whole !== undefined && whole.length > maxLength
    const text = cut ? whole.slice(0, maxLength) : whole
    const room = fill ? FILL : CAPPED
    const body = (() => {
        if (kind === 'image' && src !== undefined) {
            return (
                <div
                    className={cn(
                        'flex items-center justify-center overflow-hidden rounded-surface border border-border-strong has-[:focus-visible]:ring-focus has-[:focus-visible]:ring-ring',
                        CHECKERED_GROUND,
                    )}
                >
                    <ImageLightbox src={src} alt={name} checkered className="block max-h-[28rem] max-w-full rounded-none object-contain" />
                </div>
            )
        }
        if (kind === 'pdf' && src !== undefined && framable(src)) return <Pdf name={name} src={src} fill={fill} words={words} />
        if (kind === 'table' && text !== undefined) return <CsvTable text={text} cut={cut} maxRows={maxRows} words={words} />
        if (kind === 'json' && text !== undefined) return <Json text={text} cut={cut} room={room} words={words} />
        if ((kind === 'text' || kind === 'code') && text !== undefined) {
            return (
                <Code
                    value={text}
                    language={language ?? /\.(\w+)$/.exec(name)?.[1] ?? name}
                    title={name}
                    size="sm"
                    lineNumbers
                    className={room}
                />
            )
        }
        return (
            fallback ?? (
                <div className="flex flex-col items-center gap-2 rounded-surface border border-dashed border-border-strong px-4 py-8 text-center text-sm text-muted-foreground">
                    <FileTypeIcon kind={kind} className="size-8 stroke-[1.25]" />
                    {words.none}
                </div>
            )
        )
    })()
    return (
        <div className={cn('min-w-0', fill && 'flex h-full min-h-0 flex-col', className)}>
            {cut && kind !== 'table' && <p className="mb-2 text-xs text-muted-foreground">{words.cut}</p>}
            {body}
        </div>
    )
}
