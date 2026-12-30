'use client'

import { Camera, CircleAlert, CloudUpload, FileText, Paperclip, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { useFileDrop } from '../hooks/use-file-drop'
import { cn } from '../lib/cn'
import { acceptList, checkFiles, type CheckedRefusal, type RefusalReason } from '../lib/uploads'
import { AttachmentList, type AttachmentFile, type AttachmentListWords } from './AttachmentList'
import { ATTACHMENT_LIST_WORDS } from './AttachmentList.shared'
import { Chip } from './Chip'
import { Field, type FieldWords, type IssuePlacement } from './Field'
import { describedBy } from './Field.shared'
import { formatSize } from './FileList.shared'
import type { Issue } from './IssueMark'
import { Button } from './ui/button'
import { ProgressRing } from './ui/progress-ring'
import { Spinner } from './ui/spinner'
import { useLocale, useWords } from '../lib/words'
import { FILE_FIELD_PART, cameraAccept, disjunction, limitsText, refusalText, typeNames } from './FileField.shared'

export {
    FILE_FIELD_MESSAGES,
    FILE_FIELD_PART,
    FILE_FIELD_WORDS,
    cameraAccept,
    limitsText,
    refusalText,
    typeNames,
    checkFiles,
} from './FileField.shared'

export { type CheckedFiles, type CheckedRefusal, type RefusalReason } from '../lib/uploads'

/** A file the field did not take, and why. */
export interface FileRefusal {
    file: File
    reason: RefusalReason
    /** The reason in words, as the field shows it: "too large: 12 MB, at most 10 MB". */
    message: string
}

/** The words of a file field. */
export interface FileFieldWords extends FieldWords {
    /** The button that opens the picker. The argument is whether the field takes more than one file. */
    choose: (many: boolean) => string
    /** The button that opens the camera, on a touch screen. */
    photo: string
    /** The text in the zone that asks for files. The argument is whether the field takes more than one file. */
    drop: (many: boolean) => string
    /** The text over the zone while a person drags files over it. */
    dropping: string
    /** A family of types in `accept`, such as `image/*`: "image files". */
    family: (family: string) => string
    /** The accepted types as one phrase: "CSV or YAML". */
    either: (types: readonly string[]) => string
    /** The size limit under the zone. `each` is true when the field takes more than one file, and the limit is then for each file. */
    sizeLimit: (limit: string, each: boolean) => string
    /** The count limit under the zone. */
    countLimit: (limit: number) => string
    /** The refusal of a file whose type the field does not take. */
    type: (types: string) => string
    /** The refusal of a file larger than the limit, with its size and the limit. */
    size: (size: string, limit: string) => string
    /** The refusal of a file above the count limit. */
    count: (limit: number) => string
    /** The button that dismisses a refused file. */
    dismiss: (name: string) => string
    /** The words of the chosen files: remove, cancel and uploading. */
    files: Partial<AttachmentListWords>
}

/** The limits that the field applies to files. */
export interface FileLimits {
    /** The accepted types in words, such as "CSV or YAML". */
    types?: string
    maxSize?: number
    maxFiles?: number
}

/** Pictures of the image files among `files`, made once per file and let go when the file leaves or the field unmounts. */
function usePreviews(files: readonly File[], on: boolean): ReadonlyMap<File, string> {
    const made = useRef(new Map<File, string>())
    const [previews, setPreviews] = useState<ReadonlyMap<File, string>>(new Map())
    useEffect(() => {
        const kept = made.current
        let changed = false
        for (const [file, url] of kept) {
            if (on && files.includes(file)) continue
            URL.revokeObjectURL(url)
            kept.delete(file)
            changed = true
        }
        if (on) {
            for (const file of files) {
                if (!file.type.startsWith('image/') || kept.has(file)) continue
                kept.set(file, URL.createObjectURL(file))
                changed = true
            }
        }
        if (changed) setPreviews(new Map(kept))
    }, [files, on])
    useEffect(() => {
        const kept = made.current
        return () => {
            for (const url of kept.values()) URL.revokeObjectURL(url)
            kept.clear()
        }
    }, [])
    return previews
}

/** A stable id per file, for the list's keys and its remove buttons. */
function useFileIds() {
    const [ids] = useState(() => ({ of: new WeakMap<File, string>(), count: 0 }))
    return (file: File) => {
        let id = ids.of.get(file)
        if (id === undefined) {
            ids.count += 1
            id = `file-${String(ids.count)}`
            ids.of.set(file, id)
        }
        return id
    }
}

/** A file that the field already has on the server, such as an attachment of a record that a person edits. */
export interface StoredFile {
    id: string
    name: string
    /** Its size in bytes, shown beside its name. */
    size?: number
    /** A picture of the file, if it is an image. */
    image?: string
}

/**
 * How a file field looks. `zone` is a zone where a person drops files, with the files in a list
 * under it. `compact` is a button with the files as chips beside it, for a message that a person
 * writes.
 */
export type FileFieldVariant = 'zone' | 'compact'

export interface FileFieldProps {
    id: string
    label: string
    /** A short note beside the label. */
    hint?: string
    /** A sentence between the label and the zone that explains the question. */
    description?: ReactNode
    /** A sentence under the zone. */
    help?: ReactNode
    required?: boolean
    /** Why the files are refused, as one critical issue, such as an empty field that is required. */
    error?: string | null
    issues?: readonly Issue[]
    /**
     * Where the issues show. `mark`, the default, puts them behind the issue mark at the zone's
     * end. `below` puts them as lines under the zone, in their ink, with the refused files.
     */
    issuePlacement?: IssuePlacement
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    /** The chosen files. */
    value: readonly File[]
    onValueChange: (files: File[]) => void
    /**
     * The files that the field takes, in the format of a file input's `accept`: MIME types
     * (`image/png`), families (`image/*`) and extensions (`.csv`). Give a list or a comma-separated
     * string. Without it, the field takes all files.
     */
    accept?: string | readonly string[]
    /** The words for the accepted types under the zone and in a refusal. Without it, the field makes them from `accept`. */
    types?: string
    /** The size of the largest file that the field takes, in bytes. */
    maxSize?: number
    /** The maximum number of files. With 1, a new file replaces the current one. */
    maxFiles?: number
    /** The uploaded share of a file, from 0 to 1, while the app sends it. It is undefined for a file without an upload in progress. */
    progress?: (file: File) => number | undefined
    /** Shows a picture of each chosen image file. The default is on. */
    previews?: boolean
    /** Called with the files that a pick or a drop refused, and the reasons. */
    onRefuse?: (refused: FileRefusal[]) => void
    /** Files that the field already has. They are listed before the new files and count toward `maxFiles`. */
    stored?: readonly StoredFile[]
    /** Removes a stored file. With `maxFiles` of 1, the choice of a new file also removes it. */
    onRemoveStored?: (id: string) => void
    /** Stops the upload of a file. During an upload, it replaces the removal of the file. */
    onCancel?: (file: File) => void
    /** Why the upload of a file failed, shown in place of its size. It returns undefined for a file that did not fail. */
    failed?: (file: File) => string | undefined
    /** Files shown as refused on the first render, for a static view of a refusal. */
    defaultRefused?: readonly CheckedRefusal[]
    /**
     * The files shown as refused, when the app controls them with `onRefusedChange`. Use it when a
     * page-wide `DropZone` passes a drop and its refusals to the field. Use it also when a server
     * refuses a file that the field took. A refusal with a `message` shows that text.
     */
    refused?: readonly CheckedRefusal[]
    /** Called when the refused files change, after a pick or a drop on the field, or when a person dismisses one. */
    onRefusedChange?: (refused: CheckedRefusal[]) => void
    disabled?: boolean
    /**
     * On a touch screen, adds a button to take a photo beside the button to choose a file. It shows
     * only when the field takes images (`accept` empty, `image/*`, or JPEG). `environment` (or
     * `true`, the default) opens the camera that faces away, and `user` opens the camera that faces
     * the person. `false` adds no button.
     */
    camera?: boolean | 'user' | 'environment'
    /** `zone` by default. `compact` is an attach button with the files as chips. */
    variant?: FileFieldVariant
    /** Classes for the field, such as its span in a grid. */
    className?: string
    words?: Partial<FileFieldWords>
}

/**
 * A field that takes files, with a zone where a person drops them and a button that opens the
 * picker. Under the zone it shows the limits: the types in `accept`, `maxSize` and `maxFiles`.
 *
 * The field does not take a file that breaks a limit. It shows the file under the zone with the
 * reason ("too large: 12 MB, at most 10 MB"). The file stays there until a person dismisses it or
 * adds other files. Below that, it lists the files that it took. Each one has its size, a picture
 * when it is an image, and a remove button.
 *
 * It is in a `Field` like the other inputs, with its label, description, help and issue mark. With
 * `issuePlacement="below"`, its issues are lines under the zone. The label names the button. With
 * `maxFiles` of 1, a new file replaces the current one.
 *
 * On a touch screen, a person cannot drop files, so the zone does not show "Drop a file here". If
 * the field takes images, the zone has a button to take a photo beside the button to choose a file
 * (`camera`).
 *
 * The field contains `File`s and does not send them. An app that sends each file when a person
 * chooses it gives the progress of the upload through `progress`. The list then draws a ring for
 * the file, and the file's button cancels the upload (`onCancel`). `useUploads` runs such uploads,
 * and `useAttachmentField` connects both to the field.
 *
 * If the field already has files, for example when a person edits a record, give them as `stored`.
 * The list shows them first, and `onRemoveStored` removes them.
 *
 * With `refused` and `onRefusedChange`, the app controls the refused files. Use them for a
 * page-wide `DropZone` with the field's limits: the field then gets the dropped files and also the
 * refused ones. If a server refuses a file, the field shows it under the zone in the app's words (a
 * refusal's `message`).
 *
 * `variant="compact"` is small, for a message that a person writes. It is a button with a
 * paperclip, which the label names, and a row of chips after it for the files. Each chip shows the
 * file's size on hover and has a remove button. During an upload, the chip has a cancel button with
 * a spinner or a ring. A person can also drop files on it, and a ring shows around it while the
 * files are over it. A refused file shows under it.
 *
 * The compact field has no `Field` around it, so it does not show the description, the hint and the
 * issues. `help` is the button's tooltip.
 */
export function FileField({
    id,
    label,
    hint,
    description,
    help,
    required,
    error,
    issues = [],
    issuePlacement,
    issueOpen,
    onIssueOpenChange,
    value,
    onValueChange,
    accept,
    types: givenTypes,
    maxSize,
    maxFiles,
    progress,
    previews: showPreviews = true,
    onRefuse,
    stored = [],
    onRemoveStored,
    onCancel,
    failed,
    defaultRefused = [],
    refused: refusedProp,
    onRefusedChange,
    disabled = false,
    camera = true,
    variant = 'zone',
    className,
    words: given,
}: FileFieldProps) {
    const own = useWords(FILE_FIELD_PART)
    const locale = useLocale()
    const words = { ...own, either: (types: readonly string[]) => disjunction(locale).format(types), ...given }
    const picker = useRef<HTMLInputElement>(null)
    const lens = useRef<HTMLInputElement>(null)
    const [ownRefused, setOwnRefused] = useState<readonly CheckedRefusal[]>(defaultRefused)
    const refused = refusedProp ?? ownRefused
    const setRefused = (next: CheckedRefusal[]) => {
        if (refusedProp === undefined) setOwnRefused(next)
        onRefusedChange?.(next)
    }
    const previews = usePreviews(value, showPreviews)
    const idOf = useFileIds()
    const many = maxFiles !== 1
    const names = typeNames(accept, words)
    const limits: FileLimits = { types: givenTypes ?? (names.length === 0 ? undefined : words.either(names)), maxSize, maxFiles }
    const note = limitsText(limits, words, locale)
    const photos = camera === false ? undefined : cameraAccept(accept)
    const shownIssues = issues.length > 0 || (error !== undefined && error !== null)

    const add = (list: readonly File[]) => {
        if (disabled || list.length === 0) return
        const checked = checkFiles(list, { accept, maxSize, maxFiles }, many ? value.length + stored.length : 0)
        setRefused(checked.refused)
        if (checked.refused.length > 0) {
            onRefuse?.(checked.refused.map((one) => ({ ...one, message: refusalText(one.reason, one.file, limits, words, locale) })))
        }
        if (checked.taken.length === 0) return
        if (!many) for (const held of stored) onRemoveStored?.(held.id)
        onValueChange(many ? [...value, ...checked.taken] : checked.taken)
    }
    const STORED = 'stored:'
    const remove = (fileId: string) => {
        if (fileId.startsWith(STORED)) onRemoveStored?.(fileId.slice(STORED.length))
        else onValueChange(value.filter((file) => idOf(file) !== fileId))
    }
    const cancel = (fileId: string) => {
        const file = value.find((one) => idOf(one) === fileId)
        if (file !== undefined && onCancel !== undefined) onCancel(file)
        else remove(fileId)
    }
    const drop = useFileDrop(add, !disabled)
    const over = drop.over
    const listed: AttachmentFile[] = [
        ...stored.map((held) => ({
            id: `${STORED}${held.id}`,
            name: held.name,
            detail: held.size === undefined ? undefined : formatSize(held.size, locale),
            image: held.image,
        })),
        ...value.map((file) => {
            const share = progress?.(file)
            const uploading = share !== undefined && share < 1
            return {
                id: idOf(file),
                name: file.name,
                detail: failed?.(file) ?? formatSize(file.size, locale),
                image: previews.get(file),
                uploading,
                progress: uploading ? share : undefined,
            }
        }),
    ]
    const pickerInput = (
        <input
            ref={picker}
            type="file"
            hidden
            tabIndex={-1}
            multiple={many}
            accept={acceptList(accept).join(',') || undefined}
            disabled={disabled}
            onChange={(event) => {
                add([...(event.target.files ?? [])])
                event.target.value = ''
            }}
        />
    )
    const refusals = refused.length > 0 && (
        // The alert is around the list: on the list itself, its lines would be in no list.
        <div role="alert" className="min-w-0">
            <ul className="flex min-w-0 flex-col gap-1">
                {refused.map((one, index) => (
                    <li key={`${one.file.name}-${String(index)}`} className="flex min-w-0 items-start gap-2 text-help">
                        <CircleAlert aria-hidden className="mt-0.75 size-3.5 shrink-0 text-critical-ink" />
                        <span className="min-w-0 flex-1 text-pretty">
                            <span className="font-medium break-all text-foreground">{one.file.name}</span>{' '}
                            <span className="text-critical-ink">
                                {one.message ?? refusalText(one.reason, one.file, limits, words, locale)}
                            </span>
                        </span>
                        <button
                            type="button"
                            aria-label={words.dismiss(one.file.name)}
                            title={words.dismiss(one.file.name)}
                            onClick={() => setRefused(refused.filter((other) => other !== one))}
                            className="-my-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-focus focus-visible:ring-ring/50"
                        >
                            <X aria-hidden className="size-3.5" />
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    )

    if (variant === 'compact') {
        const fileWords = { ...ATTACHMENT_LIST_WORDS, ...words.files }
        return (
            <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
                <div
                    data-slot="file-field-compact"
                    data-over={over || undefined}
                    {...drop.handlers}
                    className={cn(
                        'flex min-w-0 flex-wrap items-center gap-1.5 rounded-control transition-colors',
                        over && 'bg-primary/5 outline-2 outline-offset-2 outline-primary outline-dashed',
                    )}
                >
                    <Button
                        id={id}
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={disabled}
                        title={typeof help === 'string' ? help : undefined}
                        onClick={() => picker.current?.click()}
                    >
                        <Paperclip aria-hidden />
                        {over ? words.dropping : label}
                    </Button>
                    {listed.map((file) => {
                        const uploading = file.uploading === true
                        const icon = uploading ? (
                            file.progress === undefined ? (
                                <Spinner aria-label={fileWords.uploading} />
                            ) : (
                                <ProgressRing value={file.progress} label={fileWords.uploading} />
                            )
                        ) : file.image !== undefined ? (
                            <img src={file.image} alt="" className="size-3.5 rounded-mini object-cover" />
                        ) : (
                            <FileText aria-hidden />
                        )
                        const gone = uploading ? cancel : remove
                        return (
                            <Chip
                                key={file.id}
                                tone="outline"
                                icon={icon}
                                title={typeof file.detail === 'string' ? `${file.name} · ${file.detail}` : file.name}
                                onRemove={disabled ? undefined : () => gone(file.id)}
                                words={{ remove: uploading ? fileWords.cancel(file.name) : fileWords.remove(file.name) }}
                                className="max-w-60"
                            >
                                {file.name}
                            </Chip>
                        )
                    })}
                    {pickerInput}
                </div>
                {error ? <p className="text-help text-critical-ink">{error}</p> : null}
                {refusals}
            </div>
        )
    }

    return (
        <div className={cn('flex min-w-0 flex-col gap-2', className)}>
            <Field
                id={id}
                label={label}
                hint={hint}
                description={description}
                help={help}
                required={required}
                words={words}
                error={error}
                issues={issues}
                issuePlacement={issuePlacement}
                issueOpen={issueOpen}
                onIssueOpenChange={onIssueOpenChange}
            >
                <div
                    data-slot="file-field-zone"
                    data-over={over || undefined}
                    onClick={(event) => {
                        // A press anywhere on the zone opens the picker, as its button does.
                        if (!disabled && event.target === event.currentTarget) picker.current?.click()
                    }}
                    {...drop.handlers}
                    className={cn(
                        'relative flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-control border border-dashed border-border-strong bg-field px-3 py-3 transition-colors',
                        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-hover',
                        over && 'border-primary bg-primary/5',
                    )}
                >
                    <CloudUpload
                        aria-hidden
                        className={cn('pointer-events-none size-5 shrink-0', over ? 'text-primary' : 'text-muted-foreground')}
                    />
                    {/* Nothing is dropped on a touch screen: there the limits fill the first line, and the buttons share the next. */}
                    <span className="pointer-events-none flex min-w-0 flex-1 basis-32 flex-col pointer-coarse:basis-[calc(100%-2rem)]">
                        <span className="text-sm font-medium pointer-coarse:hidden">{over ? words.dropping : words.drop(many)}</span>
                        {note !== '' && <span className="text-help text-muted-foreground">{note}</span>}
                    </span>
                    {photos !== undefined && (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={disabled}
                                className="hidden pointer-coarse:inline-flex pointer-coarse:flex-1"
                                onClick={() => lens.current?.click()}
                            >
                                <Camera aria-hidden />
                                {words.photo}
                            </Button>
                            <input
                                ref={lens}
                                type="file"
                                hidden
                                tabIndex={-1}
                                accept={photos}
                                capture={camera === 'user' ? 'user' : 'environment'}
                                disabled={disabled}
                                onChange={(event) => {
                                    add([...(event.target.files ?? [])])
                                    event.target.value = ''
                                }}
                            />
                        </>
                    )}
                    <Button
                        id={id}
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={disabled}
                        className="pointer-coarse:flex-1"
                        aria-describedby={describedBy(id, { help, description, issuesBelow: issuePlacement === 'below' && shownIssues })}
                        onClick={() => picker.current?.click()}
                    >
                        {words.choose(many)}
                    </Button>
                    {pickerInput}
                </div>
            </Field>
            {refusals}
            {listed.length > 0 && (
                <AttachmentList
                    files={listed}
                    onRemove={disabled ? undefined : remove}
                    onCancel={disabled ? undefined : cancel}
                    words={words.files}
                />
            )}
        </div>
    )
}
