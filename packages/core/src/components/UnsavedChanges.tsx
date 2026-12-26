'use client'

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { useWords } from '../lib/words'
import { ConfirmDialog } from './DialogShell'
import { LEAVE_PART, UNSAVED_CHANGES_PART, hashRouteHead, leaveQuestion } from './UnsavedChanges.shared'

export { LEAVE_PART, LEAVE_WORDS, UNSAVED_CHANGES_PART, UNSAVED_CHANGES_WORDS, hashRouteHead, leaveQuestion } from './UnsavedChanges.shared'

/** The props and state for a dialog with a guard: its own `onOpenChange`, and the state of the confirm. */
export interface UnsavedGuard {
    /** Give this as `onOpenChange` of the dialog. If there are changes, the dialog first asks the user before it closes. */
    onOpenChange: (open: boolean) => void
    /** Asks to close the dialog, as Cancel or a close button does. */
    requestClose: () => void
    /** Whether the discard question shows. */
    asking: boolean
    /** Returns to the form and keeps the changes. */
    keep: () => void
    /** Discards the changes and closes. */
    discard: () => void
}

/**
 * Keeps a dialog open while its form has changes. When the user closes it with Cancel, Escape or the
 * backdrop, a question first asks whether to discard the changes. `onClose` closes the dialog and
 * discards the changes.
 */
export function useUnsavedGuard({
    dirty,
    onClose,
    defaultAsking = false,
}: {
    dirty: boolean
    onClose: () => void
    /** Shows the question at the start, for a static view of it. */
    defaultAsking?: boolean
}): UnsavedGuard {
    const [asking, setAsking] = useState(defaultAsking)
    const requestClose = () => {
        if (dirty) setAsking(true)
        else onClose()
    }
    return {
        onOpenChange: (open) => {
            if (!open) requestClose()
        },
        requestClose,
        asking,
        keep: () => setAsking(false),
        discard: () => {
            setAsking(false)
            onClose()
        },
    }
}

export interface UnsavedChangesWords {
    question: string
    detail: string
    keep: string
    discard: string
}

export interface UnsavedChangesDialogProps {
    guard: UnsavedGuard
    words?: Partial<UnsavedChangesWords>
}

/**
 * The question of a dialog with a guard before it closes with changes. Render it inside that dialog,
 * so that it opens on top of it, and give it the guard from `useUnsavedGuard`.
 */
export function UnsavedChangesDialog({ guard, words: given }: UnsavedChangesDialogProps) {
    const words = useWords(UNSAVED_CHANGES_PART, given)
    return (
        <ConfirmDialog
            open={guard.asking}
            onOpenChange={(open) => {
                if (!open) guard.keep()
            }}
            question={words.question}
            detail={words.detail}
            confirm={{ label: words.discard, destructive: true, onConfirm: guard.discard }}
            words={{ cancel: words.keep }}
        />
    )
}

/** The leave question outside React. It is open while an `ask` waits for its answer. */
export interface LeaveQuestion {
    /** Gives true at once when there are no unsaved changes. Otherwise it opens the question and gives the person's answer. */
    ask: (dirty: boolean) => Promise<boolean>
    /** Closes the question with the answer: true to leave, false to stay. */
    answer: (leave: boolean) => void
    /** Answers a waiting `ask` with stay and closes nothing, for example when the page unmounts. */
    drop: () => void
    readonly asking: boolean
}

/** The parts of the Navigation API the guard uses, where the browser has it. */
interface GuardNavigateEvent extends Event {
    readonly hashChange: boolean
    readonly navigationType: 'push' | 'replace' | 'reload' | 'traverse'
    readonly destination: { readonly url: string; readonly key: string }
}

interface GuardNavigation {
    addEventListener: (type: 'navigate', listener: (event: GuardNavigateEvent) => void) => void
    removeEventListener: (type: 'navigate', listener: (event: GuardNavigateEvent) => void) => void
    traverseTo: (key: string) => { finished: Promise<unknown> }
}

export interface UnsavedChangesOptions {
    /** The words of the question. By default, it asks whether to leave without saving. */
    words?: Partial<UnsavedChangesWords>
    /** Shows the question at the start, for a static view of it. */
    defaultAsking?: boolean
    /**
     * Also guards an app that routes with the hash of the location. While there are changes, the
     * question comes first for a link to a different hash in the page. It also comes first for Back
     * or Forward, and when the app sets the hash. Until the answer, the address stays at the page
     * with the changes.
     */
    hashRoutes?: boolean
    /**
     * With `hashRoutes`, the first parts of the hash routes that show as overlays above the page and
     * not in its place. An example is Settings on `#/settings` (`['settings']`). The user can open
     * an overlay, move inside it and go back from it to the page. This does not leave the page, so
     * there is no question.
     */
    overlays?: readonly string[]
}

/** The result of `useUnsavedChanges` for a page. */
export interface UnsavedChanges {
    /**
     * Asks before the app leaves the page. It gives true at once when there are no unsaved changes.
     * Otherwise it gives the person's answer: true to leave, and false to stay. Call it from the
     * blocker of the router, or before any other move in the app, and continue only on true.
     */
    confirmLeave: () => Promise<boolean>
    /** Whether the question shows. */
    asking: boolean
    /** The question, as a `ConfirmDialog`. Render it one time in the page. */
    dialog: ReactNode
}

