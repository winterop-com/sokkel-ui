// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { Banner } from './Banner'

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

function draw(node: React.ReactNode) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(node))
    return host
}

describe('Banner dismiss', () => {
    it('keeps a lone dismiss at the line end', () => {
        const drawn = draw(
            <Banner tone="warning" onOpenChange={() => {}}>
                This instance is read-only while it is being upgraded.
            </Banner>,
        )
        expect(drawn.querySelector('button')?.className).toContain('ms-auto')
    })

    it('leaves the dismiss beside the actions, which take the line end', () => {
        const drawn = draw(
            <Banner tone="warning" actions={<a href="#retry">Retry</a>} onOpenChange={() => {}}>
                The server is not answering.
            </Banner>,
        )
        expect(drawn.querySelector('button')?.className).not.toContain('ms-auto')
    })
})
