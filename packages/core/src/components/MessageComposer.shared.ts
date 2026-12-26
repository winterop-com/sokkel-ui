import type { WordsPart } from '../lib/words'
import type { CodeLanguage, MessageComposerWords } from './MessageComposer'

/**
 * The languages that the shared highlighter colors, in the order of the code block menu. Mermaid is
 * one of them, and a sent message shows it as a diagram.
 */
export const CODE_LANGUAGES: readonly CodeLanguage[] = [
    { id: 'json', label: 'JSON' },
    { id: 'yaml', label: 'YAML' },
    { id: 'sql', label: 'SQL' },
    { id: 'jq', label: 'jq' },
    { id: 'bash', label: 'Shell' },
    { id: 'typescript', label: 'TypeScript' },
    { id: 'python', label: 'Python' },
    { id: 'mermaid', label: 'Mermaid' },
    { id: 'javascript', label: 'JavaScript' },
    { id: 'tsx', label: 'TSX' },
    { id: 'jsx', label: 'JSX' },
    { id: 'html', label: 'HTML' },
    { id: 'css', label: 'CSS' },
    { id: 'markdown', label: 'Markdown' },
    { id: 'diff', label: 'Diff' },
]

export const MESSAGE_COMPOSER_WORDS: MessageComposerWords = {
    placeholder: 'Message',
    send: 'Send',
    sendLater: 'Schedule for later',
    customTime: 'Custom time',
    alsoSend: 'Also send to',
    attach: 'Attach',
    formatting: 'Show or hide formatting',
    emoji: 'Emoji',
    mention: 'Mention someone',
    more: 'More',
    moreFormatting: 'More formatting',
    mode: 'Write or preview',
    write: 'Write',
    preview: 'Preview',
    nothingToPreview: 'Nothing to preview',
    codeLanguage: 'Language',
    plainText: 'Plain text',
    format: {
        bold: 'Bold',
        italic: 'Italic',
        underline: 'Underline',
        strike: 'Strikethrough',
        link: 'Link',
        ordered: 'Numbered list',
        bullets: 'Bulleted list',
        code: 'Code',
        codeBlock: 'Code block',
    },
}

/** Where a catalog holds a message composer's words. */
export const MESSAGE_COMPOSER_PART: WordsPart<MessageComposerWords> = { id: 'messageComposer', words: MESSAGE_COMPOSER_WORDS }