/**
 * Guards a page while it has unsaved changes. While `dirty` is true, the browser shows its own
 * warning (`beforeunload`) before it closes the tab or reloads.
 *
 * The library has no router, so a move inside the app asks through `confirmLeave`. The app calls it
 * from the blocker of its router, and it opens the library's `ConfirmDialog`. Stay keeps the page
 * and its changes, and Leave continues without them. For an app that routes with the hash, set
 * `hashRoutes`, and its links and Back also ask. `words` are for the dialog, because the app cannot
 * set the words of the browser's warning.
 */
export function useUnsavedChanges(
    dirty: boolean,
    { words: given, defaultAsking = false, hashRoutes = false, overlays = [] }: UnsavedChangesOptions = {},
): UnsavedChanges {
    const words = useWords(LEAVE_PART, given)
    const [asking, setAsking] = useState(defaultAsking)
    const [question] = useState(() => leaveQuestion(setAsking))
    const latest = useRef(dirty)
    const overlayHeads = useRef(overlays)
    useLayoutEffect(() => {
        latest.current = dirty
        overlayHeads.current = overlays
    })
    useEffect(() => {
        if (!dirty) return
        const warn = (event: BeforeUnloadEvent) => event.preventDefault()
        window.addEventListener('beforeunload', warn)
        return () => window.removeEventListener('beforeunload', warn)
    }, [dirty])
    useEffect(() => () => question.drop(), [question])
    // Set once a leave is confirmed, so the move the app makes next is not asked about again.
    const confirmed = useRef(false)
    const [confirmLeave] = useState(
        () => () =>
            question.ask(latest.current).then((leave) => {
                confirmed.current = leave
                return leave
            }),
    )
    useEffect(() => {
        if (!dirty || !hashRoutes) return
        confirmed.current = false
        let here = window.location.href
        // The address of the page with the changes, which going back to from an overlay is not leaving.
        let page = here
        const overlayAt = (href: string) => overlayHeads.current.includes(hashRouteHead(href))
        // A move to an overlay, inside one, or from one back to the page stays on the page.
        const stays = (to: string) => overlayAt(to) || (to === page && overlayAt(window.location.href))
        // A move this guard makes itself, or one already confirmed, which its listeners let through.
        let passing = false
        const through = () => {
            if (passing) return true
            if (!confirmed.current) return false
            confirmed.current = false
            passing = true
            return true
        }
        const navigation = (window as { navigation?: GuardNavigation }).navigation
        // Where the browser has the Navigation API, a move is stopped before it happens and, once
        // the reader leaves, made as it was asked: Back goes back, so the history stays as it was.
        const navigate = (event: GuardNavigateEvent) => {
            if (!event.hashChange || !event.cancelable || stays(event.destination.url) || through()) return
            event.preventDefault()
            const { url, key } = event.destination
            const traverse = event.navigationType === 'traverse'
            void confirmLeave().then((leave) => {
                if (!leave) return
                confirmed.current = false
                passing = true
                if (traverse && navigation !== undefined) void navigation.traverseTo(key).finished.catch(() => undefined)
                else if (event.navigationType === 'replace') window.location.replace(url)
                else window.location.href = url
            })
        }
        // Elsewhere, the address is put back before any router reads it (routers read
        // `location.hash` when `hashchange` arrives, after this), and Leave takes the entry's place.
        const leaveTo = (href: string) => {
            void confirmLeave().then((leave) => {
                if (!leave) return
                confirmed.current = false
                passing = true
                window.location.replace(href)
            })
        }
        const samePage = (url: URL) =>
            url.origin + url.pathname + url.search === window.location.origin + window.location.pathname + window.location.search
        const click = (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            const link = event.target instanceof Element ? event.target.closest('a[href]') : null
            if (!(link instanceof HTMLAnchorElement) || (link.target !== '' && link.target !== '_self')) return
            const to = new URL(link.href, window.location.href)
            if (!samePage(to) || to.hash === window.location.hash || stays(to.href) || through()) return
            event.preventDefault()
            leaveTo(to.href)
        }
        const moved = () => {
            if (window.location.href === here) return
            const to = window.location.href
            if (stays(to) || (overlayAt(here) && to === page)) {
                here = to
                return
            }
            if (through()) return
            window.history.replaceState(window.history.state, '', here)
            leaveTo(to)
        }
        const changed = () => {
            if (!overlayAt(window.location.href)) page = window.location.href
            if (!passing) return
            passing = false
            here = window.location.href
        }
        if (navigation !== undefined) navigation.addEventListener('navigate', navigate)
        else {
            document.addEventListener('click', click, true)
            window.addEventListener('popstate', moved, true)
            window.addEventListener('hashchange', moved, true)
        }
        window.addEventListener('hashchange', changed)
        return () => {
            navigation?.removeEventListener('navigate', navigate)
            document.removeEventListener('click', click, true)
            window.removeEventListener('popstate', moved, true)
            window.removeEventListener('hashchange', moved, true)
            window.removeEventListener('hashchange', changed)
        }
    }, [dirty, hashRoutes, confirmLeave])
    return {
        confirmLeave,
        asking,
        dialog: (
            <ConfirmDialog
                open={asking}
                onOpenChange={(open) => {
                    if (!open) question.answer(false)
                }}
                question={words.question}
                detail={words.detail}
                confirm={{ label: words.discard, destructive: true, onConfirm: () => question.answer(true) }}
                words={{ cancel: words.keep }}
            />
        ),
    }
}
