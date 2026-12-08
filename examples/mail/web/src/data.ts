import type { Address } from '@winterop-com/sokkel-ui/AddressInput'
import type { FileKind } from '@winterop-com/sokkel-ui/FilePreview'
import type { MessageLabel } from '@winterop-com/sokkel-ui/MessageRow'
import { collection, type Row } from 'tidevann-shared/backend'

/** The reader: every letter from this address is one the reader sent. */
export const ME = 'ada@example.org'

/** Someone mail comes from or goes to. */
export interface Person {
    name: string
    address: string
}

/** The people and the services that write to the reader. */
export const PEOPLE: readonly Person[] = [
    { name: 'Ada', address: 'ada@example.org' },
    { name: 'Grace', address: 'grace@example.org' },
    { name: 'Linus', address: 'linus@example.org' },
    { name: 'Margaret', address: 'margaret@example.org' },
    { name: 'Tidevann scheduler', address: 'scheduler@tidevann.example.org' },
    { name: 'Tidevann digest', address: 'digest@tidevann.example.org' },
]

/** The people who answer mail, as against the services that only send it. */
export const WRITERS = ['grace@example.org', 'linus@example.org', 'margaret@example.org']

/** The name to show for an address: the person's, or the address itself. */
export function nameOf(address: string): string {
    return PEOPLE.find((person) => person.address === address)?.name ?? address
}

/** An address as the address field holds it, with the person's name when known. */
export function addressOf(address: string): Address {
    const person = PEOPLE.find((one) => one.address === address)
    return person === undefined ? { address } : { address, name: person.name }
}

/** The labels a conversation can wear, each with its dot's color. */
export const LABELS: readonly MessageLabel[] = [
    { id: 'harbor', label: 'harbor', color: 'var(--kind-blue)' },
    { id: 'juniper', label: 'juniper', color: 'var(--kind-green)' },
    { id: 'larkspur', label: 'larkspur', color: 'var(--kind-violet)' },
    { id: 'alerts', label: 'alerts', color: 'var(--kind-pink)' },
]

export function labelOf(id: string): MessageLabel | undefined {
    return LABELS.find((label) => label.id === id)
}

/** A picture drawn in the page from one of the shared scenes, rather than kept as bytes. */
export interface Scene {
    kind: 'sea' | 'lighthouse' | 'train' | 'peaks' | 'tide' | 'islands' | 'fields'
    hue: number
    accent: number
    seed: number
}

/** A file that came with a letter. */
export interface MailFile {
    id: string
    name: string
    /** Its size in bytes. */
    size: number
    kind: FileKind
    /** The contents of a table, JSON or text file. */
    text?: string
    /** The contents as a data URI, for an image or another file that is not text attached from the reader's own disk. */
    src?: string
    /** An image drawn from a scene, for one in the seed or in simulated mail. */
    scene?: Scene
}

/** One letter in a conversation. */
export interface Letter {
    id: string
    from: string
    to: string[]
    cc: string[]
    /** When it was sent, in milliseconds since the epoch. */
    at: number
    /** The text, in markdown. */
    body: string
    files: MailFile[]
}

/** Where a conversation is kept: the inbox, the archive, the trash, or among sent mail alone. */
export type Box = 'inbox' | 'archive' | 'trash' | 'sent'

/** A conversation: its letters, where it is kept, and what the reader has marked on it. */
export interface Thread extends Row {
    subject: string
    letters: Letter[]
    box: Box
    unread: boolean
    starred: boolean
    labels: string[]
    /** When it was last active, which orders the lists. */
    at: number
    /** Out of the inbox until this moment, then back in it, unread. */
    snoozedUntil?: number
    /** Someone who will answer it, and when. */
    replyDue?: { from: string; at: number }
}

/** What a draft was started as. */
export type DraftMode = 'new' | 'reply' | 'all' | 'forward'

