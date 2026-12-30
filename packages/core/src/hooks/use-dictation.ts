'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { dictationMode, dictationProblem, dictationSupport, recognitionText, recognizerClass } from './use-dictation.shared'

export { dictationMode, dictationProblem, dictationSupport, insertTranscript, recognitionText } from './use-dictation.shared'

/**
 * Dictation: speech becomes text for a field, without an engine in the library. There are two
 * methods:
 *
 * - The app transcribes a recording (`transcribe`). `MediaRecorder` records the microphone, and the
 *   app gets the recording when the person stops.
 * - The browser's own speech recognition writes the text (`recognition`). Some browsers run it on
 *   the servers of their maker, so the app must turn it on.
 *
 * With both, the hook uses the browser's recognition where there is one, and the recording
 * elsewhere. With neither, or when neither works here, dictation is not possible.
 */

/** The state of a dictation: idle, in progress, in transcription, or failed. */
export type DictationState = 'idle' | 'recording' | 'transcribing' | 'error'

/** The method of a dictation: a recording for the app's transcriber, or the browser's recognition. */
export type DictationMode = 'recording' | 'recognition'

/**
 * Why a dictation failed. The person or the browser refused the microphone, there is no microphone
 * or recorder, or there was an error on the way to the text.
 */
export type DictationProblem = 'refused' | 'missing' | 'failed'

/** The methods of dictation that the page has. */
export interface DictationSupport {
    /** Whether the browser has speech recognition. */
    recognition: boolean
    /** Whether the browser records with `MediaRecorder`, and the page can ask for a microphone. */
    recording: boolean
}

export interface DictationOptions {
    /**
     * Changes a recording into text. The hook records the microphone, and calls this with the
     * recording when the person stops.
     */
    transcribe?: (audio: Blob, options: { signal: AbortSignal }) => Promise<string>
    /** Uses the browser's own speech recognition where there is one, in place of `transcribe`. */
    recognition?: boolean
    /**
     * The language of the speech, as a BCP 47 tag, for the browser's recognition. The default is
     * the language of the page.
     */
    lang?: string
    /** Opens the stream to record. The default is the microphone through `getUserMedia`. */
    microphone?: () => Promise<MediaStream>
    /**
     * The maximum length of a recording, in seconds. The recording then stops by itself, and the
     * transcription starts.
     */
    limit?: number
    /**
     * The state at the start, for a static view such as a story. Nothing records, and stop or
     * cancel returns to idle.
     */
    defaultState?: DictationState
    /** Called with the text at the end of a dictation that has text. */
    onText: (text: string) => void
    /** Called with the error on each failure. */
    onError?: (error: unknown) => void
}

/** The state of a dictation and its actions, for the microphone button of a field. */
export interface Dictation {
    state: DictationState
    /** The method in use here, or null when dictation is not possible. */
    mode: DictationMode | null
    /** Why the dictation failed, in the state `error`. */
    problem: DictationProblem | undefined
    /** The full seconds since the start of the recording. */
    seconds: number
    /** The stream during a recording, for a drawing of its sound level. */
    stream: MediaStream | null
    /** The words from the browser's recognition up to now. */
    heard: string
    /** Starts the dictation, and asks for the microphone at that moment. */
    start: () => void
    /** Stops the recording and changes the speech into text. */
    stop: () => void
    /** Stops the recording or the transcription, and discards the speech. */
    cancel: () => void
}

/** A running dictation's own ends: `finish` keeps what was heard, `drop` throws it away. */
interface Session {
    finish: () => void
    drop: () => void
}

/**
 * Dictation for a field. `start` asks for the microphone and starts. `stop` changes the speech into
 * text and gives it to `onText`. `cancel` discards the speech, during a recording or a
 * transcription.
 *
 * The result has the state, the seconds, the stream for a sound level, and the cause of a failure.
 * `Composer` uses this hook for its `dictation`, and an app's own field can use it in the same way.
 */
