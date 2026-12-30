import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect } from 'react'

import { Toaster, createToastManager, type ToastPlace } from '@winterop-com/sokkel-ui/primitives/toast'

const meta: Meta = { title: 'Primitives/Feedback/Toast', parameters: { frame: 'padded' } }
export default meta

type Manager = ReturnType<typeof createToastManager>
type Options = Parameters<Manager['add']>[0] & { id: string }

function Shown({ manager, toasts, place }: { manager: Manager; toasts: Options[]; place?: ToastPlace }) {
    useEffect(() => {
        // A toast measures its height when it is added, so it waits for the typeface it is drawn in.
        let live = true
        void document.fonts.ready.then(() => {
            if (live) for (const options of toasts) manager.add({ timeout: 0, ...options })
        })
        return () => {
            live = false
            for (const { id } of toasts) manager.close(id)
        }
    }, [manager, toasts])
    return (
        <Toaster toastManager={manager} place={place}>
            <p className="text-sm text-muted-foreground">
                {place === undefined ? 'Toasts appear in the bottom corner.' : 'Toasts appear at the top.'}
            </p>
        </Toaster>
    )
}

const single = createToastManager()
const SUCCEEDED: Options[] = [
    { id: 'succeeded', type: 'success', title: 'nightly-export succeeded', description: 'Run 01a1a5c6 finished in 1.2s.' },
]

const failing = createToastManager()
const FAILED: Options[] = [
    {
        id: 'failed',
        type: 'error',
        title: 'import-orders failed',
        description: 'validate rejected 37 rows at 2026-11-04 14:02.',
        actionProps: { children: 'View run' },
    },
]

const stacked = createToastManager()
const STACK: Options[] = [
    { id: 'info', type: 'info', title: 'Schedule paused', description: 'nightly-sync starts no runs until resumed.' },
    { id: 'warning', type: 'warning', title: 'Service slow', description: 'api answered in 4.8s.' },
    { id: 'loading', type: 'loading', title: 'Running import-orders', description: 'Step 3 of 5, validate.' },
]

const plain = createToastManager()
const PLAIN: Options[] = [{ id: 'plain', title: 'Rules saved', description: 'The orders rules apply from the next run.' }]

/** A toast with no type, a title and its description alone. */
export const Plain: StoryObj = { render: () => <Shown manager={plain} toasts={PLAIN} /> }
/** One toast for a run that succeeded. */
export const Success: StoryObj = { render: () => <Shown manager={single} toasts={SUCCEEDED} /> }
/** A failed run's toast with an action that opens the run. */
export const ErrorWithAction: StoryObj = { render: () => <Shown manager={failing} toasts={FAILED} /> }
/** Three toasts stacked: info, a warning and one still loading. */
export const Stacked: StoryObj = { render: () => <Shown manager={stacked} toasts={STACK} /> }

const above = createToastManager()
const cornered = createToastManager()

/** The same stack at the top, for a screen with its controls at the bottom. It grows down. */
export const AtTheTop: StoryObj = { render: () => <Shown manager={above} toasts={STACK} place="top" /> }
/** The top corner at the end. */
export const TopCorner: StoryObj = { render: () => <Shown manager={cornered} toasts={FAILED} place="top-end" /> }
