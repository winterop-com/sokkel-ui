'use client'

import { PencilLine, Pin, PinOff, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { cn } from '../lib/cn'
import { composing } from '../lib/keys'
import { useLocale, useWords } from '../lib/words'
import { type DataAction, type DataColumn, DataTable } from './DataTable'
import { ConfirmDialog } from './DialogShell'
import { Input } from './ui/input'
import { CONVERSATION_HISTORY_PART, conversationGroup, conversationTime } from './ConversationHistory.shared'

export {
    CONVERSATION_HISTORY_MESSAGES,
    CONVERSATION_HISTORY_PART,
    CONVERSATION_HISTORY_WORDS,
    conversationGroup,
    conversationTime,
} from './ConversationHistory.shared'

/** One conversation in the history. */
export interface ConversationEntry {
    id: string
    title: string
    /** When the conversation was last active, in milliseconds since the epoch. */
    time: number
    pinned?: boolean
}

export interface ConversationHistoryWords {
    /** The heads of the groups. */
    pinned: string
    today: string
    earlier: string
    rename: string
    pin: string
    unpin: string
    delete: string
    /** The question in the delete dialog. */
    deleteQuestion: (title: string) => string
    /** The line below the question. */
    deleteDetail: string
    /** The accessible name of the rename field. */
    title: string
    /** The text when there is no conversation yet. */
    empty: string
}

/** The title being changed in place: Enter or leaving keeps it, Escape puts it back. */
function RenameField({ entry, label, onDone }: { entry: ConversationEntry; label: string; onDone: (title: string | undefined) => void }) {
    const [value, setValue] = useState(entry.title)
    const finish = () => {
        const title = value.trim()
        onDone(title === '' || title === entry.title ? undefined : title)
    }
    return (
        <Input
            aria-label={label}
            value={value}
            autoFocus
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setValue(event.target.value)}
            onBlur={finish}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
                // The field's keys type and edit, rather than moving through the list.
                event.stopPropagation()
                if (composing(event)) return
                if (event.key === 'Enter') finish()
                if (event.key === 'Escape') onDone(undefined)
            }}
            className="h-7 px-1.5"
        />
    )
}

export interface ConversationHistoryProps {
    conversations: readonly ConversationEntry[]
    /** The id of the conversation that the chat shows. */
    current?: string
    onSelect?: (id: string) => void
    onRename?: (id: string, title: string) => void
    onPin?: (id: string, pinned: boolean) => void
    onDelete?: (id: string) => void
    /** The current instant for the groups and times, in milliseconds since the epoch. */
    now?: number
    /** Writes the time of a conversation, from the time and the current instant. */
    formatTime?: (time: number, now: number) => string
    /** The id of a conversation whose title is in edit at the start. */
    defaultRenaming?: string
    /** The id of a conversation whose delete dialog is open at the start. */
    defaultDeleting?: string
    /** Draws a box with a border on all sides. Use `false` for a separate column at the edge of a window, with a rule at its end. */
    framed?: boolean
    className?: string
    words?: Partial<ConversationHistoryWords>
}

/**
 * The conversations beside a chat, with the newest first, in the groups Pinned, Today and Earlier.
 * The current one has a mark. The menu of a conversation opens from its button, which shows on
 * hover, or on a right-click. It renames the conversation in place, pins or unpins it, or deletes
 * it after a question in a dialog. The pin is also a button on the row. The list is a `DataTable`
 * with row groups, so the groups fold and the keys move through it.
 *
 * Without `onRename`, `onPin` or `onDelete`, that action is not available. The times are relative
 * to `now`, which a story can set to a fixed instant.
 */
export function ConversationHistory({
    conversations,
    current,
    onSelect,
    onRename,
    onPin,
    onDelete,
    now = Date.now(),
    formatTime: givenFormatTime,
    defaultRenaming,
    defaultDeleting,
    framed = true,
    className,
    words: given,
}: ConversationHistoryProps) {
    const words = useWords(CONVERSATION_HISTORY_PART, given)
    const locale = useLocale()
    const formatTime = givenFormatTime ?? ((time: number, at: number) => conversationTime(time, at, locale))
    const [renaming, setRenaming] = useState(defaultRenaming)
    const [deleting, setDeleting] = useState(defaultDeleting)
    const doomed = conversations.find((entry) => entry.id === deleting)
    const rows = [...conversations].sort((a, b) => b.time - a.time)

    const columns: DataColumn<ConversationEntry>[] = [
        {
            id: 'title',
            header: words.title,
            width: 'minmax(0,1fr)',
            cell: (entry) =>
                entry.id === renaming ? (
                    <RenameField
                        entry={entry}
                        label={words.title}
                        onDone={(title) => {
                            setRenaming(undefined)
                            if (title !== undefined) onRename?.(entry.id, title)
                        }}
                    />
                ) : (
                    <span className={cn(entry.id === current && 'font-medium')}>{entry.title}</span>
                ),
        },
        {
            id: 'time',
            header: '',
            width: 'auto',
            align: 'end',
            cell: (entry) => <span className="text-xs text-muted-foreground">{formatTime(entry.time, now)}</span>,
        },
    ]

    const actions = (entry: ConversationEntry): DataAction[] => {
        const pinned = entry.pinned === true
        const list: DataAction[] = []
        if (onPin !== undefined)
            list.push({
                id: 'pin',
                label: pinned ? words.unpin : words.pin,
                icon: pinned ? <PinOff /> : <Pin />,
                inline: true,
                onSelect: () => onPin(entry.id, !pinned),
            })
        if (onRename !== undefined)
            list.push({ id: 'rename', label: words.rename, icon: <PencilLine />, onSelect: () => setRenaming(entry.id) })
        if (onDelete !== undefined) {
            if (list.length > 0) list.push({ id: 'line', separator: true })
            list.push({ id: 'delete', label: words.delete, icon: <Trash2 />, destructive: true, onSelect: () => setDeleting(entry.id) })
        }
        return list
    }

    const labels: Record<string, string> = { pinned: words.pinned, today: words.today, earlier: words.earlier }
    return (
        <>
            <DataTable
                variant="list"
                columnHeads={false}
                stackBelow={false}
                resizable={false}
                framed={framed}
                className={cn(!framed && 'border-r border-border-strong', className)}
                columns={columns}
                rows={rows}
                rowKey={(entry) => entry.id}
                groupBy={(entry) => conversationGroup(entry, now)}
                groupOrder={['pinned', 'today', 'earlier']}
                groupLabel={(key) => labels[key] ?? key}
                onOpen={(entry) => {
                    if (entry.id !== renaming) onSelect?.(entry.id)
                }}
                opened={(entry) => entry.id === current}
                rowActions={onRename === undefined && onPin === undefined && onDelete === undefined ? undefined : actions}
                actionButton="hover"
                words={{ empty: words.empty }}
            />
            <ConfirmDialog
                open={doomed !== undefined}
                onOpenChange={(open) => {
                    if (!open) setDeleting(undefined)
                }}
                question={words.deleteQuestion(doomed?.title ?? '')}
                detail={words.deleteDetail}
                confirm={{
                    label: words.delete,
                    destructive: true,
                    onConfirm: () => {
                        if (doomed !== undefined) onDelete?.(doomed.id)
                        setDeleting(undefined)
                    },
                }}
            />
        </>
    )
}
