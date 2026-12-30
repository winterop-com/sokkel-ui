// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { Tour, spotlightHole, type TourStep } from './Tour'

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

async function draw(node: React.ReactNode): Promise<HTMLElement> {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await act(async () => root?.render(node))
    return host
}

const STEPS: TourStep[] = [
    { target: '#tour-new', title: 'Start a job', body: 'New starts a job now.' },
    { target: '#tour-new', title: 'Try it', body: 'Press New.', interactive: true },
]

function Page({ steps = STEPS, told }: { steps?: TourStep[]; told: string[] }) {
    const [open, setOpen] = useState(false)
    const [step, setStep] = useState(0)
    return (
        <>
            <button id="tour-start" onClick={() => setOpen(true)}>
                Take the tour
            </button>
            <button id="tour-new" onClick={() => told.push('new')}>
                New
            </button>
            <Tour
                steps={steps}
                open={open}
                onOpenChange={(next) => {
                    told.push(next ? 'open' : 'end')
                    setOpen(next)
                }}
                step={step}
                onStepChange={setStep}
            />
        </>
    )
}

/** The card of the step. The popover draws it a moment after the press, later on a busy computer. */
async function card(): Promise<Element> {
    for (let waited = 0; waited < 5000; waited += 10) {
        const found = document.querySelector('[data-slot="tour-step"]')
        if (found !== null) return found
        await act(async () => new Promise((resolve) => setTimeout(resolve, 10)))
    }
    throw new Error('the card of the step is not drawn')
}

const button = (text: string) => [...document.querySelectorAll('button')].find((each) => each.textContent === text)

describe('Tour', () => {
    it('lays a backdrop over the whole page that takes presses, the target included, and ends on no outside press', async () => {
        const told: string[] = []
        const page = await draw(<Page told={told} />)
        await act(async () => page.querySelector<HTMLButtonElement>('#tour-start')?.click())
        await card()
        const backdrop = document.querySelector<HTMLElement>('[data-slot="tour-backdrop"]')
        expect(backdrop).not.toBeNull()
        expect(backdrop?.className).toContain('pointer-events-auto')
        expect(backdrop?.className).toContain('inset-0')
        expect(backdrop?.style.clipPath).toBe('')
        expect(document.querySelector('[data-slot="tour-spotlight"]')?.className).toContain('pointer-events-none')
        await act(async () => {
            backdrop?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
            backdrop?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
            backdrop?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        })
        expect(told).toEqual([])
        expect(document.querySelector('[data-slot="tour-step"]')).not.toBeNull()
    })

    it('cuts the spotlight out of the backdrop only on an interactive step', async () => {
        const told: string[] = []
        const page = await draw(<Page told={told} />)
        await act(async () => page.querySelector<HTMLButtonElement>('#tour-start')?.click())
        await card()
        await act(async () => button('Next')?.click())
        expect(document.querySelector<HTMLElement>('[data-slot="tour-backdrop"]')?.style.clipPath).toContain('polygon(evenodd')
    })

    it('traps focus in the card, and puts it back where it was when the tour ends', async () => {
        const told: string[] = []
        const page = await draw(<Page told={told} />)
        const start = page.querySelector<HTMLButtonElement>('#tour-start')
        start?.focus()
        await act(async () => start?.click())
        const step = await card()
        await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
        expect(step.contains(document.activeElement)).toBe(true)
        await act(async () => button('Skip tour')?.click())
        expect(told).toEqual(['end'])
        expect(document.activeElement).toBe(start)
    })
})

describe('spotlightHole', () => {
    it('cuts the target and its ring out of the whole window', () => {
        expect(spotlightHole({ left: 10, top: 20, width: 100, height: 30 })).toBe(
            'polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, 6px 16px, 6px 54px, 114px 54px, 114px 16px, 6px 16px)',
        )
    })
})
