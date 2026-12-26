'use client'

import { useEffect, useRef, type ReactNode, type RefObject } from 'react'

import { useBusyRelease } from '../hooks/use-busy-release'
import { closing } from '../hooks/use-busy-release.shared'
import { BUSY_RELEASE } from '../lib/durations'
import { Button } from './ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { DIALOG_SHELL_PART, NESTED, SHEET, shellParts } from './DialogShell.shared'

export { DIALOG_SHELL_PART, DIALOG_SHELL_WORDS, NESTED, SHEET, shellParts } from './DialogShell.shared'

/** A dialog's width from `md` up, where it stands as a box; below `md` it is a full-screen sheet. */
const WIDTHS = {
    sm: 'md:max-w-sm',
    md: 'md:max-w-lg',
    lg: 'md:max-w-2xl',
    xl: 'md:max-w-4xl',
    full: 'md:h-[calc(100svh-2rem)] md:max-h-[calc(100svh-2rem)] md:w-[calc(100vw-2rem)] md:max-w-[calc(100vw-2rem)]',
} as const

/** A `fit` dialog stays a box below `md` too, at its width while the window has room for it. */
const FIT_WIDTHS: Record<keyof typeof WIDTHS, string> = {
    sm: 'max-md:max-w-[min(24rem,calc(100%-2rem))]',
    md: 'max-md:max-w-[min(32rem,calc(100%-2rem))]',
    lg: 'max-md:max-w-[min(42rem,calc(100%-2rem))]',
    xl: 'max-md:max-w-[min(56rem,calc(100%-2rem))]',
    full: '',
}

/** The one action that confirms a dialog. */
export interface DialogConfirm {
    label: string
    onConfirm: () => void
    /** Why the user cannot press the button now. The button can still have the focus, and shows the reason on hover and on focus. */
    why?: string
    /**
     * The work is in progress. The button spins, and nothing closes the dialog until the work ends. After the
     * dialog's `busyRelease`, Escape and Cancel, which is now Stop waiting, close it again.
     */
    busy?: boolean
    busyLabel?: string
    destructive?: boolean
    /**
     * Called when the user stops waiting for a busy confirm, with Escape or Stop waiting after the dialog's
     * `busyRelease`. The dialog itself stops no work, so stop the work here if that is possible. The dialog
     * is closed by then, so show how the work ended in another place (a toast).
     */
    onStopWaiting?: () => void
}

export interface DialogShellWords {
    cancel: string
    back: string
    /** The name of the close button in the corner. */
    close: string
    /**
     * The word on the Cancel button after a confirm is busy longer than `busyRelease`. The button then closes
     * the dialog. The work continues to its end, and nothing is cancelled.
     */
    stopWaiting: string
}

/** What the dialog focuses first when it opens: the first field in its body, ahead of the header. */
const FIELD = [
    'input:not([disabled]):not([type=hidden]):not([type=file]):not([aria-hidden=true]):not([tabindex="-1"])',
    'textarea:not([disabled])',
    'select:not([disabled])',
].join(', ')

export interface DialogShellProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    /**
     * The width of the dialog. `full` fills the width and height of the window except for a margin, for a
     * workbench such as a tester beside its input.
     */
    width?: keyof typeof WIDTHS
    /**
     * The form of the dialog below `md`. `sheet` covers the screen, for a form. `fit` is a box with the size
     * of its content, inside the margins of the screen, for a short question.
     */
    phone?: 'sheet' | 'fit'
    title: ReactNode
    description?: ReactNode
    /** Content below the title that does not scroll with the body: a step indicator, a tab bar. */
    header?: ReactNode
    confirm?: DialogConfirm
    /** Adds Back before the confirm button, for a dialog with steps. */
    back?: () => void
    /**
     * More buttons between Cancel and the confirm button, for a second way to finish. Without a confirm
     * button, they are the only buttons of the footer (Copy, Download). There is then no Cancel, and the
     * close button in the corner closes the dialog.
     */
    actions?: ReactNode
    /** With false, there is no Cancel, and Escape and the backdrop do not close the dialog. */
    dismissible?: boolean
    /** With false, a press outside does not close the dialog. Cancel, the close button and Escape still close it. */
    closeOnOutsidePress?: boolean
    /**
     * How long, in ms, the dialog waits for a busy confirm. After this time, Escape and Cancel, which then
     * says Stop waiting, close the dialog. The confirm stays busy until the work settles. The default is
     * 5000, from the `busy-release` token.
     */
    busyRelease?: number
    /**
     * The element that gets the focus when the dialog opens, in place of the first field in the body.
     * `confirm` puts the focus on the confirm button, so that Enter confirms a dialog without fields.
     */
    initialFocus?: RefObject<HTMLElement | null> | 'confirm'
    /**
     * The element that gets the focus when the dialog closes. The default is the element that opened it. With
     * false, the focus does not move.
     */
    finalFocus?: RefObject<HTMLElement | null> | boolean
    /** Content between the body and the footer that does not scroll: the refusal of a form, a status line. */
    status?: ReactNode
    /** Content at the left of the footer: a note, a secondary link. */
    footer?: ReactNode
    /** The `IssueCount` of the form, directly before the buttons that it blocks. */
    count?: ReactNode
    children?: ReactNode
    className?: string
    words?: Partial<DialogShellWords>
}

