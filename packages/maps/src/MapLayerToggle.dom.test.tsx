// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'

import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { MapContext, type MapContextValue } from './context'
import { labelRegistry } from './layer'
import { MapLayerToggle } from './MapLayerToggle'
import { MapNote } from './MapNote'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

const drawn: { host: HTMLElement; root: Root }[] = []
afterEach(() => {
    for (const { host, root } of drawn.splice(0)) {
        act(() => root.unmount())
        host.remove()
    }
})

/** Draws a part in a map's context whose corners are elements of their own, and hands back the corners. */
function draw(part: ReactElement) {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    const host = document.createElement('div')
    document.body.append(host)
    const corners = {
        'top-left': document.createElement('div'),
        'top-right': document.createElement('div'),
        'bottom-left': document.createElement('div'),
        'bottom-right': document.createElement('div'),
    }
    host.append(...Object.values(corners))
    const value: MapContextValue = {
        map: {} as MapContextValue['map'],
        scope: host,
        overlay: host,
        corners,
        dark: false,
        reading: 0,
        selected: null,
        select: () => undefined,
        register: () => () => undefined,
        holdCamera: () => () => undefined,
        takeClicks: () => undefined,
        labels: labelRegistry(),
    }
    const root = createRoot(host)
    drawn.push({ host, root })
    const render = (next: ReactElement) =>
        act(() =>
            root.render(
                <TooltipProvider>
                    <MapContext.Provider value={value}>{next}</MapContext.Provider>
                </TooltipProvider>,
            ),
        )
    render(part)
    return { corners, render }
}

describe('a layer toggle', () => {
    it('stands among the controls, pressed while its layer is shown, named for the layer', () => {
        const { corners } = draw(<MapLayerToggle label="Zones" icon={<svg />} visible />)
        const button = corners['top-right'].querySelector('button')
        expect(button?.getAttribute('aria-label')).toBe('Zones')
        expect(button?.getAttribute('aria-pressed')).toBe('true')
    })

    it('asks for the layer hidden when pressed while shown, and holds the state itself when the app does not', () => {
        const asked: boolean[] = []
        const { corners } = draw(
            <MapLayerToggle label="Zones" icon={<svg />} corner="bottom-left" onVisibleChange={(next) => asked.push(next)} />,
        )
        const button = () => corners['bottom-left'].querySelector('button')
        act(() => button()?.click())
        expect(asked).toEqual([false])
        expect(button()?.getAttribute('aria-pressed')).toBe('false')
        act(() => button()?.click())
        expect(asked).toEqual([false, true])
    })
})

describe('a map note', () => {
    it('says its words as a status in its corner, its icon hidden from a screen reader', () => {
        const { corners } = draw(<MapNote icon={<svg />}>Press the map to set the start</MapNote>)
        const note = corners['top-left'].querySelector('[role="status"]')
        expect(note?.textContent).toBe('Press the map to set the start')
        expect(note?.querySelector('[aria-hidden]')).not.toBeNull()
    })
})
