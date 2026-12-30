import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { AccountMenu } from './AccountMenu'
import { AsyncSelect } from './AsyncSelect'
import { MonthGrid } from './calendar/MonthGrid'
import { WeekGrid } from './calendar/WeekGrid'
import { ChannelHeader } from './ChannelHeader'
import { CommentThread } from './CommentThread'
import { RefreshControl } from './dashboard/TimeRange'
import { DockLayout } from './DockLayout'
import { FileField } from './FileField'
import { FileGrid } from './FileList'
import { LocaleProvider } from './LocaleProvider'
import { Rail } from './Rail'
import { SortableGrid, SortableList } from './Sortable'
import { Combobox, ComboboxChip, ComboboxChips, ComboboxInput } from './ui/combobox'
import { Command, CommandItem, CommandList, CommandSeparator } from './ui/command'
import { Questionnaire, QuestionnaireInput, QuestionnaireItem, QuestionnaireTitle } from './ui/questionnaire'
import { Slider } from './ui/slider'

const noop = () => undefined
const drawn = (element: ReactElement) => renderToStaticMarkup(element)
const names = (html: string) => [...html.matchAll(/<(?:button|a) [^>]*aria-label="([^"]*)"/g)].map((match) => match[1])

// A person who speaks to the computer says what they see, so the name of a control contains its visible text.
describe('the name of a control contains what it shows', () => {
    it('of the account, open and folded', () => {
        expect(names(drawn(<AccountMenu name="grace" detail="admin" />))).toContain('Account: grace, admin')
        expect(names(drawn(<AccountMenu name="grace" collapsed />))).toContain('Account: grace')
        expect(drawn(<AccountMenu name="grace" />)).toMatch(/<span aria-hidden="true">G<\/span>/i)
    })

    it('of a collapsed rail’s entry, with its count or its unread mark', () => {
        const html = drawn(
            <Rail
                collapsed
                name="Tidevann"
                groups={[
                    {
                        id: 'operate',
                        title: 'Operate',
                        entries: [
                            { id: 'runs', label: 'Runs', href: '#runs', count: 3 },
                            { id: 'alerts', label: 'Alerts', href: '#alerts', unread: true },
                            { id: 'files', label: 'Files', href: '#files', count: 0 },
                            { id: 'log', label: 'Log', href: '#log', count: 120 },
                        ],
                    },
                ]}
            />,
        )
        expect(names(html)).toEqual(expect.arrayContaining(['Runs 3', 'Files', 'Log 99+']))
        expect(names(html).find((name) => name.startsWith('Alerts'))).toMatch(/^Alerts \S/)
    })

    it('of a comment’s like button, with its count', () => {
        const comments = [{ id: 'a', author: 'ada', time: 'now', body: 'harbor', likes: '1.2k' }]
        expect(names(drawn(<CommentThread comments={comments} onLike={noop} />))).toContain('Like: 1.2k')
    })

    it('of the interval of a refresh', () => {
        const at = (interval: number) =>
            names(drawn(<RefreshControl onRefresh={noop} interval={interval} onIntervalChange={noop} />)).at(-1)
        expect(at(30)).toMatch(/: 30/)
        expect(at(0)).toMatch(/: Off$/i)
    })

    it('of a channel’s members, whose initials are only pictures', () => {
        const html = drawn(<ChannelHeader name="harbor" members={[{ name: 'ada' }]} memberCount={4} />)
        expect(html).toMatch(/<span aria-hidden="true" class="hidden -space-x-1/)
    })
})

describe('the name of an input and of an icon button', () => {
    it('is on the input of a slider, on each thumb of a range', () => {
        const one = drawn(<Slider aria-label="Retries" aria-describedby="hint" defaultValue={[3]} />)
        expect(one.match(/aria-label="Retries"/g)).toHaveLength(1)
        expect(one).toMatch(/<input[^>]*aria-label="Retries"/)
        expect(one).toMatch(/<input[^>]*aria-describedby="hint"/)
        const two = drawn(<Slider aria-label="Hours" defaultValue={[3, 8]} />)
        expect(two.match(/<input[^>]*aria-label="Hours"/g)).toHaveLength(2)
        expect(two).toMatch(/data-slot="slider"[^>]*aria-label="Hours"|aria-label="Hours"[^>]*data-slot="slider"/)
    })

    it('is the title of the question, on the input of a questionnaire', () => {
        const html = drawn(
            <Questionnaire items={[{ name: 'file' }]}>
                <QuestionnaireItem name="file">
                    <QuestionnaireTitle>Which file?</QuestionnaireTitle>
                    <QuestionnaireInput />
                </QuestionnaireItem>
            </Questionnaire>,
        )
        const id = /aria-labelledby="([^"]+)"/.exec(/<input[^>]*>/.exec(html)?.[0] ?? '')?.[1]
        expect(id).toBeTruthy()
        expect(html).toMatch(new RegExp(`<legend[^>]*id="${id}"`))
    })

    it('is a word on each button of a combobox', () => {
        const field = drawn(
            <Combobox items={['harbor']} defaultValue="harbor">
                <ComboboxInput showClear />
            </Combobox>,
        )
        expect(names(field)).toEqual(expect.arrayContaining(['Show the choices', 'Clear']))
        const chips = drawn(
            <Combobox items={['harbor']} multiple readOnly defaultValue={['harbor']}>
                <ComboboxChips>
                    <ComboboxChip>harbor</ComboboxChip>
                </ComboboxChips>
            </Combobox>,
        )
        expect(names(chips)).toContain('Remove')
        expect(chips).not.toMatch(/data-slot="combobox-chip"[^>]*aria-readonly|aria-readonly[^>]*data-slot="combobox-chip"/)
    })
})

