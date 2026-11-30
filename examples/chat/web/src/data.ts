import { collection, type Row } from 'tidevann-shared/backend'

/** The person using the app. */
export const ME = 'ada'

/** Someone in the Tidevann workspace. */
export interface Person {
    /** Their handle, what follows the `@`. */
    id: string
    name: string
    role: string
    team: string
    city: string
    /** Their time zone, for the local time their profile shows. */
    zone: string
    about: string
}

export const PEOPLE: readonly Person[] = [
    {
        id: 'ada',
        name: 'Ada Berg',
        role: 'Platform engineer',
        team: 'harbor',
        city: 'Oslo',
        zone: 'Europe/Oslo',
        about: 'Keeps harbor’s deploys and the scheduler running.',
    },
    {
        id: 'grace',
        name: 'Grace Holm',
        role: 'Platform lead',
        team: 'harbor',
        city: 'Bergen',
        zone: 'Europe/Oslo',
        about: 'On call this week. Ask about the api and the worker.',
    },
    {
        id: 'linus',
        name: 'Linus Dahl',
        role: 'Data engineer',
        team: 'juniper',
        city: 'Stockholm',
        zone: 'Europe/Stockholm',
        about: 'Writes the import-orders and sync-inventory jobs.',
    },
    {
        id: 'margaret',
        name: 'Margaret Lund',
        role: 'Product manager',
        team: 'larkspur',
        city: 'Reykjavík',
        zone: 'Atlantic/Reykjavik',
        about: 'Owns larkspur’s dashboards and the weekly send-digest.',
    },
]

export const TEAMMATES = PEOPLE.filter((person) => person.id !== ME)

export function personOf(id: string): Person | undefined {
    return PEOPLE.find((person) => person.id === id)
}

/** A place to talk: a channel, a private channel, or a conversation with one person. */
export interface Channel extends Row {
    /** A channel's name without the `#`, or the other person's handle. */
    name: string
    kind: 'channel' | 'private' | 'direct'
    topic: string
    members: string[]
    /** The place among the starred, or null when not starred. */
    star: number | null
    /** The place among the channels, in the reader's own order. */
    place: number
    /** When the reader last read it, in ms. */
    read: number
    muted: boolean
    created: number
}

/** A reaction to a message: the emoji, its name, and who gave it. */
export interface Reaction {
    emoji: string
    name: string
    by: string[]
}

/** A file shared in a message. */
export interface SharedFile {
    id: string
    name: string
    kind: 'image' | 'file'
    /** The picture, for an image small enough to keep. */
    url?: string
    detail: string
}

