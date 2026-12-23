// @vitest-environment happy-dom
import { Popover as BasePopover } from '@base-ui/react/popover'
import { act, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { Popover, PopoverContent, PopoverTrigger } from './popover'

/** An element's tag and attributes, in order, without the id Base UI makes up. */
function shape(element: ReactElement): string {
    const html = renderToStaticMarkup(element)
    const open = /^<([a-z]+)([^>]*)>/.exec(html)
    if (open === null) throw new Error(`no element in ${html}`)
    const attributes = [...open[2].matchAll(/([a-z-]+)(?:="([^"]*)")?/g)]
        .filter(([, name]) => name !== 'id')
        .map(([, name, value = '']) => `${name}=${value}`)
        .sort()
    return `<${open[1]} ${attributes.join(' ')}>${html.slice(open[0].length)}`
}

describe('a popover before Base UI’s popover has loaded', () => {
    it('draws its trigger as Base UI draws it closed, and no content', () => {
        expect(
            shape(
                <Popover>
                    <PopoverTrigger className="tool" aria-label="Columns">
                        Columns
                    </PopoverTrigger>
                    <PopoverContent>harbor</PopoverContent>
                </Popover>,
            ),
        ).toBe(
            shape(
                <BasePopover.Root>
                    <BasePopover.Trigger data-slot="popover-trigger" className="tool" aria-label="Columns">
                        Columns
                    </BasePopover.Trigger>
                </BasePopover.Root>,
            ),
        )
    })

    it('draws a disabled trigger, one rendered as another element and one drawn by a function as Base UI does', () => {
        expect(
            shape(
                <Popover>
                    <PopoverTrigger disabled>Columns</PopoverTrigger>
                </Popover>,
            ),
        ).toBe(
            shape(
                <BasePopover.Root>
                    <BasePopover.Trigger data-slot="popover-trigger" disabled>
                        Columns
                    </BasePopover.Trigger>
                </BasePopover.Root>,
            ),
        )
        expect(
            shape(
                <Popover>
                    <PopoverTrigger nativeButton={false} render={<span className="chip" />}>
                        Columns
                    </PopoverTrigger>
                </Popover>,
            ),
        ).toBe(
            shape(
                <BasePopover.Root>
                    <BasePopover.Trigger data-slot="popover-trigger" nativeButton={false} render={<span className="chip" />}>
                        Columns
                    </BasePopover.Trigger>
                </BasePopover.Root>,
            ),
        )
        expect(
            shape(
                <Popover>
                    <PopoverTrigger render={(props) => <button {...props} type="button" aria-label="Runs" />} />
                </Popover>,
            ),
        ).toBe(
            shape(
                <BasePopover.Root>
                    <BasePopover.Trigger
                        data-slot="popover-trigger"
                        render={(props) => <button {...props} type="button" aria-label="Runs" />}
                    />
                </BasePopover.Root>,
            ),
        )
    })
})

describe('a popover before Base UI’s popover has loaded, in a page', () => {
    beforeAll(() => {
        globalThis.IS_REACT_ACT_ENVIRONMENT = true
    })

    /** Draws a popover from a fresh copy of the module, whose popover has not loaded yet, and gives its trigger. */
    async function draw() {
        vi.resetModules()
        const fresh = await import('./popover')
        const host = document.createElement('div')
        document.body.append(host)
        const root = createRoot(host)
        act(() =>
            root.render(
                <fresh.Popover>
                    <fresh.PopoverTrigger>Columns</fresh.PopoverTrigger>
                    <fresh.PopoverContent>harbor</fresh.PopoverContent>
                </fresh.Popover>,
            ),
        )
        const trigger = () => host.querySelector('button')
        // The stand-in has no id; Base UI's trigger has the one it makes up.
        expect(trigger()?.id).toBe('')
        const done = () => {
            act(() => root.unmount())
            host.remove()
        }
        return { trigger, done }
    }

    /** Waits, inside act, for Base UI's popover to arrive and for what it starts on the stand-in's behalf. */
    const arrived = () =>
        act(async () => {
            await import('./popover-engine')
            await new Promise((done) => setTimeout(done, 30))
        })

    it('opens on a press given to the stand-in, once it is here', async () => {
        const { trigger, done } = await draw()
        act(() => trigger()?.click())
        await arrived()
        await vi.waitFor(() => expect(trigger()?.getAttribute('aria-expanded')).toBe('true'))
        expect(document.body.textContent).toContain('harbor')
        done()
    })

    it('keeps the focus the stand-in held on the real trigger', async () => {
        const { trigger, done } = await draw()
        act(() => trigger()?.focus())
        await arrived()
        await vi.waitFor(() => expect(trigger()?.id).not.toBe(''))
        expect(document.activeElement).toBe(trigger())
        expect(trigger()?.getAttribute('aria-expanded')).toBe('false')
        done()
    })
})
