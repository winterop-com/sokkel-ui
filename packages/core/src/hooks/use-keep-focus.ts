'use client'

import { useEffect } from 'react'

import { after, forgetFocus, isDrawn, isGone, isText, kept, under } from './use-keep-focus.shared'

/** How long a disabled control can come back before the focus moves on, in milliseconds. Save is off while it saves. */
const COMES_BACK = 500

/** How long a dialog or a part that knows a better place has to move the focus itself: about two frames. */
const SETTLE = 40

const focused = (): HTMLElement | undefined => {
    const now = document.activeElement
    return now instanceof HTMLElement && now !== document.body ? now : undefined
}

/** Watches the page until the returned function is called. */
function keep(): () => void {
    const done = new AbortController()
    let byKeys = false
    // A key that is still down repeats: Enter would press the control that gets the focus.
    let down = false
    // A control that went off, and the one that has the focus in its place until the next key.
    let away: { element: HTMLElement; at: HTMLElement | undefined } | undefined
    // A control that a style hides, as a list that a narrow window replaces with its open row. No observer sees that.
    let unseen: HTMLElement | undefined
    const isLost = (element: HTMLElement) => element === unseen || isGone(element)

    const move = () => {
        kept.timer = undefined
        const lost = kept.held
        if (lost === undefined || down || !isLost(lost.element)) return
        const now = focused()
        if (now !== undefined && now !== lost.element) return
        kept.held = undefined
        const at = after(lost)
        at?.focus({ preventScroll: true })
        away = lost.element.isConnected && isGone(lost.element) ? { element: lost.element, at } : undefined
    }
    const settle = () => {
        if (kept.held === undefined || down || kept.timer !== undefined || !isLost(kept.held.element)) return
        kept.timer = setTimeout(move, kept.held.element.matches(':disabled') ? COMES_BACK : SETTLE)
    }
    const changes = new MutationObserver(() => {
        if (away !== undefined && !isGone(away.element)) {
            const { element, at } = away
            away = undefined
            if (focused() === at) element.focus({ preventScroll: true })
        } else if (kept.held !== undefined && kept.timer !== undefined && !isLost(kept.held.element)) {
            // It came back in time. A browser can take the focus from a disabled control.
            clearTimeout(kept.timer)
            kept.timer = undefined
            if (focused() === undefined) kept.held.element.focus({ preventScroll: true })
        } else settle()
    })
    const release = () => {
        forgetFocus()
        unseen = undefined
        away = undefined
        changes.disconnect()
    }
    const hold = () => {
        const element = focused()
        if (element === undefined || !byKeys || element === away?.at) return
        // A link that goes away took the reader to another page, and that page has its own first place.
        if (element.matches('a[href]')) return release()
        const around: HTMLElement[] = []
        for (let area = element.parentElement; area !== null; area = area.parentElement) around.push(area)
        const last = kept.held
        forgetFocus()
        unseen = undefined
        away = undefined
        changes.observe(document.body, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ['disabled', 'hidden', 'inert'],
        })
        kept.held = { element, around, box: isText(element) ? undefined : element.getBoundingClientRect(), below: undefined }
        kept.held.below = under(kept.held, last)
    }
    const listen = <T extends keyof DocumentEventMap>(type: T, does: (event: DocumentEventMap[T]) => void) =>
        document.addEventListener(type, does, { capture: true, passive: true, signal: done.signal })
    listen('keydown', () => {
        byKeys = true
        down = true
        away = undefined
        hold()
    })
    listen('keyup', () => {
        down = false
        settle()
    })
    listen('focusin', hold)
    listen('pointerdown', () => {
        byKeys = false
        release()
    })
    // A control that only loses the focus, as a field does on Escape, is not held anymore. One that a style hides is.
    listen('focusout', (event) => {
        const left = event.target
        if (event.relatedTarget !== null) return
        setTimeout(() => {
            const element = kept.held?.element
            if (element === undefined || element !== left || isGone(element) || focused() !== undefined || !document.hasFocus()) return
            if (isDrawn(element)) return release()
            unseen = element
            settle()
        })
    })
    // The key up goes to another window when the reader leaves this one with a key down.
    addEventListener('blur', () => (down = false), { signal: done.signal })
    return () => {
        done.abort()
        release()
    }
}

let users = 0
let stop: (() => void) | undefined

/**
 * Keeps the keyboard in place when the focused control goes away. Examples are the Remove button of
 * the last file, a button that another one replaces, and Undo when nothing is left to undo. If
 * nothing else takes the focus, the nearest control in the same area gets it. Without this, the
 * focus goes to the page, and the next key does nothing.
 *
 * It acts only for a person who used a key last, and only after that key is up. After a press with a
 * pointer the focus does not move, so a phone does not open its keyboard. A control that is disabled
 * for a short time, such as Save while it saves, gets its focus back. So does a text field, and the
 * focus never goes from a text field to another control, because the reader can still be typing. A
 * link does not count, because it opens another page.
 *
 * `Shell` and the sign-in pages use it. An app without them calls it one time, at its root.
 */
export function useKeepFocus(): void {
    useEffect(() => {
        users += 1
        if (users === 1) stop = keep()
        return () => {
            users -= 1
            if (users === 0) stop?.()
        }
    }, [])
}
