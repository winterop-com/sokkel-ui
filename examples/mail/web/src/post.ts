/**
 * The simulated post office: new mail from the people and the services on a timer, answers to
 * letters the reader sent, snoozed conversations coming back, and sent letters going out once
 * their time to be undone has passed.
 */
import { storageKey } from 'tidevann-shared/backend'

import { drafts, freshId, ME, nameOf, threads, WRITERS, type Draft, type Letter, type MailFile, type Thread } from './data'

/** One piece of mail the post may bring. */
interface Arrival {
    from: string
    subject: string
    body: string
    labels: string[]
    files?: Omit<MailFile, 'id'>[]
    cc?: string[]
}

const FAILED_ROWS = `row,order,field,problem
88,ord-21002,currency,missing
91,ord-21005,total,not a number
`

const ARRIVALS: readonly Arrival[] = [
    {
        from: 'scheduler@tidevann.example.org',
        subject: 'send-digest succeeded',
        body: '**send-digest** finished in 38s in **harbor** and reached 214 people. Every step succeeded: fetch, transform, validate, upload and notify.',
        labels: ['alerts', 'harbor'],
    },
    {
        from: 'grace@example.org',
        subject: 'Cutover rehearsal went well',
        body: 'We ran the whole cutover against the staging api this afternoon. sync-inventory took 1h 40m, so 06:00 leaves us room. Nothing failed at validate.',
        labels: ['harbor'],
    },
    {
        from: 'scheduler@tidevann.example.org',
        subject: 'nightly-export failed at upload',
        body: '**nightly-export** failed in **larkspur** at the `upload` step after 7m 03s: the worker could not reach `files.example.org`. It will be tried again in 15 minutes.',
        labels: ['alerts', 'larkspur'],
    },
    {
        from: 'margaret@example.org',
        subject: 'Larkspur roadmap for next quarter',
        body: 'I have put the larkspur plans for next quarter in one place. Search comes first, then the scheduler’s new calendar. Tell me what is missing before Friday.',
        labels: ['larkspur'],
        cc: ['grace@example.org'],
    },
    {
        from: 'linus@example.org',
        subject: 'import-orders is queued behind rebuild-index',
        body: 'import-orders sat queued for 20 minutes this morning, waiting on rebuild-index. Could we give the worker a second slot at night?',
        labels: ['juniper'],
    },
    {
        from: 'scheduler@tidevann.example.org',
        subject: 'import-orders completed with errors',
        body: '**import-orders** completed with errors in **juniper**: 2 rows were skipped at `validate`. They are attached.',
        labels: ['alerts', 'juniper'],
        files: [
            {
                name: 'skipped-rows.csv',
                size: FAILED_ROWS.length,
                kind: 'table',
                text: FAILED_ROWS,
            },
        ],
    },
    {
        from: 'grace@example.org',
        subject: 'A photo from the hills',
        body: 'I walked up above the harbor at lunch. The light was too good not to send.',
        labels: ['harbor'],
        files: [
            {
                name: 'hills-over-the-harbor.jpg',
                size: 398_000,
                kind: 'image',
                scene: { kind: 'peaks', hue: 30, accent: 200, seed: 41 },
            },
        ],
    },
    {
        from: 'digest@tidevann.example.org',
        subject: 'Your daily digest',
        body: `Today across harbor, juniper and larkspur:

- 9 runs succeeded
- 1 failed (nightly-export at upload)
- 2 are running and 1 is queued`,
        labels: [],
    },
    {
        from: 'margaret@example.org',
        subject: 'On call this weekend',
        body: 'I have you down for Sunday, Ada, with Linus on Saturday. Swap with him directly if that does not work.',
        labels: [],
    },
    {
        from: 'linus@example.org',
        subject: 'sync-inventory cancelled',
        body: 'I cancelled the 14:00 sync-inventory run by hand: the warehouse was in the middle of a count. The next one runs at 15:00 as usual.',
        labels: ['juniper'],
    },
]

/** What the people say back to a letter from the reader. */
const ANSWERS: Record<string, readonly string[]> = {
    'grace@example.org': [
        'Thanks, Ada. That works for me. I will put it in the harbor plan.',
        'Good catch. I will look at it this afternoon and write back if anything is off.',
        'Agreed. Let us talk it through at the standup tomorrow.',
    ],
    'linus@example.org': [
        'Got it. I will run it again tonight and send you the timings.',
        'Makes sense. I will change the schedule and keep the old one behind a flag for a week.',
        'Thanks. The worker has room for it after 22:00.',
    ],
    'margaret@example.org': [
        'Thank you, that is clear. Approved from my side.',
        'Fine by me. Keep an eye on the worker hours, they are the part that moves.',
        'Noted. I will bring it up with the larkspur team on Thursday.',
    ],
}

/** How long after the first mail comes, and then between mails, in milliseconds. */
const FIRST = 25_000
const BETWEEN = [60_000, 120_000] as const

function read(name: string): number | undefined {
    try {
        const text = localStorage.getItem(storageKey(name))
        return text === null ? undefined : Number(text)
    } catch {
        return undefined
    }
}

function write(name: string, value: number): void {
    try {
        localStorage.setItem(storageKey(name), String(value))
    } catch {
        // No storage: the post keeps time in memory for the session.
    }
}

