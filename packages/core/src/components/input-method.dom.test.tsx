// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { AddressInput } from './AddressInput'
import { CommentComposer } from './CommentThread'
import { ConversationHistory } from './ConversationHistory'
import { EmojiPicker, loadEmojiData } from './EmojiPicker'
import { FilterBar } from './FilterBar'
import { PromptDialog } from './PromptDialog'
import { TextField } from './TextField'
import { Tree } from './Tree'
import { TypedConfirmDialog } from './TypedConfirmDialog'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    await loadEmojiData()
    // A table draws its rows again when its menus arrive, so they are here before a person types in a row.
    await Promise.all([import('./table-parts'), import('./ui/context-menu-engine'), import('./ui/menu-engine')])
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
})

/** Draws a part, and lets what it loads arrive. */
async function draw(element: ReactElement) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    await act(async () => made.render(element))
    await act(async () => new Promise((done) => setTimeout(done, 50)))
}

const press = (target: Element, init: KeyboardEventInit) =>
    act(async () => void target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })))

const fieldNow = () => document.querySelector<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]), textarea')

interface Case {
    /** The part, with what its Enter does. */
    part: (heard: () => void) => ReactElement
    /** What the person types. */
    text: string
    /** Opens the field, where the part does not show it at once. */
    open?: () => Promise<void>
    /** The modifier that the part asks for with Enter. */
    held?: KeyboardEventInit
}

const CASES: Record<string, Case> = {
    AddressInput: { part: (heard) => <AddressInput value={[]} onValueChange={heard} />, text: 'ada@example.org' },
    'the rename of Tree': {
        part: (heard) => <Tree label="Projects" nodes={[{ id: 'harbor', label: 'Harbor' }]} onRename={heard} />,
        text: 'みなと',
        open: async () => {
            const row = document.querySelector('[data-id="harbor"]')
            if (row !== null) await press(row, { key: 'F2' })
        },
    },
    'the rename of ConversationHistory': {
        part: (heard) => (
            <ConversationHistory conversations={[{ id: 'a', title: 'Retry policy', time: 0 }]} defaultRenaming="a" onRename={heard} />
        ),
        text: 'みなと',
    },
    'the search of EmojiPicker': { part: (heard) => <EmojiPicker onSelect={heard} />, text: 'thumbs' },
    'a line of TextField': { part: (heard) => <TextField id="name" label="Name" onEnter={heard} />, text: 'みなと' },
    TypedConfirmDialog: {
        part: (heard) => (
            <TypedConfirmDialog
                open
                onOpenChange={() => undefined}
                question="Delete the project?"
                code="harbor"
                confirm={{ label: 'Delete', onConfirm: heard }}
            />
        ),
        text: 'harbor',
    },
    PromptDialog: {
        part: (heard) => <PromptDialog open onOpenChange={() => undefined} title="New project" label="Name" onSubmit={heard} />,
        text: 'みなと',
    },
    'the field of a comment': {
        part: (heard) => <CommentComposer author="Ada" onSubmit={heard} />,
        text: 'みなと',
        held: { ctrlKey: true },
    },
}

describe('Enter that ends a word of an input method', () => {
    for (const [name, { part, text, open, held }] of Object.entries(CASES)) {
        it(`does nothing in ${name}, and the next Enter does`, async () => {
            const heard = vi.fn()
            await draw(part(heard))
            await open?.()
            const field = fieldNow()
            if (field === null) throw new Error('no field')
            const own = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
            await act(async () => {
                Object.getOwnPropertyDescriptor(own, 'value')?.set?.call(field, text)
                field.dispatchEvent(new Event('input', { bubbles: true }))
            })
            await press(field, { key: 'Enter', isComposing: true, ...held })
            // Safari sends this Enter after the composition, with only the key code to tell.
            await press(field, { key: 'Enter', keyCode: 229, ...held })
            expect(heard).not.toHaveBeenCalled()
            await press(field, { key: 'Enter', keyCode: 13, ...held })
            expect(heard).toHaveBeenCalledTimes(1)
        })
    }

    it('keeps the editor of a filter open', async () => {
        await draw(
            <FilterBar
                fields={[{ id: 'run', label: 'Run', type: 'text' }]}
                filters={[{ field: 'run', operator: 'contains', values: ['みなと'] }]}
                onFiltersChange={() => undefined}
                defaultEditing="run"
            />,
        )
        const field = document.querySelector<HTMLInputElement>('input[data-autofocus]')
        if (field === null) throw new Error('no field')
        const kept = new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true })
        await act(async () => void field.dispatchEvent(kept))
        expect(kept.defaultPrevented).toBe(false)
        const done = new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true, cancelable: true })
        await act(async () => void field.dispatchEvent(done))
        expect(done.defaultPrevented).toBe(true)
    })
})
