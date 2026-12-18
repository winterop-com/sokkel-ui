import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import { ChannelList, type ChannelEntry, type ChannelSection } from '@winterop-com/sokkel-ui/ChannelList'
import type { PaletteGroup } from '@winterop-com/sokkel-ui/CommandPalette'
import { Row } from '@winterop-com/sokkel-ui/Layout'
import { Pending } from '@winterop-com/sokkel-ui/Loading'
import { NotFound } from '@winterop-com/sokkel-ui/NotFound'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { Search } from '@winterop-com/sokkel-ui/Search'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { SidePanel, type SidePanelTab } from '@winterop-com/sokkel-ui/SidePanel'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { useOverlayRoute } from '@winterop-com/sokkel-ui/hooks/use-overlay-route'
import { useShortcuts } from '@winterop-com/sokkel-ui/hooks/use-shortcuts'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { useStored } from '@winterop-com/sokkel-ui/hooks/use-stored'
import { placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import { moveItem } from '@winterop-com/sokkel-ui/lib/reorder'
import { Toaster } from '@winterop-com/sokkel-ui/primitives/toast'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import {
    Bookmark,
    CheckCheck,
    Hash,
    House,
    Info,
    Keyboard,
    Lock,
    MessageSquare,
    MessagesSquare,
    Phone,
    Plus,
    Search as SearchIcon,
    Settings as SettingsIcon,
    Star,
    Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useCollection } from 'tidevann-shared/backend'
import { APPEARANCE, settingsSection, useFrame } from 'tidevann-shared/frame'
import { TidevannMark } from 'tidevann-shared/mark'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { channels as channelStore, ME, messages as messageStore, personOf, type Channel } from './data'
import { Dialogs } from './dialogs'
import { placeName, unreadIn } from './format'
import { land, live, startCall } from './live'
import { CallPage } from './pages/Call'
import { Find, openFound, searchChat } from './pages/Find'
import { newReplies, Saved, Threads } from './pages/Lists'
import { People, Profile } from './pages/People'
import { Settings } from './pages/Settings'
import { DetailsPanel, Talk, ThreadPanel, type TalkTab } from './pages/Talk'
import { settings } from './settings'
import { startTeammates } from './sim'
import { ChatContext, ask, type ChatData } from './state'
import { CARRIED } from './themes'

/** The keys that go to a place from every page, each G then a letter. */
function GlobalKeys({ home }: { home: string }) {
    useShortcuts(
        [
            { id: 'go-home', key: 'g', next: 'h', label: 'Go to Home', group: 'Going', run: () => navigate(`/c/${home}`) },
            { id: 'go-threads', key: 'g', next: 't', label: 'Go to Threads', group: 'Going', run: () => navigate('/threads') },
            { id: 'go-saved', key: 'g', next: 's', label: 'Go to Saved', group: 'Going', run: () => navigate('/saved') },
            { id: 'go-people', key: 'g', next: 'p', label: 'Go to People', group: 'Going', run: () => navigate('/people') },
        ],
        [home],
    )
    return null
}

/** The time in ms, moved on each second. */
function useNow(): number {
    const [now, setNow] = useState(() => Date.now())
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
    }, [])
    return now
}

const PLACES = ['c', 'threads', 'saved', 'people', 'search', 'call']
const TABS = ['files', 'pins', 'thread']

const byPlace = (a: Channel, b: Channel) => a.place - b.place

/** Puts a section's entries in a new order by writing each one's place under `field`. */
function reorder(list: readonly Channel[], from: number, to: number, field: 'star' | 'place') {
    const moved = moveItem(list, from, to)
    const base = field === 'place' ? Math.min(...list.map((one) => one.place)) : 0
    return Promise.all(
        moved.flatMap((channel, index) =>
            channel[field] === base + index ? [] : [channelStore.update(channel.id, { [field]: base + index })],
        ),
    )
}

