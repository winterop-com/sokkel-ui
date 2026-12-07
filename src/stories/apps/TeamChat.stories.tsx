import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
    Bell,
    Bookmark,
    Check,
    ChevronDown,
    Ellipsis,
    Eye,
    FileText,
    Files,
    Link2,
    Hash,
    House,
    MessageSquare,
    MessagesSquare,
    PenSquare,
    Pin,
    Plus,
    Rocket,
    Search,
    SendHorizontal,
    Star,
    ThumbsUp,
    UserPlus,
    Users,
} from 'lucide-react'
import { createContext, useContext, useState, type ReactNode } from 'react'

import { ChannelHeader, type ChannelHeaderAction, type ChannelHeaderTab } from '@winterop-com/sokkel-ui/ChannelHeader'
import { ChannelList, type ChannelEntry, type ChannelSection } from '@winterop-com/sokkel-ui/ChannelList'
import {
    ChatDay,
    ChatMessage,
    ChatNewDivider,
    type ChatFile,
    type ChatPerson,
    type ChatReaction,
} from '@winterop-com/sokkel-ui/ChatMessage'
import { Conversation, ConversationStart, ThreadView } from '@winterop-com/sokkel-ui/Conversation'
import { Markdown } from '@winterop-com/sokkel-ui/Markdown'
import { MessageComposer, type MessageSchedule } from '@winterop-com/sokkel-ui/MessageComposer'
import { ListRow } from '@winterop-com/sokkel-ui/ListRow'
import { moveItem } from '@winterop-com/sokkel-ui/lib/reorder'
import { PersonAvatar } from '@winterop-com/sokkel-ui/PersonAvatar'
import type { DragData } from '@winterop-com/sokkel-ui/DragDrop'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { RailDrops } from '@winterop-com/sokkel-ui/RailDrops'
import { Shell } from '@winterop-com/sokkel-ui/Shell'
import { SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { SortableList } from '@winterop-com/sokkel-ui/Sortable'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { pictureOf } from '../fixtures/portraits'
import { useReactionState } from '../fixtures/reactions'
import { TidevannMark } from '../fixtures/TidevannMark'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'

/**
 * A team chat in the library's frame: a strip of places on the far left, the channels and direct
 * messages beside it, the conversation with its header and composer, and a thread in the side panel.
 * The starred and the channels are in ada's own order, an entry dragged to a new place or moved
 * with Alt and the arrows, and a file or a picture dragged from a message onto a conversation is
 * shared there.
 */
const meta: Meta = { title: 'Apps/Team chat' }
export default meta

const noop = () => undefined

const GRACE: ChatPerson = { name: 'grace', image: pictureOf('grace') }
const LINUS: ChatPerson = { name: 'linus', image: pictureOf('linus') }
const MARGARET: ChatPerson = { name: 'margaret', image: pictureOf('margaret') }
const ADA: ChatPerson = { name: 'ada', image: pictureOf('ada') }

/** The places on the far left: home, direct messages, activity and files. */
const STRIP: RailGroup[] = [
    {
        id: 'places',
        entries: [
            { id: 'home', label: 'Home', icon: House, href: '#', active: true },
            { id: 'dms', label: 'DMs', icon: MessagesSquare, href: '#', count: 1 },
            { id: 'activity', label: 'Activity', icon: Bell, href: '#', count: 3 },
            { id: 'files', label: 'Files', icon: Files, href: '#', unread: true },
            { id: 'more', label: 'More', icon: Ellipsis, href: '#' },
        ],
    },
]

const STRIP_FOOT = (
    <>
        <IconButton label="Create" variant="secondary" size="icon-lg">
            <Plus aria-hidden />
        </IconButton>
        <IconButton label="Account" size="icon-lg">
            <PersonAvatar name="ada" image={ADA.image} size="lg" shape="square" presence="active" />
        </IconButton>
    </>
)

const STARRED: ChannelEntry[] = [
    { id: 'larkspur', label: 'larkspur', kind: 'channel', unread: true, mentions: 2 },
    { id: 'dm-margaret', label: 'margaret', kind: 'direct', person: MARGARET, presence: 'offline' },
    { id: 'on-call', label: 'on-call', kind: 'private' },
]

const CHANNELS: ChannelEntry[] = [
    { id: 'harbor-ops', label: 'harbor-ops', kind: 'channel', unread: true },
    { id: 'juniper-launch', label: 'juniper-launch', kind: 'channel' },
    { id: 'deploys', label: 'deploys', kind: 'channel', unread: true, muted: true },
    { id: 'incident-review', label: 'incident-review', kind: 'private', unread: true },
    { id: 'random', label: 'random', kind: 'channel' },
]

/** What a file in a message drags as, onto a conversation it is shared to. */
const SHARED_FILE = 'chat-file'

/** The starred and the channels in the reader's order, and what a file let go on a conversation does. */
interface Order {
    starred: ChannelEntry[]
    channels: ChannelEntry[]
    onStarred: (from: number, to: number) => void
    onChannels: (from: number, to: number) => void
    onShare: (to: string, file: ChatFile) => void
}

/** The sections, with the open conversation read. */
function sections(active: string, order: Order): ChannelSection[] {
    const all: ChannelSection[] = [
        { id: 'starred', title: 'Starred', icon: <Star aria-hidden />, entries: order.starred, onMove: order.onStarred },
        { id: 'channels', title: 'Channels', icon: <Hash aria-hidden />, onAdd: noop, entries: order.channels, onMove: order.onChannels },
        {
            id: 'direct',
            title: 'Direct messages',
            icon: <MessagesSquare aria-hidden />,
            onAdd: noop,
            entries: [
                {
                    id: 'dm-grace',
                    label: 'grace',
                    kind: 'direct',
                    person: GRACE,
                    presence: 'active',
                    unread: true,
                    mentions: 1,
                },
                { id: 'dm-linus', label: 'linus', kind: 'direct', person: LINUS, presence: 'away' },
                { id: 'dm-scheduler', label: 'scheduler', kind: 'direct', person: { name: 'scheduler', initials: 'S', color: 'teal' } },
            ],
        },
    ]
    return all.map((section) => ({
        ...section,
        entries: section.entries.map((entry) => ({
            ...(entry.id === active ? { ...entry, unread: false, mentions: undefined } : entry),
            drop: {
                accepts: (drag: DragData) => drag.kind === SHARED_FILE,
                onDrop: (drag: DragData) => order.onShare(entry.id, drag.value as ChatFile),
            },
        })),
    }))
}

function Sidebar({ active, onSelect, order }: { active: string; onSelect: (id: string) => void; order: Order }) {
    const [query, setQuery] = useState('')
    return (
        <Row gap="none" align="stretch" className="h-full">
            <Rail variant="strip" mark={<TidevannMark className="size-5" />} name="Tidevann" groups={STRIP} foot={STRIP_FOOT} />
            <ChannelList
                className="border-r border-border-strong"
                defaultSize={256}
                sections={sections(active, order)}
                active={active}
                onSelect={onSelect}
                title={
                    <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="-ml-2 font-semibold" />}>
                            Tidevann
                            <ChevronDown aria-hidden />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56">
                            <DropdownMenuItem>Invite people</DropdownMenuItem>
                            <DropdownMenuItem>Preferences</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>Sign out of Tidevann</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                }
                actions={
                    <IconButton label="New message" size="icon">
                        <PenSquare aria-hidden />
                    </IconButton>
                }
                find
                query={query}
                onQueryChange={setQuery}
                places={[
                    { id: 'threads', label: 'Threads', icon: <MessageSquare aria-hidden />, count: 2 },
                    { id: 'saved', label: 'Saved', icon: <Bookmark aria-hidden /> },
                    { id: 'drafts', label: 'Drafts and sent', icon: <SendHorizontal aria-hidden /> },
                ]}
            />
        </Row>
    )
}

