import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { LocaleProvider } from '../LocaleProvider'
import { describeRepeat, repeatLine } from './repeat'
import { REPEAT_FIELD_WORDS, RepeatField, sayRepeat } from './RepeatField'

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
        expect(describeRepeat({ frequency: 'daily', until: '2027-03-03' }, first)).toBe('Every day, until March 3, 2027')
        expect(repeatLine({ frequency: 'daily', until: '2027-03-03' }, first)).toBe('Every day')
    })

    it('says a rule from the catalog, its weekdays listed and its dates written in the locale', () => {
        const messages = {
            'repeatField.weekdayName': '{day, select, 1 {mandag} 4 {torsdag} other {}}',
            'repeatField.describe':
                '{frequency, select, weekly {{every, plural, one {Kvar veke} other {Kvar # veke}} på {days}} other {Kvar dag}}',
            'repeatField.endsUntil': 'til {day}',
            'repeatField.lastDay': '{date, date, ::MMMMdyyyy}',
        }
        const said = renderToStaticMarkup(
            <LocaleProvider locale="nn-NO" messages={messages}>
                <RepeatField
                    id="repeats"
                    value={{ frequency: 'weekly', weekdays: [1, 4], until: '2027-03-03' }}
                    onValueChange={() => {}}
                    first={first}
                />
            </LocaleProvider>,
        )
        expect(said).toContain('Kvar veke på mandag og torsdag, til 3. mars 2027')
    })

    it('says a rule in English with sayRepeat as describeRepeat does', () => {
        const rule = { frequency: 'weekly', weekdays: [1, 3, 5], count: 4 } as const
        expect(sayRepeat(REPEAT_FIELD_WORDS, rule, first)).toBe(describeRepeat(rule, first))
        expect(sayRepeat(REPEAT_FIELD_WORDS, rule, first)).toBe('Every week on Monday, Wednesday, and Friday, 4 times')
    })
})
