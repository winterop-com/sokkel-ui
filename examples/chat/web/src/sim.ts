import { mentionsIn } from '@winterop-com/sokkel-ui/lib/mentions'

import { channels, ME, messages, PEOPLE, post, TEAMMATES, toggleReactionOf, type Channel, type Message } from './data'
import { changeCall, live, setPresence, setTyping } from './live'
import { settings, type Pace } from './settings'

/** What each teammate says on their own, by channel. */
const SAID: Record<string, readonly string[]> = {
    general: [
        'The wifi in the Bergen office is back.',
        'New docs for the api are up at docs.example.org/api.',
        'Friday demo: margaret shows the new larkspur dashboard.',
        'Please fill in the on-call rota for next month before Friday.',
        'Who has the key for the projector room?',
    ],
    harbor: [
        '`rebuild-index` **succeeded** in 4 minutes.',
        'The api’s p95 latency is down to 180 ms after the cache change.',
        'Deploying **worker 2.3.1** now.',
        'worker 2.3.1 is out. No run was interrupted.',
        '`send-digest` is **queued** behind `import-orders`; it starts in a few minutes.',
        'Seeing a few retries in `upload`. Watching it.',
    ],
    juniper: [
        '`import-orders` **succeeded**: 3,412 orders in 52 seconds.',
        '`sync-inventory` was **skipped**: nothing changed since the last run.',
        'I am adding a check in `validate` for empty product codes.',
        'The transform step now reads the locale from the source.',
        'Run 88 of `import-orders` is **running** longer than usual.',
    ],
    larkspur: [
        'The Europe tile now shows the last 30 days.',
        'Fixed the doubled Oceania row: two region codes pointed at one place.',
        '`send-digest` is **pending** until the numbers are in.',
        'The draft of next week’s digest is in the larkspur folder.',
        'Anyone mind if I move the cities chart below the map?',
    ],
    'on-call': [
        'Quiet night. One alert on the scheduler, and it cleared itself.',
        'False alarm: the api’s health check timed out once.',
        'Handover notes are in the pinned message.',
    ],
}

/** What each teammate says to the reader on their own, in their conversation. */
const DIRECT: Record<string, readonly string[]> = {
    grace: [
        'Do you have five minutes for the harbor review?',
        'Thanks for picking up the alert earlier.',
        'Did the `rebuild-index` change land?',
    ],
    linus: ['Could you look at my change to `transform`? It is small.', 'The import is green again.', 'Lunch?'],
    margaret: [
        'Can I borrow you for the larkspur demo on Friday?',
        'Is the api’s quota per project or per app?',
        'Thanks for the numbers!',
    ],
}

const REPLIES = [
    'Agreed.',
    'I can take that.',
    'Good catch, thanks.',
    'Let me check the logs and get back to you.',
    'That matches what I saw in the worker.',
    'Done, it is merged.',
]

/** How a teammate answers the reader. */
const ANSWERS = [
    'On it.',
    'Sure, give me ten minutes.',
    'Good question. I think it is the scheduler; let me check.',
    'Yes, that works for me.',
    'I just looked: the last run **succeeded**.',
    'Thanks! I will read it after the standup.',
]

const QUICK = [
    { emoji: '\u{1F44D}', name: 'thumbs up' },
    { emoji: '\u{1F440}', name: 'eyes' },
    { emoji: '\u{1F389}', name: 'party popper' },
    { emoji: '\u2705', name: 'check mark button' },
]

/** How long between two things the teammates do on their own, in ms, for each pace. */
const GAPS: Record<Exclude<Pace, 'off'>, [number, number]> = { calm: [18_000, 35_000], busy: [5_000, 11_000] }

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]
const between = (low: number, high: number) => low + Math.random() * (high - low)

/** The export run the nightly-export channel is on. */
let run = 414

function exportLine(): string {
    run += 1
    return pick([
        `Run ${String(run)} **queued**.`,
        `Run ${String(run)} **running**: fetch done, transform at 40 percent.`,
        `Run ${String(run)} **succeeded** in ${String(12 + Math.floor(Math.random() * 10))} minutes.`,
        `Run ${String(run)} **completed_with_errors**: 3 rows skipped at validate.`,
    ])
}

/**
 * The teammates, live: they post in their channels and in their conversations with the reader,
 * reply in threads, react, come and go, answer the reader when written to or mentioned, and join
 * and act on a call. Returns the call that stops them.
 */