const MENU = (
    <>
        <DropdownMenuItem>Copy link</DropdownMenuItem>
        <DropdownMenuItem>Mark unread</DropdownMenuItem>
        <DropdownMenuItem>Remind me about this</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>Edit message</DropdownMenuItem>
        <DropdownMenuItem variant="destructive">Delete message</DropdownMenuItem>
    </>
)

/** What every message offers on hover, beside react: reply in thread, and the menu; its files drag onto a conversation. */
const BAR = {
    onReply: noop,
    menu: MENU,
    fileDrag: (file: ChatFile): DragData => ({ kind: SHARED_FILE, label: file.name, value: file }),
}

/** What ada shared into a conversation by dragging a file onto it. */
function SharedFiles({ files }: { files: readonly ChatFile[] }) {
    const of = useContext(Reactions)
    if (files.length === 0) return null
    return (
        <ChatMessage author="ada" image={ADA.image} time="10:41" files={files} {...BAR} {...of('sharedfiles-1')}>
            <Markdown content="Shared from #harbor-ops." />
        </ChatMessage>
    )
}

const ACTIONS: ChannelHeaderAction[] = [
    { id: 'pins', label: 'Pinned messages', icon: <Pin aria-hidden /> },
    { id: 'search', label: 'Search in the channel', icon: <Search aria-hidden /> },
]

