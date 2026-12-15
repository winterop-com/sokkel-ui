import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PhoneNumber } from './PhoneNumber'
import { telHref } from './PhoneNumber.shared'

describe('PhoneNumber', () => {
    it('dials the number with its separators taken out, keeping the plus and the dialer marks', () => {
        expect(telHref('+47 22 33 44 55')).toBe('tel:+4722334455')
        expect(telHref('+1 (555) 010-0199')).toBe('tel:+15550100199')
        expect(telHref(' 020.7946.0018 ext,12')).toBe('tel:02079460018,12')
        expect(telHref('*21#')).toBe('tel:*21#')
    })

    it('draws the number as given in a link named for calling it, a finger tall on a phone', () => {
        const html = renderToStaticMarkup(<PhoneNumber value="+47 22 33 44 55" />)
        expect(html).toContain('href="tel:+4722334455"')
        expect(html).toContain('aria-label="Call +47 22 33 44 55"')
        expect(html).toContain('max-md:after:h-finger')
        expect(html).toContain('>+47 22 33 44 55</span>')
        expect(renderToStaticMarkup(<PhoneNumber value="+47 22 33 44 55" plain />)).not.toContain('href')
    })
})