/** A letter being written, kept as it is typed. */
export interface Draft extends Row {
    /** The conversation it answers or forwards from. */
    thread?: string
    mode: DraftMode
    to: Address[]
    cc: Address[]
    subject: string
    body: string
    files: MailFile[]
    /** When it was last changed. */
    at: number
    /** Sent, and going out at this moment unless the send is undone. */
    sendAt?: number
}

/** The mailboxes in the rail, in its order. */
export type Mailbox = 'inbox' | 'starred' | 'snoozed' | 'sent' | 'drafts' | 'archive' | 'trash'

export const MAILBOXES: readonly Mailbox[] = ['inbox', 'starred', 'snoozed', 'sent', 'drafts', 'archive', 'trash']

export const MAILBOX_NAMES: Record<Mailbox, string> = {
    inbox: 'Inbox',
    starred: 'Starred',
    snoozed: 'Snoozed',
    sent: 'Sent',
    drafts: 'Drafts',
    archive: 'Archive',
    trash: 'Trash',
}

/** What a list shows: a mailbox, or every conversation wearing a label. */
export type View = { mailbox: Mailbox } | { label: string }

export function sentByMe(thread: Thread): boolean {
    return thread.letters.some((letter) => letter.from === ME)
}

export function snoozed(thread: Thread, now: number): boolean {
    return thread.snoozedUntil !== undefined && thread.snoozedUntil > now
}

/** Whether a conversation belongs in a view at this moment. */
export function inView(thread: Thread, view: View, now: number): boolean {
    if ('label' in view) return thread.labels.includes(view.label) && thread.box !== 'trash' && !snoozed(thread, now)
    switch (view.mailbox) {
        case 'inbox':
            return thread.box === 'inbox' && !snoozed(thread, now)
        case 'starred':
            return thread.starred && thread.box !== 'trash'
        case 'snoozed':
            return snoozed(thread, now) && thread.box !== 'trash'
        case 'sent':
            return sentByMe(thread) && thread.box !== 'trash'
        case 'archive':
            return thread.box === 'archive' && !snoozed(thread, now)
        case 'trash':
            return thread.box === 'trash'
        case 'drafts':
            return false
    }
}

/** The kind of file a name says it is. */
export function kindOf(name: string, type = ''): FileKind {
    const ext = /\.(\w+)$/.exec(name.toLowerCase())?.[1] ?? ''
    if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return 'image'
    if (ext === 'csv') return 'table'
    if (ext === 'json') return 'json'
    if (['txt', 'md', 'log'].includes(ext)) return 'text'
    if (['yaml', 'yml', 'sql', 'ts', 'js', 'py', 'toml'].includes(ext)) return 'code'
    if (ext === 'pdf') return 'pdf'
    if (['zip', 'gz', 'tar'].includes(ext)) return 'archive'
    return 'other'
}