export function useDictation(options: DictationOptions): Dictation {
    const latest = useRef(options)
    useLayoutEffect(() => {
        latest.current = options
    })
    const [support] = useState(() => dictationSupport(options.microphone))
    const mode = dictationMode(options, support)
    const [state, setState] = useState<DictationState>(options.defaultState ?? 'idle')
    const [problem, setProblem] = useState<DictationProblem | undefined>(options.defaultState === 'error' ? 'failed' : undefined)
    const [seconds, setSeconds] = useState(0)
    const [stream, setStream] = useState<MediaStream | null>(null)
    const [heard, setHeard] = useState('')
    const session = useRef<Session | null>(null)
    const clock = useRef<ReturnType<typeof setInterval> | undefined>(undefined)

    const stopClock = () => {
        clearInterval(clock.current)
        clock.current = undefined
    }

    const startClock = (onLimit: () => void) => {
        const began = performance.now()
        setSeconds(0)
        clock.current = setInterval(() => {
            const elapsed = (performance.now() - began) / 1000
            setSeconds(Math.floor(elapsed))
            const limit = latest.current.limit
            if (limit !== undefined && elapsed >= limit) onLimit()
        }, 250)
    }

    const done = (text: string) => {
        session.current = null
        setHeard('')
        setState('idle')
        if (text.trim() !== '') latest.current.onText(text.trim())
    }

    const fail = (error: unknown, mine: Session) => {
        if (session.current !== mine) return
        session.current = null
        stopClock()
        setStream(null)
        setProblem(dictationProblem(error))
        setState('error')
        latest.current.onError?.(error)
    }

    const record = () => {
        const controller = new AbortController()
        let recorder: MediaRecorder | null = null
        let media: MediaStream | null = null
        let dropped = false
        const release = () => {
            for (const track of media?.getTracks() ?? []) track.stop()
            setStream(null)
            stopClock()
        }
        const mine: Session = {
            finish: () => {
                // Stopped while the microphone is still being asked for: there is nothing to keep.
                if (recorder === null) cancel()
                else if (recorder.state !== 'inactive') recorder.stop()
            },
            drop: () => {
                dropped = true
                controller.abort()
                if (recorder !== null && recorder.state !== 'inactive') recorder.stop()
                release()
            },
        }
        session.current = mine
        const open = latest.current.microphone ?? (() => navigator.mediaDevices.getUserMedia({ audio: true }))
        // An `open` that throws at once fails like one that rejects later.
        const asked = new Promise<MediaStream>((resolve) => resolve(open()))
        asked
            .then((opened) => {
                media = opened
                if (session.current !== mine) {
                    release()
                    return
                }
                const chunks: Blob[] = []
                const made = new MediaRecorder(opened)
                recorder = made
                made.ondataavailable = (event) => {
                    if (event.data.size > 0) chunks.push(event.data)
                }
                made.onstop = () => {
                    release()
                    if (dropped || session.current !== mine) return
                    const audio = new Blob(chunks, { type: made.mimeType || chunks[0]?.type || 'audio/webm' })
                    const transcribe = latest.current.transcribe
                    if (audio.size === 0 || transcribe === undefined) {
                        done('')
                        return
                    }
                    setState('transcribing')
                    // A transcriber that throws at once fails like one that rejects later.
                    Promise.resolve()
                        .then(() => transcribe(audio, { signal: controller.signal }))
                        .then(
                            (text) => {
                                if (!controller.signal.aborted && session.current === mine) done(text)
                            },
                            (error: unknown) => {
                                if (!controller.signal.aborted) fail(error, mine)
                            },
                        )
                }
                made.start()
                setStream(opened)
                startClock(() => mine.finish())
            })
            .catch((error: unknown) => {
                // A recorder that does not start leaves the microphone on.
                if (session.current === mine) release()
                fail(error, mine)
            })
    }

    const recognize = () => {
        const Made = recognizerClass()
        if (Made === undefined) return
        const recognizer = new Made()
        let text = ''
        let refusal: string | undefined
        let dropped = false
        const mine: Session = {
            finish: () => {
                setState('transcribing')
                recognizer.stop()
            },
            drop: () => {
                dropped = true
                stopClock()
                recognizer.abort()
            },
        }
        session.current = mine
        recognizer.continuous = true
        recognizer.interimResults = true
        recognizer.lang = latest.current.lang ?? (document.documentElement.lang || navigator.language)
        recognizer.onresult = (event) => {
            text = recognitionText(event.results)
            setHeard(text)
        }
        recognizer.onerror = (event) => {
            if (event.error !== 'aborted' && event.error !== 'no-speech') refusal = event.error
        }
        recognizer.onend = () => {
            stopClock()
            if (dropped || session.current !== mine) return
            if (refusal !== undefined) fail(refusal, mine)
            else done(text)
        }
        try {
            recognizer.start()
        } catch (error) {
            fail(error, mine)
            return
        }
        startClock(() => mine.finish())
    }

    const start = () => {
        if (state === 'recording' || state === 'transcribing') return
        setProblem(undefined)
        setHeard('')
        setSeconds(0)
        if (mode === null) {
            setProblem('missing')
            setState('error')
            return
        }
        setState('recording')
        if (mode === 'recognition') recognize()
        else record()
    }

    const stop = () => {
        if (session.current === null) {
            if (state === 'recording' || state === 'transcribing') setState('idle')
            return
        }
        session.current.finish()
    }

    function cancel() {
        const running = session.current
        session.current = null
        running?.drop()
        stopClock()
        setStream(null)
        setHeard('')
        setProblem(undefined)
        setState('idle')
    }

    useEffect(
        () => () => {
            const running = session.current
            session.current = null
            running?.drop()
            clearInterval(clock.current)
        },
        [],
    )

    return { state, mode, problem, seconds, stream, heard, start, stop, cancel }
}
