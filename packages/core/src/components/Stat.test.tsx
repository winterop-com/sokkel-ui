import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Stat } from './Stat'

describe('Stat', () => {
    it('points the change down for either minus, and as direction says when given', () => {
        const arrow = (props: { change: string; direction?: 'up' | 'down' | 'flat' }) =>
            /lucide-(arrow-[a-z-]+)/.exec(renderToStaticMarkup(<Stat label="Runs" value="40" {...props} />))?.[1]
        expect([
            arrow({ change: '−5' }),
            arrow({ change: '-5' }),
            arrow({ change: '+5' }),
            arrow({ change: '(3)', direction: 'down' }),
            arrow({ change: '0', direction: 'flat' }),
        ]).toEqual(['arrow-down-right', 'arrow-down-right', 'arrow-up-right', 'arrow-down-right', 'arrow-right'])
    })
})