export interface Message extends Row {
    channel: string
    author: string
    at: number
    text: string
    files: SharedFile[]
    reactions: Reaction[]
    /** The message a reply is under, or null for a message in the channel. */
    parent: string | null
    /** A reply also sent to the channel. */
    also: boolean
    edited: number | null
    pinned: boolean
    saved: boolean
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** The channels as the demo starts. */
function seedChannels(): Channel[] {
    const now = Date.now()
    const base = { star: null, muted: false, created: now - 90 * 24 * HOUR }
    const everyone = PEOPLE.map((person) => person.id)
    return [
        {
            ...base,
            id: 'general',
            name: 'general',
            kind: 'channel',
            topic: 'Everything Tidevann: news, questions and the week ahead.',
            members: everyone,
            place: 0,
            read: now - 3 * HOUR,
        },
        {
            ...base,
            id: 'harbor',
            name: 'harbor',
            kind: 'channel',
            topic: 'Deploys, runs and incidents for harbor. On call this week: grace.',
            members: everyone,
            place: 1,
            star: 0,
            read: now - 2 * HOUR,
        },
        {
            ...base,
            id: 'juniper',
            name: 'juniper',
            kind: 'channel',
            topic: 'juniper’s data: import-orders, sync-inventory and the exports.',
            members: ['ada', 'linus', 'grace'],
            place: 2,
            read: now - 30 * MINUTE,
        },
        {
            ...base,
            id: 'larkspur',
            name: 'larkspur',
            kind: 'channel',
            topic: 'larkspur’s dashboards and the weekly send-digest.',
            members: ['ada', 'margaret', 'linus'],
            place: 3,
            read: now - 26 * HOUR,
        },
        {
            ...base,
            id: 'nightly-export',
            name: 'nightly-export',
            kind: 'channel',
            topic: 'Each night’s export as it runs. Failures land here.',
            members: everyone,
            place: 4,
            muted: true,
            read: now - 26 * HOUR,
        },
        {
            ...base,
            id: 'on-call',
            name: 'on-call',
            kind: 'private',
            topic: 'Pages, handovers and the rota. Only the people on call.',
            members: ['ada', 'grace', 'linus'],
            place: 5,
            star: 1,
            read: now,
        },
        ...TEAMMATES.map((person, index): Channel => ({
            ...base,
            id: `dm-${person.id}`,
            name: person.id,
            kind: 'direct',
            topic: '',
            members: [ME, person.id],
            place: 10 + index,
            read: person.id === 'grace' ? now - HOUR : now,
        })),
    ]
}

/** One seeded message: where, who, how long ago in minutes, and what. */
type Line = [channel: string, author: string, ago: number, text: string, extra?: Partial<Message>]

const LINES: Line[] = [
    ['general', 'margaret', 27 * 60, 'Morning all. The larkspur review moved to Thursday at 14:00.'],
    ['general', 'grace', 26 * 60 + 50, 'Thanks. I will bring the numbers from the **api** latency work.'],
    ['general', 'linus', 4 * 60, 'Reminder: the scheduler goes read-only for ten minutes at 16:00 while we rotate its keys.'],
    [
        'general',
        'ada',
        3 * 60 + 55,
        'Noted. I paused `rebuild-index` until it is back.',
        { reactions: [{ emoji: '\u{1F44D}', name: 'thumbs up', by: ['linus', 'grace'] }] },
    ],
    ['general', 'margaret', 70, 'Lunch at the harbor café on Friday, anyone?'],
    [
        'harbor',
        'grace',
        25 * 60,
        'The deploy of **api 1.4.0** is done. The rollout took 6 minutes and no run was interrupted.',
        { reactions: [{ emoji: '\u{1F680}', name: 'rocket', by: ['ada', 'linus', 'margaret'] }] },
    ],
    ['harbor', 'linus', 24 * 60 + 55, 'Nice. `nightly-export` still writes to the old bucket; I will move it tomorrow.'],
    [
        'harbor',
        'ada',
        3 * 60,
        'Morning. `nightly-export` failed at **validate** again: 37 rows carry an amount that is not a number.',
        { id: 'm-harbor-starter' },
    ],
    [
        'harbor',
        'ada',
        3 * 60 - 1,
        '```\nvalidate: 37 rows failed\n  row 112  amount: "n/a" is not a number\n  row 340  amount: "12,50" is not a number\n```',
    ],
    [
        'harbor',
        'margaret',
        90,
        '@ada is `12,50` a decimal comma? Then the locale fixes most of them.',
        { files: [{ id: 'f-csv', name: 'orders-failed.csv', kind: 'file', detail: 'CSV, 4 KB' }] },
    ],
    ['harbor', 'grace', 45, 'The queue backed up while it retried. It drained by 08:10.', { pinned: true }],
    ['harbor', 'linus', 12, 'The worker is on 3 replicas again. Back to green.'],
    ['juniper', 'linus', 5 * 60, '`import-orders` now runs every 15 minutes instead of hourly.'],
    ['juniper', 'grace', 4 * 60 + 40, 'Does `sync-inventory` keep up with that?'],
    [
        'juniper',
        'linus',
        4 * 60 + 30,
        'So far: the last 12 runs took under 40 seconds each.',
        { reactions: [{ emoji: '\u{1F44F}', name: 'clapping hands', by: ['grace'] }] },
    ],
    ['juniper', 'linus', 20, 'Heads up @ada: the transform step changes its date format on Monday.'],
    ['larkspur', 'margaret', 28 * 60, 'This week’s `send-digest` went to 1,240 readers. Opens are up 8 percent.'],
    ['larkspur', 'linus', 27 * 60, 'The dashboard tiles for Europe now load from the new index.'],
    ['larkspur', 'margaret', 2 * 60, 'Could someone check why the regions chart shows Oceania twice?'],
    ['nightly-export', 'margaret', 30 * 60, 'Run 412 **succeeded** in 18 minutes.'],
    ['nightly-export', 'grace', 6 * 60, 'Run 413 **failed** at validate. Rows are in the thread in #harbor.'],
    ['on-call', 'grace', 22 * 60, 'Handing over to ada on Monday. Nothing open, two alerts muted on the scheduler.', { pinned: true }],
    ['on-call', 'ada', 21 * 60, 'Thanks, got it.'],
    ['dm-grace', 'grace', 80, 'Could you take the juniper release review at 14:00? I am stuck in the incident review.'],
    ['dm-grace', 'ada', 75, 'Sure. Anything I should look at first?'],
    ['dm-grace', 'grace', 40, 'The migration in step 3. It renames a column the larkspur dashboards read.'],
    ['dm-linus', 'linus', 26 * 60, 'Thanks for the review on the upload step!'],
    ['dm-linus', 'ada', 25 * 60 + 58, 'Any time.'],
    ['dm-margaret', 'margaret', 3 * 24 * 60, 'Welcome to larkspur. The dashboards live under docs.example.org/larkspur.'],
]

/** Replies seeded under the harbor message about the failed export. */
const REPLIES: [author: string, ago: number, text: string][] = [
    ['grace', 2 * 60 + 50, 'Same file as last week? The export from juniper changed its number format on Monday.'],
    ['linus', 2 * 60 + 40, 'Yes, juniper switched to `nb-NO`. I can parse with the locale in `transform`.'],
    ['linus', 2 * 60 + 39, 'Then `validate` can stay strict for the empty amounts.'],
    ['ada', 2 * 60 + 30, 'Sounds good, go ahead.'],
]

function blank(at: number): Omit<Message, 'id' | 'channel' | 'author' | 'text'> {
    return { at, files: [], reactions: [], parent: null, also: false, edited: null, pinned: false, saved: false }
}

function seedMessages(): Message[] {
    const now = Date.now()
    const rows: Message[] = LINES.map(([channel, author, ago, text, extra], index) => ({
        id: `m-${String(index)}`,
        channel,
        author,
        text,
        ...blank(now - ago * MINUTE),
        ...extra,
    }))
    REPLIES.forEach(([author, ago, text], index) => {
        rows.push({ id: `r-${String(index)}`, channel: 'harbor', author, text, ...blank(now - ago * MINUTE), parent: 'm-harbor-starter' })
    })
    return rows.sort((a, b) => a.at - b.at)
}

export const channels = collection<Channel>('channels', seedChannels)
export const messages = collection<Message>('messages', seedMessages)

let made = 0

/** A fresh id for a message or a file. */
export function newId(kind: string): string {
    made += 1
    return `${kind}-${Date.now().toString(36)}-${String(made)}`
}

/** Posts a message now. */
export function post(fields: {
    channel: string
    author: string
    text: string
    parent?: string | null
    also?: boolean
    files?: SharedFile[]
}) {
    const at = Date.now()
    return messages.create(
        {
            channel: fields.channel,
            author: fields.author,
            text: fields.text,
            ...blank(at),
            parent: fields.parent ?? null,
            also: fields.also ?? false,
            files: fields.files ?? [],
        },
        newId('m'),
    )
}

/** Gives `who`'s reaction, or takes it back when they gave it already. */
export function toggleReactionOf(id: string, who: string, emoji: string, name: string) {
    return messages.update(id, (message) => {
        const found = message.reactions.find((reaction) => reaction.emoji === emoji)
        if (found === undefined) return { reactions: [...message.reactions, { emoji, name, by: [who] }] }
        const by = found.by.includes(who) ? found.by.filter((one) => one !== who) : [...found.by, who]
        return {
            reactions: message.reactions
                .map((reaction) => (reaction === found ? { ...reaction, by } : reaction))
                .filter((reaction) => reaction.by.length > 0),
        }
    })
}
