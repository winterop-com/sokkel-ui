import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { MessageRow } from '@winterop-com/sokkel-ui/MessageRow'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { ProfileRow } from '@winterop-com/sokkel-ui/ProfileRow'
import { Section } from '@winterop-com/sokkel-ui/Section'
import { TextLink } from '@winterop-com/sokkel-ui/TextLink'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { kindOf } from '@winterop-com/sokkel-ui/lib/kind'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { MessageSquare, Phone } from 'lucide-react'
import { Fragment } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { ME, PEOPLE, type Person } from '../data'
import { excerpt, placeName, shortWhen } from '../format'
import { live, startCall } from '../live'
import { useChat } from '../state'
import { openMessage } from './Lists'

const PRESENCE = { active: 'Active', away: 'Away', offline: 'Offline' } as const

/** The time where a person is, now. */
function localTime(person: Person): string {
    return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: person.zone }).format(Date.now())
}

/** Opens the conversation with a person. */
const message = (id: string) => navigate(`/c/dm-${id}`)

/** Everyone in the workspace, each with a way to write to them. */
export function People() {
    const presence = useStore(live).presence
    return (
        <Stack gap="section">
            <PageHeader title="People" count={PEOPLE.length} description="Everyone in the Tidevann workspace." />
            <Stack gap="lg">
                {PEOPLE.map((person) => (
                    <ProfileRow
                        key={person.id}
                        name={person.id === ME ? `${person.name} (you)` : person.name}
                        color={kindOf(person.id)}
                        presence={presence[person.id] ?? 'offline'}
                        detail={`${person.role}, ${person.team}`}
                        href={`#/people/${person.id}`}
                        actions={
                            person.id === ME ? undefined : (
                                <Button variant="outline" size="sm" onClick={() => message(person.id)}>
                                    <MessageSquare aria-hidden />
                                    Message
                                </Button>
                            )
                        }
                    />
                ))}
            </Stack>
        </Stack>
    )
}

/** One person: who they are, where and when they are, the conversations shared with them, and what they said lately. */
export function Profile({ person }: { person: Person }) {
    const chat = useChat()
    const presence = useStore(live).presence[person.id] ?? 'offline'
    const call = useStore(live).call
    const shared = chat.channels.filter(
        (channel) => channel.kind !== 'direct' && channel.members.includes(person.id) && channel.members.includes(ME),
    )
    const said = chat.messages
        .filter((one) => one.author === person.id)
        .slice(-8)
        .reverse()
    const mine = person.id === ME
    return (
        <Stack gap="section">
            <ProfileRow
                size="lg"
                name={person.name}
                color={kindOf(person.id)}
                presence={presence}
                detail={`@${person.id}, ${person.role}`}
                actions={
                    mine ? undefined : (
                        <>
                            <Button variant="outline" onClick={() => message(person.id)}>
                                <MessageSquare aria-hidden />
                                Message
                            </Button>
                            <Button
                                variant="outline"
                                disabled={call !== null && call.channel !== `dm-${person.id}`}
                                onClick={() => {
                                    startCall(`dm-${person.id}`)
                                    navigate('/call')
                                }}
                            >
                                <Phone aria-hidden />
                                Call
                            </Button>
                        </>
                    )
                }
            />
            <Section title="About">
                <DescriptionList
                    items={[
                        { term: 'Status', value: PRESENCE[presence] },
                        { term: 'Role', value: person.role },
                        { term: 'Team', value: person.team },
                        { term: 'Where', value: person.city },
                        { term: 'Local time', value: localTime(person), numeric: true },
                        {
                            term: 'Channels',
                            value:
                                shared.length === 0
                                    ? 'None'
                                    : shared.map((channel, index) => (
                                          <Fragment key={channel.id}>
                                              {index > 0 && ', '}
                                              <TextLink href={`#/c/${channel.id}`}>{placeName(channel)}</TextLink>
                                          </Fragment>
                                      )),
                        },
                        { term: 'About', value: person.about, wide: true },
                    ]}
                />
            </Section>
            {said.length > 0 && (
                <Section title="Recent messages" meta={said.length} flush>
                    <Stack gap="none">
                        {said.map((one) => {
                            const channel = chat.channels.find((found) => found.id === one.channel)
                            return (
                                <MessageRow
                                    key={one.id}
                                    from={channel === undefined ? one.channel : placeName(channel)}
                                    subject={excerpt(one.text, 90)}
                                    time={shortWhen(one.at)}
                                    attachment={one.files.length > 0}
                                    onOpen={() => openMessage(one)}
                                />
                            )
                        })}
                    </Stack>
                </Section>
            )}
        </Stack>
    )
}
