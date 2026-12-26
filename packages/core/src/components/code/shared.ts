'use client'
import { EditorSelection, Transaction } from '@codemirror/state'
import type { EditorView } from '@codemirror/view'
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { controlDocument, createSharedDocument } from './shared.shared'

export { controlDocument, createSharedDocument, differingSpan, sharedLink } from './shared.shared'

/**
 * One document that several editors edit at the same time, such as a pane and its separate window.
 * An edit in one editor shows in all of them, and they share one undo history. Each editor keeps its
 * own caret and selection. A new editor opens at the last caret of the editor that was used last.
 * Thus a pane that opens again in a window continues from the same place.
 */
export interface SharedDocument {
    /** The current text of the document. */
    readonly text: string
    /** The length of the text. It does not read the text. */
    readonly length: number
    /** Replaces the full text, for example with a file that loads again. The user cannot undo this. */
    setText: (text: string) => void
    /**
     * Changes the document to `text` as an edit that the user can undo. Use it when a form or a
     * graph of the text writes its change back. Only the part that is different changes, so the
     * carets and folds elsewhere stay. The edit is a separate undo step. With `join`, it can join
     * the edit immediately before it, as typed keys do.
     */
    replace: (text: string, options?: { join?: boolean }) => void
    /** Whether there is an edit to undo. */
    readonly canUndo: boolean
    /** Whether there is an edit to redo. */
    readonly canRedo: boolean
    /** Calls the listener with the text after every change. Returns a function that stops this. */
    subscribe: (listener: (text: string) => void) => () => void
    /** Undoes the last edit from any of its editors. Returns false when there is none. */
    undo: () => boolean
    /** Redoes the last edit that was undone. Returns false when there is none. */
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

/** Makes one shared document for the life of the component, with `text` at the start. */
export function useSharedDocument(text = ''): SharedDocument {
    return useState(() => createSharedDocument(text))[0]
}

/** The text of a shared document. The component renders again when any of the editors changes it. */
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
 * A shared document for a controlled `value` and `onChange`. Use it for editors in a pane and its
 * window when the app keeps the value. A `value` that is different from the text replaces the text
 * and does not call `onChange`. An edit in any of the editors calls `onChange` one time with the new
 * text.
 */
export function useControlledDocument(value: string, onChange: (text: string) => void): SharedDocument {
    const doc = useSharedDocument(value)
    const [control] = useState(() => controlDocument(doc))
    useEffect(() => control.listen(onChange), [control, onChange])
    useLayoutEffect(() => control.apply(value), [control, value])
    return doc
}
