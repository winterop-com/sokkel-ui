'use client'

import * as React from 'react'
import { Menu as MenuPrimitive } from '@base-ui/react/menu'
import { Menubar as MenubarPrimitive } from '@base-ui/react/menubar'
import { cn } from '../../lib/cn'
import { menuPartsAtOnce } from './deferred-menu'

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuPortal,
    DropdownMenuRadioGroup,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from './dropdown-menu'
import { CheckIcon } from 'lucide-react'

export type MenubarProps = MenubarPrimitive.Props

/** A row of menus. It loads the menu of Base UI at once, so its menus are real from the start, because the keys of the bar need this. */
function Menubar({ className, ...props }: MenubarProps) {
    return (
        <menuPartsAtOnce.Provider value={MenuPrimitive}>
            <MenubarPrimitive
                data-slot="menubar"
                className={cn('flex h-(--density-control) items-center gap-0.5 rounded-control border p-0.75', className)}
                {...props}
            />
        </menuPartsAtOnce.Provider>
    )
}

export type MenubarMenuProps = React.ComponentProps<typeof DropdownMenu>

function MenubarMenu({ ...props }: MenubarMenuProps) {
    return <DropdownMenu data-slot="menubar-menu" {...props} />
}

export type MenubarGroupProps = React.ComponentProps<typeof DropdownMenuGroup>

function MenubarGroup({ ...props }: MenubarGroupProps) {
    return <DropdownMenuGroup data-slot="menubar-group" {...props} />
}

export type MenubarPortalProps = React.ComponentProps<typeof DropdownMenuPortal>

function MenubarPortal({ ...props }: MenubarPortalProps) {
    return <DropdownMenuPortal data-slot="menubar-portal" {...props} />
}

export type MenubarTriggerProps = React.ComponentProps<typeof DropdownMenuTrigger>

function MenubarTrigger({ className, ...props }: MenubarTriggerProps) {
    return (
        <DropdownMenuTrigger
            data-slot="menubar-trigger"
            className={cn(
                'flex items-center rounded-sm px-1.5 py-0.5 text-sm font-medium outline-hidden select-none hover:bg-hover aria-expanded:bg-hover',
                className,
            )}
            {...props}
        />
    )
}

export type MenubarContentProps = React.ComponentProps<typeof DropdownMenuContent>

function MenubarContent({ className, align = 'start', alignOffset = -4, sideOffset = 8, ...props }: MenubarContentProps) {
    return (
        <DropdownMenuContent
            data-slot="menubar-content"
            align={align}
            alignOffset={alignOffset}
            sideOffset={sideOffset}
            className={cn('min-w-36', className)}
            {...props}
        />
    )
}

export type MenubarItemProps = React.ComponentProps<typeof DropdownMenuItem>

function MenubarItem({ className, inset, variant = 'default', ...props }: MenubarItemProps) {
    return (
        <DropdownMenuItem
            data-slot="menubar-item"
            data-inset={inset || undefined}
            data-variant={variant}
            className={cn(
                "group/menubar-item gap-1.5 rounded-md px-1.5 py-0.5 text-sm focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:opacity-disabled [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive!",
                className,
            )}
            {...props}
        />
    )
}

export type MenubarCheckboxItemProps = MenuPrimitive.CheckboxItem.Props & {
    inset?: boolean
}

function MenubarCheckboxItem({ className, children, checked, inset, ...props }: MenubarCheckboxItemProps) {
    return (
        <MenuPrimitive.CheckboxItem
            data-slot="menubar-checkbox-item"
            data-inset={inset || undefined}
            className={cn(
                'relative flex min-h-(--density-control) cursor-default items-center gap-1.5 rounded-md py-0.5 pr-1.5 pl-7 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-disabled [&_svg]:pointer-events-none [&_svg]:shrink-0',
                className,
            )}
            checked={checked}
            {...props}
        >
            <span className="pointer-events-none absolute left-1.5 flex size-4 items-center justify-center [&_svg:not([class*='size-'])]:size-4">
                <MenuPrimitive.CheckboxItemIndicator>
                    <CheckIcon />
                </MenuPrimitive.CheckboxItemIndicator>
            </span>
            {children}
        </MenuPrimitive.CheckboxItem>
    )
}

