'use client'

import { useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
} from './ui/dropdown-menu'
import { pointAnchor } from './PointMenu.shared'

export { menuPoint, pointAnchor } from './PointMenu.shared'

/** A point on the screen, in client pixels, such as the place of a right-click. */
export interface MenuPoint {
    x: number
    y: number
}

/** One item of a point menu, or a line between groups of items. */
export type PointMenuItem =
    | {
          id: string
          label: ReactNode
          icon?: ReactNode
          /** The key that does the same, shown at the row's end, such as `shortcutLabel('d')`. */
          shortcut?: string
          /** For an action that destroys data. The item is in the critical tone. */
          destructive?: boolean
          disabled?: boolean
          onSelect: () => void
      }
    | { id: string; separator: true }

export interface PointMenuProps {
    /**
     * Where the menu opens. Its top-left corner is at the point, unless there is no room at the
     * edge of the screen. Null keeps it closed.
     */
    at: MenuPoint | null
    /** Called with false when the menu closes, on Escape, a press outside it, or a choice. */
    onOpenChange: (open: boolean) => void
    items: readonly PointMenuItem[]
    /** A line above the rows in the code face, which names the subject of the menu, such as a step's code. */
    head?: ReactNode
    /** The menu's accessible name, when `head` does not give one. */
    label?: string
    className?: string
}

/** The edges of a box on the screen, in the form of an element's `getBoundingClientRect`. */
export interface MenuBox {
    x: number
    y: number
    width: number
    height: number
    top: number
    left: number
    right: number
    bottom: number
}

/**
 * A menu that opens at a point and not from a trigger. An example is the place of a right-click on
 * a canvas, a row or a drawing. It takes its rows as data: a label, an icon, a shortcut,
 * destructive, disabled, and separators between groups. An optional `head` in the code face names
 * the subject of the menu.
 *
 * The menu is as wide as its longest row and stays on the screen. It closes after a choice, on
 * Escape or on a press outside, and calls `onOpenChange(false)`. It keeps its place while it fades.
 */
export function PointMenu({ at, onOpenChange, items, head, label, className }: PointMenuProps) {
    // The point the menu last opened at, kept while it closes so it fades where it stood.
    const [kept, setKept] = useState<MenuPoint | null>(at)
    if (at !== null && at !== kept) setKept(at)
    const point = at ?? kept
    const rows = items.map((item) =>
        'separator' in item ? (
            <DropdownMenuSeparator key={item.id} />
        ) : (
            <DropdownMenuItem
                key={item.id}
                variant={item.destructive === true ? 'destructive' : 'default'}
                disabled={item.disabled}
                onClick={item.onSelect}
            >
                {item.icon}
                <span className="min-w-0 flex-1">{item.label}</span>
                {item.shortcut !== undefined && <DropdownMenuShortcut>{item.shortcut}</DropdownMenuShortcut>}
            </DropdownMenuItem>
        ),
    )
    return (
        <DropdownMenu
            open={at !== null}
            onOpenChange={(open) => {
                if (!open) onOpenChange(false)
            }}
        >
            <DropdownMenuContent
                anchor={point === null ? undefined : pointAnchor(point)}
                side="bottom"
                align="start"
                sideOffset={2}
                aria-label={label}
                className={cn('min-w-44', className)}
            >
                {head === undefined ? (
                    rows
                ) : (
                    <DropdownMenuGroup>
                        <DropdownMenuLabel className="truncate font-mono">{head}</DropdownMenuLabel>
                        {rows}
                    </DropdownMenuGroup>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
