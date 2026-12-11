import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { StatusServer } from './StatusServer'

describe('a server in the status line', () => {
    it('says a server that answers with its dot alone, named for a screen reader', () => {
        const html = renderToStaticMarkup(<StatusServer name="api.example.org" state="up" />)
        expect(html).toContain('aria-label="Connected"')
        expect(html).toContain('api.example.org')
        expect(html).not.toContain('>Connected<')
    })

    it('pulses while it is asked, saying no words', () => {
        const html = renderToStaticMarkup(<StatusServer name="api.example.org" state="checking" />)
        expect(html).toContain('animate-pulse')
        expect(html).not.toContain('>Checking<')
    })

    it('writes the state beside the name when the server does not answer, in the server menu’s words', () => {
        expect(renderToStaticMarkup(<StatusServer name="api.example.org" state="down" />)).toContain('>Not answering<')
        expect(renderToStaticMarkup(<StatusServer name="api.example.org" state="down" words={{ down: 'Offline' }} />)).toContain(
            '>Offline<',
        )
    })

    it('takes the app’s own states', () => {
        const html = renderToStaticMarkup(
            <StatusServer name="worker" state="degraded" states={{ degraded: { label: 'Degraded', color: 'warning' } }} />,
        )
        expect(html).toContain('>Degraded<')
    })

    it('draws an identifier in the code face', () => {
        expect(renderToStaticMarkup(<StatusServer name="api.example.org" state="up" code />)).toContain('font-mono')
    })
})
