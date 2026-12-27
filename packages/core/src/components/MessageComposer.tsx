'use client'

import {
    AtSign,
    Bold,
    CaseSensitive,
    ChevronDown,
    Code,
    Ellipsis,
    Eye,
    Italic,
    Link,
    List,
    ListOrdered,
    Plus,
    SendHorizontal,
    Smile,
    SquareCode,
    Strikethrough,
    Underline,
    type LucideIcon,
} from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { useFileDrop } from '../hooks/use-file-drop'
import { useLocale, useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { returnFocusOnKeyboard } from '../lib/focus'
import { AttachmentList, type AttachmentListWords } from './AttachmentList'
import { EmojiPickerPopover, type EmojiPickerPopoverProps } from './EmojiPicker'
import { formatSize } from './FileList.shared'
import { Markdown, type MarkdownWords } from './Markdown'
import { FileInput, useComposerText } from './composer-core'
import { MentionList, type ComposerMentions, type MentionWords } from './Mentions'
import { MENTION_PART } from './Mentions.shared'
import { Segmented } from './Segmented'
import { fitCount } from './TagChips.shared'
import { Checkbox } from './ui/checkbox'
import { Textarea } from './ui/textarea'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { CODE_LANGUAGES, MESSAGE_COMPOSER_PART } from './MessageComposer.shared'

export { CODE_LANGUAGES, MESSAGE_COMPOSER_PART, MESSAGE_COMPOSER_WORDS } from './MessageComposer.shared'

export type { ComposerMentions, MentionPerson, MentionSearch, MentionWords } from './Mentions'

/** A type of formatting in a composer's toolbar. */
export type MessageFormat = 'bold' | 'italic' | 'underline' | 'strike' | 'link' | 'ordered' | 'bullets' | 'code' | 'codeBlock'

/** Whether a composer shows the text that a person writes or the message that it makes. */
export type MessageComposerMode = 'write' | 'preview'

/** A language in the code block menu: the name in its fence and its label in the menu. */
export interface CodeLanguage {
    id: string
    label: string
}

/** A send time in the send menu, such as "Tomorrow" with "09:00" as its detail. */
export interface MessageSchedule {
    id: string
    label: string
    detail?: string
}

export interface MessageComposerWords {
    placeholder: string
    send: string
    sendLater: string
    /** The last entry of the send menu. It calls `onSendLater`, which lets a person choose the time. */
    customTime: string
    alsoSend: string
    attach: string
    formatting: string
    emoji: string
    mention: string
    more: string
    /** The button for the formatting groups that do not fit in a narrow toolbar. */
    moreFormatting: string
    /** The name of the Write and Preview toggle, for a screen reader. */
    mode: string
    write: string
    preview: string
    /** The text in Preview for a draft with no text. */
    nothingToPreview: string
    /** The name of the code block menu. */
    codeLanguage: string
    /** The code block menu's entry for a fence with no language. */
    plainText: string
    format: Record<MessageFormat, string>
    /** The words of the preview's markdown, such as the titles of its callouts. */
    markdown?: Partial<MarkdownWords>
    /** The words of the suggestions for a mention. */
    mentions?: Partial<MentionWords>
    /** The words of the files to send, such as the remove button of each file. */
    attachments?: Partial<AttachmentListWords>
}

const GROUPS: { id: string; formats: [MessageFormat, LucideIcon][] }[] = [
    {
        id: 'text',
        formats: [
            ['bold', Bold],
            ['italic', Italic],
            ['underline', Underline],
            ['strike', Strikethrough],
        ],
    },
    {
        id: 'lists',
        formats: [
            ['link', Link],
            ['ordered', ListOrdered],
            ['bullets', List],
        ],
    },
    {
        id: 'code',
        formats: [
            ['code', Code],
            ['codeBlock', SquareCode],
        ],
    },
]

const MARK: Record<Exclude<MessageFormat, 'codeBlock'>, [string, string]> = {
    bold: ['**', '**'],
    italic: ['_', '_'],
    underline: ['__', '__'],
    strike: ['~~', '~~'],
    link: ['[', '](https://)'],
    ordered: ['1. ', ''],
    bullets: ['- ', ''],
    code: ['`', '`'],
}

/** The gap between formatting groups, in pixels; `gap-0.5` on the toolbar. */
const GROUP_GAP = 2

const ACTION =
    'flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid disabled:pointer-events-none disabled:opacity-disabled aria-pressed:text-foreground data-popup-open:bg-hover data-popup-open:text-foreground [&_svg]:size-4'

export interface MessageComposerActionProps {
    label: string
    onClick?: () => void
    children: ReactNode
    pressed?: boolean
    disabled?: boolean
}

/**
 * A button in the rows of a message composer, in the look of the composer's own buttons. It is an
 * icon with its label as the tooltip. Give it to `actions` to add more actions after the mention
 * button.
 */
export function MessageComposerAction({ label, onClick, children, pressed, disabled = false }: MessageComposerActionProps) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={pressed}
            disabled={disabled}
            onClick={onClick}
            className={ACTION}
        >
            {children}
        </button>
    )
}

