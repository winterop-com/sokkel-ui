import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import type { PaletteGroup } from '@winterop-com/sokkel-ui/CommandPalette'
import type { DragData } from '@winterop-com/sokkel-ui/DragDrop'
import { NotFound } from '@winterop-com/sokkel-ui/NotFound'
import { PageState } from '@winterop-com/sokkel-ui/PageState'
import { Rail, type RailEntry, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { RailDrops } from '@winterop-com/sokkel-ui/RailDrops'
import { Shell } from '@winterop-com/sokkel-ui/Shell'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { useClock } from '@winterop-com/sokkel-ui/hooks/use-clock'
import { useOverlayRoute } from '@winterop-com/sokkel-ui/hooks/use-overlay-route'
import { useShortcuts } from '@winterop-com/sokkel-ui/hooks/use-shortcuts'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Toaster } from '@winterop-com/sokkel-ui/primitives/toast'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import {
    Archive,
    Circle,
    Clock,
    File,
    Inbox,
    Keyboard,
    PenSquare,
    Send,
    Settings as SettingsIcon,
    Star,
    Trash2,
    type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { savingNote, useCollection, useSaving } from 'tidevann-shared/backend'
import { APPEARANCE, settingsSection, useFrame } from 'tidevann-shared/frame'
import { TidevannMark } from 'tidevann-shared/mark'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { addLabel, move, setStarred } from './actions'
import { Composer, composeNew } from './compose'
import { drafts, LABELS, MAILBOX_NAMES, MAILBOXES, snoozed, threads, type Mailbox as MailboxId, type Thread, type View } from './data'
import { CONVERSATION, Mailbox, viewPath } from './pages/Mailbox'
import { Settings } from './pages/Settings'
import { startPost } from './post'
import { settings } from './settings'
import { CARRIED } from './themes'

const ICONS: Record<MailboxId, LucideIcon> = {
    inbox: Inbox,
    starred: Star,
    snoozed: Clock,
    sent: Send,
    drafts: File,
    archive: Archive,
    trash: Trash2,
}

/** The view and the open conversation a route names, or undefined for a route that names none. */
function read(route: readonly string[]): { view: View; open?: string } | undefined {
    const [first, second, third, ...rest] = route
    if (first === undefined) return { view: { mailbox: 'inbox' } }
    if (first === 'label') {
        if (second === undefined || !LABELS.some((label) => label.id === second) || rest.length > 0) return undefined
        return { view: { label: second }, open: third }
    }
    if (!MAILBOXES.includes(first as MailboxId) || third !== undefined) return undefined
    if (first === 'drafts' && second !== undefined) return undefined
    return { view: { mailbox: first as MailboxId }, open: second }
}

/** What a conversation let go on a place in the rail does to it. */
function dropping(all: readonly Thread[], act: (ids: string[], all: readonly Thread[]) => void): RailEntry['drop'] {
    return {
        accepts: (drag: DragData) => drag.kind === CONVERSATION,
        onDrop: (drag: DragData) => act(drag.value as string[], all),
    }
}

/** The keys that work on every page: writing, and going to a mailbox. */
function GlobalKeys() {
    useShortcuts(
        [
            {
                id: 'compose',
                key: 'c',
                label: 'New message',
                group: 'Writing',
                run: () => composeNew(),
            },
            ...(['inbox', 'starred', 'sent', 'drafts', 'archive'] as const).map((box) => ({
                id: `go-${box}`,
                key: 'g',
                next: {
                    inbox: 'i',
                    starred: 's',
                    sent: 't',
                    drafts: 'd',
                    archive: 'a',
                }[box],
                label: `Go to ${MAILBOX_NAMES[box]}`,
                group: 'Going',
                run: () => navigate(`/${box}`),
            })),
        ],
        [],
    )
    return null
}

/** The mail app: the mailboxes and labels in the rail, a mailbox's list and the conversation open beside it. */
function Mail({ frame }: { frame: ReturnType<typeof useFrame> }) {
    const now = useClock(5_000)?.getTime() ?? Date.now()
    const options = useStore(settings)
    const saving = savingNote(useSaving())
    const overlay = useOverlayRoute(frame.route, 'settings')
    const [shortcutsOpen, setShortcutsOpen] = useState(false)
    const { rows: all, error } = useCollection(threads)
    const { rows: written } = useCollection(drafts)
    const place = read(overlay.route)

    useEffect(() => startPost(), [])

    const list = all ?? []
    const unread = (keep: (thread: Thread) => boolean) =>
        list.filter((thread) => thread.unread && thread.box !== 'trash' && !snoozed(thread, now) && keep(thread)).length
    const inboxUnread = unread((thread) => thread.box === 'inbox')
    const waiting = (written ?? []).filter((draft) => draft.sendAt === undefined).length
    const asleep = list.filter((thread) => snoozed(thread, now) && thread.box !== 'trash').length
    const view = place?.view
    const active = (entry: View) => view !== undefined && JSON.stringify(entry) === JSON.stringify(view)

    const groups: RailGroup[] = [
        {
            id: 'mailboxes',
            entries: MAILBOXES.map((box) => ({
                id: box,
                label: MAILBOX_NAMES[box],
                icon: ICONS[box],
                href: `#/${box}`,
                active: active({ mailbox: box }),
                count:
                    box === 'inbox'
                        ? inboxUnread || undefined
                        : box === 'drafts'
                          ? waiting || undefined
                          : box === 'snoozed'
                            ? asleep || undefined
                            : undefined,
                drop:
                    box === 'inbox' || box === 'archive' || box === 'trash'
                        ? dropping(list, (ids, rows) => move(rows, ids, box))
                        : box === 'starred'
                          ? dropping(list, (ids) => setStarred(ids, true))
                          : undefined,
            })),
        },
        {
            id: 'labels',
            title: 'Labels',
            entries: LABELS.map((label) => ({
                id: `label-${label.id}`,
                label: label.label,
                icon: Circle,
                dot: label.color,
                href: `#/label/${label.id}`,
                active: active({ label: label.id }),
                count: unread((thread) => thread.labels.includes(label.id)) || undefined,
                drop: dropping(list, (ids) => addLabel(ids, label.id)),
            })),
        },
        {
            id: 'system',
            entries: [
                {
                    id: 'settings',
                    label: 'Settings',
                    icon: SettingsIcon,
                    href: '#/settings',
                    description: 'Reading, writing, look',
                },
            ],
        },
    ]

    const palette: PaletteGroup[] = [
        {
            title: 'Mail',
            commands: [
                {
                    id: 'compose',
                    label: 'New message',
                    icon: PenSquare,
                    onSelect: () => composeNew(),
                },
                {
                    id: 'shortcuts',
                    label: 'Keyboard shortcuts',
                    icon: Keyboard,
                    onSelect: () => setShortcutsOpen(true),
                },
            ],
        },
        ...placeCommands(groups, (href) => navigate(href.slice(1)), { title: 'Go to' }),
        ...frame.palette,
    ]

    const title = view === undefined ? 'Not found' : 'label' in view ? view.label : MAILBOX_NAMES[view.mailbox]
    const page =
        place === undefined ? (
            <NotFound />
        ) : (
            <PageState loading={all === undefined || written === undefined} error={error} headingLevel="h1">
                {all !== undefined && written !== undefined && (
                    <Mailbox view={place.view} all={all} written={written} open={place.open} now={now} options={options} />
                )}
            </PageState>
        )

    return (
        <>
            <RailDrops>
                <Shell
                    palette={palette}
                    paletteFilter="terms"
                    desktop={frame.desktop}
                    route={overlay.route.join('/')}
                    shortcuts={[]}
                    shortcutsOpen={shortcutsOpen}
                    onShortcutsOpenChange={setShortcutsOpen}
                    rail={
                        <Rail
                            mark={<TidevannMark />}
                            markHref="#/inbox"
                            name="Mail"
                            groups={groups}
                            foot={
                                <AccountMenu
                                    name="ada"
                                    where="ada@example.org"
                                    onSettings={() => navigate('/settings')}
                                    onAppearance={() => navigate(APPEARANCE)}
                                    onShortcuts={() => setShortcutsOpen(true)}
                                />
                            }
                        />
                    }
                    top={
                        <TopBar
                            trail={[
                                { label: 'Mail', href: '#/inbox' },
                                ...(place?.view === undefined ? [] : [{ label: title, href: `#${viewPath(place.view)}` }]),
                            ]}
                            actions={
                                <Button size="sm" onClick={() => composeNew()} aria-label="New message">
                                    <PenSquare aria-hidden />
                                    <span className="max-sm:hidden">New message</span>
                                </Button>
                            }
                        />
                    }
                    foot={
                        <StatusLine live={saving.live} tone={saving.tone} note={saving.note}>
                            <StatusItem label="unread">{inboxUnread}</StatusItem>
                            <StatusItem label="drafts">{waiting}</StatusItem>
                        </StatusLine>
                    }
                >
                    <GlobalKeys />
                    {page}
                </Shell>
            </RailDrops>
            <Composer />
            {overlay.open && (
                <Settings
                    options={options}
                    appearance={frame.appearance}
                    themes={frame.themes}
                    section={settingsSection(frame.route)}
                    onClose={overlay.close}
                />
            )}
        </>
    )
}

export function App() {
    const frame = useFrame(CARRIED)
    return (
        <TooltipProvider>
            <Toaster>
                <Mail frame={frame} />
                {frame.dialogs}
            </Toaster>
        </TooltipProvider>
    )
}
