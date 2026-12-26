'use client'

import * as React from 'react'
import type { Menu as BaseMenu } from '@base-ui/react/menu'

import { cn } from '../../lib/utils'
import { FINGER_HIT, takesFinger } from '../../lib/finger'
import { returnFocusOnKeyboard } from '../../lib/focus'
import { POPUP } from '../../lib/popup'
import { menu as MenuPrimitive } from './deferred-menu'
import { ChevronRightIcon, CheckIcon } from 'lucide-react'

export { standInOpens } from './dropdown-menu.shared'

export type DropdownMenuProps = BaseMenu.Root.Props

/**
 * A menu that opens from a trigger. The menu of Base UI loads after the page shows. Until then, a
 * stand-in with the same look and the same text for a screen reader shows as the trigger. After a
 * press on it, the menu opens when it is loaded. The arrow keys stop at the first and last rows, as
 * in every list of choices, and Home and End go to them.
 */
function DropdownMenu({ loopFocus = false, ...props }: DropdownMenuProps) {
    return <MenuPrimitive.Root data-slot="dropdown-menu" loopFocus={loopFocus} {...props} />
}

export type DropdownMenuPortalProps = BaseMenu.Portal.Props

function DropdownMenuPortal({ ...props }: DropdownMenuPortalProps) {
    return <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
}

export type DropdownMenuTriggerProps = BaseMenu.Trigger.Props

/**
 * The trigger of the menu. On a phone, it has a hit area with the size for a finger. This applies to
 * the menu's own trigger, and to a `render` element that allows it (`takesFinger`).
 */
function DropdownMenuTrigger({ className, ...props }: DropdownMenuTriggerProps) {
    const finger = takesFinger(props.render, className)
    return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" className={finger ? cn(FINGER_HIT, className) : className} {...props} />
}

export type DropdownMenuContentProps = BaseMenu.Popup.Props &
    Pick<BaseMenu.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset' | 'anchor'> &
    Pick<BaseMenu.Portal.Props, 'container'>

function DropdownMenuContent({
    align = 'start',
    alignOffset = 0,
    side = 'bottom',
    sideOffset = 4,
    anchor,
    container,
    className,
    ...props
}: DropdownMenuContentProps) {
    return (
        <MenuPrimitive.Portal container={container}>
            <MenuPrimitive.Positioner
                className="isolate z-popover outline-none"
                align={align}
                alignOffset={alignOffset}
                side={side}
                sideOffset={sideOffset}
                anchor={anchor}
            >
                <MenuPrimitive.Popup
                    data-slot="dropdown-menu-content"
                    className={cn(
                        POPUP,
                        'z-popover max-h-(--available-height) w-max max-w-[calc(100vw-2rem)] min-w-[max(var(--anchor-width),--spacing(32))] origin-(--transform-origin) overflow-x-hidden overflow-y-auto p-1 duration-fast outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95',
                        GUTTER,
                        className,
                    )}
                    finalFocus={returnFocusOnKeyboard}
                    {...props}
                />
            </MenuPrimitive.Positioner>
        </MenuPrimitive.Portal>
    )
}

/**
 * A menu holding a check or a radio item keeps their indicators in a gutter at the start, and its
 * plain rows step in past it, so every row's words start at one edge.
 */
const GUTTER = 'has-[[role=menuitemcheckbox],[role=menuitemradio]]:**:data-menu-row:pl-7'

/** Every row a control tall, at the density's height, and a finger tall below `md`. */
const ROW_HEIGHT = 'min-h-(--density-control) max-md:min-h-finger'

export type DropdownMenuGroupProps = BaseMenu.Group.Props

function DropdownMenuGroup({ ...props }: DropdownMenuGroupProps) {
    return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
}

export type DropdownMenuLabelProps = BaseMenu.GroupLabel.Props & {
    inset?: boolean
}

function DropdownMenuLabel({ className, inset, ...props }: DropdownMenuLabelProps) {
    return (
        <MenuPrimitive.GroupLabel
            data-slot="dropdown-menu-label"
            data-menu-row=""
            data-inset={inset || undefined}
            className={cn('px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:pl-7', className)}
            {...props}
        />
    )
}

export type DropdownMenuItemProps = BaseMenu.Item.Props & {
    inset?: boolean
    variant?: 'default' | 'destructive'
}

function DropdownMenuItem({ className, inset, variant = 'default', ...props }: DropdownMenuItemProps) {
    return (
        <MenuPrimitive.Item
            data-slot="dropdown-menu-item"
            data-menu-row=""
            data-inset={inset || undefined}
            data-variant={variant}
            className={cn(
                ROW_HEIGHT,
                "group/dropdown-menu-item relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-0.5 text-sm text-popover-foreground outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-disabled [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive",
                className,
            )}
            {...props}
        />
    )
}

export type DropdownMenuLinkItemProps = BaseMenu.LinkItem.Props & {
    inset?: boolean
}

/**
 * A menu row that is a link. It is an anchor, so a modified or middle click opens it in a new tab,
 * and the browser's link menu is available. Give the app's link as `render` to route it. A press
 * closes the menu. It looks like a `DropdownMenuItem`.
 */