/** The kinds of file that the browser's picker offers for the add button, in the format of an `accept` attribute. */
export interface MessageComposerAttach {
    accept?: string
}

/** Pictures of the image files among `files`, made once per file and let go when the file leaves or the composer unmounts. */
function usePictures(files: readonly File[]): ReadonlyMap<File, string> {
    const made = useRef(new Map<File, string>())
    const [pictures, setPictures] = useState<ReadonlyMap<File, string>>(new Map())
    useEffect(() => {
        const kept = made.current
        let changed = false
        for (const [file, url] of kept) {
            if (files.includes(file)) continue
            URL.revokeObjectURL(url)
            kept.delete(file)
            changed = true
        }
        for (const file of files) {
            if (!file.type.startsWith('image/') || kept.has(file)) continue
            kept.set(file, URL.createObjectURL(file))
            changed = true
        }
        if (changed) setPictures(new Map(kept))
    }, [files])
    useEffect(() => {
        const kept = made.current
        return () => {
            for (const url of kept.values()) URL.revokeObjectURL(url)
            kept.clear()
        }
    }, [])
    return pictures
}

const NO_FILES: readonly File[] = []

/** A file's type as its name ends, and its size: `PNG, 24 KB`. */
function fileDetail(file: File, locale: string): string {
    const dot = file.name.lastIndexOf('.')
    const kind = dot > 0 ? file.name.slice(dot + 1).toUpperCase() : ''
    return [kind, formatSize(file.size, locale)].filter((part) => part !== '').join(', ')
}

/** The options of the emoji picker in a composer: its recent emoji, skin tone and words, and whether it is open at the start. */
export type MessageComposerEmojiPicker = Omit<EmojiPickerPopoverProps, 'onSelect' | 'trigger' | 'anchor'>

export interface MessageComposerProps {
    value: string
    onValueChange: (value: string) => void
    /** Called on Enter or Send, with the files to send (none without `attach`). After a send, the composer removes the files. */
    onSend: (files: File[]) => void
    /** Called by the add button, for an app that adds files itself. With `attach`, the composer picks and keeps the files. */
    onAttach?: () => void
    /**
     * Shows the add button, which opens the browser's file picker. The composer keeps the files
     * that a person picks, pastes or drops on it, each with a remove button, until Send gives them
     * to `onSend`. Use `true`, or give the kinds of file for the picker.
     */
    attach?: boolean | MessageComposerAttach
    /** The files to send, when the app controls them with `onFilesChange`, such as a draft for each conversation. */
    files?: readonly File[]
    /** Called with the files when a person adds or removes one, or when a send removes them. */
    onFilesChange?: (files: File[]) => void
    /** Called by the emoji button, for an app that handles it itself. With `emojiPicker`, the button opens the picker. */
    onEmoji?: () => void
    /**
     * Shows the emoji button, which opens `EmojiPicker` and puts the chosen emoji at the caret. Use
     * `true`, or give the picker's options.
     */
    emojiPicker?: boolean | MessageComposerEmojiPicker
    /** Called by the mention button. With `mentions`, the button types an `@` and opens the suggestions. */
    onMention?: () => void
    /**
     * Suggests people at the caret when a person types an `@`, from the app's list or its search.
     * It then inserts the chosen person as `@handle`.
     */
    mentions?: ComposerMentions
    /** Shows the More button after `actions`. */
    onMore?: () => void
    /** More buttons after the mention button, such as `MessageComposerAction`s. */
    actions?: ReactNode
    /** Shows the chevron beside Send. With `schedule`, it is the last entry of the send menu. */
    onSendLater?: () => void
    /** The times in the send menu. */
    schedule?: readonly MessageSchedule[]
    /** Called with the id of the chosen time from `schedule`. */
    onSchedule?: (id: string) => void
    /** Another place that can also get a reply in a thread, as the channel's name with its mark. */
    alsoSendTo?: ReactNode
    alsoSend?: boolean
    onAlsoSendChange?: (checked: boolean) => void
    /** Whether the formatting toolbar shows at the start. */
    defaultFormatting?: boolean
    /** Shows Write and Preview at the end of the toolbar. */
    preview?: boolean
    /** Draws LaTeX math in the preview, as `Markdown` does. The default is on. Turn it off where every `$` is a dollar. */
    math?: boolean
    /** The shown mode, when the app controls it. Without it, the composer keeps the mode itself, from `defaultMode`. */
    mode?: MessageComposerMode
    defaultMode?: MessageComposerMode
    onModeChange?: (mode: MessageComposerMode) => void
    /** The languages in the code block menu, after Plain text. */
    codeLanguages?: readonly CodeLanguage[]
    /** Opens the code block menu on the first render. If the toolbar has moved it into the More menu, it opens there. */
    defaultCodeMenuOpen?: boolean
    disabled?: boolean
    className?: string
    words?: Partial<MessageComposerWords>
}

