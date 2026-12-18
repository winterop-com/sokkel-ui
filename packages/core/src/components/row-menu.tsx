'use client'

import type { DataAction } from './DataTable'
import { ContextMenuItem, ContextMenuSeparator } from './ui/context-menu'
import { DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu'

export interface RowMenuItemsProps {
    actions: readonly DataAction[]
    /** `dropdown` from the row's button, `context` from a right-click. */
    kind: 'dropdown' | 'context'
}

/** What a row's menu offers, the same items from its button and from a right-click. */
export function RowMenuItems({ actions, kind }: RowMenuItemsProps) {
    const Item = kind === 'dropdown' ? DropdownMenuItem : ContextMenuItem
    const Separator = kind === 'dropdown' ? DropdownMenuSeparator : ContextMenuSeparator
    return actions.map((action) =>
        'separator' in action ? (
            <Separator key={action.id} />
        ) : (
            <Item
                key={action.id}
                variant={action.destructive === true ? 'destructive' : 'default'}
                disabled={action.disabled}
                // The press does the item's work alone, never the row's.
                onClick={(event) => {
                    event.stopPropagation()
                    action.onSelect()
                }}
            >
                {action.icon}
                {action.label}
            </Item>
        ),
    )
}
