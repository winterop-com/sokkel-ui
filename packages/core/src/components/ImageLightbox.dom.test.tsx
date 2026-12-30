// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'

import { ImageLightbox } from './ImageLightbox'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

it('names the zoom button of an open image with the percent that it shows', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    await act(async () => {
        root.render(<ImageLightbox src="harbor.png" alt="The harbor" defaultOpen />)
        await new Promise((done) => setTimeout(done, 50))
    })
    const zoom = [...document.querySelectorAll('button')].find((button) => /^\d+%$/.test(button.textContent ?? ''))
    expect(zoom).toBeDefined()
    expect(zoom?.getAttribute('aria-label')).toContain(zoom?.textContent)
    act(() => root.unmount())
    host.remove()
})
