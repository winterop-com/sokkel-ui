// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import type { ServerIssue } from '../components/schema/SchemaForm'
import { useSubmit, type Submit, type SubmitOptions } from './use-submit'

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
})

/** Draws `useSubmit` with options that can change, keeping what it answered last. */
function submitWith(options: SubmitOptions) {
    const seen = { current: undefined as unknown as Submit }
    function Probe(props: SubmitOptions) {
        seen.current = useSubmit(props)
        return null
    }
    const made = createRoot(document.createElement('div'))
    root = made
    act(() => made.render(<Probe {...options} />))
    return {
        seen,
        redraw: (next: SubmitOptions) => act(() => made.render(<Probe {...next} />)),
    }
}

/** A promise answered from outside. */
function later<T>() {
    let answer!: (value: T) => void
    let fail!: (reason: unknown) => void
    const promise = new Promise<T>((yes, no) => {
        answer = yes
        fail = no
    })
    return { promise, answer, fail }
}

const press = async (submit: Submit) => {
    await act(async () => submit.submit())
}

describe('useSubmit', () => {
    it('sends once while a send is under way, busy until it answers, then done', async () => {
        const reply = later<void>()
        const send = vi.fn(() => reply.promise)
        const { seen } = submitWith({ send })
        await press(seen.current)
        await press(seen.current)
        expect(send).toHaveBeenCalledTimes(1)
        expect(seen.current.sending).toBe(true)
        expect(seen.current.busy).toBe(true)
        await act(async () => reply.answer())
        expect(seen.current.sending).toBe(false)
        expect(seen.current.done).toBe(true)
        await press(seen.current)
        expect(send).toHaveBeenCalledTimes(2)
    })

    it('sends nothing when the check refuses', async () => {
        const send = vi.fn(async () => undefined)
        const { seen } = submitWith({ send, check: () => false })
        await press(seen.current)
        expect(send).not.toHaveBeenCalled()
        expect(seen.current.busy).toBe(false)
    })

    it('holds a press while it waits, then checks and sends once nothing is waited for', async () => {
        const send = vi.fn(async () => undefined)
        const check = vi.fn(() => true)
        const { seen, redraw } = submitWith({ send, check, waiting: true })
        await press(seen.current)
        expect(seen.current.held).toBe(true)
        expect(seen.current.busy).toBe(true)
        expect(check).not.toHaveBeenCalled()
        await act(async () => redraw({ send, check, waiting: false }))
        expect(check).toHaveBeenCalledTimes(1)
        expect(send).toHaveBeenCalledTimes(1)
        expect(seen.current.held).toBe(false)
    })

    it('reads a waiting function at the press', async () => {
        const send = vi.fn(async () => undefined)
        let uploading = true
        const { seen, redraw } = submitWith({ send, waiting: () => uploading })
        await press(seen.current)
        expect(send).not.toHaveBeenCalled()
        uploading = false
        await act(async () => redraw({ send, waiting: () => uploading }))
        expect(send).toHaveBeenCalledTimes(1)
    })

    it('hands back what the server refused, and is not done', async () => {
        const refused: ServerIssue[] = [{ path: ['name'], text: 'Taken' }]
        const { seen } = submitWith({ send: async () => refused })
        await press(seen.current)
        expect(seen.current.issues).toEqual(refused)
        expect(seen.current.done).toBe(false)
    })

    it('keeps why a send failed, whether the sender rejects or throws, and clears it on the next send', async () => {
        const failure = new Error('offline')
        let calls = 0
        const send = () => {
            calls += 1
            if (calls === 1) throw failure
            return calls === 2 ? Promise.reject(failure) : Promise.resolve()
        }
        const { seen } = submitWith({ send })
        await press(seen.current)
        expect(seen.current.error).toBe(failure)
        expect(seen.current.sending).toBe(false)
        await press(seen.current)
        expect(seen.current.error).toBe(failure)
        await press(seen.current)
        expect(seen.current.error).toBeUndefined()
        expect(seen.current.done).toBe(true)
    })
})
