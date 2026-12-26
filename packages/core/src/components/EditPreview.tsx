'use client'

import { useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { PaneHeader } from './PaneHeader'
import { Segmented } from './Segmented'
import { SplitPane, useSplitPane } from './SplitPane'
import { Toolbar } from './Toolbar'
import { useWords } from '../lib/words'
import { EDIT_PREVIEW_PART } from './EditPreview.shared'

export { EDIT_PREVIEW_PART, EDIT_PREVIEW_WORDS } from './EditPreview.shared'

export type EditPreviewPane = 'edit' | 'preview'

/** Which panes show: the editor beside its preview, or only one of them. */
export type EditPreviewView = 'both' | EditPreviewPane

export interface EditPreviewWords {
    /** The editing pane's title, and its option in the switch. */
    edit: string
    /** The preview pane's title, and its option in the switch. */
    preview: string
    /** The name of the switch, for a screen reader. */
    switch: string
    /** The edge between the panes. A person drags it to resize them. */
    resize: string
}

export interface EditPreviewProps {
    /** The editor, which fills its pane edge to edge. */
    edit: ReactNode
    /** The result of the source, with padding in its pane. */
    preview: ReactNode
    /**
     * Controls in the head of the editing pane, such as a format menu. In the `pane` variant, they
     * are beside the switch while it shows the editor.
     */
    editActions?: ReactNode
    previewActions?: ReactNode
    pane?: EditPreviewPane
    defaultPane?: EditPreviewPane
    onPaneChange?: (pane: EditPreviewPane) => void
    /** Which panes show where the box is wide: both (the default), or only the editor or the preview, as a reader chooses. */
    view?: EditPreviewView
    /**
     * `cards` frames each pane under its title. `pane` puts the two panes edge to edge, with a line
     * between them that a person can drag. Use it to fill a pane of the app, such as a note's body
     * or a panel's options beside the panel.
     */
    variant?: 'cards' | 'pane'
    /** In the `pane` variant, stores the share of the panes under this name in the browser's storage. */
    id?: string
    /** The preview also fills its pane edge to edge, as a frame or a canvas does. */
    flushPreview?: boolean
    className?: string
    words?: Partial<EditPreviewWords>
}

/**
 * An editor beside a live preview of its source, such as markdown and the page, or a template and
 * the message. Where its own box is 48rem or wider, the two panes are side by side, each with a
 * title. In a narrower box, a switch above shows one pane at a time, Edit or Preview.
 *
 * In both cases, the panes take the height that the box has left, but at least 20rem, and scroll in
 * it. Give the box a height, as a flex child with `flex-1` or with a class, and the editor and the
 * preview fill it.
 *
 * In a narrow box, the component keeps the shown pane itself unless the app passes `pane` and
 * `onPaneChange`. Both panes stay mounted while hidden, so that the editor keeps its place and its
 * undo history.
 *
 * `view` shows only the editor or only the preview at every width, for a reader who turns the other
 * one off.
 *
 * `variant="pane"` fills a pane of the app, such as a note's body under its header or a panel's
 * options beside the panel. The two panes are edge to edge with no titles. A person can drag the
 * line between them (`SplitPane`, with the share stored under `id`). In a box narrower than 40rem,
 * it also shows one pane at a time. The switch is then in a strip across the top of the shown pane,
 * with that pane's actions at the strip's end.
 */
export function EditPreview({
    edit,
    preview,
    editActions,
    previewActions,
    pane: paneValue,
    defaultPane = 'edit',
    onPaneChange,
    view = 'both',
    variant = 'cards',
    id,
    flushPreview = false,
    className,
    words: given,
}: EditPreviewProps) {
    const words = useWords(EDIT_PREVIEW_PART, given)
    const [own, setOwn] = useState<EditPreviewPane>(defaultPane)
    const pane = view === 'both' ? (paneValue ?? own) : view
    const choose = (next: EditPreviewPane) => {
        if (paneValue === undefined) setOwn(next)
        onPaneChange?.(next)
    }
    if (variant === 'pane') {
        const strip = (name: EditPreviewPane, body: ReactNode) => (
            <PaneWithSwitch
                switchable={view === 'both'}
                bar={
                    <Toolbar variant="pane" end={name === 'edit' ? editActions : previewActions}>
                        <Segmented
                            label={words.switch}
                            value={pane}
                            options={[
                                { value: 'edit', label: words.edit },
                                { value: 'preview', label: words.preview },
                            ]}
                            onValueChange={choose}
                        />
                    </Toolbar>
                }
            >
                {body}
            </PaneWithSwitch>
        )
        return (
            <SplitPane
                id={id}
                className={cn('min-h-80', className)}
                first={strip('edit', edit)}
                second={strip('preview', <div className={cn(!flushPreview && 'p-(--density-panel-pad)')}>{preview}</div>)}
                narrow={pane === 'edit' ? 'first' : 'second'}
                only={view === 'edit' ? 'first' : view === 'preview' ? 'second' : undefined}
                words={{ resize: words.resize }}
            />
        )
    }
    const box = (name: EditPreviewPane, title: string, actions: ReactNode, flush: boolean, body: ReactNode) => (
        <section
            data-pane={pane === name ? 'shown' : 'hidden'}
            className={cn(
                'flex min-h-80 min-w-0 flex-1 flex-col overflow-hidden rounded-surface border border-border-strong bg-card',
                pane !== name && (view === 'both' ? '@max-3xl:hidden' : 'hidden'),
            )}
        >
            <PaneHeader variant="panel" title={title} actions={actions} className={cn(view === 'both' && '@max-3xl:hidden')} />
            <div className={cn('min-h-0 flex-1 overflow-auto', !flush && 'p-(--density-panel-pad)')}>{body}</div>
        </section>
    )
    return (
        <div data-slot="edit-preview" className={cn('@container flex min-h-0 min-w-0 flex-col', className)}>
            <div className="flex min-h-0 flex-1 flex-col gap-3 @3xl:flex-row @3xl:gap-(--density-section-gap)">
                {view === 'both' && (
                    <div className="flex items-center justify-between gap-2 @3xl:hidden">
                        <Segmented
                            label={words.switch}
                            value={pane}
                            options={[
                                { value: 'edit', label: words.edit },
                                { value: 'preview', label: words.preview },
                            ]}
                            onValueChange={choose}
                        />
                        <div className="flex items-center gap-1">{pane === 'edit' ? editActions : previewActions}</div>
                    </div>
                )}
                {box('edit', words.edit, editActions, true, edit)}
                {box('preview', words.preview, previewActions, flushPreview, preview)}
            </div>
        </div>
    )
}

/**
 * A pane of the `pane` variant: its content, under the switch while the split is narrow and shows it
 * alone. The content stays in the same place in the tree either way, so an editor keeps its undo as
 * the split narrows and widens.
 */
function PaneWithSwitch({ switchable, bar, children }: { switchable: boolean; bar: ReactNode; children: ReactNode }) {
    const split = useSplitPane()
    return (
        <div className="flex min-h-0 flex-col">
            {switchable && split?.narrow === true && bar}
            <div className="flex min-h-0 flex-1 flex-col overflow-auto [&>:only-child]:min-h-0 [&>:only-child]:flex-1">{children}</div>
        </div>
    )
}
