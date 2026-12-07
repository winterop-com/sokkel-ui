import { useState, type ClipboardEvent, type KeyboardEvent, type RefObject, type SyntheticEvent } from 'react'

import { composing, touchTyping } from '../lib/keys'
import { useMentions, type ComposerMentions, type MentionWords } from './Mentions'

/** The files a paste carries, such as a screenshot or files copied from the desktop. */
export function pastedFiles(data: DataTransfer): File[] {
    if (data.items === undefined) return [...(data.files ?? [])]
    return [...data.items]
        .filter((item) => item.kind === 'file')
        .map((item) => item.getAsFile())
        .filter((file): file is File => file !== null)
}

/** Whether a paste carries text of its own beside any files. */
export function pastesText(data: DataTransfer): boolean {
    return [...data.types].includes('text/plain')
}

export interface FileInputProps {
    ref: RefObject<HTMLInputElement | null>
    accept?: string
    /** Hears the files picked; the input forgets them, so the same file can be picked again. */
    onFiles: (files: File[]) => void
    tabIndex?: number
}

/** The browser's file picker, unseen, opened by a composer's attach button through `ref`. */
export function FileInput({ ref, accept, onFiles, tabIndex }: FileInputProps) {
    return (
        <input
            ref={ref}
            type="file"
            multiple
            hidden
            tabIndex={tabIndex}
            accept={accept}
            onChange={(event) => {
                const list = event.target.files
                if (list !== null && list.length > 0) onFiles([...list])
                event.target.value = ''
            }}
        />
    )
}

export interface ComposerTextOptions {
    value: string
    onValueChange: (value: string) => void
    area: RefObject<HTMLTextAreaElement | null>
    root: RefObject<HTMLElement | null>
    mentions: ComposerMentions | undefined
    mentionWords: MentionWords
    /** Enter pressed to send: not with Shift, not mid-composition, and never on a touch screen, where Enter breaks the line. */
    onEnter: () => void
    /** Hears where the caret is as the selection moves. */
    onCaret?: (caret: number) => void
    /**
     * Hears the files a paste carries and whether it carries text too; true keeps the paste out of
     * the text. Left out, a paste is the browser's.
     */
    onPasteFiles?: (files: File[], withText: boolean) => boolean
}

/**
 * The text of a composer: what is typed goes to `onValueChange` and to the mention suggestions,
 * Enter sends (unless the suggestions take it), and a paste's files go to `onPasteFiles`. The
 * handlers are spread on the composer's textarea.
 */
export function useComposerText({
    value,
    onValueChange,
    area,
    root,
    mentions,
    mentionWords,
    onEnter,
    onCaret,
    onPasteFiles,
}: ComposerTextOptions) {
    // Read once: on a touch screen Enter breaks the line, as its keyboard has no Shift+Enter to reach for.
    const [touch] = useState(touchTyping)
    const mention = useMentions({ options: mentions, value, onValueChange, area, root, words: mentionWords })
    const textProps = {
        ...mention.areaProps,
        onChange: (event: SyntheticEvent<HTMLTextAreaElement> & { target: HTMLTextAreaElement }) => {
            onValueChange(event.target.value)
            mention.onInput(event.target.value, event.target.selectionStart)
        },
        onSelect: (event: SyntheticEvent<HTMLTextAreaElement>) => {
            onCaret?.(event.currentTarget.selectionStart)
            mention.onSelect(event.currentTarget.value, event.currentTarget.selectionStart)
        },
        onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
            if (mention.onKeyDown(event)) return
            if (event.key !== 'Enter' || event.shiftKey || touch || composing(event)) return
            event.preventDefault()
            onEnter()
        },
        onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => {
            if (onPasteFiles === undefined) return
            const files = pastedFiles(event.clipboardData)
            if (files.length === 0) return
            if (onPasteFiles(files, pastesText(event.clipboardData))) event.preventDefault()
        },
    }
    return { mention, textProps }
}
