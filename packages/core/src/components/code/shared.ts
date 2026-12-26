'use client'
import { EditorSelection, Transaction } from '@codemirror/state'
import type { EditorView } from '@codemirror/view'
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { controlDocument, createSharedDocument } from './shared.shared'

export { controlDocument, createSharedDocument, differingSpan, sharedLink } from './shared.shared'

/**
 * One document edited in several editors at once, as a pane and the window it pops out into: an
 * edit in any of them shows in all, one undo history serves them all, and each keeps its own caret
 * and selection. A new editor opens at the caret the last one used left, so a pane opened again in
 * a window goes on where it was.
 */
export interface SharedDocument {
    /** The document's text now. */
    readonly text: string
    /** The text's length, without reading the text out. */
    readonly length: number
    /** Replaces the whole text, such as with a file loaded again; it cannot be undone. */
    setText: (text: string) => void
    /**
     * Puts in `text` as an edit to undo, as a form or a graph drawn from the text writes its change
     * back: only the span that differs changes, so the carets and folds elsewhere stay. It is a step
     * of its own unless `join` lets it join the edit just before, as typed keys join.
     */
    replace: (text: string, options?: { join?: boolean }) => void
    /** Whether there is an edit to undo. */
    readonly canUndo: boolean
    /** Whether there is an undone edit to do again. */
    readonly canRedo: boolean
    /** Called with the text after every change; returns the way to stop. */
    subscribe: (listener: (text: string) => void) => () => void
    /** Undoes the last edit made in any of its editors; false when there is none. */
    undo: () => boolean
    /** Does again the last edit undone; false when there is none. */
    redo: () => boolean
}

/** What `CodeEditor` uses to join a view to a shared document. */
export interface SharedDocumentLink {
    /** The selection a new view opens with. */
    selection: () => EditorSelection
    /** Joins a view, so edits made elsewhere reach it. */
    attach: (view: EditorView) => () => void
    /** Hands the document what a view did; edits that came from the document are left out. */
    forward: (transactions: readonly Transaction[], view: EditorView) => void
    /** Runs undo or redo for a view, which takes the selection the history restores. */
    history: (which: 'undo' | 'redo', view: EditorView | null) => boolean
}

/** A shared document made once for the component, starting with `text`. */
export function useSharedDocument(text = ''): SharedDocument {
    return useState(() => createSharedDocument(text))[0]
}

/** The text of a shared document, drawn again as any of its editors changes it. */
export function useSharedText(doc: SharedDocument): string {
    return useSyncExternalStore(
        doc.subscribe,
        () => doc.text,
        () => doc.text,
    )
}

/** A shared document held in step with a value kept outside it: the working of `useControlledDocument`. */
export interface DocumentControl {
    /** Puts a value from outside in the document when it differs, telling no listener of `listen`. */
    apply: (value: string) => void
    /** Calls `onChange` with the text after each edit made in a view; returns the way to stop. */
    listen: (onChange: (text: string) => void) => () => void
}

/**
 * A shared document held by a controlled `value` and `onChange`, for editors in a pane and its
 * window over a value the app keeps: a `value` that differs from the text replaces it without
 * calling `onChange`, and an edit in any of the editors calls `onChange` once with the new text.
 */
export function useControlledDocument(value: string, onChange: (text: string) => void): SharedDocument {
    const doc = useSharedDocument(value)
    const [control] = useState(() => controlDocument(doc))
    useEffect(() => control.listen(onChange), [control, onChange])
    useLayoutEffect(() => control.apply(value), [control, value])
    return doc
}