/**
 * The frame of every dialog. It has a title with an optional line below it, and a body that scrolls when it
 * is taller than the window. The footer has Cancel and the one confirm button at the right.
 *
 * Below `md` (768), on a phone or a foldable, the dialog is a full-screen sheet. Its footer stays at the
 * bottom, so the user can always get to the buttons. For a short dialog, `phone="fit"` keeps a box with the
 * size of its content inside the margins of the screen, as for a confirm. From `md` up, the dialog is a box
 * of its `width` with the `elevation-dialog` shadow and an edge in `border-strong`.
 *
 * The buttons are in a row at the right while they fit. If they do not fit, each one takes the full width,
 * with the confirm button at the top. A disabled confirm button can still have the focus, and its tooltip
 * gives the reason. When the dialog opens, the focus goes to the first field in the body, or to
 * `initialFocus` (the confirm button, with `'confirm'`).
 *
 * While the confirm is busy, Cancel, Back, Escape and the backdrop do nothing. After `busyRelease` (5
 * seconds), Escape and Cancel, which then says Stop waiting, close the dialog again. The confirm stays busy
 * until the work settles, and nothing is cancelled.
 *
 * A dialog with nothing to confirm, only something to read, closes from the corner. Its `actions` (Copy,
 * Download) are the only buttons in the footer, with no Cancel.
 */
