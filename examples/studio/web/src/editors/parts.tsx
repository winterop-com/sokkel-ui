/** The parts every editor page draws with: a pane with its head, the editor's pane that pops out into a window, and a run's log. */

import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { LOG_LEVELS, LogView, type LogLine } from '@winterop-com/sokkel-ui/LogView'
import { PaneHeader } from '@winterop-com/sokkel-ui/PaneHeader'
import { WindowedPane, WindowedPaneButton } from '@winterop-com/sokkel-ui/WindowedPane'
import type { ReactNode } from 'react'

import type { Run } from '../model'
import { useStudio } from '../state'

/** A pane: its head with a title, a short note and its actions, and its content filling the rest. */
export function Pane({ title, meta, actions, children }: { title: ReactNode; meta?: ReactNode; actions?: ReactNode; children: ReactNode }) {
    return (
        <Stack gap="none" className="h-full min-h-0">
            <PaneHeader title={title} meta={meta} actions={actions} />
            <div className="min-h-0 flex-1">{children}</div>
        </Stack>
    )
}

/**
 * The editor's pane, which opens into a window over the page: the pane stays as it is under the
 * window, whose own editor goes on in the same document at the caret the pane left, with the
 * reference beside it when the editor has one, while the rest of the page follows each edit.
 */
export function EditorPane({
    id,
    name,
    popped,
    onPoppedChange,
    actions,
    reference,
    children,
}: {
    id: string
    name: string
    popped: boolean
    onPoppedChange: (popped: boolean) => void
    actions?: ReactNode
    /** Drawn beside the editor in the window. */
    reference?: ReactNode
    children: ReactNode
}) {
    const { dirty } = useStudio()
    return (
        <WindowedPane
            title={name}
            button="none"
            keepPane
            aside={reference}
            open={popped}
            onOpenChange={onPoppedChange}
            className="h-full"
            words={{ expand: 'Pop out' }}
        >
            <Pane
                title={name}
                meta={dirty.has(id) ? 'Unsaved changes' : 'Saved'}
                actions={
                    <>
                        {actions}
                        <WindowedPaneButton size="sm" />
                    </>
                }
            >
                {children}
            </Pane>
        </WindowedPane>
    )
}

/** Seconds from the run's start, as the log's lines are timed: +1.204s. */
const offset = (ms: number) => `+${(ms / 1000).toFixed(3)}s`

const LEVELS = { info: 'info', warn: 'warning', error: 'error' } as const

/** A run's log as the log's lines: each timed from the run's start, with its level and the step that wrote it. */
export function logLines(run: Run): LogLine[] {
    return run.log.map((line) => ({
        at: offset(line.at),
        level: LEVELS[line.level],
        source: line.step ?? 'run',
        sourceLink: line.step !== null,
        text: line.text,
    }))
}

/**
 * A run's log, its errors and warnings inked, shown by level and searched from its bar; with
 * `onStep`, a line's step is a button that hands it there.
 */
export function RunLog({ run, onStep }: { run: Run; onStep?: (step: string) => void }) {
    const { prefs } = useStudio()
    return (
        <LogView
            key={run.id}
            lines={logLines(run)}
            follow
            wrap={prefs.wrap}
            numbered={prefs.lineNumbers}
            framed={false}
            filter
            defaultQuery=""
            defaultLevels={LOG_LEVELS}
            onSource={onStep}
            className="h-full"
        />
    )
}