let memory = {
    next: undefined as number | undefined,
    index: undefined as number | undefined,
}

function nextArrival(): number {
    if (memory.next !== undefined) return memory.next
    // The first mail comes a little after the demo is first opened, and that moment is kept.
    const next = read('post-next') ?? Date.now() + FIRST
    memory = { ...memory, next }
    write('post-next', next)
    return next
}

function brought(): number {
    return memory.index ?? read('post-index') ?? 0
}

function noteArrival(index: number, now: number): void {
    // The gap is the same for the same mail each time, so the demo runs alike.
    const next = now + BETWEEN[0] + ((index * 7919) % (BETWEEN[1] - BETWEEN[0]))
    memory = { next, index: index + 1 }
    write('post-next', next)
    write('post-index', index + 1)
}

/** A new conversation in the inbox from the next mail in the list. */
function deliverArrival(now: number): Promise<unknown> {
    const index = brought()
    const arrival = ARRIVALS[index % ARRIVALS.length]
    noteArrival(index, now)
    const thread: Omit<Thread, 'id'> = {
        subject: arrival.subject,
        box: 'inbox',
        unread: true,
        starred: false,
        labels: arrival.labels,
        at: now,
        letters: [
            {
                id: freshId('letter'),
                from: arrival.from,
                to: [ME],
                cc: arrival.cc ?? [],
                at: now,
                body: arrival.body,
                files: (arrival.files ?? []).map((file) => ({
                    ...file,
                    id: freshId('file'),
                })),
            },
        ],
    }
    return threads.create(thread, freshId('thread'))
}

/** The letter a person answers with, the next of their answers for this conversation. */
function answer(thread: Thread, from: string, now: number): Letter {
    const said = ANSWERS[from] ?? ANSWERS['grace@example.org']
    const body = said[thread.letters.length % said.length]
    return {
        id: freshId('letter'),
        from,
        to: [ME],
        cc: [],
        at: now,
        body: `${body}\n\n${nameOf(from)}`,
        files: [],
    }
}

/** The first person among a letter's recipients who answers mail. */
export function answererOf(to: readonly string[]): string | undefined {
    return to.find((address) => WRITERS.includes(address))
}

/** A sent draft as the letter it goes out as. */
function letterOf(draft: Draft, now: number): Letter {
    return {
        id: freshId('letter'),
        from: ME,
        to: draft.to.map((one) => one.address),
        cc: draft.cc.map((one) => one.address),
        at: now,
        body: draft.body,
        files: draft.files,
    }
}

/** Sends a draft whose time to be undone has passed: into its conversation, or a new one. */
async function send(draft: Draft, now: number): Promise<void> {
    await drafts.remove(draft.id)
    const letter = letterOf(draft, now)
    const from = answererOf(letter.to)
    const replyDue = from === undefined ? undefined : { from, at: now + 20_000 + (letter.body.length % 20) * 1000 }
    const into = draft.mode === 'forward' ? undefined : draft.thread
    const existing = into === undefined ? undefined : (await threads.list()).find((thread) => thread.id === into)
    if (existing !== undefined) {
        await threads.update(existing.id, (thread) => ({
            letters: [...thread.letters, letter],
            at: now,
            box: thread.box === 'trash' ? 'inbox' : thread.box,
            replyDue,
        }))
        return
    }
    await threads.create(
        {
            subject: draft.subject.trim() === '' ? '(no subject)' : draft.subject,
            letters: [letter],
            box: 'sent',
            unread: false,
            starred: false,
            labels: [],
            at: now,
            replyDue,
        },
        freshId('thread'),
    )
}

/** One turn of the post: whatever is due by now. */
async function turn(): Promise<void> {
    const now = Date.now()
    const [all, written] = await Promise.all([threads.list(), drafts.list()])
    for (const draft of written) {
        if (draft.sendAt !== undefined && draft.sendAt <= now) await send(draft, now)
    }
    for (const thread of all) {
        if (thread.replyDue !== undefined && thread.replyDue.at <= now) {
            const due = thread.replyDue
            await threads.update(thread.id, (current) =>
                current.replyDue === undefined
                    ? {}
                    : {
                          letters: [...current.letters, answer(current, due.from, now)],
                          replyDue: undefined,
                          box: current.box === 'trash' ? 'trash' : 'inbox',
                          unread: true,
                          at: now,
                      },
            )
        }
        if (thread.snoozedUntil !== undefined && thread.snoozedUntil <= now) {
            const until = thread.snoozedUntil
            await threads.update(thread.id, (current) =>
                current.snoozedUntil === undefined
                    ? {}
                    : {
                          snoozedUntil: undefined,
                          box: current.box === 'trash' ? 'trash' : 'inbox',
                          unread: true,
                          at: until,
                      },
            )
        }
    }
    if (nextArrival() <= now) await deliverArrival(now)
}

/** Runs the post every second until the returned call stops it. */
export function startPost(): () => void {
    let busy = false
    const timer = setInterval(() => {
        if (busy) return
        busy = true
        void turn().finally(() => {
            busy = false
        })
    }, 1000)
    return () => clearInterval(timer)
}