export function DialogShell({
    open,
    onOpenChange,
    width = 'md',
    phone = 'sheet',
    title,
    description,
    header,
    confirm,
    back,
    actions,
    dismissible = true,
    closeOnOutsidePress = true,
    busyRelease = BUSY_RELEASE,
    initialFocus,
    finalFocus,
    status,
    footer,
    count,
    children,
    className,
    words: given,
}: DialogShellProps) {
    const parts = shellParts({ confirm, actions, footer, dismissible })
    const words = useWords(DIALOG_SHELL_PART, given)
    const busy = confirm?.busy === true
    // A busy confirm holds the dialog until it has run `busyRelease`; then Escape and Cancel let it go.
    const released = useBusyRelease(busy, busyRelease)
    const body = useRef<HTMLDivElement>(null)
    const verb = useRef<HTMLButtonElement>(null)
    const first = initialFocus === 'confirm' ? verb : initialFocus
    // A dialog drawn open from its first render asks for its first field before its body is there,
    // and the popup takes focus; this moves it on to the field once the body is drawn.
    useEffect(() => {
        if (!open || first !== undefined) return
        const frame = requestAnimationFrame(() => {
            const field = body.current?.querySelector<HTMLElement>(FIELD)
            if (field != null && !body.current?.contains(document.activeElement)) field.focus()
        })
        return () => cancelAnimationFrame(frame)
    }, [open, first])
    return (
        <Dialog
            open={open}
            onOpenChange={(next, details) => {
                const asked = closing(busy, released, details.reason)
                if (!next && (!dismissible || asked === 'held')) return
                if (!next && asked === 'let go') confirm?.onStopWaiting?.()
                onOpenChange(next)
            }}
            disablePointerDismissal={!closeOnOutsidePress}
        >
            <DialogContent
                showCloseButton={parts.close}
                closeLabel={words.close}
                initialFocus={first ?? (() => body.current?.querySelector<HTMLElement>(FIELD) ?? true)}
                finalFocus={finalFocus}
                aria-busy={busy || undefined}
                className={cn(
                    'flex max-h-[calc(100svh-4rem)] flex-col gap-4',
                    WIDTHS[width],
                    NESTED,
                    phone === 'sheet' ? SHEET : FIT_WIDTHS[width],
                    className,
                )}
            >
                <DialogHeader className={parts.close ? 'pr-8' : undefined}>
                    <DialogTitle>{title}</DialogTitle>
                    {description !== undefined && <DialogDescription>{description}</DialogDescription>}
                </DialogHeader>
                {header}
                {children !== undefined && (
                    <div ref={body} className="-mx-4 min-h-0 flex-1 space-y-4 overflow-y-auto px-4">
                        {children}
                    </div>
                )}
                {status !== undefined && <div data-slot="dialog-status">{status}</div>}
                {parts.footer && (
                    <DialogFooter
                        className={cn(
                            'mt-auto items-center',
                            phone === 'sheet' && 'max-md:rounded-none max-md:pb-[calc(--spacing(4)+env(safe-area-inset-bottom))]',
                        )}
                    >
                        {footer !== undefined && <div className="mr-auto min-w-0 text-xs text-muted-foreground">{footer}</div>}
                        {count}
                        {/* As wide as its verbs while they fit one row, else the whole width with a verb to each line. */}
                        <div className="flex w-fit max-w-full flex-wrap-reverse justify-end gap-2 *:grow">
                            {parts.cancel && (
                                <DialogClose render={<Button variant="ghost" />} disabled={busy && !released}>
                                    {released ? words.stopWaiting : words.cancel}
                                </DialogClose>
                            )}
                            {back !== undefined && (
                                <Button variant="outline" disabled={busy} onClick={back}>
                                    {words.back}
                                </Button>
                            )}
                            {actions}
                            {confirm !== undefined && (
                                <Button
                                    ref={verb}
                                    variant={confirm.destructive === true ? 'destructive' : 'default'}
                                    reason={confirm.why}
                                    busy={busy}
                                    onClick={confirm.onConfirm}
                                >
                                    {busy ? (confirm.busyLabel ?? confirm.label) : confirm.label}
                                </Button>
                            )}
                        </div>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    )
}

export interface ConfirmDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    question: ReactNode
    /** One line that tells what the answer does, where the question does not say it. */
    detail?: ReactNode
    confirm: DialogConfirm
    /** What the answer changes, when one line is not sufficient, such as a list of the things that it also removes. */
    children?: ReactNode
    /** With false, a press outside does not close the question. Cancel and Escape still close it. */
    closeOnOutsidePress?: boolean
    /** How long, in ms, the question waits for a busy answer, before Escape and Stop waiting close it. The default is 5000. */
    busyRelease?: number
    /** The element that gets the focus when the question opens, such as a field in its body. */
    initialFocus?: RefObject<HTMLElement | null>
    /** Content above the buttons: why the server refused the last answer, as a `ProblemLine`. */
    status?: ReactNode
    words?: Partial<DialogShellWords>
}

/**
 * A question with one answer to confirm. The title is the question ("Delete import-orders?"), and there is no
 * body unless the app gives one. A destructive answer has the destructive look. Below `md`, it stays a box
 * with the size of its words, and is never a full-screen sheet.
 */
export function ConfirmDialog({
    open,
    onOpenChange,
    question,
    detail,
    confirm,
    children,
    closeOnOutsidePress,
    busyRelease,
    initialFocus,
    status,
    words,
}: ConfirmDialogProps) {
    return (
        <DialogShell
            open={open}
            onOpenChange={onOpenChange}
            width="sm"
            phone="fit"
            title={question}
            description={detail}
            confirm={confirm}
            closeOnOutsidePress={closeOnOutsidePress}
            busyRelease={busyRelease}
            initialFocus={initialFocus}
            status={status}
            words={words}
        >
            {children}
        </DialogShell>
    )
}
