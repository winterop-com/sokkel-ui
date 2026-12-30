// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { useDictation, type Dictation, type DictationOptions } from './use-dictation'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    root = undefined
    vi.unstubAllGlobals()
})

/** A recorder that hears one word, or that does not start. */
function recorder(starts = true) {
    vi.stubGlobal(
        'MediaRecorder',
        class {
            state = 'inactive'
            mimeType = 'audio/webm'
            ondataavailable: ((event: { data: Blob }) => void) | null = null
            onstop: (() => void) | null = null
            start() {
                if (!starts) throw new DOMException('no codec', 'NotSupportedError')
                this.state = 'recording'
            }
            stop() {
                this.state = 'inactive'
                queueMicrotask(() => {
                    this.ondataavailable?.({ data: new Blob(['x']) })
                    this.onstop?.()
                })
            }
        },
    )
}

function dictate(options: Partial<DictationOptions>) {
    const seen = { current: undefined as unknown as Dictation }
    const stopped = vi.fn()
    const microphone = async () => ({ getTracks: () => [{ stop: stopped }] }) as unknown as MediaStream
    const onError = vi.fn()
    const onText = vi.fn()
    function Probe() {
        seen.current = useDictation({ microphone, transcribe: async () => 'heard', onText, onError, ...options })
        return null
    }
    const made = createRoot(document.createElement('div'))
    root = made
    act(() => made.render(<Probe />))
    const run = (step: 'start' | 'stop') =>
        act(async () => {
            seen.current[step]()
            await new Promise((done) => setTimeout(done, 10))
        })
    return { seen, run, stopped, onError, onText }
}

describe('useDictation with a recorder', () => {
    it('gives the text of the transcriber', async () => {
        recorder()
        const { seen, run, stopped, onText } = dictate({})
        await run('start')
        expect(seen.current.state).toBe('recording')
        await run('stop')
        expect(onText).toHaveBeenCalledWith('heard')
        expect(stopped).toHaveBeenCalledTimes(1)
        expect(seen.current.state).toBe('idle')
    })

    it('fails when the transcriber throws at once', async () => {
        recorder()
        const { seen, run, onError } = dictate({
            transcribe: () => {
                throw new Error('no key')
            },
        })
        await run('start')
        await run('stop')
        expect(seen.current.state).toBe('error')
        expect(onError).toHaveBeenCalledTimes(1)
    })

    it('fails and lets go of the microphone when the recorder does not start', async () => {
        recorder(false)
        const { seen, run, stopped, onError } = dictate({})
        await run('start')
        expect(seen.current.state).toBe('error')
        expect(stopped).toHaveBeenCalledTimes(1)
        expect(onError).toHaveBeenCalledTimes(1)
    })

    it('fails when the microphone of the app throws at once', async () => {
        recorder()
        const { seen, run } = dictate({
            microphone: () => {
                throw new Error('no device')
            },
        })
        await run('start')
        expect(seen.current.state).toBe('error')
    })
})
