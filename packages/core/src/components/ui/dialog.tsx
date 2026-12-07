'use client'

import * as React from 'react'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'

import { cn } from '../../lib/utils'
import { useWords, type WordsPart } from '../../lib/words'
import { Button } from './button'
import { XIcon } from 'lucide-react'

export type DialogProps = DialogPrimitive.Root.Props

function Dialog({ ...props }: DialogProps) {
    return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

export type DialogTriggerProps = DialogPrimitive.Trigger.Props

function DialogTrigger({ ...props }: DialogTriggerProps) {
    return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

export type DialogPortalProps = DialogPrimitive.Portal.Props

function DialogPortal({ ...props }: DialogPortalProps) {
    return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

export type DialogCloseProps = DialogPrimitive.Close.Props

function DialogClose({ ...props }: DialogCloseProps) {
    return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

export type DialogOverlayProps = DialogPrimitive.Backdrop.Props

function DialogOverlay({ className, ...props }: DialogOverlayProps) {
    return (
        <DialogPrimitive.Backdrop
            data-slot="dialog-overlay"
            className={cn(
                'fixed inset-0 isolate z-dialog bg-shade/10 duration-fast data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0',
                className,
            )}
            {...props}
        />
    )
}

/** The words a dialog's own close buttons say. */
export interface DialogWords {
    /** The corner close's name, and the footer's Close. */
    close: string
}

export const DIALOG_WORDS: DialogWords = { close: 'Close' }

/** Where a catalog holds a dialog's words. */
export const DIALOG_PART: WordsPart<DialogWords> = { id: 'dialog', words: DIALOG_WORDS }

export type DialogContentProps = DialogPrimitive.Popup.Props & {
    showCloseButton?: boolean
    /** The corner close's name; the dialog's `close` word without it. */
    closeLabel?: string
}

function DialogContent({ className, children, showCloseButton = true, closeLabel, ...props }: DialogContentProps) {
    const words = useWords(DIALOG_PART)
    return (
        <DialogPortal>
            <DialogOverlay />
            <DialogPrimitive.Popup
                data-slot="dialog-content"
                className={cn(
                    'fixed top-1/2 left-1/2 z-dialog grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-surface border border-border-strong bg-popover p-4 text-sm text-popover-foreground shadow-dialog duration-fast outline-none md:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
                    className,
                )}
                {...props}
            >
                {children}
                {showCloseButton && (
                    <DialogPrimitive.Close
                        data-slot="dialog-close"
                        render={<Button variant="ghost" className="absolute top-2 right-2" size="sm" square />}
                    >
                        <XIcon />
                        <span className="sr-only">{closeLabel ?? words.close}</span>
                    </DialogPrimitive.Close>
                )}
            </DialogPrimitive.Popup>
        </DialogPortal>
    )
}

export type DialogHeaderProps = React.ComponentProps<'div'>

function DialogHeader({ className, ...props }: DialogHeaderProps) {
    return <div data-slot="dialog-header" className={cn('flex flex-col gap-2', className)} {...props} />
}

export type DialogFooterProps = React.ComponentProps<'div'> & {
    showCloseButton?: boolean
}

function DialogFooter({ className, showCloseButton = false, children, ...props }: DialogFooterProps) {
    const words = useWords(DIALOG_PART)
    return (
        <div
            data-slot="dialog-footer"
            className={cn(
                '-mx-4 -mb-4 flex flex-wrap items-center justify-end gap-2 rounded-b-surface border-t bg-muted/50 p-4',
                className,
            )}
            {...props}
        >
            {children}
            {showCloseButton && <DialogPrimitive.Close render={<Button variant="outline" />}>{words.close}</DialogPrimitive.Close>}
        </div>
    )
}

export type DialogTitleProps = DialogPrimitive.Title.Props

function DialogTitle({ className, ...props }: DialogTitleProps) {
    return <DialogPrimitive.Title data-slot="dialog-title" className={cn('font-heading text-detail-title', className)} {...props} />
}

export type DialogDescriptionProps = DialogPrimitive.Description.Props

function DialogDescription({ className, ...props }: DialogDescriptionProps) {
    return (
        <DialogPrimitive.Description
            data-slot="dialog-description"
            className={cn('text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground', className)}
            {...props}
        />
    )
}

export {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogOverlay,
    DialogPortal,
    DialogTitle,
    DialogTrigger,
}