describe('roles that a screen reader can use', () => {
    const DAY = new Date(2026, 10, 18)

    it('names a day of the month in the language of the page', () => {
        const month = (locale: string) =>
            drawn(
                <LocaleProvider locale={locale}>
                    <MonthGrid month={DAY} now={DAY} events={[]} onSelectDay={noop} />
                </LocaleProvider>,
            )
        expect(month('en-US')).toContain('aria-label="Wednesday, November 18, 2026"')
        expect(month('nb')).toContain('aria-label="onsdag 18. november 2026"')
    })

    it('gives the line for now and the hours of a second time zone a role, so that their names count', () => {
        const html = drawn(<WeekGrid days={[DAY]} now={new Date(2026, 10, 18, 9)} events={[]} secondZone={{ label: 'UTC', offset: -60 }} />)
        expect(html).toMatch(/<div role="img" aria-label="Now"/)
        expect(html).toMatch(/<div role="group"[^>]*aria-label="UTC"/)
    })

    it('puts the tiles of a grid of files in rows', () => {
        const html = drawn(<FileGrid entries={[{ id: 'a', name: 'orders.csv', kind: 'table', size: 10, modified: '' }]} />)
        expect(html).toMatch(/role="grid"[^>]*><div role="row" class="contents"><div role="gridcell"/)
    })

    it('is a group, not a list, where each item is a button that drags', () => {
        const props = { items: ['a'], itemKey: String, itemLabel: String, renderItem: String, onMove: noop, label: 'Steps' }
        expect(drawn(<SortableGrid {...props} />)).toMatch(/<ul role="group"/)
        expect(drawn(<SortableList {...props} handle="item" />)).toMatch(/<ul role="group"/)
        expect(drawn(<SortableList {...props} />)).not.toContain('<ul role=')
    })

    it('keeps the refused files a list, inside the alert', () => {
        const html = drawn(
            <FileField
                id="file"
                label="File"
                value={[]}
                onValueChange={noop}
                refused={[{ file: new File(['a'], 'a.zip'), reason: 'type' }]}
                onRefusedChange={noop}
            />,
        )
        expect(html).toMatch(/<div role="alert"[^>]*><ul class="[^"]*"><li/)
    })

    it('says read-only on the field of an async select, not on its chips', () => {
        const html = drawn(
            <AsyncSelect
                multiple
                readOnly
                id="jobs"
                value={['fetch']}
                onValueChange={noop}
                load={() => Promise.resolve([])}
                itemKey={String}
                itemLabel={String}
            />,
        )
        expect(html).toContain('fetch')
        expect(html).not.toMatch(/<div[^>]*aria-readonly/)
    })

    it('says nothing on the box around a tab that drags, which a list of tabs cannot hold', () => {
        const html = drawn(
            <DockLayout panels={[{ id: 'scene', title: 'Scene', content: 'harbor' }]} defaultValue={{ left: { panels: ['scene'] } }}>
                harbor
            </DockLayout>,
        )
        const box = /<span[^>]*data-slot="dock-layout-tab"[^>]*>/.exec(html)?.[0]
        expect(box).toBeDefined()
        expect(box).not.toMatch(/ (aria-|role=)/)
    })

    it('draws a rule in a list of commands for the eye only', () => {
        const html = drawn(
            <Command>
                <CommandList>
                    <CommandItem>Run</CommandItem>
                    <CommandSeparator alwaysRender />
                </CommandList>
            </Command>,
        )
        expect(html).toMatch(/cmdk-separator="" role="presentation"/)
    })
})
