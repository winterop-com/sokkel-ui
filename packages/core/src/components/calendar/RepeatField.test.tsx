import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { describeRepeat, repeatLine } from './repeat'
import { RepeatField } from './RepeatField'

const first = new Date(2026, 11, 7, 9, 0)

describe('RepeatField', () => {
    it('says the rule and its end in its own words', () => {
        const counted = renderToStaticMarkup(
            <RepeatField id="repeats" value={{ frequency: 'weekly', count: 10 }} onValueChange={() => {}} first={first} />,
        )
        expect(counted).toContain('Every week on Monday, 10 times')
        const once = renderToStaticMarkup(
            <RepeatField id="repeats" value={{ frequency: 'daily', count: 1 }} onValueChange={() => {}} first={first} />,
        )
        expect(once).toContain('Every day, once')
        const until = renderToStaticMarkup(
            <RepeatField
                id="repeats"
                value={{ frequency: 'daily', until: '2027-03-03' }}
                onValueChange={() => {}}
                first={first}
                words={{ endsUntil: (day) => `til ${day}`, lastDay: () => '3. mars 2027', withEnd: (line, end) => `${line} (${end})` }}
            />,
        )
        expect(until).toContain('Every day (til 3. mars 2027)')
    })

    it('keeps the English line whole in describeRepeat, the end apart in repeatLine', () => {
        expect(describeRepeat({ frequency: 'daily', until: '2027-03-03' }, first)).toBe('Every day, until 3 March 2027')
        expect(repeatLine({ frequency: 'daily', until: '2027-03-03' }, first)).toBe('Every day')
    })
})