/** The chat: the strip and the conversations in the rail, the open conversation, its thread and details in the panel, and the pages around them. */
function Chat({ frame, data }: { frame: ReturnType<typeof useFrame>; data: ChatData | undefined }) {
    const now = useNow()
    const options = useStore(settings)
    const state = useStore(live)
    const overlay = useOverlayRoute(frame.route, 'settings')
    const [last, setLast] = useStored('last', 'harbor')
    const [find, setFind] = useState('')
    const [topQuery, setTopQuery] = useState('')
    const [details, setDetails] = useState(false)
    const [panelTab, setPanelTab] = useState('thread')
    const [shortcutsOpen, setShortcutsOpen] = useState(false)

    const [first, second, third, fourth] = overlay.route
    const place = first === undefined || first === '' ? 'c' : first
    const all = data?.channels ?? []
    const said = data?.messages ?? []
    const channel = place === 'c' ? all.find((one) => one.id === (second ?? last)) : undefined
    const tab: TalkTab = third === 'files' || third === 'pins' ? third : 'messages'
    const parent = place === 'c' && third === 'thread' ? said.find((one) => one.id === fourth) : undefined
    const person = place === 'people' && second !== undefined ? personOf(second) : undefined
    const missing =
        data !== undefined &&
        (!PLACES.includes(place) ||
            (place === 'c' && (channel === undefined || (third !== undefined && !TABS.includes(third)))) ||
            (place === 'people' && second !== undefined && person === undefined))

    useEffect(() => {
        if (channel !== undefined) setLast(channel.id)
    }, [channel, setLast])
    useEffect(() => startTeammates(), [])
    useEffect(() => {
        if (parent !== undefined) setPanelTab('thread')
    }, [parent?.id])
    // A message a search or a list landed on stays marked for a few seconds.
    useEffect(() => {
        if (state.landed === null) return
        const timer = setTimeout(() => land(null), 4000)
        return () => clearTimeout(timer)
    }, [state.landed])

    const counts = useMemo(() => new Map(all.map((one) => [one.id, unreadIn(one, said)])), [all, said])
    const unreadTotal = all.reduce((sum, one) => sum + (one.muted ? 0 : (counts.get(one.id)?.unread ?? 0)), 0)
    const replies = newReplies(said, options.threadsRead)
    useEffect(() => {
        document.title = unreadTotal > 0 ? `(${String(unreadTotal)}) Chat` : 'Chat'
    }, [unreadTotal])

    const entry = (one: Channel): ChannelEntry => {
        const count = counts.get(one.id)
        return {
            id: one.id,
            label: one.name,
            kind: one.kind,
            person: one.kind === 'direct' ? { name: one.name } : undefined,
            presence: one.kind === 'direct' ? state.presence[one.name] : undefined,
            unread: (count?.unread ?? 0) > 0,
            mentions: (count?.mentions ?? 0) > 0 ? count?.mentions : undefined,
            muted: one.muted,
            href: `#/c/${one.id}`,
        }
    }
    const starred = all.filter((one) => one.star !== null).sort((a, b) => (a.star ?? 0) - (b.star ?? 0))
    const rooms = all.filter((one) => one.kind !== 'direct' && one.star === null).sort(byPlace)
    const direct = all.filter((one) => one.kind === 'direct' && one.star === null).sort(byPlace)
    const sections: ChannelSection[] = [
        ...(starred.length === 0
            ? []
            : [
                  {
                      id: 'starred',
                      title: 'Starred',
                      icon: <Star aria-hidden />,
                      entries: starred.map(entry),
                      onMove: (from: number, to: number) => void reorder(starred, from, to, 'star'),
                  },
              ]),
        {
            id: 'channels',
            title: 'Channels',
            icon: <Hash aria-hidden />,
            entries: rooms.map(entry),
            onAdd: () => ask({ channel: 'new' }),
            onMove: (from, to) => void reorder(rooms, from, to, 'place'),
        },
        { id: 'direct', title: 'Direct messages', icon: <MessagesSquare aria-hidden />, entries: direct.map(entry) },
    ]

    const call = state.call
    const strip: RailGroup[] = [
        {
            id: 'places',
            entries: [
                { id: 'home', label: 'Home', icon: House, href: `#/c/${last}`, active: ['c', 'threads', 'saved'].includes(place) },
                { id: 'people', label: 'People', icon: Users, href: '#/people', active: place === 'people' },
                { id: 'search', label: 'Search', icon: SearchIcon, href: '#/search', active: place === 'search' },
                ...(call === null
                    ? []
                    : [
                          {
                              id: 'call',
                              label: 'Call',
                              icon: Phone,
                              href: '#/call',
                              count: call.joined.length + 1,
                              active: place === 'call',
                          },
                      ]),
            ],
        },
        {
            id: 'system',
            entries: [
                {
                    id: 'settings',
                    label: 'Settings',
                    icon: SettingsIcon,
                    href: '#/settings',
                    description: 'Conversations, teammates, look',
                },
            ],
        },
    ]

    const palette: PaletteGroup[] = [
        ...(channel === undefined
            ? []
            : [
                  {
                      title: placeName(channel),
                      commands: [
                          {
                              id: 'call',
                              label: call?.channel === channel.id ? 'Back to the call' : `Start a call in ${placeName(channel)}`,
                              icon: Phone,
                              onSelect: () => {
                                  if (call === null) startCall(channel.id)
                                  navigate('/call')
                              },
                          },
                      ],
                  },
              ]),
        {
            title: 'Chat',
            commands: [
                { id: 'new-channel', label: 'New channel', icon: Plus, onSelect: () => ask({ channel: 'new' }) },
                {
                    id: 'read-all',
                    label: 'Mark all as read',
                    icon: CheckCheck,
                    onSelect: () => {
                        const latest = Date.now()
                        void Promise.all(all.map((one) => channelStore.update(one.id, { read: latest })))
                    },
                },
                { id: 'shortcuts', label: 'Keyboard shortcuts', icon: Keyboard, onSelect: () => setShortcutsOpen(true) },
            ],
        },
        {
            title: 'Conversations',
            commands: all.map((one) => ({
                id: `go-${one.id}`,
                label: placeName(one),
                icon: one.kind === 'private' ? Lock : one.kind === 'direct' ? MessageSquare : Hash,
                onSelect: () => navigate(`/c/${one.id}`),
            })),
        },
        ...placeCommands(
            [
                ...strip,
                {
                    id: 'lists',
                    entries: [
                        { id: 'threads', label: 'Threads', icon: MessagesSquare, href: '#/threads' },
                        { id: 'saved', label: 'Saved', icon: Bookmark, href: '#/saved' },
                    ],
                },
            ],
            (href) => navigate(href.slice(1)),
            { title: 'Go to' },
        ),
        ...frame.palette,
    ]

    const tabs: SidePanelTab[] =
        channel === undefined || tab !== 'messages'
            ? []
            : [
                  ...(parent === undefined
                      ? []
                      : [
                            {
                                id: 'thread',
                                label: 'Thread',
                                icon: MessageSquare,
                                content: <ThreadPanel key={parent.id} channel={channel} parent={parent} />,
                            },
                        ]),
                  ...(channel.kind === 'direct' || !details
                      ? []
                      : [{ id: 'details', label: 'Details', icon: Info, content: <DetailsPanel channel={channel} /> }]),
              ]
    const shownTab = tabs.some((one) => one.id === panelTab) ? panelTab : tabs[0]?.id
    // Hiding the panel keeps what it holds, so the shell's toggle shows it again; something new in it shows it.
    const holds = `${channel?.id ?? ''}:${parent?.id ?? ''}:${String(details)}`
    const [hiddenWith, setHiddenWith] = useState<string | null>(null)
    const panelOpen = tabs.length > 0 && hiddenWith !== holds

    const label = missing
        ? 'Not found'
        : place === 'c'
          ? channel === undefined
              ? ''
              : placeName(channel)
          : place === 'people'
            ? (person?.name ?? 'People')
            : place === 'call'
              ? 'Call'
              : place === 'search'
                ? 'Search'
                : place === 'threads'
                  ? 'Threads'
                  : 'Saved'
    const trail = [
        { label: 'Chat', href: `#/c/${last}` },
        ...(place === 'people' && person !== undefined ? [{ label: 'People', href: '#/people' }] : []),
        { label },
    ]

    const page =
        data === undefined ? (
            <Page>
                <Pending />
            </Page>
        ) : missing ? (
            <Page>
                <NotFound />
            </Page>
        ) : channel !== undefined ? (
            <Talk
                key={channel.id}
                channel={channel}
                tab={tab}
                openThread={parent?.id}
                onDetails={() => {
                    setDetails(true)
                    setPanelTab('details')
                    setHiddenWith(null)
                }}
            />
        ) : (
            <Page>
                {place === 'threads' ? (
                    <Threads />
                ) : place === 'saved' ? (
                    <Saved />
                ) : place === 'people' ? (
                    person === undefined ? (
                        <People />
                    ) : (
                        <Profile person={person} />
                    )
                ) : place === 'search' ? (
                    <Find key={second ?? ''} query={decodeURIComponent(second ?? '')} />
                ) : (
                    <CallPage now={now} />
                )}
            </Page>
        )

    return (
        <ChatContext.Provider value={data ?? { channels: [], messages: [] }}>
            <Shell
                palette={palette}
                paletteFilter="terms"
                desktop={frame.desktop}
                route={overlay.route.join('/')}
                shortcuts={[]}
                shortcutsOpen={shortcutsOpen}
                onShortcutsOpenChange={setShortcutsOpen}
                panel={
                    tabs.length === 0 ? undefined : (
                        <SidePanel tabs={tabs} active={shownTab} onActiveChange={setPanelTab} defaultSize={384} />
                    )
                }
                panelOpen={panelOpen}
                onPanelOpenChange={(open) => setHiddenWith(open ? null : holds)}
                rail={
                    <Row gap="none" align="stretch" className="h-full">
                        <Rail
                            variant="strip"
                            mark={<TidevannMark />}
                            markHref={`#/c/${last}`}
                            name="Chat"
                            groups={strip}
                            foot={
                                <AccountMenu
                                    name={ME}
                                    collapsed
                                    where="tidevann.example.org"
                                    onSettings={() => navigate('/settings')}
                                    onAppearance={() => navigate(APPEARANCE)}
                                />
                            }
                        />
                        <ChannelList
                            className="border-r border-border-strong"
                            defaultSize={256}
                            title="Tidevann"
                            sections={sections}
                            active={channel?.id}
                            onSelect={(id) => navigate(id === 'threads' || id === 'saved' ? `/${id}` : `/c/${id}`)}
                            find
                            query={find}
                            onQueryChange={setFind}
                            places={[
                                {
                                    id: 'threads',
                                    label: 'Threads',
                                    icon: <MessagesSquare aria-hidden />,
                                    count: replies > 0 ? replies : undefined,
                                },
                                { id: 'saved', label: 'Saved', icon: <Bookmark aria-hidden /> },
                            ]}
                        />
                    </Row>
                }
                top={
                    <TopBar
                        trail={trail}
                        search={
                            <Search
                                query={topQuery}
                                onQueryChange={setTopQuery}
                                search={(query) =>
                                    searchChat(all, said, query)
                                        .filter((group) => group.results.length > 0)
                                        .map((group) => ({ ...group, total: group.results.length, results: group.results.slice(0, 5) }))
                                }
                                onOpen={(result, group) => {
                                    setTopQuery('')
                                    openFound(result, group, said)
                                }}
                                onSeeAll={(query) => {
                                    setTopQuery('')
                                    navigate(`/search/${encodeURIComponent(query)}`)
                                }}
                                words={{ placeholder: 'Search Tidevann' }}
                            />
                        }
                    />
                }
            >
                <GlobalKeys home={last} />
                {page}
            </Shell>
            <Dialogs />
            {overlay.open && (
                <Settings
                    options={options}
                    appearance={frame.appearance}
                    themes={frame.themes}
                    section={settingsSection(frame.route)}
                    onClose={overlay.close}
                />
            )}
        </ChatContext.Provider>
    )
}

export function App() {
    const frame = useFrame(CARRIED)
    const { rows: channels } = useCollection(channelStore)
    const { rows: messages } = useCollection(messageStore)
    const data = useMemo(
        () =>
            channels === undefined || messages === undefined
                ? undefined
                : { channels, messages: [...messages].sort((a, b) => a.at - b.at) },
        [channels, messages],
    )
    return (
        <TooltipProvider>
            <Chat frame={frame} data={data} />
            {frame.dialogs}
            <Toaster />
        </TooltipProvider>
    )
}
