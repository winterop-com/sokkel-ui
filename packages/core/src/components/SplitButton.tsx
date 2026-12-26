'use client'

import { ChevronDown } from 'lucide-react'
import { useRef, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Button } from './ui/button'
import { ButtonGroup, ButtonGroupSeparator } from './ui/button-group'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { useWords } from '../lib/words'
import { SPLIT_BUTTON_PART } from './SplitButton.shared'

export { SPLIT_BUTTON_PART, SPLIT_BUTTON_WORDS } from './SplitButton.shared'

/** One other way to do the action, in the menu of the split button. */
export interface SplitButtonItem {
    label: ReactNode
    /** A line under the label that tells how this way is different. */
    description?: ReactNode
    icon?: ReactNode
    onSelect: () => void
    disabled?: boolean
    destructive?: boolean
    /**
     * Whether this is the selected way. If any item has it, the items of the menu are one set of
     * choices, also for a screen reader. The selected one has a check beside it. Examples are a
     * cadence or a mode.
     */
    checked?: boolean
}

export interface SplitButtonWords {
    /** The name of the button that opens the menu. */
    more: string
    /** The tooltip of the chevron on hover and focus: how the choices in its menu are different. */
    moreHint?: string
}

/** The icon button's size beside each text size, so both halves stand the same height. */
/** The line between the halves of a filled button, its own ground mixed with its ink. */
const SEPARATOR: Partial<Record<string, string>> = {
    default: 'bg-[color-mix(in_oklab,var(--primary),var(--primary-foreground)_30%)]',
    secondary: 'bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_15%)]',
    destructive: 'bg-destructive/25',
}

export interface SplitButtonProps {
    /** The label of the main action, with an optional icon before it. */
    children: ReactNode
    /** The accessible name of the main half, when its visible label is shorter: "New" as the label, and "New pipeline" here. */
    label?: string
    /** The title of the main half, which the browser shows on hover. */
    title?: string
    onClick?: () => void
    items: readonly SplitButtonItem[]
    variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive'
    size?: 'xs' | 'sm' | 'md' | 'lg'
    disabled?: boolean
    reason?: ReactNode
    /** Whether the menu is open, when the app controls it. Without it, the button keeps the state itself. */
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    className?: string
    words?: Partial<SplitButtonWords>
}

/**
 * The main action and a menu of other ways to do it, as one control. An example is Run now beside
 * Run with options and Run from a step. A press on the main half does the action, and the chevron
 * opens the menu under the full control. The variants and sizes are those of Button. `reason`
 * disables both halves and shows why on hover and focus, and `disabled` without a reason only
 * disables them.
 *
 * `label` and `title` name the main half when its visible label is short and depends on the page
 * around it. Items with `checked` are one set of choices, with a check beside the selected one.
 */
export function SplitButton({
    children,
    label,
    title,
    onClick,
    items,
    variant = 'default',
    size = 'md',
    disabled = false,
    reason,
    open,
    defaultOpen,
    onOpenChange,
    className,
    words: given,
}: SplitButtonProps) {
    const words = useWords(SPLIT_BUTTON_PART, given)
    const group = useRef<HTMLDivElement>(null)
    const held = reason !== undefined && reason !== null && reason !== false
    const separator = SEPARATOR[variant]
    const choices = items.some((item) => item.checked !== undefined)
    const chevron = <Button variant={variant} size={size} square aria-label={words.more} disabled={disabled} />
    const body = (item: SplitButtonItem) => (
        <>
            {item.icon}
            <span className="flex min-w-0 flex-col">
                <span>{item.label}</span>
                {item.description !== undefined && <span className="text-help text-muted-foreground">{item.description}</span>}
            </span>
        </>
    )
    return (
        <ButtonGroup ref={group} data-slot="split-button" className={className}>
            <Button variant={variant} size={size} onClick={onClick} disabled={disabled} reason={reason} aria-label={label} title={title}>
                {children}
            </Button>
            {separator !== undefined && <ButtonGroupSeparator className={cn('data-vertical:my-0', separator)} />}
            {held ? (
                // Shut as the face is: reachable, saying why, with no menu to open.
                <Button variant={variant} size={size} square aria-label={words.more} reason={reason}>
                    <ChevronDown aria-hidden />
                </Button>
            ) : (
                <DropdownMenu open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
                    {words.moreHint === undefined ? (
                        <DropdownMenuTrigger render={chevron}>
                            <ChevronDown aria-hidden />
                        </DropdownMenuTrigger>
                    ) : (
                        <Tooltip>
                            <TooltipTrigger render={<DropdownMenuTrigger render={chevron} />}>
                                <ChevronDown aria-hidden />
                            </TooltipTrigger>
                            <TooltipContent>{words.moreHint}</TooltipContent>
                        </Tooltip>
                    )}
                    <DropdownMenuContent anchor={group} align="end" className="w-auto min-w-(--anchor-width)">
                        {choices ? (
                            <DropdownMenuRadioGroup value={String(items.findIndex((item) => item.checked === true))}>
                                {items.map((item, index) => (
                                    <DropdownMenuRadioItem
                                        key={index}
                                        value={String(index)}
                                        disabled={item.disabled}
                                        onClick={item.onSelect}
                                        className={cn(item.description !== undefined && 'items-start')}
                                    >
                                        {body(item)}
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                        ) : (
                            items.map((item, index) => (
                                <DropdownMenuItem
                                    key={index}
                                    disabled={item.disabled}
                                    variant={item.destructive === true ? 'destructive' : 'default'}
                                    onClick={item.onSelect}
                                    className={cn(item.description !== undefined && 'items-start')}
                                >
                                    {body(item)}
                                </DropdownMenuItem>
                            ))
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </ButtonGroup>
    )
}