const TABS: ChannelHeaderTab[] = [
    { id: 'messages', label: 'Messages', icon: <MessageSquare aria-hidden /> },
    { id: 'files', label: 'Files', icon: <FileText aria-hidden /> },
    { id: 'pins', label: 'Pins', icon: <Pin aria-hidden /> },
]

const SCHEDULE: MessageSchedule[] = [
    { id: 'hour', label: 'In an hour', detail: '10:41' },
    { id: 'tomorrow', label: 'Tomorrow morning', detail: 'Sat 09:00' },
    { id: 'monday', label: 'Next Monday', detail: 'Mon 09:00' },
]

/** A composer that holds its own draft; in a thread it offers to send the reply to the channel too. */
function Composer({ placeholder, thread = false }: { placeholder: string; thread?: boolean }) {
    const [draft, setDraft] = useState('')
    const [also, setAlso] = useState(false)
    return (
        <MessageComposer
            value={draft}
            onValueChange={setDraft}
            onSend={() => setDraft('')}
            onAttach={noop}
            emojiPicker
            onMention={noop}
            onSendLater={noop}
            schedule={SCHEDULE}
            onSchedule={noop}
            defaultFormatting={!thread}
            alsoSendTo={
                thread ? (
                    <>
                        <Hash className="size-3" aria-hidden />
                        harbor-ops
                    </>
                ) : undefined
            }
            alsoSend={also}
            onAlsoSendChange={setAlso}
            words={{ placeholder }}
        />
    )
}

