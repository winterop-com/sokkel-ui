import { describe, expect, it } from 'vitest'

import {
    AT_REST,
    draftOf,
    editCycle,
    editKey,
    failureOf,
    nextColumn,
    nextEditableCell,
    readDraft,
    shownValue,
    typesInto,
    type EditAction,
    type EditState,
} from './edit'

const run = (actions: EditAction[], from: EditState = AT_REST) => actions.reduce(editCycle, from)

describe('the edit cycle', () => {
    it('opens on the value, takes what is typed, holds it while it saves, and closes once saved', () => {
        const open = run([{ type: 'start', draft: '0 2 * * *' }])
        expect(open).toEqual({ editing: true, draft: '0 2 * * *', saving: false, error: null })
        const typed = editCycle(open, { type: 'change', draft: '30 2 * * *' })
        const saving = editCycle(typed, { type: 'save' })
        expect(saving).toEqual({ editing: true, draft: '30 2 * * *', saving: true, error: null })
        expect(editCycle(saving, { type: 'saved' })).toEqual(AT_REST)
    })

    it('keeps the editor open on the typed value with the reason when a save is refused', () => {
        const refused = run([
            { type: 'start', draft: '3' },
            { type: 'change', draft: '12' },
            { type: 'save' },
            { type: 'failed', error: 'At most 10 retries' },
        ])
        expect(refused).toEqual({ editing: true, draft: '12', saving: false, error: 'At most 10 retries' })
    })

    it('clears a refusal as soon as the value is changed, as a refused field is no longer refused once changed', () => {
        const refused = run([
            { type: 'start', draft: '12' },
            { type: 'failed', error: 'At most 10 retries' },
        ])
        expect(editCycle(refused, { type: 'change', draft: '1' })).toMatchObject({ draft: '1', error: null })
    })

    it('drops the draft on cancel, but neither cancels nor types while a save runs', () => {
        const open = run([
            { type: 'start', draft: 'ada' },
            { type: 'change', draft: 'grace' },
        ])
        expect(editCycle(open, { type: 'cancel' })).toEqual(AT_REST)
        const saving = editCycle(open, { type: 'save' })
        expect(editCycle(saving, { type: 'cancel' })).toBe(saving)
        expect(editCycle(saving, { type: 'change', draft: 'linus' })).toBe(saving)
        expect(editCycle(saving, { type: 'start', draft: 'linus' })).toBe(saving)
    })

    it('saves nothing that is not open', () => {
        expect(editCycle(AT_REST, { type: 'save' })).toBe(AT_REST)
        expect(editCycle(AT_REST, { type: 'change', draft: 'x' })).toBe(AT_REST)
    })
})

