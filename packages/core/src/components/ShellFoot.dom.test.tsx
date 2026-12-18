// @vitest-environment happy-dom
import { act, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { Shell } from './Shell'
import { StatusLine } from './StatusLine'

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
    vi.unstubAllGlobals()
})

function mount(node: ReactNode) {
    vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('min-width'),
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
    }))
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(node))
}

const press = (name: string) =>
    act(() => {
        ;[...(host?.querySelectorAll('button') ?? [])].find((button) => button.textContent === name)?.click()
    })

describe('the shell’s foot', () => {
    it('keeps the page mounted, and its state, as the foot comes and goes', () => {
        function Page({ onFoot }: { onFoot: () => void }) {
            const [count, setCount] = useState(0)
            return (
                <>
                    <button type="button" onClick={() => setCount(count + 1)}>
                        count {count}
                    </button>
                    <button type="button" onClick={onFoot}>
                        foot
                    </button>
                </>
            )
        }
        function App() {
            const [footed, setFooted] = useState(false)
            const foot = footed ? <StatusLine note="Saving" /> : undefined
            return (
                <Shell rail={null} foot={foot}>
                    <Page onFoot={() => setFooted(!footed)} />
                </Shell>
            )
        }
        mount(<App />)
        press('count 0')
        press('count 1')
        press('foot')
        expect(host?.querySelector('footer')).not.toBeNull()
        expect(host?.textContent).toContain('count 2')
        press('foot')
        expect(host?.querySelector('footer')).toBeNull()
        expect(host?.textContent).toContain('count 2')
    })
})
