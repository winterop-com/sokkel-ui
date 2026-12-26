'use client'

import * as React from 'react'
import * as CommandPrimitive from './cmdk'

import { cn } from '../../lib/utils'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog'
import { InputGroup, InputGroupAddon } from './input-group'
import { SearchIcon } from 'lucide-react'

export type CommandProps = React.ComponentProps<typeof CommandPrimitive.CommandRoot>

/**
 * The library's list of commands (`ui/cmdk`). Its own Ctrl+N, Ctrl+J, Ctrl+P and Ctrl+K are off
 * (`vimBindings`), so that Ctrl+K is only the key of the palette. The arrow keys stop at the first
 * and last rows, and Home and End go to them.
 */
function Command({ className, vimBindings = false, ...props }: CommandProps) {
    return (
        <CommandPrimitive.CommandRoot
            data-slot="command"
            vimBindings={vimBindings}
            className={cn('flex size-full flex-col overflow-hidden rounded-surface! bg-popover p-1 text-popover-foreground', className)}
            {...props}
        />
    )
}

export type CommandDialogProps = Omit<React.ComponentProps<typeof Dialog>, 'children'> & {
    /** The name of the dialog for a screen reader, such as Command palette. */
    title: string
    /** The purpose of the dialog, which a screen reader reads after the title. */
    description: string
    className?: string
    showCloseButton?: boolean
    children: React.ReactNode
}

function CommandDialog({ title, description, children, className, showCloseButton = false, ...props }: CommandDialogProps) {
    return (
        <Dialog {...props}>
            <DialogHeader className="sr-only">
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            <DialogContent
                className={cn('top-1/3 translate-y-0 overflow-hidden rounded-surface! p-0', className)}
                showCloseButton={showCloseButton}
            >
                {children}
            </DialogContent>
        </Dialog>
    )
}

export type CommandInputProps = React.ComponentProps<typeof CommandPrimitive.CommandInput> & {
    /** The content at the start, in place of the search icon. */
    icon?: React.ReactNode
}

function CommandInput({ className, icon, ...props }: CommandInputProps) {
    return (
        <div data-slot="command-input-wrapper" className="p-1 pb-0">
            <InputGroup className="rounded-control! border-input/30 bg-input/30 shadow-none! *:data-[slot=input-group-addon]:pl-2!">
                <CommandPrimitive.CommandInput
                    data-slot="command-input"
                    className={cn('w-full self-stretch text-sm outline-hidden max-md:min-h-finger', className)}
                    {...props}
                />
                <InputGroupAddon>{icon ?? <SearchIcon className="size-4 shrink-0 opacity-50" />}</InputGroupAddon>
            </InputGroup>
        </div>
    )
}

export type CommandListProps = React.ComponentProps<typeof CommandPrimitive.CommandList>

function CommandList({ className, ...props }: CommandListProps) {
    return (
        <CommandPrimitive.CommandList
            data-slot="command-list"
            className={cn('no-scrollbar max-h-72 scroll-py-1 overflow-x-hidden overflow-y-auto outline-none', className)}
            {...props}
        />
    )
}

export type CommandEmptyProps = React.ComponentProps<typeof CommandPrimitive.CommandEmpty>

function CommandEmpty({ className, ...props }: CommandEmptyProps) {
    return <CommandPrimitive.CommandEmpty data-slot="command-empty" className={cn('py-6 text-center text-sm', className)} {...props} />
}

export type CommandGroupProps = React.ComponentProps<typeof CommandPrimitive.CommandGroup>

function CommandGroup({ className, ...props }: CommandGroupProps) {
    return (
        <CommandPrimitive.CommandGroup
            data-slot="command-group"
            className={cn(
                'overflow-hidden p-1 text-foreground **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:text-muted-foreground',
                className,
            )}
            {...props}
        />
    )
}

export type CommandSeparatorProps = React.ComponentProps<typeof CommandPrimitive.CommandSeparator>

function CommandSeparator({ className, ...props }: CommandSeparatorProps) {
    return <CommandPrimitive.CommandSeparator data-slot="command-separator" className={cn('-mx-1 h-px bg-border', className)} {...props} />
}

export type CommandItemProps = React.ComponentProps<typeof CommandPrimitive.CommandItem>

function CommandItem({ className, ...props }: CommandItemProps) {
    return (
        <CommandPrimitive.CommandItem
            data-slot="command-item"
            className={cn(
                "group/command-item relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none in-data-[slot=dialog-content]:rounded-lg! data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-disabled max-md:min-h-finger data-selected:bg-accent data-selected:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-selected:*:[svg]:text-accent-foreground",
                className,
            )}
            {...props}
        />
    )
}

export type CommandShortcutProps = React.ComponentProps<'span'>

function CommandShortcut({ className, ...props }: CommandShortcutProps) {
    return (
        <span
            data-slot="command-shortcut"
            className={cn('ml-auto text-xs text-muted-foreground group-data-selected/command-item:text-accent-foreground', className)}
            {...props}
        />
    )
}

export { Command, CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandShortcut, CommandSeparator }