function DropdownMenuLinkItem({ className, inset, closeOnClick = true, ...props }: DropdownMenuLinkItemProps) {
    return (
        <MenuPrimitive.LinkItem
            data-slot="dropdown-menu-item"
            data-menu-row=""
            data-inset={inset || undefined}
            closeOnClick={closeOnClick}
            className={cn(
                ROW_HEIGHT,
                "group/dropdown-menu-item relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-0.5 text-sm text-popover-foreground outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                className,
            )}
            {...props}
        />
    )
}

export type DropdownMenuSubProps = BaseMenu.SubmenuRoot.Props

function DropdownMenuSub({ loopFocus = false, ...props }: DropdownMenuSubProps) {
    return <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" loopFocus={loopFocus} {...props} />
}

export type DropdownMenuSubTriggerProps = BaseMenu.SubmenuTrigger.Props & {
    inset?: boolean
}

function DropdownMenuSubTrigger({ className, inset, children, ...props }: DropdownMenuSubTriggerProps) {
    return (
        <MenuPrimitive.SubmenuTrigger
            data-slot="dropdown-menu-sub-trigger"
            data-menu-row=""
            data-inset={inset || undefined}
            className={cn(
                ROW_HEIGHT,
                "flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-0.5 text-sm text-popover-foreground outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-popup-open:bg-accent data-popup-open:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                className,
            )}
            {...props}
        >
            {children}
            <ChevronRightIcon className="ml-auto" />
        </MenuPrimitive.SubmenuTrigger>
    )
}

export type DropdownMenuSubContentProps = React.ComponentProps<typeof DropdownMenuContent>

function DropdownMenuSubContent({
    align = 'start',
    alignOffset = -3,
    side = 'right',
    sideOffset = 0,
    className,
    ...props
}: DropdownMenuSubContentProps) {
    return (
        <DropdownMenuContent
            data-slot="dropdown-menu-sub-content"
            className={cn('w-auto min-w-24', className)}
            align={align}
            alignOffset={alignOffset}
            side={side}
            sideOffset={sideOffset}
            {...props}
        />
    )
}

export type DropdownMenuCheckboxItemProps = BaseMenu.CheckboxItem.Props & {
    inset?: boolean
}

function DropdownMenuCheckboxItem({ className, children, checked, inset, ...props }: DropdownMenuCheckboxItemProps) {
    return (
        <MenuPrimitive.CheckboxItem
            data-slot="dropdown-menu-checkbox-item"
            data-inset={inset || undefined}
            className={cn(
                ROW_HEIGHT,
                "relative flex cursor-default items-center gap-1.5 rounded-md py-0.5 pr-1.5 pl-7 text-sm text-popover-foreground outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-disabled [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                className,
            )}
            checked={checked}
            {...props}
        >
            <span
                className="pointer-events-none absolute left-1.5 flex size-4 items-center justify-center"
                data-slot="dropdown-menu-checkbox-item-indicator"
            >
                <MenuPrimitive.CheckboxItemIndicator>
                    <CheckIcon />
                </MenuPrimitive.CheckboxItemIndicator>
            </span>
            {children}
        </MenuPrimitive.CheckboxItem>
    )
}

export type DropdownMenuRadioGroupProps = BaseMenu.RadioGroup.Props

function DropdownMenuRadioGroup({ ...props }: DropdownMenuRadioGroupProps) {
    return <MenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />
}

export type DropdownMenuRadioItemProps = BaseMenu.RadioItem.Props & {
    inset?: boolean
}

function DropdownMenuRadioItem({ className, children, inset, ...props }: DropdownMenuRadioItemProps) {
    return (
        <MenuPrimitive.RadioItem
            data-slot="dropdown-menu-radio-item"
            data-inset={inset || undefined}
            className={cn(
                ROW_HEIGHT,
                "relative flex cursor-default items-center gap-1.5 rounded-md py-0.5 pr-1.5 pl-7 text-sm text-popover-foreground outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-disabled [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                className,
            )}
            {...props}
        >
            <span
                className="pointer-events-none absolute left-1.5 flex size-4 items-center justify-center"
                data-slot="dropdown-menu-radio-item-indicator"
            >
                <MenuPrimitive.RadioItemIndicator>
                    <CheckIcon />
                </MenuPrimitive.RadioItemIndicator>
            </span>
            {children}
        </MenuPrimitive.RadioItem>
    )
}

export type DropdownMenuSeparatorProps = BaseMenu.Separator.Props

function DropdownMenuSeparator({ className, ...props }: DropdownMenuSeparatorProps) {
    return <MenuPrimitive.Separator data-slot="dropdown-menu-separator" className={cn('-mx-1 my-1 h-px bg-border', className)} {...props} />
}

export type DropdownMenuShortcutProps = React.ComponentProps<'span'>

function DropdownMenuShortcut({ className, ...props }: DropdownMenuShortcutProps) {
    return (
        <span
            data-slot="dropdown-menu-shortcut"
            className={cn(
                'ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground',
                className,
            )}
            {...props}
        />
    )
}

export {
    DropdownMenu,
    DropdownMenuPortal,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuItem,
    DropdownMenuLinkItem,
    DropdownMenuCheckboxItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
    DropdownMenuSub,
    DropdownMenuSubTrigger,
    DropdownMenuSubContent,
}