/**
 * The place where a person writes a message to other people. The formatting toolbar is at the top.
 * Below it is the text, which grows during typing.
 *
 * At the left of the row under the text are the buttons for add, the text style, emoji and
 * mentions, and then the `actions`. Send is at the right. Enter sends the message, and Shift+Enter
 * starts a new line. On a touch screen, Enter starts a new line and only Send sends.
 *
 * A toolbar button adds markdown around the selection. The code block button opens a menu of
 * languages. It then encloses the selection, or the cursor, in a fence with the name of the chosen
 * language. The toolbar shows the formatting groups that fit its width, in order. The others are
 * behind a More button at its end, with the languages of the code block in a submenu.
 *
 * Write and Preview at the end of the toolbar change between the text and the message that it
 * makes. `Markdown` draws the message as it draws a sent one. The preview is at least as tall as
 * the text was, and scrolls when it is taller than its limit. Write returns to the text with the
 * same selection. In a narrow composer, they are one Preview button that stays pressed during the
 * preview.
 *
 * The chevron beside Send opens the times in `schedule`, with a last entry for `onSendLater`.
 * Without a `schedule`, it calls `onSendLater` immediately. With `alsoSendTo`, a reply in a thread
 * can also go to its channel.
 *
 * With `attach`, the add button opens the browser's file picker. The composer keeps the files that
 * a person picks, pastes or drops on it, between the text and the row. Each file has a picture or a
 * file icon, and a remove button. Send is active when there are files and no text. It gives the
 * files to `onSend` and removes them from the composer.
 *
 * `mentions` suggests people at the caret when a person types an `@` or presses the mention button.
 * The arrow keys move through them. Enter or Tab inserts the chosen person as `@handle`, and this
 * Enter does not send the message. Escape closes the suggestions. `mentions.onMentionedChange` gets
 * the ids of the mentions in the text. `mentionsIn` from `lib/mentions` reads them from a text that
 * the app has.
 */
