import type { WordsPart } from '../lib/words'
import type { ComposerDictationWords, ComposerWords } from './Composer'

export const COMPOSER_DICTATION_WORDS: ComposerDictationWords = {
    dictate: 'Dictate',
    finish: 'Finish dictating',
    cancel: 'Cancel dictation',
    recording: 'Listening',
    transcribing: 'Transcribing',
    level: 'Voice level',
    refused: 'The microphone is not allowed. Allow it to dictate.',
    missing: 'No microphone was found.',
    failed: 'What was said could not be turned into text. Try again.',
}

/** Where a catalog holds the words of the dictation in a composer. */
export const COMPOSER_DICTATION_PART: WordsPart<ComposerDictationWords> = { id: 'composerDictation', words: COMPOSER_DICTATION_WORDS }

export const COMPOSER_WORDS: ComposerWords = {
    placeholder: 'Ask anything',
    send: 'Send',
    stop: 'Stop',
    attach: 'Attach files',
    remove: 'Remove',
    drop: 'Drop files to attach them',
    cancel: 'Cancel upload',
    uploading: 'Uploading',
    waiting: 'Waiting for files to upload',
    player: {},
    close: 'Close',
    dictation: {},
    mentions: {},
}

/** Where a catalog holds a composer's words. */
export const COMPOSER_PART: WordsPart<ComposerWords> = { id: 'composer', words: COMPOSER_WORDS }