describe('drafts and values', () => {
    it('starts an editor from a value as text, an empty one for none', () => {
        expect(draftOf('nightly-export')).toBe('nightly-export')
        expect(draftOf(3)).toBe('3')
        expect(draftOf(null)).toBe('')
        expect(draftOf(undefined)).toBe('')
    })

    it('starts a number editor from the number as the locale writes it, with no digit groups', () => {
        expect(draftOf(1250.5, 'number')).toBe('1250.5')
        expect(draftOf(1250.5, 'number', 'nb-NO')).toBe('1250,5')
        expect(draftOf(0.1 + 0.2, 'number')).toBe('0.30000000000000004')
        expect(draftOf(null, 'number', 'nb-NO')).toBe('')
        // Text in a number editor, and a number in a text editor, stay as they are.
        expect(draftOf('12 kg', 'number', 'nb-NO')).toBe('12 kg')
        expect(draftOf(1.5, 'text', 'nb-NO')).toBe('1.5')
    })

    it('reads a number as its editor writes it, and nothing as none', () => {
        expect(readDraft('42', 'number')).toEqual({ value: 42 })
        expect(readDraft(' 1,204 ', 'number')).toEqual({ value: 1204 })
        expect(readDraft('-0.5', 'number')).toEqual({ value: -0.5 })
        expect(readDraft('.5', 'number')).toEqual({ value: 0.5 })
        expect(readDraft('1e3', 'number')).toEqual({ value: 1000 })
        expect(readDraft('', 'number')).toEqual({ value: null })
        expect(readDraft('  ', 'number')).toEqual({ value: null })
        for (const text of ['twelve', '12px', '1.2.3']) expect(readDraft(text, 'number')).toEqual({ error: 'Enter a number' })
    })

    it('reads a number with the decimal mark of the locale, and what it read is what it starts from', () => {
        expect(readDraft('2,5', 'number', undefined, 'nb-NO')).toEqual({ value: 2.5 })
        expect(readDraft('1 250,5', 'number', undefined, 'nb-NO')).toEqual({ value: 1250.5 })
        // A comma in the wrong place is not dropped: 1,5 is no number where the decimal mark is a point.
        expect(readDraft('1,5', 'number', undefined, 'en-US')).toEqual({ error: 'Enter a number' })
        for (const locale of ['en-US', 'nb-NO', 'de-DE', 'fil']) {
            for (const value of [0, 7, -2.5, 1250.5, 0.1 + 0.2, 1e21, 1e-7]) {
                expect(readDraft(draftOf(value, 'number', locale), 'number', undefined, locale)).toEqual({ value })
            }
        }
    })

    it('never takes a lone sign or decimal mark as no value or as a number', () => {
        for (const locale of ['en-US', 'nb-NO']) {
            for (const text of [',', '-', '+', '.', '−', ' , ']) {
                expect(readDraft(text, 'number', undefined, locale)).toEqual({ error: 'Enter a number' })
            }
        }
    })

    it('refuses text that is not a number in a number editor, in the words given', () => {
        expect(readDraft('7', 'number')).toEqual({ value: 7 })
        expect(readDraft('', 'number')).toEqual({ value: null })
        expect(readDraft('seven', 'number')).toEqual({ error: 'Enter a number' })
        expect(readDraft('seven', 'number', { notNumber: 'Skriv et tall', failed: 'Ikke lagret' })).toEqual({ error: 'Skriv et tall' })
        expect(readDraft(' spaced ', 'text')).toEqual({ value: ' spaced ' })
    })

    it("takes a date's draft as the day its field read, and nothing as none", () => {
        expect(readDraft('2026-11-08', 'date')).toEqual({ value: '2026-11-08' })
        expect(readDraft('', 'date')).toEqual({ value: null })
    })

    it("takes a time's draft as the time its field read, and nothing as none", () => {
        expect(readDraft('02:30', 'time')).toEqual({ value: '02:30' })
        expect(readDraft('', 'time')).toEqual({ value: null })
    })

    it('refuses text that is not a date or a time, and never takes it as no value', () => {
        for (const text of ['tomorrow', '2026-02-30', '2026-13']) expect(readDraft(text, 'date')).toEqual({ error: 'Could not save' })
        for (const text of ['noon', '25:00', '14:30:15']) expect(readDraft(text, 'time')).toEqual({ error: 'Could not save' })
        expect(readDraft('noon', 'time', { notNumber: 'Skriv et tall', failed: 'Ikke lagret' })).toEqual({ error: 'Ikke lagret' })
    })

    it('draws a number in figures and a choice by its label', () => {
        expect(shownValue(12345, 'number')).toBe('12,345')
        expect(shownValue('ada', 'select', [{ value: 'ada', label: 'Ada' }])).toBe('Ada')
        expect(shownValue('linus', 'select', [{ value: 'ada' }])).toBe('linus')
        expect(shownValue(null, 'text')).toBe('')
    })

    it("says a refusal by the app's message, or by the words for one without", () => {
        expect(failureOf(new Error('The scheduler reads five fields'))).toBe('The scheduler reads five fields')
        expect(failureOf('Taken')).toBe('Taken')
        expect(failureOf(undefined)).toBe('Could not save')
        expect(failureOf(new Error(''), { failed: 'Ikke lagret' })).toBe('Ikke lagret')
    })
})