export function startTeammates(): () => void {
    const timers = new Set<ReturnType<typeof setTimeout>>()
    let stopped = false
    const later = (ms: number, work: () => void) => {
        const timer = setTimeout(() => {
            timers.delete(timer)
            if (!stopped) work()
        }, ms)
        timers.add(timer)
    }

    /** Types for a moment at `where`, then posts. */
    const say = (who: string, where: string, text: string, channel: string, parent: string | null = null) => {
        setTyping(where, who, true)
        later(between(1800, 3800), () => {
            setTyping(where, who, false)
            void post({ channel, author: who, text, parent })
        })
    }

    const act = async () => {
        const [rooms, all] = await Promise.all([channels.list(), messages.list()])
        if (stopped) return
        const roll = Math.random()
        if (roll < 0.55) {
            const room = pick(rooms.filter((one) => one.kind !== 'direct' || Math.random() < 0.25))
            const who = room.kind === 'direct' ? room.name : pick(room.members.filter((one) => one !== ME))
            if (who === undefined) return
            const text =
                room.kind === 'direct'
                    ? pick(DIRECT[who] ?? REPLIES)
                    : room.id === 'nightly-export'
                      ? exportLine()
                      : pick(SAID[room.id] ?? REPLIES)
            say(who, room.id, text, room.id)
        } else if (roll < 0.75) {
            const recent = all.filter((one) => one.parent === null && one.at > Date.now() - 6 * 3600_000)
            const target = recent.length === 0 ? undefined : pick(recent)
            const room = rooms.find((one) => one.id === target?.channel)
            if (target === undefined || room === undefined) return
            const who = pick(room.members.filter((one) => one !== ME && one !== target.author))
            if (who !== undefined) say(who, `thread:${target.id}`, pick(REPLIES), room.id, target.id)
        } else if (roll < 0.92) {
            const recent = all.filter((one) => one.at > Date.now() - 3 * 3600_000).slice(-12)
            const target = recent.length === 0 ? undefined : pick(recent)
            const room = rooms.find((one) => one.id === target?.channel)
            if (target === undefined || room === undefined) return
            const who = pick(room.members.filter((one) => one !== ME && one !== target.author))
            const reaction = pick(QUICK)
            const given = target.reactions.some((one) => one.emoji === reaction.emoji && one.by.includes(who ?? ''))
            if (who !== undefined && !given) void toggleReactionOf(target.id, who, reaction.emoji, reaction.name)
        } else {
            const who = pick(TEAMMATES).id
            const now = live.get().presence[who]
            setPresence(who, now === 'active' ? 'away' : 'active')
        }
    }

    const next = () => {
        const pace = settings.get().pace
        if (pace === 'off') {
            later(3000, next)
            return
        }
        const [low, high] = GAPS[pace]
        later(between(low, high), () => {
            void act().finally(next)
        })
    }
    next()

    // Answers the reader: in a conversation with one teammate, or wherever the reader mentions one.
    const seen = new Set<string>()
    let started = false
    void messages.list().then((rows) => {
        for (const row of rows) seen.add(row.id)
        started = true
    })
    const answer = (message: Message, rooms: readonly Channel[]) => {
        const room = rooms.find((one) => one.id === message.channel)
        if (room === undefined) return
        const named = mentionsIn(message.text, PEOPLE).filter((id) => id !== ME && room.members.includes(id))
        const asked = room.kind === 'direct' ? [room.name] : named
        const where = message.parent === null ? room.id : `thread:${message.parent}`
        asked.forEach((who, index) => {
            later(1200 + index * 2500, () => say(who, where, pick(ANSWERS), room.id, message.parent))
        })
        if (Math.random() < 0.35) {
            const who = pick(room.members.filter((one) => one !== ME))
            const reaction = pick(QUICK)
            if (who !== undefined) later(between(4000, 12000), () => void toggleReactionOf(message.id, who, reaction.emoji, reaction.name))
        }
    }
    const stopMessages = messages.subscribe((rows) => {
        if (!started) return
        const fresh = rows.filter((row) => !seen.has(row.id))
        for (const row of fresh) seen.add(row.id)
        const mine = fresh.filter((row) => row.author === ME)
        if (mine.length > 0) void channels.list().then((rooms) => mine.forEach((row) => answer(row, rooms)))
    })

    // A call: the members join one by one, then now and then mute, unmute or raise a hand.
    let callOf: number | null = null
    const stopCall = live.subscribe(() => {
        const call = live.get().call
        if (call === null || call.started === callOf) return
        callOf = call.started
        void channels.list().then((rooms) => {
            const room = rooms.find((one) => one.id === call.channel)
            const coming = (room?.members ?? []).filter((one) => one !== ME).slice(0, 3)
            coming.forEach((who, index) => {
                later(1500 + index * 2200, () => {
                    if (live.get().call?.started !== call.started) return
                    changeCall((now) => ({
                        joined: now.joined.includes(who) ? now.joined : [...now.joined, who],
                        muted: { ...now.muted, [who]: Math.random() < 0.5 },
                    }))
                })
            })
            const stir = () => {
                const now = live.get().call
                if (now?.started !== call.started) return
                const who = now.joined.length === 0 ? undefined : pick(now.joined)
                if (who !== undefined) {
                    if (Math.random() < 0.7)
                        changeCall((at) => {
                            const muted = at.muted[who] !== true
                            return { muted: { ...at.muted, [who]: muted }, speaking: muted && at.speaking === who ? null : at.speaking }
                        })
                    else changeCall((at) => ({ hands: { ...at.hands, [who]: at.hands[who] !== true } }))
                }
                later(between(5000, 10000), stir)
            }
            later(8000, stir)
            // Now and then someone with their microphone on speaks for a while, then falls quiet.
            const talk = () => {
                const now = live.get().call
                if (now?.started !== call.started) return
                const open = now.joined.filter((one) => now.muted[one] !== true)
                const who = now.speaking === null && open.length > 0 ? pick(open) : null
                changeCall(() => ({ speaking: who }))
                later(who === null ? between(1500, 4000) : between(2500, 6000), talk)
            }
            later(3000, talk)
        })
    })

    return () => {
        stopped = true
        for (const timer of timers) clearTimeout(timer)
        stopMessages()
        stopCall()
    }
}