const QUEUE_PICTURE = `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="200" viewBox="0 0 480 200"><rect width="480" height="200" fill="#0f1724"/><g stroke="#1f2a3a">${[40, 80, 120, 160].map((y) => `<line x1="0" x2="480" y1="${String(y)}" y2="${String(y)}"/>`).join('')}</g><polyline fill="none" stroke="#38bdf8" stroke-width="3" points="0,150 40,140 80,146 120,120 160,128 200,90 240,40 280,52 320,110 360,130 400,124 440,138 480,132"/><text x="16" y="28" fill="#94a3b8" font-family="sans-serif" font-size="14">queue depth, 06:00 to 10:00</text></svg>`,
)}`

const CSV: ChatFile = { id: 'f1', name: 'orders-failed.csv', kind: 'file', detail: 'CSV, 4 KB' }
const CHART: ChatFile = { id: 'f2', name: 'queue-depth.svg', kind: 'image', url: QUEUE_PICTURE }

/** The reactions of every message in the chat, held by the chat so they outlast a change of channel. */
const Reactions = createContext<ReturnType<typeof useReactionState>['of']>(() => ({
    reactions: [],
    onReact: noop,
    onReaction: noop,
    reactionBar: { picker: { recent: [], onRecentChange: noop } },
}))

/** Every message's reactions as the chat starts: the reader's own among them. */
const START_REACTIONS: Record<string, ChatReaction[]> = {
    deploy: [
        { id: 'check', icon: <Check aria-hidden />, label: 'Done', count: 3, mine: true },
        { id: 'rocket', icon: <Rocket aria-hidden />, label: 'Shipped', count: 2 },
    ],
    starter: [{ id: 'eye', icon: <Eye aria-hidden />, label: 'Looking', count: 2 }],
    queue: [{ id: 'thumbs', icon: <ThumbsUp aria-hidden />, label: 'Agree', count: 1 }],
}

const ERROR =
    '```\nvalidate: 37 rows failed\n  row 112  A-20431  amount: "n/a" is not a number\n  row 340  A-20659  amount: "12,50" is not a number\n```'

const STARTER = 'Morning. `nightly-export` failed at **validate** again: 37 rows carry an amount that is not a number.'

interface PinnedItem {
    id: string
    title: string
    detail: string
    icon: ReactNode
}

/** What harbor-ops keeps pinned, in the order the channel put them. */
const PINNED: PinnedItem[] = [
    { id: 'cutover', title: 'Cutover plan for Saturday', detail: 'Pinned by grace', icon: <FileText aria-hidden /> },
    { id: 'rota', title: 'On-call rota', detail: 'docs.example.org/harbor/on-call, pinned by margaret', icon: <Link2 aria-hidden /> },
    { id: 'failed', title: 'orders-failed.csv', detail: 'Pinned by margaret', icon: <FileText aria-hidden /> },
    { id: 'retry', title: 'How to retry a failed sync', detail: 'Pinned by linus', icon: <Pin aria-hidden /> },
]

/** The channel's pins in its own order, each dragged by its grip or moved with the arrows from it. */
function Pins() {
    const [pins, setPins] = useState(PINNED)
    return (
        <Stack gap="none" className="min-h-0 flex-1 overflow-y-auto px-(--density-chat-inset) py-4">
            <SortableList
                label="Pinned in harbor-ops"
                items={pins}
                itemKey={(pin) => pin.id}
                itemLabel={(pin) => pin.title}
                onMove={(from, to) => setPins(moveItem(pins, from, to))}
                renderItem={(pin) => <ListRow icon={pin.icon} title={pin.title} detail={pin.detail} />}
            />
        </Stack>
    )
}

function ChannelPage({
    onThread,
    threadOpen,
    startTab = 'messages',
    shared = [],
}: {
    onThread: () => void
    threadOpen: boolean
    startTab?: string
    shared?: readonly ChatFile[]
}) {
    const of = useContext(Reactions)
    const [tab, setTab] = useState(startTab)
    const header = (
        <ChannelHeader
            name="harbor-ops"
            topic="Deploys, runs and incidents for harbor. On call this week: grace."
            onDetails={noop}
            members={[GRACE, LINUS, MARGARET]}
            memberCount={12}
            onMembers={noop}
            actions={ACTIONS}
            tabs={TABS}
            tab={tab}
            onTabChange={setTab}
        />
    )
    if (tab === 'pins')
        return (
            <Stack gap="none" className="h-full min-h-0">
                {header}
                <Pins />
            </Stack>
        )
    return (
        <Conversation header={header} typing="linus is typing" composer={<Composer placeholder="Message #harbor-ops" />}>
            <ChatDay label="Yesterday">
                <ChatMessage author="grace" image={GRACE.image} time="16:02" {...BAR} {...of('deploy')}>
                    <Markdown content="The deploy of **harbor-api 1.4.0** is done. The rollout took 6 minutes and no run was interrupted." />
                </ChatMessage>
                <ChatMessage author="linus" image={LINUS.image} time="16:05" {...BAR} {...of('channelpage-2')}>
                    <Markdown content="Nice. `nightly-export` still writes to the old bucket; I will move it tomorrow." />
                </ChatMessage>
                <ChatMessage author="linus" time="16:06" continued editedAt="yesterday at 16:09" {...BAR} {...of('channelpage-3')}>
                    <Markdown content="It needs a new key for the bucket first: [the request](https://tickets.example.org/harbor/88)." />
                </ChatMessage>
            </ChatDay>
            <ChatDay label="Today">
                <ChatMessage
                    author="ada"
                    image={ADA.image}
                    time="09:12"
                    {...BAR}
                    onReply={onThread}
                    highlighted={threadOpen}
                    thread={{ count: 4, people: [LINUS, GRACE], last: 'today at 09:40' }}
                    onOpenThread={onThread}
                    {...of('starter')}
                >
                    <Markdown content={STARTER} />
                </ChatMessage>
                <ChatMessage author="ada" time="09:13" continued {...BAR} {...of('channelpage-4')}>
                    <Markdown content={ERROR} />
                </ChatMessage>
                <ChatNewDivider />
                <ChatMessage author="margaret" image={MARGARET.image} time="09:41" files={[CSV]} {...BAR} {...of('channelpage-5')}>
                    <Markdown content="Here are the rows that failed, from the run's output." />
                </ChatMessage>
                <ChatMessage author="margaret" time="09:42" continued editedAt="today at 09:44" {...BAR} {...of('channelpage-6')}>
                    <Markdown content="**@ada** is `12,50` a decimal comma? Then the locale fixes most of them." />
                </ChatMessage>
                <ChatMessage author="grace" image={GRACE.image} time="09:44" files={[CHART]} {...BAR} {...of('queue')}>
                    <Markdown content="The queue backed up while it retried. It drained by 08:10." />
                </ChatMessage>
                <SharedFiles files={shared} />
            </ChatDay>
        </Conversation>
    )
}

/** The thread under ada's message: her message, then the replies, one run per author. */
function Thread() {
    const of = useContext(Reactions)
    return (
        <ThreadView
            parent={
                <ChatMessage author="ada" image={ADA.image} time="09:12" {...BAR} {...of('thread-7')}>
                    <Markdown content={STARTER} />
                </ChatMessage>
            }
            composer={<Composer placeholder="Reply" thread />}
        >
            <ChatMessage author="grace" image={GRACE.image} time="09:20" {...BAR} {...of('thread-8')}>
                <Markdown content="Same file as last week? The export from juniper changed its number format on Monday." />
            </ChatMessage>
            <ChatMessage author="linus" image={LINUS.image} time="09:31" editedAt="today at 09:33" {...BAR} {...of('thread-9')}>
                <Markdown content="Yes, juniper switched to `nb-NO`. I can parse with the locale in `transform`." />
            </ChatMessage>
            <ChatMessage author="linus" time="09:32" continued {...BAR} {...of('thread-10')}>
                <Markdown content="Then `validate` can stay strict for the empty amounts." />
            </ChatMessage>
            <ChatMessage author="linus" time="09:40" continued {...BAR} {...of('thread-11')}>
                <Markdown content="The change is up: [harbor#412](https://code.example.org/harbor/412)." />
            </ChatMessage>
        </ThreadView>
    )
}

function Direct({ shared = [] }: { shared?: readonly ChatFile[] }) {
    const of = useContext(Reactions)
    return (
        <Conversation
            header={
                <ChannelHeader
                    name="grace"
                    kind="direct"
                    image={GRACE.image}
                    presence="active"
                    onDetails={noop}
                    actions={ACTIONS.slice(1)}
                />
            }
            composer={<Composer placeholder="Message grace" />}
        >
            <ConversationStart picture={<PersonAvatar name="grace" image={GRACE.image} size="xl" shape="square" />} title="grace">
                Platform, on call this week. This is the start of your conversation with grace.
            </ConversationStart>
            <ChatDay label="Today">
                <ChatMessage author="grace" image={GRACE.image} time="08:55" {...BAR} {...of('direct-12')}>
                    <Markdown content="Could you take the juniper release review at 14:00? I am stuck in the incident review." />
                </ChatMessage>
                <ChatMessage author="ada" image={ADA.image} time="09:02" {...BAR} {...of('direct-13')}>
                    <Markdown content="Sure. Anything I should look at first?" />
                </ChatMessage>
                <ChatNewDivider />
                <ChatMessage author="grace" image={GRACE.image} time="09:05" editedAt="today at 09:06" {...BAR} {...of('direct-14')}>
                    <Markdown content="The migration in step 3. **@ada** it renames a column the larkspur dashboards read." />
                </ChatMessage>
                <ChatMessage author="grace" time="09:06" continued {...BAR} {...of('direct-15')}>
                    <Markdown content="The notes are in [the release checklist](https://docs.example.org/juniper/release)." />
                </ChatMessage>
                <SharedFiles files={shared} />
            </ChatDay>
        </Conversation>
    )
}

function NewChannelPage() {
    return (
        <Conversation
            header={
                <ChannelHeader name="juniper-launch" onDetails={noop} members={[ADA]} memberCount={1} onMembers={noop} actions={ACTIONS} />
            }
            composer={<Composer placeholder="Message #juniper-launch" />}
        >
            <ConversationStart
                icon={<Hash aria-hidden />}
                title="juniper-launch"
                actions={
                    <>
                        <Button variant="outline" size="sm">
                            <UserPlus aria-hidden />
                            Add people
                        </Button>
                        <Button variant="ghost" size="sm">
                            <Users aria-hidden />
                            Set a topic
                        </Button>
                    </>
                }
            >
                ada created this channel today. It is the start of #juniper-launch.
            </ConversationStart>
        </Conversation>
    )
}

function TeamChat({ start = 'harbor-ops', thread = false, tab }: { start?: string; thread?: boolean; tab?: string }) {
    const [active, setActive] = useState(start)
    const [panel, setPanel] = useState(thread)
    const [starred, setStarred] = useState(STARRED)
    const [channels, setChannels] = useState(CHANNELS)
    const [shared, setShared] = useState<Record<string, ChatFile[]>>({})
    const { of } = useReactionState(START_REACTIONS)
    const order: Order = {
        starred,
        channels,
        onStarred: (from, to) => setStarred(moveItem(starred, from, to)),
        onChannels: (from, to) => setChannels(moveItem(channels, from, to)),
        onShare: (to, file) => {
            setShared((now) => ({ ...now, [to]: [...(now[to] ?? []), file] }))
            setActive(to)
        },
    }
    const body =
        active === 'dm-grace' ? (
            <Direct shared={shared[active]} />
        ) : active === 'juniper-launch' && shared[active] === undefined ? (
            <NewChannelPage />
        ) : (
            <ChannelPage key={active} threadOpen={panel} onThread={() => setPanel(true)} startTab={tab} shared={shared[active]} />
        )
    return (
        <Reactions.Provider value={of}>
            <TooltipProvider>
                <RailDrops>
                    <Shell
                        rail={<Sidebar active={active} onSelect={setActive} order={order} />}
                        top={<TopBar onSearch={noop} words={{ search: 'Search Tidevann', trail: 'Where you are' }} />}
                        panelOpen={panel}
                        onPanelOpenChange={setPanel}
                        panel={
                            active === 'harbor-ops' ? (
                                <SidePanel
                                    tabs={[{ id: 'thread', label: 'Thread in #harbor-ops', content: <Thread /> }]}
                                    defaultSize={384}
                                    words={{ resize: 'Resize the thread' }}
                                />
                            ) : undefined
                        }
                    >
                        {body}
                    </Shell>
                </RailDrops>
            </TooltipProvider>
        </Reactions.Provider>
    )
}

/** A channel with days, the line where unread messages begin, reactions, a thread, edits, code, a file and a picture, and someone typing. */
export const Channel: StoryObj = { render: () => <TeamChat /> }

/** The thread under ada's message open in the side panel: the replies right under it, one run per author, and its own reply box. */
export const ThreadOpen: StoryObj = { name: 'Thread open', render: () => <TeamChat thread /> }

/** A conversation with one person, their picture at the top and whether they are around in the header. */
export const DirectMessage: StoryObj = { name: 'Direct message', render: () => <TeamChat start="dm-grace" /> }

/** A channel just created: nothing said yet, and the ways to get it started. */
export const NewChannel: StoryObj = { name: 'New channel', render: () => <TeamChat start="juniper-launch" /> }

/** The channel's Pins tab: what it keeps pinned, put in its own order by dragging a grip, or with the arrows from a focused grip. */
export const Pinned: StoryObj = { name: 'Pins', render: () => <TeamChat tab="pins" /> }