describe('the keys in an editor', () => {
    it('saves a line on Enter, and drops it on Escape', () => {
        expect(editKey({ key: 'Enter' }, 'text', false)).toBe('save')
        expect(editKey({ key: 'Enter' }, 'number', false)).toBe('save')
        expect(editKey({ key: 'Escape' }, 'text', false)).toBe('cancel')
        expect(editKey({ key: 'a' }, 'text', false)).toBeUndefined()
    })

    it('keeps Enter for a new line in several lines, saving on Command or Ctrl with Enter', () => {
        expect(editKey({ key: 'Enter' }, 'multiline', false)).toBeUndefined()
        expect(editKey({ key: 'Enter', shiftKey: true }, 'multiline', true)).toBeUndefined()
        expect(editKey({ key: 'Enter', metaKey: true }, 'multiline', false)).toBe('save')
        expect(editKey({ key: 'Enter', ctrlKey: true }, 'multiline', true)).toBe('save')
    })

    it('leaves Enter to a select, which picks from its list', () => {
        expect(editKey({ key: 'Enter' }, 'select', true)).toBeUndefined()
        expect(editKey({ key: 'Escape' }, 'select', true)).toBe('cancel')
    })

    it('in a cell, moves down on Enter, up with Shift, and across on Tab', () => {
        expect(editKey({ key: 'Enter' }, 'number', true)).toBe('down')
        expect(editKey({ key: 'Enter', shiftKey: true }, 'number', true)).toBe('up')
        expect(editKey({ key: 'Tab' }, 'select', true)).toBe('next')
        expect(editKey({ key: 'Tab', shiftKey: true }, 'text', true)).toBe('previous')
        // Outside a cell, Tab is the page's: leaving the editor saves it.
        expect(editKey({ key: 'Tab' }, 'text', false)).toBeUndefined()
    })

    it('lets an input method finish composing before Enter saves', () => {
        expect(editKey({ key: 'Enter', isComposing: true }, 'text', true)).toBeUndefined()
        // Safari sends the committing Enter after the composition ends, marked only by its key code.
        expect(editKey({ key: 'Enter', keyCode: 229 }, 'text', true)).toBeUndefined()
        expect(editKey({ key: 'Enter', nativeEvent: { isComposing: true } }, 'text', false)).toBeUndefined()
    })

    it('opens a cell at rest on a typed character, never on Space or a chord', () => {
        expect(typesInto({ key: '7' })).toBe(true)
        expect(typesInto({ key: 'ø' })).toBe(true)
        expect(typesInto({ key: ' ' })).toBe(false)
        expect(typesInto({ key: 'c', metaKey: true })).toBe(false)
        expect(typesInto({ key: 'v', ctrlKey: true })).toBe(false)
        expect(typesInto({ key: 'Enter' })).toBe(false)
        expect(typesInto({ key: 'ArrowDown' })).toBe(false)
    })
})

describe('moving between cells', () => {
    const rows = ['r1', 'r2', 'r3']
    const columns = ['schedule', 'retries', 'owner']

    it('steps across a row, then onto the next row, and stops past the end', () => {
        expect(nextEditableCell(rows, columns, { row: 'r1', column: 'schedule' }, 1)).toEqual({ row: 'r1', column: 'retries' })
        expect(nextEditableCell(rows, columns, { row: 'r1', column: 'owner' }, 1)).toEqual({ row: 'r2', column: 'schedule' })
        expect(nextEditableCell(rows, columns, { row: 'r3', column: 'owner' }, 1)).toBeUndefined()
    })

    it('steps back the same way', () => {
        expect(nextEditableCell(rows, columns, { row: 'r2', column: 'schedule' }, -1)).toEqual({ row: 'r1', column: 'owner' })
        expect(nextEditableCell(rows, columns, { row: 'r1', column: 'schedule' }, -1)).toBeUndefined()
    })

    it('skips cells that may not be edited', () => {
        const locked = (row: string, column: string) => !(row === 'r2' && column !== 'owner')
        expect(nextEditableCell(rows, columns, { row: 'r1', column: 'owner' }, 1, locked)).toEqual({ row: 'r2', column: 'owner' })
        expect(nextEditableCell(rows, columns, { row: 'r3', column: 'schedule' }, -1, locked)).toEqual({ row: 'r2', column: 'owner' })
    })

    it('starts from a column that is not editable at the first or last editable one in its row', () => {
        expect(nextEditableCell(rows, columns, { row: 'r2', column: 'job' }, 1)).toEqual({ row: 'r2', column: 'schedule' })
        expect(nextEditableCell(rows, columns, { row: 'r2', column: 'job' }, -1)).toEqual({ row: 'r2', column: 'owner' })
    })

    it('moves the active column by the arrows within the row', () => {
        const all = ['job', ...columns]
        expect(nextColumn(all, 'job', 1)).toBe('schedule')
        expect(nextColumn(all, 'owner', 1)).toBe('owner')
        expect(nextColumn(all, 'job', -1)).toBe('job')
        expect(nextColumn(all, undefined, 1)).toBe('job')
    })
})