export function MessageComposer({
    value,
    onValueChange,
    onSend,
    onAttach,
    attach,
    files: givenFiles,
    onFilesChange,
    onEmoji,
    emojiPicker,
    onMention,
    mentions,
    onMore,
    actions,
    onSendLater,
    schedule,
    onSchedule,
    alsoSendTo,
    alsoSend = false,
    onAlsoSendChange,
    defaultFormatting = true,
    preview = true,
    math = true,
    mode: givenMode,
    defaultMode = 'write',
    onModeChange,
    codeLanguages = CODE_LANGUAGES,
    defaultCodeMenuOpen = false,
    disabled = false,
    className,
    words: given,
}: MessageComposerProps) {
    const own = useWords(MESSAGE_COMPOSER_PART)
    const locale = useLocale()
    const words = { ...own, ...given, format: { ...own.format, ...given?.format } }
    const mentionWords = useWords(MENTION_PART, words.mentions)
    const [formatting, setFormatting] = useState(defaultFormatting)
    const [ownMode, setOwnMode] = useState<MessageComposerMode>(defaultMode)
    const mode = preview ? (givenMode ?? ownMode) : 'write'
    const previewing = mode === 'preview'
    const text = useRef<HTMLTextAreaElement>(null)
    const root = useRef<HTMLDivElement>(null)
    const { mention, textProps } = useComposerText({
        value,
        onValueChange,
        area: text,
        root,
        mentions,
        mentionWords,
        onEnter: () => {
            if (!empty) send()
        },
        // Files pasted with no text of their own, such as a screenshot, are held to send.
        onPasteFiles: (pasted, withText) => {
            if (!picking || withText) return false
            addFiles(pasted)
            return true
        },
    })
    const selection = useRef<[number, number] | null>(null)
    const wasPreviewing = useRef(previewing)
    const picked = useRef(false)
    const id = useId()
    const picking = attach !== undefined && attach !== false
    const [ownFiles, setOwnFiles] = useState<readonly File[]>([])
    const held = picking ? (givenFiles ?? ownFiles) : NO_FILES
    const setFiles = (next: File[]) => {
        setOwnFiles(next)
        onFilesChange?.(next)
    }
    const addFiles = (more: readonly File[]) => {
        if (!picking || disabled || more.length === 0) return
        setFiles([...held, ...more.filter((file) => !held.includes(file))])
    }
    const pictures = usePictures(held)
    const picker = useRef<HTMLInputElement>(null)
    const drop = useFileDrop(addFiles, picking && !disabled)
    const noText = value.trim() === ''
    const empty = noText && held.length === 0

    const setMode = (next: MessageComposerMode) => {
        if (next === mode) return
        const area = text.current
        if (next === 'preview' && area !== null) selection.current = [area.selectionStart, area.selectionEnd]
        setOwnMode(next)
        onModeChange?.(next)
    }

    useEffect(() => {
        const area = text.current
        if (!previewing && wasPreviewing.current && area !== null) {
            const [start, end] = selection.current ?? [area.value.length, area.value.length]
            area.focus()
            area.setSelectionRange(start, end)
        }
        wasPreviewing.current = previewing
    }, [previewing])

    // The groups the toolbar has room for, measured on a ruler of empty buttons of the same sizes.
    const toolbar = useRef<HTMLDivElement>(null)
    const ruler = useRef<HTMLDivElement>(null)
    const [fit, setFit] = useState(GROUPS.length)
    useLayoutEffect(() => {
        const room = toolbar.current
        const measure = ruler.current
        if (!formatting || room === null || measure === null) return
        const update = () => {
            const boxes = [...measure.children] as HTMLElement[]
            const more = boxes.pop()?.offsetWidth ?? 0
            const style = getComputedStyle(room)
            const inner = room.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
            setFit(
                fitCount(
                    boxes.map((box) => box.offsetWidth),
                    inner,
                    GROUP_GAP,
                    more,
                ),
            )
        }
        update()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(update)
        observer.observe(room)
        return () => observer.disconnect()
    }, [formatting])
    const inline = GROUPS.slice(0, fit)
    const overflow = GROUPS.slice(fit)

    const replace = (open: string, close: string) => {
        const area = text.current
        if (area === null) return
        const { selectionStart: start, selectionEnd: end } = area
        onValueChange(`${value.slice(0, start)}${open}${value.slice(start, end)}${close}${value.slice(end)}`)
        requestAnimationFrame(() => {
            area.focus()
            area.setSelectionRange(start + open.length, end + open.length)
        })
    }

    const wrap = (format: Exclude<MessageFormat, 'codeBlock'>) => replace(...MARK[format])

    // Where the emoji picked goes: the selection as it was when the picker opened.
    const caret = useRef<[number, number] | null>(null)
    const insertEmoji = (emoji: string) => {
        const area = text.current
        const [start, end] = caret.current ?? [value.length, value.length]
        onValueChange(`${value.slice(0, start)}${emoji}${value.slice(end)}`)
        const at = start + emoji.length
        caret.current = [at, at]
        setTimeout(() => {
            area?.focus()
            area?.setSelectionRange(at, at)
        })
    }

    /** Puts the selection in a fence named for `language`, on lines of its own. */
    const fence = (language: string) => {
        const area = text.current
        if (area === null) return
        const before = value.slice(0, area.selectionStart)
        const after = value.slice(area.selectionEnd)
        const lead = before === '' || before.endsWith('\n') ? '' : '\n'
        const trail = after === '' || after.startsWith('\n') ? '' : '\n'
        picked.current = true
        replace(`${lead}\`\`\`${language}\n`, `\n\`\`\`${trail}`)
    }

    const send = () => {
        onSend([...held])
        if (held.length > 0) setFiles([])
        if (previewing) setMode('write')
    }

    /** The code block menu's entries: plain text, then each language. */
    const languages = (
        <>
            <DropdownMenuGroup>
                <DropdownMenuLabel>{words.codeLanguage}</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => fence('')}>{words.plainText}</DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
                {codeLanguages.map((language) => (
                    <DropdownMenuItem key={language.id} onClick={() => fence(language.id)}>
                        {language.label}
                        <span className="ml-auto font-mono text-xs text-muted-foreground">{language.id}</span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuGroup>
        </>
    )

    const later = schedule !== undefined || onSendLater !== undefined
    const chevron = cn(
        'flex h-7 items-center justify-center rounded-r-full border-l pr-1.5 pl-1 outline-none focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid',
        empty
            ? 'border-transparent text-muted-foreground'
            : 'border-primary-foreground/25 bg-primary text-primary-foreground hover:bg-primary-hover',
    )

    return (
        <div
            ref={root}
            {...drop.handlers}
            data-drop-over={drop.over || undefined}
            className={cn(
                '@container/composer relative flex min-w-0 flex-col rounded-composer border border-border-strong bg-field text-sm focus-within:border-ring data-drop-over:border-ring data-drop-over:bg-primary/5',
                disabled && 'opacity-60',
                className,
            )}
        >
            {formatting && (
                <div className="relative flex items-center gap-2 px-1.5 pt-1">
                    <div ref={ruler} aria-hidden className="pointer-events-none invisible absolute flex h-0 overflow-hidden">
                        {GROUPS.map((group, index) => (
                            <div key={group.id} className="flex shrink-0 items-center gap-0.5">
                                {index > 0 && <span className="mx-1 w-px" />}
                                {group.formats.map(([format]) => (
                                    <span key={format} className="size-7 shrink-0" />
                                ))}
                            </div>
                        ))}
                        <div className="flex shrink-0 items-center gap-0.5">
                            <span className="mx-1 w-px" />
                            <span className="size-7 shrink-0" />
                        </div>
                    </div>
                    <div
                        ref={toolbar}
                        role="toolbar"
                        aria-label={words.formatting}
                        className="flex min-w-0 flex-1 items-center gap-0.5 overflow-hidden p-0.5"
                    >
                        {inline.map((group, index) => (
                            <div key={group.id} className="flex shrink-0 items-center gap-0.5">
                                {index > 0 && <span className="mx-1 h-4 w-px bg-border" aria-hidden />}
                                {group.formats.map(([format, Icon]) =>
                                    format === 'codeBlock' ? (
                                        <DropdownMenu
                                            key={format}
                                            defaultOpen={defaultCodeMenuOpen}
                                            onOpenChange={(open) => {
                                                if (open) picked.current = false
                                            }}
                                        >
                                            <DropdownMenuTrigger
                                                aria-label={words.format.codeBlock}
                                                title={words.format.codeBlock}
                                                disabled={disabled || previewing}
                                                className={ACTION}
                                            >
                                                <Icon aria-hidden />
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent
                                                side="top"
                                                align="start"
                                                className="w-52"
                                                finalFocus={(closeType) =>
                                                    picked.current ? text.current : returnFocusOnKeyboard(closeType)
                                                }
                                            >
                                                {languages}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    ) : (
                                        <MessageComposerAction
                                            key={format}
                                            label={words.format[format]}
                                            disabled={disabled || previewing}
                                            onClick={() => wrap(format)}
                                        >
                                            <Icon aria-hidden />
                                        </MessageComposerAction>
                                    ),
                                )}
                            </div>
                        ))}
                        {overflow.length > 0 && (
                            <div className="flex shrink-0 items-center gap-0.5">
                                {inline.length > 0 && <span className="mx-1 h-4 w-px bg-border" aria-hidden />}
                                <DropdownMenu
                                    defaultOpen={defaultCodeMenuOpen && overflow.some((group) => group.id === 'code')}
                                    onOpenChange={(open) => {
                                        if (open) picked.current = false
                                    }}
                                >
                                    <DropdownMenuTrigger
                                        aria-label={words.moreFormatting}
                                        title={words.moreFormatting}
                                        disabled={disabled || previewing}
                                        className={ACTION}
                                    >
                                        <Ellipsis aria-hidden />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        side="top"
                                        align="end"
                                        className="w-52"
                                        finalFocus={(closeType) => (picked.current ? text.current : returnFocusOnKeyboard(closeType))}
                                    >
                                        {overflow.map((group, index) => (
                                            <DropdownMenuGroup key={group.id}>
                                                {index > 0 && <DropdownMenuSeparator />}
                                                {group.formats.map(([format, Icon]) =>
                                                    format === 'codeBlock' ? (
                                                        <DropdownMenuSub key={format} defaultOpen={defaultCodeMenuOpen}>
                                                            <DropdownMenuSubTrigger>
                                                                <Icon aria-hidden />
                                                                {words.format.codeBlock}
                                                            </DropdownMenuSubTrigger>
                                                            <DropdownMenuSubContent className="w-52">{languages}</DropdownMenuSubContent>
                                                        </DropdownMenuSub>
                                                    ) : (
                                                        <DropdownMenuItem
                                                            key={format}
                                                            onClick={() => {
                                                                picked.current = true
                                                                wrap(format)
                                                            }}
                                                        >
                                                            <Icon aria-hidden />
                                                            {words.format[format]}
                                                        </DropdownMenuItem>
                                                    ),
                                                )}
                                            </DropdownMenuGroup>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        )}
                    </div>
                    {preview && (
                        <>
                            <Segmented
                                label={words.mode}
                                value={mode}
                                options={[
                                    { value: 'write', label: words.write },
                                    { value: 'preview', label: words.preview },
                                ]}
                                disabled={disabled}
                                onValueChange={setMode}
                                className="mr-0.5 hidden @md/composer:inline-flex"
                            />
                            <span className="mr-0.5 @md/composer:hidden">
                                <MessageComposerAction
                                    label={words.preview}
                                    pressed={previewing}
                                    disabled={disabled}
                                    onClick={() => setMode(previewing ? 'write' : 'preview')}
                                >
                                    <Eye aria-hidden />
                                </MessageComposerAction>
                            </span>
                        </>
                    )}
                </div>
            )}
            <div className="grid min-w-0 grid-cols-1">
                <Textarea
                    bare
                    ref={text}
                    value={value}
                    disabled={disabled}
                    rows={1}
                    placeholder={words.placeholder}
                    aria-label={words.placeholder}
                    aria-hidden={previewing || undefined}
                    {...textProps}
                    className={cn('col-start-1 row-start-1 max-h-60 min-h-10 px-3 py-2 leading-6', previewing && 'invisible')}
                />
                {previewing && (
                    <div className="col-start-1 row-start-1 max-h-96 min-w-0 overflow-y-auto px-3 py-2 text-sm leading-6 wrap-break-word">
                        {noText ? (
                            <p className="text-muted-foreground">{words.nothingToPreview}</p>
                        ) : (
                            <Markdown content={value} words={words.markdown} math={math} />
                        )}
                    </div>
                )}
            </div>
            {mention.list !== null && !previewing && <MentionList {...mention.list} />}
            {held.length > 0 && (
                <AttachmentList
                    files={held.map((file, index) => ({
                        id: String(index),
                        name: file.name,
                        detail: fileDetail(file, locale),
                        image: pictures.get(file),
                    }))}
                    onRemove={disabled ? undefined : (index) => setFiles(held.filter((_, at) => String(at) !== index))}
                    size="xs"
                    words={words.attachments}
                    className="px-3 pb-2"
                />
            )}
            {alsoSendTo !== undefined && (
                <label htmlFor={`${id}-also`} className="flex items-center gap-2 px-3 pb-1 text-xs text-muted-foreground">
                    <Checkbox id={`${id}-also`} checked={alsoSend} onCheckedChange={(checked) => onAlsoSendChange?.(checked)} />
                    <span className="flex min-w-0 items-center gap-1">
                        {words.alsoSend} <span className="flex items-center gap-0.5 font-medium text-foreground">{alsoSendTo}</span>
                    </span>
                </label>
            )}
            <div className="flex items-center gap-0.5 px-2 pb-1.5">
                {picking && (
                    <FileInput ref={picker} tabIndex={-1} accept={attach === true ? undefined : attach.accept} onFiles={addFiles} />
                )}
                {(onAttach !== undefined || picking) && (
                    <button
                        type="button"
                        aria-label={words.attach}
                        title={words.attach}
                        disabled={picking && disabled}
                        onClick={picking ? () => picker.current?.click() : onAttach}
                        className="mr-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground outline-none hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid"
                    >
                        <Plus className="size-4" aria-hidden />
                    </button>
                )}
                <MessageComposerAction
                    label={words.formatting}
                    pressed={formatting}
                    onClick={() => {
                        if (formatting) setMode('write')
                        setFormatting(!formatting)
                    }}
                >
                    <CaseSensitive aria-hidden />
                </MessageComposerAction>
                {emojiPicker !== undefined && emojiPicker !== false ? (
                    <EmojiPickerPopover
                        {...(emojiPicker === true ? {} : emojiPicker)}
                        side={(emojiPicker === true ? undefined : emojiPicker.side) ?? 'top'}
                        onOpenChange={(open) => {
                            const area = text.current
                            if (open && area !== null) caret.current = [area.selectionStart, area.selectionEnd]
                            if (emojiPicker !== true) emojiPicker.onOpenChange?.(open)
                        }}
                        onSelect={insertEmoji}
                        trigger={
                            <button
                                type="button"
                                aria-label={words.emoji}
                                title={words.emoji}
                                disabled={disabled || previewing}
                                className={ACTION}
                            >
                                <Smile aria-hidden />
                            </button>
                        }
                    />
                ) : (
                    onEmoji !== undefined && (
                        <MessageComposerAction label={words.emoji} onClick={onEmoji}>
                            <Smile aria-hidden />
                        </MessageComposerAction>
                    )
                )}
                {(onMention !== undefined || mentions !== undefined) && (
                    <MessageComposerAction
                        label={words.mention}
                        disabled={mentions !== undefined && (disabled || previewing)}
                        onClick={mentions === undefined ? onMention : mention.start}
                    >
                        <AtSign aria-hidden />
                    </MessageComposerAction>
                )}
                {actions}
                {onMore !== undefined && (
                    <MessageComposerAction label={words.more} onClick={onMore}>
                        <Ellipsis aria-hidden />
                    </MessageComposerAction>
                )}
                <div className="ml-auto flex shrink-0 items-center">
                    <button
                        type="button"
                        aria-label={words.send}
                        title={words.send}
                        disabled={empty || disabled}
                        onClick={send}
                        className={cn(
                            'flex h-7 items-center justify-center outline-none focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid',
                            later ? 'rounded-l-full pr-1.5 pl-2' : 'w-7 rounded-full',
                            empty ? 'text-muted-foreground' : 'bg-primary text-primary-foreground hover:bg-primary-hover',
                        )}
                    >
                        <SendHorizontal className="size-4" aria-hidden />
                    </button>
                    {schedule !== undefined ? (
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                aria-label={words.sendLater}
                                title={words.sendLater}
                                disabled={empty || disabled}
                                className={chevron}
                            >
                                <ChevronDown className="size-3.5" aria-hidden />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent side="top" align="end" className="w-60">
                                <DropdownMenuGroup>
                                    <DropdownMenuLabel>{words.sendLater}</DropdownMenuLabel>
                                    {schedule.map((option) => (
                                        <DropdownMenuItem key={option.id} onClick={() => onSchedule?.(option.id)}>
                                            {option.label}
                                            {option.detail !== undefined && (
                                                <span className="ml-auto text-xs text-muted-foreground tabular-nums">{option.detail}</span>
                                            )}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuGroup>
                                {onSendLater !== undefined && (
                                    <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={onSendLater}>{words.customTime}</DropdownMenuItem>
                                    </>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    ) : (
                        onSendLater !== undefined && (
                            <button
                                type="button"
                                aria-label={words.sendLater}
                                title={words.sendLater}
                                disabled={empty || disabled}
                                onClick={onSendLater}
                                className={chevron}
                            >
                                <ChevronDown className="size-3.5" aria-hidden />
                            </button>
                        )
                    )}
                </div>
            </div>
        </div>
    )
}
