import { ChipBar } from '@winterop-com/sokkel-ui/ChipBar'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SwitchField } from '@winterop-com/sokkel-ui/SwitchField'
import { TextLink } from '@winterop-com/sokkel-ui/TextLink'
import { Timeline, type TimelineEvent } from '@winterop-com/sokkel-ui/Timeline'
import { Toolbar } from '@winterop-com/sokkel-ui/Toolbar'
import { useState } from 'react'

import type { CaseView } from '../desk'
import { formatWhen } from '../format'
import { EVENT_WORDS, SOURCE_WORDS, type EventKind } from '../model'

type Order = 'newest' | 'oldest'

/** An event with its time as a number, so the events sort before their times are written. */
type Dated = Omit<TimelineEvent, 'at'> & { at: number }

/**
 * What happened in the case, in time: what the sources saw happen in the world, what the analysts
 * did, and with Captures on each capture brought in. Each event links to the entity and the capture
 * it is about.
 */
export function TimelinePage({ view }: { view: CaseView }) {
    const [kind, setKind] = useState<'all' | EventKind>('all')
    const [order, setOrder] = useState<Order>('newest')
    const [withCaptures, setWithCaptures] = useState(false)
    const caseId = view.row.id
    const captureEvents: Dated[] = withCaptures
        ? view.captures.map((capture) => ({
              id: `capture-${capture.id}`,
              at: capture.at,
              title: capture.name,
              detail: capture.kind === 'file' ? `Added by ${capture.by}` : `${SOURCE_WORDS[capture.kind]}, by the ${capture.by}`,
              tone: 'skipped',
              content: <TextLink href={`#/cases/${caseId}/evidence/${capture.id}`}>Open the capture</TextLink>,
          }))
        : []
    const caseEvents = view.events
        .filter((event) => kind === 'all' || event.kind === kind)
        .map((event): Dated => {
            const entity = event.entity === undefined ? undefined : view.entityById.get(event.entity)
            const captured = event.capture === undefined ? undefined : view.captures.find((capture) => capture.id === event.capture)
            const links = [
                ...(entity === undefined
                    ? []
                    : [
                          <TextLink key="entity" href={`#/cases/${caseId}/entities/${entity.id}`}>
                              {entity.name}
                          </TextLink>,
                      ]),
                ...(captured === undefined
                    ? []
                    : [
                          <TextLink key="capture" href={`#/cases/${caseId}/evidence/${captured.id}`} code>
                              {captured.name}
                          </TextLink>,
                      ]),
            ]
            return {
                id: event.id,
                at: event.at,
                title: event.title,
                detail: `${EVENT_WORDS[event.kind]}. ${event.detail}`,
                tone: event.tone,
                ...(links.length === 0
                    ? {}
                    : {
                          content: (
                              <Row gap="md" wrap>
                                  {links}
                              </Row>
                          ),
                      }),
            }
        })
    const all = [...caseEvents, ...(kind === 'all' || kind === 'captured' ? captureEvents : [])].sort((a, b) =>
        order === 'newest' ? b.at - a.at : a.at - b.at,
    )
    const counts = (one: EventKind) => view.events.filter((event) => event.kind === one).length
    return (
        <Stack gap="section">
            <PageHeader title="Timeline" count={all.length} description="What the sources saw happen and what the analysts did, in time." />
            <Toolbar
                end={
                    <Segmented<Order>
                        size="sm"
                        label="Order"
                        value={order}
                        onValueChange={setOrder}
                        options={[
                            { value: 'newest', label: 'Newest first' },
                            { value: 'oldest', label: 'Oldest first' },
                        ]}
                    />
                }
            >
                <ChipBar
                    label="Kind"
                    value={kind}
                    onValueChange={setKind}
                    chips={[
                        { value: 'all', label: 'All' },
                        { value: 'observed', label: `Observed ${String(counts('observed'))}` },
                        { value: 'analysis', label: `Analysis ${String(counts('analysis'))}` },
                    ]}
                />
                <SwitchField id="timeline-captures" label="Captures" checked={withCaptures} onCheckedChange={setWithCaptures} />
            </Toolbar>
            <Timeline events={all.map(({ at, ...event }) => ({ ...event, at: formatWhen(at) }))} />
        </Stack>
    )
}
