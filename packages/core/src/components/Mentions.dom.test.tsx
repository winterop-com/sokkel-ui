// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { Composer } from './Composer'
import type { MentionPerson } from './Mentions'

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

describe('a search for people that throws at once', () => {
    it('leaves the composer drawn, and finds no one', async () => {
        // Not an async function: it throws in the call, before it gives a promise.
        const search = vi.fn((): Promise<readonly MentionPerson[]> => {
            throw new Error('No token')
        })
        host = document.createElement('div')
        document.body.append(host)
        const made = createRoot(host)
        root = made
        await act(async () =>
            made.render(
                <Composer
                    value="Ask @"
                    onValueChange={() => undefined}
                    onSend={() => undefined}
                    mentions={{ people: search, defaultOpen: true }}
                />,
            ),
        )
        await act(async () => new Promise((done) => setTimeout(done, 10)))
        expect(search).toHaveBeenCalledTimes(1)
        expect(host.querySelector('textarea')).not.toBeNull()
        expect(document.querySelector('[role="option"]')).toBeNull()
    })
})
