// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { ApiPlayground, type ApiAnswer, type ApiSent } from './ApiPlayground'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
})

describe('a send that throws at once', () => {
    it('is shown as a failure, and the Send button is free again', async () => {
        // Not an async function: it throws in the call, before it gives a promise.
        const send = vi.fn((): Promise<ApiAnswer> => {
            throw new Error('No token')
        })
        const heard: ApiSent[] = []
        host = document.createElement('div')
        document.body.append(host)
        const made = createRoot(host)
        root = made
        await act(async () =>
            made.render(
                <ApiPlayground
                    send={send}
                    base="https://api.example.org"
                    defaultRequest={{ method: 'GET', path: '/jobs', params: [] }}
                    onSent={(sent) => heard.push(sent)}
                />,
            ),
        )
        const button = host.querySelector<HTMLButtonElement>('button[type="submit"]')
        expect(button?.disabled).toBe(false)
        await act(async () => button?.click())
        await act(async () => new Promise((done) => setTimeout(done, 10)))
        expect(send).toHaveBeenCalledTimes(1)
        expect(heard.map((sent) => sent.error)).toEqual(['No token'])
        expect(host.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false)
    })
})
