'use client'

import * as React from 'react'
import { Toast as ToastPrimitive } from '@base-ui/react/toast'
import { cn } from '../../lib/cn'
import { useWords } from '../../lib/words'

import { Button } from './button'
import { Spinner } from './spinner'
import { XIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon } from 'lucide-react'
import { TOAST_PART, toast } from './toast.shared'

export { TOAST_PART, TOAST_WORDS, createToastManager, toast } from './toast.shared'

/**
 * Where the toasts are in the window: along its bottom or its top edge, at the end or in the middle.
 */
export type ToastPlace = 'bottom-end' | 'bottom' | 'top-end' | 'top'

const ToastPlaceContext = React.createContext<ToastPlace>('bottom-end')

const VIEWPORT_PLACE: Record<ToastPlace, string> = {
    'bottom-end': 'bottom-4 sm:right-4 sm:left-auto sm:mx-0',
    bottom: 'bottom-4',
    'top-end': 'top-4 sm:right-4 sm:left-auto sm:mx-0',
    top: 'top-4',
}

const atTop = (place: ToastPlace) => place === 'top' || place === 'top-end'

export type ToastProviderProps = ToastPrimitive.Provider.Props

function ToastProvider({ ...props }: ToastProviderProps) {
    return <ToastPrimitive.Provider {...props} />
}

export type ToastPortalProps = ToastPrimitive.Portal.Props

function ToastPortal({ ...props }: ToastPortalProps) {
    return <ToastPrimitive.Portal data-slot="toast-portal" {...props} />
}

export type ToastViewportProps = ToastPrimitive.Viewport.Props

function ToastViewport({ className, ...props }: ToastViewportProps) {
    const words = useWords(TOAST_PART)
    const place = React.useContext(ToastPlaceContext)
    return (
        <ToastPrimitive.Viewport
            data-slot="toast-viewport"
            data-place={place}
            aria-label={words.region}
            className={cn(
                'pointer-events-none fixed inset-x-4 z-toast mx-auto w-auto max-w-sm outline-none sm:w-full',
                VIEWPORT_PLACE[place],
                className,
            )}
            {...props}
        />
    )
}

export type ToastProps = ToastPrimitive.Root.Props

function Toast({ className, ...props }: ToastProps) {
    const top = atTop(React.useContext(ToastPlaceContext))
    return (
        <ToastPrimitive.Root
            data-slot="toast"
            swipeDirection={top ? ['up', 'right'] : ['down', 'right']}
            className={cn(
                'group/toast pointer-events-auto absolute right-0 z-[calc(1000-var(--toast-index))] w-full rounded-surface border border-border bg-popover text-popover-foreground shadow-pop will-change-transform outline-none select-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                // `--into` is the way from the edge into the window: up from the bottom, down from the top.
                top ? 'top-0 origin-top [--into:1] after:bottom-full' : 'bottom-0 origin-bottom [--into:-1] after:top-full',
                '[--gap:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--into)*(var(--toast-offset-y)+var(--toast-index)*var(--gap))+var(--toast-swipe-movement-y))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]',
                'h-(--height) [transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)+var(--into)*(var(--toast-index)*var(--peek)+var(--shrink)*var(--height))))_scale(var(--scale))] [transition:transform_500ms_cubic-bezier(0.22,1,0.36,1),opacity_500ms,height_150ms] motion-reduce:transition-none',
                "after:absolute after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
                'data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]',
                'data-limited:opacity-0 data-starting-style:[transform:translateY(calc(var(--into)*-150%))]',
                '[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(calc(var(--into)*-150%))]',
                'data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]',
                'data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]',
                'data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]',
                'data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]',
                'data-expanded:data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]',
                'data-expanded:data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]',
                'data-expanded:data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]',
                'data-expanded:data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]',
                className,
            )}
            {...props}
        />
    )
}

export type ToastContentProps = ToastPrimitive.Content.Props

function ToastContent({ className, ...props }: ToastContentProps) {
    return (
        <ToastPrimitive.Content
            data-slot="toast-content"
            className={cn(
                'flex h-full items-center gap-3 overflow-hidden p-4 transition-opacity duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] data-behind:opacity-0 data-expanded:opacity-100 motion-reduce:transition-none',
                className,
            )}
            {...props}
        />
    )
}

export type ToastTitleProps = ToastPrimitive.Title.Props

