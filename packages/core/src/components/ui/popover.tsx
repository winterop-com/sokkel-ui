'use client'

import * as React from 'react'
import type { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { cn } from '../../lib/cn'
import { POPUP } from '../../lib/popup'
import { returnFocusOnKeyboard } from '../../lib/focus'
import { loadedPart, useMissed, useMissedRecord, useParts, useReplay, type StandInRender } from './deferred'
import { fetched, focusHandlers } from './deferred.shared'

type PopoverParts = (typeof import('./popover-engine'))['Popover']

// Pure, so an app that draws no popover bundles no popover.
const popoverParts = /* @__PURE__ */ fetched(() => import('./popover-engine').then((module) => module.Popover))

/** Base UI's popover under a root that has it, so its parts draw real only inside a real root. */
const PopoverHere = React.createContext<PopoverParts | undefined>(undefined)

const usePopoverHere = () => React.useContext(PopoverHere)

/** Base UI's popover parts that only an open popover draws, once they are here, and nothing before. */
const Parts = {
    Portal: /* @__PURE__ */ loadedPart(usePopoverHere, 'Portal'),
    Positioner: /* @__PURE__ */ loadedPart(usePopoverHere, 'Positioner'),
    Popup: /* @__PURE__ */ loadedPart(usePopoverHere, 'Popup'),
    Title: /* @__PURE__ */ loadedPart(usePopoverHere, 'Title'),
    Description: /* @__PURE__ */ loadedPart(usePopoverHere, 'Description'),
}

export type PopoverProps = PopoverPrimitive.Root.Props

/**
 * A box of content that opens from a trigger, or that the app keeps open beside an anchor. The
 * popover of Base UI loads after the page shows, or as soon as the user points at, focuses or presses
 * a trigger.
 *
 * Until then, the root shows its children. The trigger is a stand-in with the look and the screen
 * reader text of a closed trigger in Base UI. The content does not show. After a press on the
 * stand-in, the popover opens when it is loaded. A popover that is open from the start also opens
 * then.
 */
function Popover({ children, ...props }: PopoverProps) {
    const Real = useParts(popoverParts, undefined)
    const inner = useMissed(children, false, Real !== undefined)
    if (Real === undefined) return typeof inner === 'function' ? null : inner
    return (
        <PopoverHere.Provider value={Real}>
            <Real.Root data-slot="popover" {...props}>
                {inner}
            </Real.Root>
        </PopoverHere.Provider>
    )
}

export type PopoverTriggerProps = PopoverPrimitive.Trigger.Props

function PopoverTrigger(props: PopoverTriggerProps) {
    const Real = usePopoverHere()
    return Real === undefined ? (
        <PopoverTriggerStandIn data-slot="popover-trigger" {...props} />
    ) : (
        <PopoverTriggerReal Trigger={Real.Trigger} data-slot="popover-trigger" {...props} />
    )
}

/** The mark Base UI's trigger carries, by which its popover tells a press on a trigger from one outside. */
const CLICK_TRIGGER = { 'data-base-ui-click-trigger': '' }

/**
 * A popover's trigger before the popover has arrived: the same element with the same attributes as
 * Base UI's closed trigger. A press on it opens the popover once the parts are here.
 */
function PopoverTriggerStandIn({
    render,
    className,
    style,
    disabled = false,
    nativeButton = true,
    // The rest of the trigger's options only matter to the real one.
    openOnHover: _openOnHover,
    delay: _delay,
    closeDelay: _closeDelay,
    handle: _handle,
    payload: _payload,
    ...props
}: PopoverTriggerProps) {
    const missed = useMissedRecord()
    const state: PopoverPrimitive.Trigger.State = { disabled, open: false }
    const load = popoverParts.load
    const press = () => {
        if (disabled) return
        if (missed !== undefined) missed.press = true
        load()
    }
    const button = nativeButton
        ? { type: 'button' as const, tabIndex: 0, disabled }
        : { role: 'button', tabIndex: disabled ? -1 : 0, 'aria-disabled': disabled || undefined }
    return useRender({
        defaultTagName: 'button',
        render: render as StandInRender,
        state: { ...state },
        props: mergeProps<'button'>(
            {
                ...button,
                ...CLICK_TRIGGER,
                'aria-haspopup': 'dialog',
                'aria-expanded': false,
                className: typeof className === 'function' ? className(state) : className,
                style: typeof style === 'function' ? style(state) : style,
                onPointerEnter: load,
                ...focusHandlers(missed, load),
                onClick: press,
                onKeyDown: (event: React.KeyboardEvent) => {
                    if (!nativeButton && (event.key === 'Enter' || event.key === ' ')) press()
                },
            },
            props,
        ),
    })
}

function PopoverTriggerReal({ Trigger, ref, onClick, ...props }: PopoverTriggerProps & { Trigger: PopoverParts['Trigger'] }) {
    const replay = useReplay(ref)
    return <Trigger ref={replay.ref} onClick={replay.once(onClick)} {...props} />
}

export type PopoverContentProps = PopoverPrimitive.Popup.Props &
    Pick<PopoverPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset' | 'anchor' | 'collisionPadding'> &
    Pick<PopoverPrimitive.Portal.Props, 'container'>

function PopoverContent({
    className,
    align = 'center',
    alignOffset = 0,
    side = 'bottom',
    sideOffset = 4,
    anchor,
    collisionPadding,
    container,
    ...props
}: PopoverContentProps) {
    return (
        <Parts.Portal container={container}>
            <Parts.Positioner
                anchor={anchor}
                align={align}
                alignOffset={alignOffset}
                side={side}
                sideOffset={sideOffset}
                collisionPadding={collisionPadding}
                className="isolate z-popover"
            >
                <Parts.Popup
                    data-slot="popover-content"
                    className={cn(
                        POPUP,
                        'z-popover flex w-72 origin-(--transform-origin) flex-col gap-2.5 p-2.5 text-sm outline-hidden duration-fast data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
                        className,
                    )}
                    finalFocus={returnFocusOnKeyboard}
                    {...props}
                />
            </Parts.Positioner>
        </Parts.Portal>
    )
}

export type PopoverHeaderProps = React.ComponentProps<'div'>

function PopoverHeader({ className, ...props }: PopoverHeaderProps) {
    return <div data-slot="popover-header" className={cn('flex flex-col gap-0.5 text-sm', className)} {...props} />
}

export type PopoverTitleProps = PopoverPrimitive.Title.Props

function PopoverTitle({ className, ...props }: PopoverTitleProps) {
    return <Parts.Title data-slot="popover-title" className={cn('font-medium', className)} {...props} />
}

export type PopoverDescriptionProps = PopoverPrimitive.Description.Props

function PopoverDescription({ className, ...props }: PopoverDescriptionProps) {
    return <Parts.Description data-slot="popover-description" className={cn('text-muted-foreground', className)} {...props} />
}

export { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger }
