'use client'

import { PanelLeft } from 'lucide-react'
import { useId } from 'react'

import { useIsMobile } from '../hooks/use-mobile'
import { useRegisteredShortcuts, useShortcuts } from '../hooks/use-shortcuts'
import { cn } from '../lib/cn'
import { shortcutLabel } from '../lib/keys'
import type { KeyBinding } from '../lib/shortcuts'
import { HEAD_BUTTON } from './SidebarButton.shared'
import { Kbd } from './ui/kbd'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

/** Whether a binding hears plain Mod+B everywhere in its screen. */
const takesKeys = (binding: KeyBinding) =>
    binding.key.toLowerCase() === 'b' &&
    binding.mod === true &&
    binding.shift !== true &&
    binding.alt !== true &&
    binding.next === undefined &&
    binding.scope === undefined &&
    binding.disabled !== true

export interface SidebarButtonProps {
    /** Whether the sidebar is open. */
    open: boolean
    onOpenChange: (open: boolean) => void
    /** The button's name: what a press does now. */
    label: string
    className?: string
}

/**
 * The button that opens and closes the sidebar at the start of the window: a rail's, or that of a top
 * bar in a frame without a rail. Its icon is the same in both states. Mod+B presses it from `md` up,
 * where it shows. An app's own binding for the keys wins, and the tooltip then leaves the keys out.
 */
export function SidebarButton({ open, onOpenChange, label, className }: SidebarButtonProps) {
    const id = useId()
    const phone = useIsMobile()
    const press = () => onOpenChange(!open)
    useShortcuts(
        phone ? [] : [{ id, key: 'b', mod: true, inFields: 'inputs', label, run: press }],
        [phone, id, label, open, onOpenChange],
        { fallback: true },
    )
    const bound = useRegisteredShortcuts().find(takesKeys)?.id === id
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <button
                        type="button"
                        aria-label={label}
                        aria-expanded={open}
                        data-window-no-drag
                        className={cn(HEAD_BUTTON, className)}
                        onClick={press}
                    />
                }
            >
                <PanelLeft className="size-4" aria-hidden />
            </TooltipTrigger>
            <TooltipContent side="bottom" align="start">
                {label}
                {bound && <Kbd>{shortcutLabel('b')}</Kbd>}
            </TooltipContent>
        </Tooltip>
    )
}