/** A file's size as a reader says it. */
export function sizeOf(bytes: number): string {
    if (bytes < 1024) return `${String(bytes)} B`
    if (bytes < 1024 * 1024) return `${String(Math.round(bytes / 1024))} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const KIND_NAMES: Record<FileKind, string> = {
    folder: 'Folder',
    image: 'Image',
    table: 'CSV',
    json: 'JSON',
    text: 'Text',
    code: 'Code',
    pdf: 'PDF',
    archive: 'Archive',
    material: 'Material',
    audio: 'Audio',
    script: 'Script',
    scene: 'Scene',
    prefab: 'Prefab',
    sky: 'Sky',
    other: 'File',
}

/** The short fact under a file's name: its kind and size. */
export function detailOf(file: MailFile): string {
    return `${KIND_NAMES[file.kind]}, ${sizeOf(file.size)}`
}

let made = 0

/** A fresh id for a letter or a file. */
export function freshId(prefix: string): string {
    made += 1
    return `${prefix}-${Date.now().toString(36)}-${String(made)}`
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const EXPORT_CSV = `row,order,field,problem
112,ord-20418,currency,missing
113,ord-20419,currency,missing
240,ord-20546,total,not a number
241,ord-20547,total,not a number
377,ord-20683,customer,unknown id
512,ord-20818,currency,missing
`

const PLAN_CSV = `time,step,owner,job
06:00,stop the scheduler,linus,
06:05,run sync-inventory by hand,linus,sync-inventory
08:00,switch the api to harbor.example.org,grace,
08:30,run nightly-export and check validate,ada,nightly-export
09:00,start the scheduler again,margaret,
`

const INDEX_JSON = `{
  "job": "rebuild-index",
  "project": "larkspur",
  "before": { "minutes": 19, "steps": ["fetch", "upload", "transform", "validate"] },
  "after": { "minutes": 6, "steps": ["fetch", "transform", "upload", "validate"] },
  "documents": 184213
}
`

const RULES_YAML = `# What validate checks in import-orders
currency:
  required: true
  oneOf: [NOK, EUR, USD]
total:
  type: number
  min: 0
customer:
  exists: customers
`

function letter(fields: Omit<Letter, 'id' | 'cc' | 'files'> & Partial<Pick<Letter, 'cc' | 'files'>>, id: string): Letter {
    return { id, cc: [], files: [], ...fields }
}

/** The mail the demo starts with, dated back from the moment it is first opened. */
function seedThreads(): Thread[] {
    const now = Date.now()
    const ago = (ms: number) => now - ms
    const all = ['ada@example.org', 'linus@example.org', 'margaret@example.org']
    const threads: Thread[] = [
        {
            id: 'launch',
            subject: 'Harbor launch checklist',
            box: 'inbox',
            unread: true,
            starred: true,
            labels: ['harbor'],
            at: ago(42 * MINUTE),
            letters: [
                letter(
                    {
                        from: 'grace@example.org',
                        to: all,
                        at: ago(3 * DAY + 4 * HOUR),
                        body: 'Here is a first draft of the harbor launch checklist. Please add what is missing before Monday, and say which steps you own.',
                    },
                    'launch-1',
                ),
                letter(
                    {
                        from: 'linus@example.org',
                        to: ['grace@example.org', 'ada@example.org', 'margaret@example.org'],
                        at: ago(2 * DAY + 6 * HOUR),
                        body: 'The cutover window on Saturday morning is too tight for the inventory sync. It needs two hours on its own, so I would start at 06:00.',
                    },
                    'launch-2',
                ),
                letter(
                    {
                        from: 'margaret@example.org',
                        to: ['grace@example.org', 'ada@example.org', 'linus@example.org'],
                        at: ago(DAY + 3 * HOUR),
                        body: 'The extra worker hours for the weekend are approved. 06:00 works for me, and I will be on call until the digest goes out.',
                    },
                    'launch-3',
                ),
                letter(
                    {
                        from: 'grace@example.org',
                        to: all,
                        at: ago(42 * MINUTE),
                        body: `Linus is right about the cutover window. The plan for Saturday:

1. **06:00** stop the scheduler and run \`sync-inventory\` once by hand
2. **08:00** switch the api to \`harbor.example.org\`
3. **08:30** run \`nightly-export\` and check the validate step
4. **09:00** start the scheduler again

The cutover plan is attached. Ada, can you take step 3?`,
                        files: [
                            {
                                id: 'launch-plan',
                                name: 'cutover-plan.csv',
                                size: PLAN_CSV.length,
                                kind: 'table',
                                text: PLAN_CSV,
                            },
                        ],
                    },
                    'launch-4',
                ),
            ],
        },
        {
            id: 'export-failed',
            subject: 'nightly-export failed at validate',
            box: 'inbox',
            unread: true,
            starred: false,
            labels: ['alerts', 'juniper'],
            at: ago(2 * HOUR),
            letters: [
                letter(
                    {
                        from: 'scheduler@tidevann.example.org',
                        to: ['ada@example.org'],
                        at: ago(2 * HOUR),
                        body: `**nightly-export** failed in **juniper** at the \`validate\` step after 4m 12s.

37 rows of \`orders-2026-11.csv\` were rejected. The first of them are attached. The run before it succeeded.`,
                        files: [
                            {
                                id: 'export-rows',
                                name: 'rejected-rows.csv',
                                size: EXPORT_CSV.length,
                                kind: 'table',
                                text: EXPORT_CSV,
                            },
                        ],
                    },
                    'export-failed-1',
                ),
            ],
        },
        {
            id: 'budget',
            subject: 'Juniper budget for the first quarter',
            box: 'inbox',
            unread: true,
            starred: false,
            labels: ['juniper'],
            at: ago(3 * HOUR),
            letters: [
                letter(
                    {
                        from: 'margaret@example.org',
                        to: ['ada@example.org'],
                        cc: ['grace@example.org'],
                        at: ago(3 * HOUR),
                        body: 'Here are the numbers we talked about on Monday. The worker hours went up when the import moved to the night, and the scheduler hours went down. Can you look them over before Thursday?',
                    },
                    'budget-1',
                ),
            ],
        },
        {
            id: 'index',
            subject: 'rebuild-index timings',
            box: 'inbox',
            unread: false,
            starred: false,
            labels: ['larkspur'],
            at: ago(DAY + 2 * HOUR),
            letters: [
                letter(
                    {
                        from: 'ada@example.org',
                        to: ['linus@example.org'],
                        at: ago(DAY + 5 * HOUR),
                        body: 'How long does rebuild-index take now? The larkspur search was slow again this morning.',
                    },
                    'index-1',
                ),
                letter(
                    {
                        from: 'linus@example.org',
                        to: ['ada@example.org'],
                        at: ago(DAY + 2 * HOUR),
                        body: 'The index rebuild now finishes in 6 minutes instead of 19. I moved the transform before the upload. The numbers are attached.',
                        files: [
                            {
                                id: 'index-json',
                                name: 'rebuild-index.json',
                                size: INDEX_JSON.length,
                                kind: 'json',
                                text: INDEX_JSON,
                            },
                        ],
                    },
                    'index-2',
                ),
            ],
        },
        {
            id: 'site',
            subject: 'Photos from the harbor site visit',
            box: 'inbox',
            unread: false,
            starred: false,
            labels: ['harbor'],
            at: ago(DAY + 6 * HOUR),
            letters: [
                letter(
                    {
                        from: 'linus@example.org',
                        to: ['ada@example.org', 'grace@example.org'],
                        at: ago(DAY + 6 * HOUR),
                        body: 'Three photos from the visit: the quay at dawn, the lighthouse past the breakwater, and the islands from the office roof.',
                        files: [
                            {
                                id: 'site-quay',
                                name: 'quay-at-dawn.jpg',
                                size: 412_000,
                                kind: 'image',
                                scene: { kind: 'tide', hue: 205, accent: 28, seed: 11 },
                            },
                            {
                                id: 'site-lighthouse',
                                name: 'lighthouse.jpg',
                                size: 388_000,
                                kind: 'image',
                                scene: { kind: 'lighthouse', hue: 220, accent: 40, seed: 7 },
                            },
                            {
                                id: 'site-islands',
                                name: 'islands-from-the-roof.jpg',
                                size: 455_000,
                                kind: 'image',
                                scene: { kind: 'islands', hue: 190, accent: 140, seed: 23 },
                            },
                        ],
                    },
                    'site-1',
                ),
            ],
        },
        {
            id: 'review',
            subject: 'Design review on Thursday',
            box: 'inbox',
            unread: false,
            starred: true,
            labels: ['larkspur'],
            at: ago(DAY + 8 * HOUR),
            letters: [
                letter(
                    {
                        from: 'grace@example.org',
                        to: ['ada@example.org', 'margaret@example.org'],
                        at: ago(DAY + 8 * HOUR),
                        body: 'Can we move it to 14:00? The larkspur screens are not ready before lunch.',
                    },
                    'review-1',
                ),
            ],
        },
        {
            id: 'digest-week',
            subject: 'Your weekly digest',
            box: 'inbox',
            unread: false,
            starred: false,
            labels: [],
            at: ago(2 * DAY),
            letters: [
                letter(
                    {
                        from: 'digest@tidevann.example.org',
                        to: ['ada@example.org'],
                        at: ago(2 * DAY),
                        body: `This week across harbor, juniper and larkspur:

- 12 runs succeeded
- 2 failed, both nightly-export at validate
- 1 was cancelled

send-digest reached 214 people.`,
                    },
                    'digest-week-1',
                ),
            ],
        },
        {
            id: 'orders',
            subject: 'import-orders mapping',
            box: 'inbox',
            unread: false,
            starred: false,
            labels: ['juniper'],
            at: ago(4 * DAY),
            letters: [
                letter(
                    {
                        from: 'grace@example.org',
                        to: ['ada@example.org'],
                        at: ago(4 * DAY + 3 * HOUR),
                        body: 'The CSV from the shop now has a currency column. I added it to the transform step, and validate checks it too. The rules are attached.',
                        files: [
                            {
                                id: 'orders-rules',
                                name: 'validate-rules.yaml',
                                size: RULES_YAML.length,
                                kind: 'code',
                                text: RULES_YAML,
                            },
                        ],
                    },
                    'orders-1',
                ),
                letter(
                    {
                        from: 'ada@example.org',
                        to: ['grace@example.org'],
                        at: ago(4 * DAY),
                        body: 'Thanks. I will watch the next nightly-export for rows without one.',
                    },
                    'orders-2',
                ),
            ],
        },
        {
            id: 'sync',
            subject: 'sync-inventory schedule',
            box: 'archive',
            unread: false,
            starred: false,
            labels: ['juniper'],
            at: ago(6 * DAY),
            letters: [
                letter(
                    {
                        from: 'margaret@example.org',
                        to: ['ada@example.org'],
                        at: ago(6 * DAY),
                        body: 'Every hour on weekdays works for the warehouse. Weekends can stay at once a day.',
                    },
                    'sync-1',
                ),
            ],
        },
        {
            id: 'welcome',
            subject: 'Welcome to larkspur',
            box: 'archive',
            unread: false,
            starred: false,
            labels: ['larkspur'],
            at: ago(12 * DAY),
            letters: [
                letter(
                    {
                        from: 'margaret@example.org',
                        to: ['ada@example.org'],
                        at: ago(12 * DAY),
                        body: 'I have added you to the larkspur project. The first thing to look at is the scheduler, then the rebuild-index job.',
                    },
                    'welcome-1',
                ),
            ],
        },
        {
            id: 'limits',
            subject: 'api rate limits',
            box: 'sent',
            unread: false,
            starred: false,
            labels: [],
            at: ago(5 * DAY),
            letters: [
                letter(
                    {
                        from: 'ada@example.org',
                        to: ['linus@example.org'],
                        at: ago(5 * DAY),
                        body: 'We hit the api limit twice on Tuesday during import-orders. Could we raise it for the worker?',
                    },
                    'limits-1',
                ),
            ],
        },
        {
            id: 'old-digest',
            subject: 'Your weekly digest',
            box: 'trash',
            unread: false,
            starred: false,
            labels: [],
            at: ago(9 * DAY),
            letters: [
                letter(
                    {
                        from: 'digest@tidevann.example.org',
                        to: ['ada@example.org'],
                        at: ago(9 * DAY),
                        body: '9 runs succeeded and 1 was skipped across harbor and juniper.',
                    },
                    'old-digest-1',
                ),
            ],
        },
    ]
    return threads
}

function seedDrafts(): Draft[] {
    return [
        {
            id: 'draft-notes',
            mode: 'new',
            to: [addressOf('margaret@example.org')],
            cc: [],
            subject: 'Notes for the juniper review',
            body: 'Margaret,\n\nA few things I would like to raise on Thursday:\n\n- the worker hours at night\n- ',
            files: [],
            at: Date.now() - 5 * HOUR,
        },
    ]
}

export const threads = collection<Thread>('threads', seedThreads)
export const drafts = collection<Draft>('drafts', seedDrafts)
