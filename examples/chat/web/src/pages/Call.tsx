import { CallBar } from '@winterop-com/sokkel-ui/CallBar'
import { CallStage } from '@winterop-com/sokkel-ui/CallStage'
import { CallTile } from '@winterop-com/sokkel-ui/CallTile'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { kindOf } from '@winterop-com/sokkel-ui/lib/kind'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { ME, personOf, post } from '../data'
import { placeName } from '../format'
import { changeCall, endCall, live, type Call } from '../live'
import { useChat } from '../state'

/** How long a call has run: `4:05`, `1:02:09`. */
export function callLength(call: Call, now: number): string {
    const seconds = Math.max(0, Math.floor((now - call.started) / 1000))
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const rest = String(seconds % 60).padStart(2, '0')
    return hours > 0 ? `${String(hours)}:${String(minutes).padStart(2, '0')}:${rest}` : `${String(minutes)}:${rest}`
}

/** Ends the reader's call and says in its conversation who was on it and for how long. */
export function leaveCall(call: Call): void {
    const minutes = Math.max(1, Math.round((Date.now() - call.started) / 60_000))
    const who = call.joined.length === 0 ? 'Nobody joined.' : `With ${call.joined.join(', ')}.`
    endCall()
    void post({ channel: call.channel, author: ME, text: `Call ended after ${String(minutes)} min. ${who}` })
    navigate(`/c/${call.channel}`)
}

/**
 * The call the reader is on: a tile for each person on it in their own color, a ring around whoever
 * speaks, muted and raised hands marked as they change, and the call bar to mute, raise a hand and leave.
 */
export function CallPage({ now }: { now: number }) {
    const chat = useChat()
    const call = useStore(live).call
    if (call === null)
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyTitle>No call</EmptyTitle>
                    <EmptyDescription>Start one from a conversation’s header or a person’s profile.</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                    <Button variant="outline" onClick={() => navigate('/c/general')}>
                        Open #general
                    </Button>
                </EmptyContent>
            </Empty>
        )
    const channel = chat.channels.find((one) => one.id === call.channel)
    const where = channel === undefined ? call.channel : placeName(channel)
    const people = [ME, ...call.joined]
    return (
        <Stack gap="section">
            <PageHeader
                title={`Call in ${where}`}
                count={`${callLength(call, now)}, ${String(people.length)} on the call`}
                description={call.joined.length === 0 ? 'Waiting for the others to join.' : undefined}
            />
            <CallStage
                bar={
                    <CallBar
                        muted={call.muted[ME] === true}
                        onMutedChange={(muted) => changeCall((at) => ({ muted: { ...at.muted, [ME]: muted } }))}
                        handRaised={call.hands[ME] === true}
                        onHandRaisedChange={(raised) => changeCall((at) => ({ hands: { ...at.hands, [ME]: raised } }))}
                        onLeave={() => leaveCall(call)}
                        shortcuts={{ camera: false }}
                    />
                }
            >
                {people.map((id) => (
                    <CallTile
                        key={id}
                        name={id === ME ? `${personOf(ME)?.name ?? ME} (you)` : (personOf(id)?.name ?? id)}
                        color={kindOf(id)}
                        muted={call.muted[id] === true}
                        handRaised={call.hands[id] === true}
                        speaking={call.speaking === id}
                    />
                ))}
            </CallStage>
        </Stack>
    )
}