export type MenubarRadioGroupProps = React.ComponentProps<typeof DropdownMenuRadioGroup>

function MenubarRadioGroup({ ...props }: MenubarRadioGroupProps) {
    return <DropdownMenuRadioGroup data-slot="menubar-radio-group" {...props} />
}

export type MenubarRadioItemProps = MenuPrimitive.RadioItem.Props & {
    inset?: boolean
}

function MenubarRadioItem({ className, children, inset, ...props }: MenubarRadioItemProps) {
    return (
        <MenuPrimitive.RadioItem
            data-slot="menubar-radio-item"
            data-inset={inset || undefined}
            className={cn(
                "relative flex min-h-(--density-control) cursor-default items-center gap-1.5 rounded-md py-0.5 pr-1.5 pl-7 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-disabled [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                className,
            )}
            {...props}
        >
            <span className="pointer-events-none absolute left-1.5 flex size-4 items-center justify-center [&_svg:not([class*='size-'])]:size-4">
                <MenuPrimitive.RadioItemIndicator>
                    <CheckIcon />
                </MenuPrimitive.RadioItemIndicator>
            </span>
            {children}
        </MenuPrimitive.RadioItem>
    )
}

export type MenubarLabelProps = React.ComponentProps<typeof DropdownMenuLabel> & {
    inset?: boolean
}

function MenubarLabel({ className, inset, ...props }: MenubarLabelProps) {
    return (
        <DropdownMenuLabel
            data-slot="menubar-label"
            data-inset={inset || undefined}
            className={cn('px-1.5 py-1 text-sm font-medium data-inset:pl-7', className)}
            {...props}
        />
    )
}

export type MenubarSeparatorProps = React.ComponentProps<typeof DropdownMenuSeparator>

function MenubarSeparator({ className, ...props }: MenubarSeparatorProps) {
    return <DropdownMenuSeparator data-slot="menubar-separator" className={cn('-mx-1 my-1 h-px bg-border', className)} {...props} />
}

export type MenubarShortcutProps = React.ComponentProps<typeof DropdownMenuShortcut>

function MenubarShortcut({ className, ...props }: MenubarShortcutProps) {
    return (
        <DropdownMenuShortcut
            data-slot="menubar-shortcut"
            className={cn(
                'ml-auto text-xs tracking-widest text-muted-foreground group-focus/menubar-item:text-accent-foreground',
                className,
            )}
            {...props}
        />
    )
}

export type MenubarSubProps = React.ComponentProps<typeof DropdownMenuSub>

function MenubarSub({ ...props }: MenubarSubProps) {
    return <DropdownMenuSub data-slot="menubar-sub" {...props} />
}

export type MenubarSubTriggerProps = React.ComponentProps<typeof DropdownMenuSubTrigger> & {
    inset?: boolean
}

function MenubarSubTrigger({ className, inset, ...props }: MenubarSubTriggerProps) {
    return (
        <DropdownMenuSubTrigger
            data-slot="menubar-sub-trigger"
            data-inset={inset || undefined}
            className={cn(
                "gap-1.5 rounded-md px-1.5 py-0.5 text-sm focus:bg-accent focus:text-accent-foreground data-inset:pl-7 data-open:bg-accent data-open:text-accent-foreground [&_svg:not([class*='size-'])]:size-4",
                className,
            )}
            {...props}
        />
    )
}

export type MenubarSubContentProps = React.ComponentProps<typeof DropdownMenuSubContent>

function MenubarSubContent({ className, ...props }: MenubarSubContentProps) {
    return <DropdownMenuSubContent data-slot="menubar-sub-content" className={cn('min-w-32', className)} {...props} />
}

export {
    Menubar,
    MenubarPortal,
    MenubarMenu,
    MenubarTrigger,
    MenubarContent,
    MenubarGroup,
    MenubarSeparator,
    MenubarLabel,
    MenubarItem,
    MenubarShortcut,
    MenubarCheckboxItem,
    MenubarRadioGroup,
    MenubarRadioItem,
    MenubarSub,
    MenubarSubTrigger,
    MenubarSubContent,
}
