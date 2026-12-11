import { ConfirmDialog } from '@winterop-com/sokkel-ui/DialogShell'
import { Dot } from '@winterop-com/sokkel-ui/Dot'
import { FilterChip, type FilterOption } from '@winterop-com/sokkel-ui/FilterChip'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { MessageRow } from '@winterop-com/sokkel-ui/MessageRow'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { SelectionBar } from '@winterop-com/sokkel-ui/SelectionBar'
import { SplitPane } from '@winterop-com/sokkel-ui/SplitPane'
import { Toolbar } from '@winterop-com/sokkel-ui/Toolbar'
import { useShortcuts } from '@winterop-com/sokkel-ui/hooks/use-shortcuts'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Checkbox } from '@winterop-com/sokkel-ui/primitives/checkbox'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { Archive, ArchiveRestore, Inbox, MailCheck, MailOpen, SearchX, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { destroy, move, setStarred, setUnread } from '../actions'
import { composeFrom, openDraft } from '../compose'
import {
    drafts as draftStore,
    inView,
    LABELS,
    labelOf,
    ME,
    MAILBOX_NAMES,
    nameOf,
    PEOPLE,
    type Draft,
    type Thread,
    type View,
} from '../data'
import { aheadTime, counted, listTime } from '../format'
import { LabelMenu, SnoozeMenu } from '../parts/menus'
import type { Settings } from '../settings'
import { Reading } from './Reading'

/** What a conversation drags as, onto a mailbox or a label in the rail. */
export const CONVERSATION = 'conversation'

/** The address of a view, and of a conversation open in it. */
export function viewPath(view: View, open?: string): string {
    const base = 'label' in view ? `/label/${view.label}` : `/${view.mailbox}`
    return open === undefined ? base : `${base}/${open}`
}

const EMPTY: Record<string, { title: string; text: string }> = {
    inbox: { title: 'Nothing in the inbox', text: 'New mail lands here.' },
    starred: {
        title: 'Nothing starred',
        text: 'Star a conversation to keep it here.',
    },
    snoozed: {
        title: 'Nothing snoozed',
        text: 'A snoozed conversation waits here until its time, then comes back to the inbox.',
    },
    sent: { title: 'Nothing sent', text: 'Mail you send is kept here.' },
    drafts: {
        title: 'No drafts',
        text: 'A letter you start and do not send is kept here until you finish it.',
    },
    archive: {
        title: 'Nothing archived',
        text: 'Archived conversations leave the inbox and wait here.',
    },
    trash: {
        title: 'Trash is empty',
        text: 'Deleted conversations wait here until you delete them for good.',
    },
    label: {
        title: 'Nothing with this label',
        text: 'Drag a conversation onto the label in the rail to give it one.',
    },
}

/** Whether a conversation is in what the search and filters keep. */
function kept(thread: Thread, query: string, from: readonly string[], labels: readonly string[], has: string[], state: string[]): boolean {
    const term = query.trim().toLowerCase()
    const text =
        term === '' ||
        thread.subject.toLowerCase().includes(term) ||
        thread.letters.some(
            (letter) =>
                letter.body.toLowerCase().includes(term) ||
                nameOf(letter.from).toLowerCase().includes(term) ||
                letter.from.includes(term) ||
                letter.files.some((file) => file.name.toLowerCase().includes(term)),
        )
    const sender = from.length === 0 || thread.letters.some((letter) => from.includes(letter.from))
    const label = labels.length === 0 || labels.some((one) => thread.labels.includes(one))
    const files = !has.includes('files') || thread.letters.some((letter) => letter.files.length > 0)
    const how =
        state.length === 0 ||
        (state[0] === 'unread' && thread.unread) ||
        (state[0] === 'read' && !thread.unread) ||
        (state[0] === 'starred' && thread.starred)
    return text && sender && label && files && how
}

/** A letter's markdown as one plain line, for a row's snippet. */
function plain(text: string): string {
    return text
        .replace(/^\s*(?:[-*>]|\d+\.)\s+/gm, '')
        .replace(/[*`#]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
}

/** Who a conversation is with, as its row says: the others in it, or who it went to when only the reader wrote. */
function party(thread: Thread, sent: boolean): string {
    if (sent) {
        const to = [...new Set(thread.letters.flatMap((letter) => (letter.from === ME ? letter.to : [letter.from])))].filter(
            (one) => one !== ME,
        )
        return `To: ${to.map(nameOf).join(', ')}`
    }
    const names = [...new Set(thread.letters.map((letter) => (letter.from === ME ? 'me' : nameOf(letter.from))))]
    return names.join(', ')
}

/** A mailbox or a label: the list of its conversations with their search, filters and bulk actions, beside the one open. */
export function Mailbox({
    view,
    all,
    written,
    open,
    now,
    options,
}: {
    view: View
    all: readonly Thread[]
    written: readonly Draft[]
    open: string | undefined
    now: number
    options: Settings
}) {
    const [query, setQuery] = useState('')
    const [from, setFrom] = useState<string[]>([])
    const [labels, setLabels] = useState<string[]>([])
    const [has, setHas] = useState<string[]>([])
    const [state, setState] = useState<string[]>([])
    const [checked, setChecked] = useState<string[]>([])
    const [emptying, setEmptying] = useState(false)
    const draftsBox = 'mailbox' in view && view.mailbox === 'drafts'
    const sentBox = 'mailbox' in view && view.mailbox === 'sent'
    const trashBox = 'mailbox' in view && view.mailbox === 'trash'
    const snoozedBox = 'mailbox' in view && view.mailbox === 'snoozed'
    const key = 'label' in view ? 'label' : view.mailbox

    const rows = all
        .filter((thread) => inView(thread, view, now) && kept(thread, query, from, labels, has, state))
        .sort((a, b) => (snoozedBox ? (a.snoozedUntil ?? 0) - (b.snoozedUntil ?? 0) : b.at - a.at))
    const draftRows = draftsBox
        ? written
              .filter((draft) => draft.sendAt === undefined)
              .filter((draft) => {
                  const term = query.trim().toLowerCase()
                  return (
                      term === '' ||
                      `${draft.subject} ${draft.body} ${draft.to.map((one) => one.address).join(' ')}`.toLowerCase().includes(term)
                  )
              })
              .sort((a, b) => b.at - a.at)
        : []
    const shownIds = draftsBox ? draftRows.map((draft) => draft.id) : rows.map((thread) => thread.id)
    const selected = checked.filter((id) => shownIds.includes(id))
    const thread = open === undefined ? undefined : all.find((one) => one.id === open)
    const filtering = query.trim() !== '' || from.length + labels.length + has.length + state.length > 0

    // A conversation opened is read, as the settings ask.
    useEffect(() => {
        if (thread !== undefined && thread.unread && options.markRead) setUnread([thread.id], false)
    }, [thread?.id, thread?.unread, options.markRead])

    // The selection is let go when the view changes.
    useEffect(() => setChecked([]), [key, 'label' in view ? view.label : ''])

    const openAt = (id: string | undefined) => navigate(viewPath(view, id))
    const index = open === undefined ? -1 : rows.findIndex((one) => one.id === open)
    /** After the open conversation leaves this list: the next one in it, or the list alone. */
    const next = () => openAt(rows[index + 1]?.id ?? rows[index - 1]?.id)
    const targets = selected.length > 0 ? selected : thread !== undefined ? [thread.id] : []

    useShortcuts(
        [
            {
                id: 'next',
                key: 'j',
                label: 'Open the next conversation',
                group: 'Conversations',
                repeat: true,
                run: () => openAt(rows[Math.min(rows.length - 1, index + 1)]?.id),
            },
            {
                id: 'previous',
                key: 'k',
                label: 'Open the previous conversation',
                group: 'Conversations',
                repeat: true,
                run: () => openAt(rows[Math.max(0, index - 1)]?.id),
            },
            {
                id: 'back',
                key: 'u',
                label: 'Back to the list',
                group: 'Conversations',
                run: () => openAt(undefined),
            },
            {
                id: 'check',
                key: 'x',
                label: 'Select the open conversation',
                group: 'Conversations',
                disabled: thread === undefined,
                run: () => {
                    if (thread === undefined) return
                    setChecked((current) =>
                        current.includes(thread.id) ? current.filter((id) => id !== thread.id) : [...current, thread.id],
                    )
                },
            },
            {
                id: 'archive',
                key: 'e',
                label: 'Archive',
                group: 'Actions',
                disabled: targets.length === 0 || draftsBox,
                run: () => {
                    move(all, targets, 'archive')
                    setChecked([])
                    if (thread !== undefined && targets.includes(thread.id)) next()
                },
            },
            {
                id: 'delete',
                key: '#',
                label: 'Delete',
                group: 'Actions',
                disabled: targets.length === 0 || draftsBox,
                run: () => {
                    if (trashBox) destroy(targets)
                    else move(all, targets, 'trash')
                    setChecked([])
                    if (thread !== undefined && targets.includes(thread.id)) next()
                },
            },
            {
                id: 'star',
                key: 's',
                label: 'Star or remove the star',
                group: 'Actions',
                disabled: targets.length === 0 || draftsBox,
                run: () => setStarred(targets, !all.filter((one) => targets.includes(one.id)).every((one) => one.starred)),
            },
            {
                id: 'unread',
                key: 'u',
                shift: true,
                label: 'Mark as unread',
                group: 'Actions',
                disabled: targets.length === 0 || draftsBox,
                run: () => {
                    setUnread(targets, true)
                    if (selected.length === 0) openAt(undefined)
                },
            },
            {
                id: 'read',
                key: 'i',
                shift: true,
                label: 'Mark as read',
                group: 'Actions',
                disabled: targets.length === 0 || draftsBox,
                run: () => setUnread(targets, false),
            },
            {
                id: 'reply',
                key: 'r',
                label: 'Reply',
                group: 'Writing',
                disabled: thread === undefined,
                run: () => thread !== undefined && composeFrom(thread, 'reply'),
            },
            {
                id: 'reply-all',
                key: 'a',
                label: 'Reply all',
                group: 'Writing',
                disabled: thread === undefined,
                run: () => thread !== undefined && composeFrom(thread, 'all'),
            },
            {
                id: 'forward',
                key: 'f',
                label: 'Forward',
                group: 'Writing',
                disabled: thread === undefined,
                run: () => thread !== undefined && composeFrom(thread, 'forward'),
            },
        ],
        [rows, index, thread, targets.join(' '), selected.join(' '), draftsBox, trashBox, all],
    )

    const people: FilterOption[] = PEOPLE.filter((person) => person.address !== ME).map((person) => ({
        value: person.address,
        label: person.name,
    }))
    const labelOptions: FilterOption[] = LABELS.map((label) => ({
        value: label.id,
        label: label.label,
        icon: <Dot color={label.color} size="sm" />,
    }))

    const toggleAll = () => setChecked(selected.length > 0 ? [] : shownIds)
    const all_ = shownIds.length > 0 && selected.length === shownIds.length

    const bulk = draftsBox ? (
        <IconButton
            label="Discard"
            destructive
            onClick={() => {
                void Promise.all(selected.map((id) => draftStore.remove(id))).then(() =>
                    toast.add({
                        title: `${counted(selected.length, 'draft')} discarded`,
                    }),
                )
                setChecked([])
            }}
        >
            <Trash2 aria-hidden />
        </IconButton>
    ) : (
        <>
            {trashBox || ('mailbox' in view && view.mailbox === 'archive') ? (
                <IconButton
                    label="Move to the inbox"
                    onClick={() => {
                        move(all, selected, 'inbox')
                        setChecked([])
                    }}
                >
                    <ArchiveRestore aria-hidden />
                </IconButton>
            ) : (
                <IconButton
                    label="Archive"
                    onClick={() => {
                        move(all, selected, 'archive')
                        setChecked([])
                    }}
                >
                    <Archive aria-hidden />
                </IconButton>
            )}
            <IconButton
                label={trashBox ? 'Delete forever' : 'Delete'}
                destructive
                onClick={() => {
                    if (trashBox) destroy(selected)
                    else move(all, selected, 'trash')
                    setChecked([])
                }}
            >
                <Trash2 aria-hidden />
            </IconButton>
            {all.filter((one) => selected.includes(one.id)).some((one) => one.unread) ? (
                <IconButton label="Mark as read" onClick={() => setUnread(selected, false)}>
                    <MailCheck aria-hidden />
                </IconButton>
            ) : (
                <IconButton label="Mark as unread" onClick={() => setUnread(selected, true)}>
                    <MailOpen aria-hidden />
                </IconButton>
            )}
            <SnoozeMenu ids={selected} sleeping={snoozedBox} onDone={() => setChecked([])} />
            <LabelMenu all={all} ids={selected} />
        </>
    )

    const count = draftsBox ? draftRows.length : rows.length
    const list = (
        <Stack gap="none" className="h-full min-h-0">
            <Toolbar
                variant="pane"
                search={<SearchField value={query} onValueChange={setQuery} label="Search mail" shortcut />}
                end={
                    selected.length === 0 && (
                        <Row gap="xs">
                            <span className="text-xs text-muted-foreground tabular-nums">
                                {filtering ? counted(count, 'result') : counted(count, draftsBox ? 'draft' : 'conversation')}
                            </span>
                            {trashBox && rows.length > 0 && !filtering && (
                                <Button variant="ghost" size="sm" onClick={() => setEmptying(true)}>
                                    Empty trash
                                </Button>
                            )}
                        </Row>
                    )
                }
            >
                <Checkbox
                    checked={all_}
                    indeterminate={selected.length > 0 && !all_}
                    disabled={shownIds.length === 0}
                    aria-label={selected.length > 0 ? 'Clear the selection' : 'Select every conversation'}
                    onCheckedChange={toggleAll}
                />
                {selected.length > 0 ? (
                    <SelectionBar count={selected.length} onClear={() => setChecked([])}>
                        {bulk}
                    </SelectionBar>
                ) : (
                    !draftsBox && (
                        <>
                            <FilterChip
                                facet="From"
                                options={people}
                                multiple
                                selected={from}
                                onSelectedChange={setFrom}
                                onClear={() => setFrom([])}
                            />
                            {'mailbox' in view && (
                                <FilterChip
                                    facet="Label"
                                    options={labelOptions}
                                    multiple
                                    selected={labels}
                                    onSelectedChange={setLabels}
                                    onClear={() => setLabels([])}
                                />
                            )}
                            <FilterChip
                                facet="Has"
                                options={[{ value: 'files', label: 'Attachments' }]}
                                selected={has}
                                onSelectedChange={setHas}
                                onClear={() => setHas([])}
                            />
                            <FilterChip
                                facet="Is"
                                options={[
                                    { value: 'unread', label: 'Unread' },
                                    { value: 'read', label: 'Read' },
                                    { value: 'starred', label: 'Starred' },
                                ]}
                                selected={state}
                                onSelectedChange={setState}
                                onClear={() => setState([])}
                            />
                        </>
                    )
                )}
            </Toolbar>
            <div className="min-h-0 flex-1 overflow-y-auto">
                {count === 0 ? (
                    <Empty className="h-full">
                        <EmptyHeader>
                            <EmptyMedia variant="icon">{filtering ? <SearchX aria-hidden /> : <Inbox aria-hidden />}</EmptyMedia>
                            <EmptyTitle>{filtering ? 'No mail matches' : EMPTY[key].title}</EmptyTitle>
                            <EmptyDescription>
                                {filtering ? 'Nothing here matches the search and the filters.' : EMPTY[key].text}
                            </EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                ) : draftsBox ? (
                    draftRows.map((draft) => (
                        <MessageRow
                            key={draft.id}
                            from={
                                draft.to.length === 0
                                    ? 'No recipients yet'
                                    : `To: ${draft.to.map((one) => one.name ?? one.address).join(', ')}`
                            }
                            subject={draft.subject.trim() === '' ? '(no subject)' : draft.subject}
                            snippet={draft.body.replace(/\s+/g, ' ')}
                            density={options.density}
                            time={listTime(draft.at, now)}
                            attachment={draft.files.length > 0}
                            checked={selected.includes(draft.id)}
                            onCheckedChange={(on) =>
                                setChecked((current) => (on ? [...current, draft.id] : current.filter((id) => id !== draft.id)))
                            }
                            onOpen={() => openDraft(draft)}
                            highlight={query}
                        />
                    ))
                ) : (
                    rows.map((one) => (
                        <MessageRow
                            key={one.id}
                            from={party(one, sentBox)}
                            subject={one.subject}
                            snippet={plain(one.letters[one.letters.length - 1].body)}
                            density={options.density}
                            time={snoozedBox && one.snoozedUntil !== undefined ? aheadTime(one.snoozedUntil, now) : listTime(one.at, now)}
                            unread={one.unread}
                            starred={one.starred}
                            attachment={one.letters.some((letter) => letter.files.length > 0)}
                            count={one.letters.length}
                            labels={one.labels.flatMap((id) => {
                                const label = labelOf(id)
                                return label === undefined || ('label' in view && view.label === id) ? [] : [label]
                            })}
                            open={one.id === open}
                            checked={selected.includes(one.id)}
                            onCheckedChange={(on) =>
                                setChecked((current) => (on ? [...current, one.id] : current.filter((id) => id !== one.id)))
                            }
                            onStarredChange={(starred) => setStarred([one.id], starred)}
                            onOpen={() => openAt(one.id)}
                            highlight={query}
                            drag={{
                                kind: CONVERSATION,
                                label:
                                    selected.includes(one.id) && selected.length > 1
                                        ? counted(selected.length, 'conversation')
                                        : one.subject,
                                value: selected.includes(one.id) ? selected : [one.id],
                            }}
                        />
                    ))
                )}
            </div>
            <ConfirmDialog
                open={emptying}
                onOpenChange={setEmptying}
                question="Empty the trash?"
                detail={`${counted(rows.length, 'conversation')} will be deleted for good.`}
                confirm={{
                    label: 'Empty trash',
                    destructive: true,
                    onConfirm: () => {
                        destroy(rows.map((one) => one.id))
                        setEmptying(false)
                        openAt(undefined)
                    },
                }}
            />
        </Stack>
    )

    const reading =
        thread !== undefined ? (
            <Reading key={thread.id} thread={thread} all={all} now={now} onBack={() => openAt(undefined)} onGone={next} />
        ) : (
            <Empty className="h-full">
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <MailOpen aria-hidden />
                    </EmptyMedia>
                    <EmptyTitle>
                        {selected.length > 0 ? `${counted(selected.length, 'conversation')} selected` : 'No conversation open'}
                    </EmptyTitle>
                    <EmptyDescription>
                        {selected.length > 0
                            ? 'The actions over the list work on all of them at once.'
                            : `Pick a conversation from ${'label' in view ? `the ${view.label} label` : MAILBOX_NAMES[view.mailbox]} to read it here.`}
                    </EmptyDescription>
                </EmptyHeader>
            </Empty>
        )

    return (
        <SplitPane
            key={options.pane}
            id={`mail-split-${options.pane}`}
            direction={options.pane === 'below' ? 'down' : 'across'}
            only={options.pane === 'off' ? (thread === undefined ? 'first' : 'second') : undefined}
            defaultShare={options.pane === 'below' ? 0.45 : 0.38}
            minShare={0.25}
            maxShare={0.7}
            narrow={thread === undefined ? 'first' : 'second'}
            narrowBelow={720}
            first={
                <section aria-label="Conversations" className="h-full min-h-0">
                    {list}
                </section>
            }
            second={
                <section aria-label="Reading" className="h-full min-h-0">
                    {reading}
                </section>
            }
        />
    )
}
