import { Annotation, EditorState, EditorSelection, type ChangeSet, Transaction } from '@codemirror/state'
import { history, undo, redo, isolateHistory, undoDepth, redoDepth } from '@codemirror/commands'
import type { EditorView } from '@codemirror/view'
import type { SharedDocument, SharedDocumentLink, DocumentControl } from './shared'

/** Marks a transaction a shared document hands a view, so the view does not hand it back. */
const fromDocument = Annotation.define<boolean>()

/** The one change that turns `from` into `to`: the span between their common start and common end. */
export function differingSpan(from: string, to: string): { from: number; to: number; insert: string } | null {
    if (from === to) return null
    const most = Math.min(from.length, to.length)
    let start = 0
    while (start < most && from.charCodeAt(start) === to.charCodeAt(start)) start += 1
    let end = 0
    while (end < most - start && from.charCodeAt(from.length - 1 - end) === to.charCodeAt(to.length - 1 - end)) end += 1
    return { from: start, to: from.length - end, insert: to.slice(start, to.length - end) }
}

const links = new WeakMap<SharedDocument, SharedDocumentLink>()

/** The link `CodeEditor` joins a view through. */
export function sharedLink(doc: SharedDocument): SharedDocumentLink {
    const link = links.get(doc)
    if (link === undefined) throw new Error('Not a shared document: make one with createSharedDocument or useSharedDocument.')
    return link
}

/**
 * Makes a document that several `CodeEditor`s edit together (`doc`). The text and the history are
 * here, in a CodeMirror state that no view draws. Each view keeps its own selection and scroll
 * position.
 */
export function createSharedDocument(text = ''): SharedDocument {
    let state = EditorState.create({ doc: text, extensions: [history(), EditorState.allowMultipleSelections.of(true)] })
    let selection = EditorSelection.single(0)
    const views = new Set<EditorView>()
    const listeners = new Set<(text: string) => void>()

    const tell = () => {
        const now = state.doc.toString()
        for (const listener of listeners) listener(now)
    }

    /** Hands changes to every view but `except`, and maps the remembered caret through them. */
    const spread = (changes: ChangeSet, except: EditorView | null, restored?: EditorSelection) => {
        selection = restored ?? selection.map(changes)
        for (const view of views) {
            if (view === except) continue
            view.dispatch({ changes, annotations: [fromDocument.of(true), Transaction.addToHistory.of(false)] })
        }
    }

    const runHistory = (which: 'undo' | 'redo', view: EditorView | null): boolean => {
        let done: Transaction | null = null
        const ran = (which === 'undo' ? undo : redo)({
            state,
            dispatch: (transaction) => {
                done = transaction
            },
        })
        if (!ran || done === null) return false
        const transaction: Transaction = done
        state = transaction.state
        spread(transaction.changes, view, transaction.selection)
        if (view !== null)
            view.dispatch({
                changes: transaction.changes,
                selection: transaction.selection,
                scrollIntoView: true,
                userEvent: which,
                annotations: [fromDocument.of(true), Transaction.addToHistory.of(false)],
            })
        tell()
        return true
    }

    const link: SharedDocumentLink = {
        selection: () => selection,
        attach: (view) => {
            views.add(view)
            return () => {
                views.delete(view)
            }
        },
        forward: (transactions, view) => {
            let changed = false
            for (const transaction of transactions) {
                if (transaction.annotation(fromDocument) === true) continue
                if (transaction.selection !== undefined) selection = transaction.selection
                if (!transaction.docChanged) continue
                // The history records the caret the edit was made from, so undo puts it back there.
                state = state.update({
                    selection: transaction.startState.selection,
                    annotations: Transaction.addToHistory.of(false),
                }).state
                const userEvent = transaction.annotation(Transaction.userEvent)
                state = state.update({
                    changes: transaction.changes,
                    selection: transaction.selection,
                    annotations: [
                        Transaction.time.of(transaction.annotation(Transaction.time) ?? Date.now()),
                        ...(userEvent === undefined ? [] : [Transaction.userEvent.of(userEvent)]),
                        ...(transaction.annotation(Transaction.addToHistory) === false ? [Transaction.addToHistory.of(false)] : []),
                    ],
                }).state
                spread(transaction.changes, view, transaction.selection ?? transaction.startState.selection.map(transaction.changes))
                changed = true
            }
            if (changed) tell()
        },
        history: runHistory,
    }

    const doc: SharedDocument = {
        get text() {
            return state.doc.toString()
        },
        get length() {
            return state.doc.length
        },
        setText: (next) => {
            if (next === state.doc.toString()) return
            const changes = state.changes({ from: 0, to: state.doc.length, insert: next })
            state = state.update({ changes, annotations: Transaction.addToHistory.of(false) }).state
            spread(changes, null)
            tell()
        },
        replace: (next, options) => {
            const span = differingSpan(state.doc.toString(), next)
            if (span === null) return
            // Undo puts the caret back where the last editor left it.
            state = state.update({ selection, annotations: Transaction.addToHistory.of(false) }).state
            const transaction = state.update({
                changes: span,
                annotations: [Transaction.time.of(Date.now()), ...(options?.join === true ? [] : [isolateHistory.of('full')])],
            })
            state = transaction.state
            spread(transaction.changes, null)
            tell()
        },
        get canUndo() {
            return undoDepth(state) > 0
        },
        get canRedo() {
            return redoDepth(state) > 0
        },
        subscribe: (listener) => {
            listeners.add(listener)
            return () => {
                listeners.delete(listener)
            }
        },
        undo: () => runHistory('undo', null),
        redo: () => runHistory('redo', null),
    }
    links.set(doc, link)
    return doc
}

/** Holds `doc` in step with a value kept outside it, never handing the outside's own text back. */
export function controlDocument(doc: SharedDocument): DocumentControl {
    let applying = false
    return {
        apply: (value) => {
            if (value === doc.text) return
            applying = true
            try {
                doc.setText(value)
            } finally {
                applying = false
            }
        },
        listen: (onChange) =>
            doc.subscribe((text) => {
                if (!applying) onChange(text)
            }),
    }
}
