// @vitest-environment happy-dom
import { act, Suspense } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, expect, it } from 'vitest'

import { early } from './early'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})
afterEach(() => {
    act(() => root?.unmount())
    host.remove()
})

/** A part in a module of its own, and the texts that were on the page, in their order. */
function setup() {
    const seen: string[] = []
    let calls = 0
    const Hello = ({ name }: { name: string }) => {
        seen.push(name)
        return <p>{name}</p>
    }
    const Wait = () => {
        seen.push('wait')
        return <p>wait</p>
    }
    const part = early(
        () => {
            calls += 1
            return Promise.resolve({ Hello })
        },
        (module) => module.Hello,
    )
    host = document.body.appendChild(document.createElement('div'))
    root = createRoot(host)
    const page = (
        <Suspense fallback={<Wait />}>
            <part.Part name="ada" />
        </Suspense>
    )
    return { ...part, seen, page, calls: () => calls }
}

it('draws a loaded part without its fallback', async () => {
    const { load, page, seen, calls } = setup()
    await load()
    act(() => root?.render(page))
    expect(host.textContent).toBe('ada')
    expect(seen).not.toContain('wait')
    expect(calls()).toBe(1)
})

it('loads a part that is not loaded when it is drawn', async () => {
    const { page, seen, calls } = setup()
    await act(async () => root?.render(page))
    expect(host.textContent).toBe('ada')
    expect(seen[0]).toBe('wait')
    expect(calls()).toBe(1)
})
