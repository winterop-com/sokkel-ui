import type { DictationSupport, DictationMode, DictationProblem } from './use-dictation'

/** How a dictation hears, from what the app gives and what the page offers; null when it cannot here. */
export function dictationMode(
    given: { transcribe?: unknown; recognition?: boolean; microphone?: unknown },
    support: DictationSupport,
): DictationMode | null {
    if (given.recognition === true && support.recognition) return 'recognition'
    if (given.transcribe !== undefined && support.recording) return 'recording'
    return null
}

/**
 * `value` with `text` put in at `at` (the end by default, and never past it), a space kept between
 * it and a word on either side; the text is trimmed, and nothing changes when it is empty.
 */
export function insertTranscript(value: string, text: string, at = value.length): { value: string; caret: number } {
    const spoken = text.trim()
    const place = Math.max(0, Math.min(at, value.length))
    if (spoken === '') return { value, caret: place }
    const before = value.slice(0, place)
    const after = value.slice(place)
    const lead = before === '' || /\s$/.test(before) ? '' : ' '
    const tail = after === '' || /^\s/.test(after) ? '' : ' '
    const inserted = `${lead}${spoken}${tail}`
    return { value: `${before}${inserted}${after}`, caret: before.length + lead.length + spoken.length }
}

/** Why a failure happened, from the error a microphone, a recorder or a recognizer gave. */
export function dictationProblem(error: unknown): DictationProblem {
    const name = error instanceof Error || error instanceof DOMException ? error.name : typeof error === 'string' ? error : ''
    if (['NotAllowedError', 'SecurityError', 'not-allowed', 'service-not-allowed'].includes(name)) return 'refused'
    if (['NotFoundError', 'NotReadableError', 'OverconstrainedError', 'NotSupportedError', 'audio-capture'].includes(name)) return 'missing'
    return 'failed'
}

/** One result of the browser's recognition: its best guess first. */
interface RecognitionResult {
    readonly length: number
    readonly [index: number]: { readonly transcript: string }
}

/** What the browser's recognition has heard so far, from its results in order. */
export function recognitionText(results: ArrayLike<RecognitionResult>): string {
    let text = ''
    for (let index = 0; index < results.length; index += 1) {
        const result = results[index]
        if (result.length > 0) text += result[0].transcript
    }
    return text.replace(/\s+/g, ' ').trim()
}

/** The browser's speech recognition, as far as dictation uses it. */
interface Recognizer {
    continuous: boolean
    interimResults: boolean
    lang: string
    onresult: ((event: { results: ArrayLike<RecognitionResult> }) => void) | null
    onerror: ((event: { error: string }) => void) | null
    onend: (() => void) | null
    start: () => void
    stop: () => void
    abort: () => void
}

type RecognizerClass = new () => Recognizer

export function recognizerClass(): RecognizerClass | undefined {
    if (typeof window === 'undefined') return undefined
    const found = window as unknown as { SpeechRecognition?: RecognizerClass; webkitSpeechRecognition?: RecognizerClass }
    return found.SpeechRecognition ?? found.webkitSpeechRecognition
}

/** What this page offers to dictate with; nothing outside a browser. */
export function dictationSupport(microphone?: unknown): DictationSupport {
    if (typeof window === 'undefined') return { recognition: false, recording: false }
    const recorder = typeof MediaRecorder !== 'undefined'
    const asks = microphone !== undefined || typeof navigator.mediaDevices?.getUserMedia === 'function'
    return { recognition: recognizerClass() !== undefined, recording: recorder && asks }
}
