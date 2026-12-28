import jsQR from 'jsqr'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { QrCode, type QrCodeLevel } from './QrCode'
import { QR_CODE_WORDS, QR_QUIET, qrDrawing } from './QrCode.shared'

const SETUP =
    'otpauth://totp/Tidevann:ada@example.org?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Tidevann&algorithm=SHA1&digits=6&period=30'

/** What a scanner reads from the path of a drawn code, with each px dark or light as the path says. */
function scanned(html: string, size: number): string | undefined {
    const pixels = new Uint8ClampedArray(size * size * 4).fill(255)
    const path = /<path d="([^"]*)"/.exec(html)?.[1] ?? ''
    for (const [, x, y, wide, tall] of path.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)/g))
        for (let down = 0; down < Number(tall); down++)
            for (let along = 0; along < Number(wide); along++) {
                const at = ((Number(y) + down) * size + Number(x) + along) * 4
                pixels.fill(0, at, at + 3)
            }
    return jsQR(pixels, size, size, { inversionAttempts: 'dontInvert' })?.data
}

describe('QrCode', () => {
    it('draws a code that a scanner reads, at each level and size', () => {
        for (const level of ['L', 'M', 'Q', 'H'] satisfies QrCodeLevel[])
            for (const size of [180, 200, 333])
                expect(scanned(renderToStaticMarkup(<QrCode value={SETUP} label="Setup" level={level} size={size} />), size)).toBe(SETUP)
        const long = 'x'.repeat(300)
        expect(scanned(renderToStaticMarkup(<QrCode value={long} label="Long" />), 200)).toBe(long)
        expect(scanned(renderToStaticMarkup(<QrCode value="blåbær" label="Name" />), 200)).toBe('blåbær')
    })

    it('has whole modules with at least four light ones around them', () => {
        const drawing = qrDrawing(SETUP, 'M', 200)
        expect(drawing?.module).toBe(3)
        expect(drawing?.start).toBeGreaterThanOrEqual(QR_QUIET * 3)
    })

    it('says what the code is for, and has the text nowhere in the page', () => {
        const html = renderToStaticMarkup(<QrCode value={SETUP} label="Code for your authenticator app" note="Scan it." />)
        expect(html).toContain('role="img" aria-label="Code for your authenticator app"')
        expect(html).not.toContain('otpauth')
        expect(html).not.toContain('JBSWY3DP')
    })

    it('says that a text is too long, for its size or for each code', () => {
        for (const html of [
            renderToStaticMarkup(<QrCode value={SETUP} label="Setup" note="Scan it." size={100} />),
            renderToStaticMarkup(<QrCode value={'x'.repeat(3000)} label="Setup" size={2000} />),
        ]) {
            expect(html).toContain(QR_CODE_WORDS.tooLong)
            expect(html).not.toContain('<svg')
            expect(html).not.toContain('Scan it.')
        }
    })
})