function ToastTitle({ className, ...props }: ToastTitleProps) {
    return <ToastPrimitive.Title data-slot="toast-title" className={cn('text-sm font-medium', className)} {...props} />
}

export type ToastDescriptionProps = ToastPrimitive.Description.Props

function ToastDescription({ className, ...props }: ToastDescriptionProps) {
    return (
        <ToastPrimitive.Description data-slot="toast-description" className={cn('text-sm text-muted-foreground', className)} {...props} />
    )
}

export type ToastActionProps = ToastPrimitive.Action.Props

function ToastAction({ className, render = <Button variant="outline" size="sm" />, ...props }: ToastActionProps) {
    return <ToastPrimitive.Action data-slot="toast-action" render={render} className={cn('shrink-0', className)} {...props} />
}

/** The words of a toast. */
export interface ToastWords {
    /** The name of the close button, when there is no `aria-label`. */
    close: string
    /** The name of the region with the toasts, which a screen reader reads when the user goes to it (F6). */
    region: string
}

export type ToastCloseProps = ToastPrimitive.Close.Props

function ToastClose({ className, children, render = <Button variant="ghost" size="sm" square />, ...props }: ToastCloseProps) {
    const words = useWords(TOAST_PART)
    return (
        <ToastPrimitive.Close
            data-slot="toast-close"
            aria-label={words.close}
            render={render}
            className={cn(
                "relative shrink-0 text-muted-foreground after:absolute after:-inset-2 after:content-[''] hover:text-foreground",
                className,
            )}
            {...props}
        >
            {children ?? <XIcon aria-hidden="true" />}
        </ToastPrimitive.Close>
    )
}

/** The type's mark in its tone's ink, as a banner's; the spinner of a loading toast stays in the card's ink. */
function ToastIcon({ type }: { type: string | undefined }) {
    let icon: React.ReactNode = null

    if (type === 'success') {
        icon = <CircleCheckIcon className="text-good-ink" aria-hidden="true" />
    }

    if (type === 'info') {
        icon = <InfoIcon className="text-info-ink" aria-hidden="true" />
    }

    if (type === 'warning') {
        icon = <TriangleAlertIcon className="text-warning-ink" aria-hidden="true" />
    }

    if (type === 'error') {
        icon = <OctagonXIcon className="text-critical-ink" aria-hidden="true" />
    }

    if (type === 'loading') {
        icon = <Spinner aria-hidden role={undefined} aria-label={undefined} />
    }

    if (!icon) {
        return null
    }

    return (
        <span data-slot="toast-icon" className="shrink-0 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4">
            {icon}
        </span>
    )
}

function ToastList() {
    const { toasts } = ToastPrimitive.useToastManager()

    return toasts.map((toastItem) => (
        <Toast key={toastItem.id} toast={toastItem}>
            <ToastContent>
                <ToastIcon type={toastItem.type} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <ToastTitle />
                    <ToastDescription />
                </div>
                <ToastAction />
                <ToastClose />
            </ToastContent>
        </Toast>
    ))
}

export type ToasterProps = ToastPrimitive.Provider.Props & {
    /**
     * Where the toasts are in the window. The default is the bottom corner at the end. Choose the top
     * when the bottom has controls that a toast must not cover, such as those of a video. At the top,
     * the stack grows down, and a swipe up closes a toast.
     */
    place?: ToastPlace
}

/**
 * The library's toasts. Put `Toaster` one time around the root of an app, and call `toast.add` from
 * anywhere. A toast shows the result of an action and then goes away. For a state that continues, use
 * a `Banner`. For a failure that a person must correct, use a `Problem`.
 */
function Toaster({ children, toastManager = toast, place = 'bottom-end', ...props }: ToasterProps) {
    return (
        <ToastProvider toastManager={toastManager} {...props}>
            {children}
            <ToastPlaceContext value={place}>
                <ToastPortal>
                    <ToastViewport>
                        <ToastList />
                    </ToastViewport>
                </ToastPortal>
            </ToastPlaceContext>
        </ToastProvider>
    )
}
const useToastManager = ToastPrimitive.useToastManager

export {
    Toaster,
    Toast,
    ToastAction,
    ToastClose,
    ToastContent,
    ToastDescription,
    ToastPortal,
    ToastProvider,
    ToastTitle,
    ToastViewport,
    useToastManager,
}
