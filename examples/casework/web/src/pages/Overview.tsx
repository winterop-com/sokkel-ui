import { ActivityList } from '@winterop-com/sokkel-ui/ActivityList'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { InlineEdit } from '@winterop-com/sokkel-ui/InlineEdit'
import { Columns, Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { PersonAvatar } from '@winterop-com/sokkel-ui/PersonAvatar'
import { Rating } from '@winterop-com/sokkel-ui/Rating'
import { Section } from '@winterop-com/sokkel-ui/Section'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { Stat } from '@winterop-com/sokkel-ui/Stat'
import { TagsField } from '@winterop-com/sokkel-ui/TagsField'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { cases, events, newId } from '../data'
import type { CaseView, Desk } from '../desk'
import { counted, formatAgo, formatDay } from '../format'
import { confidenceWord, ME, type CaseStatus } from '../model'

/** The tags every case uses, offered as one is typed. */
function tagSuggestions(desk: Desk): string[] {
    return [...new Set([...desk.cases.flatMap((row) => row.tags), ...desk.entities.flatMap((row) => row.tags)])].sort()
}

/**
 * A case at a glance: its question, its state, how sure its analysts are, its tags and who works it;
 * how much it holds, and what happened in it last.
 */
export function Overview({ view, desk }: { view: CaseView; desk: Desk }) {
    const row = view.row
    const unreviewed = view.captures.filter((capture) => !capture.reviewed).length
    const active = view.sources.filter((source) => source.active).length
    const latest = [...view.events].sort((a, b) => b.at - a.at).slice(0, 8)
    const setStatus = (status: CaseStatus) => {
        void cases.update(row.id, { status, updated: Date.now() })
        void events.insert([
            {
                id: newId('event'),
                case: row.id,
                kind: 'analysis',
                at: Date.now(),
                title: status === 'closed' ? 'Case closed' : status === 'review' ? 'Sent for review' : 'Case reopened',
                detail: `By ${ME}.`,
                tone: status === 'closed' ? 'succeeded' : status === 'review' ? 'waiting' : 'running',
            },
        ])
    }
    return (
        <Stack gap="page">
            <PageHeader
                title={
                    <InlineEdit
                        label="Name"
                        variant="title"
                        value={row.name}
                        validate={(name) => (name.trim() === '' ? 'Give the case a name.' : null)}
                        onSave={(name) => cases.update(row.id, { name: name.trim(), updated: Date.now() }).then(() => undefined)}
                    />
                }
                description={row.summary}
            />
            <Columns count={4} min="xs">
                <Stat variant="tile" label="Entities" value={view.entities.length} href={`#/cases/${row.id}/entities`} />
                <Stat
                    variant="tile"
                    label="Evidence"
                    value={view.captures.length}
                    note={unreviewed > 0 ? `${String(unreviewed)} not reviewed` : 'All reviewed'}
                    href={`#/cases/${row.id}/evidence`}
                />
                <Stat variant="tile" label="Findings" value={view.findings.length} href={`#/cases/${row.id}/report`} />
                <Stat
                    variant="tile"
                    label="Sources"
                    value={view.sources.length}
                    note={`${String(active)} collecting`}
                    href={`#/cases/${row.id}/sources`}
                />
            </Columns>
            <Columns count={2} min="md" align="start">
                <Section title="Case">
                    <Stack gap="lg">
                        <DescriptionList
                            items={[
                                {
                                    term: 'Status',
                                    value: (
                                        <Segmented<CaseStatus>
                                            size="sm"
                                            label="Status"
                                            value={row.status}
                                            onValueChange={setStatus}
                                            options={[
                                                { value: 'open', label: 'Open' },
                                                { value: 'review', label: 'In review' },
                                                { value: 'closed', label: 'Closed' },
                                            ]}
                                        />
                                    ),
                                },
                                {
                                    term: 'Confidence',
                                    value: (
                                        <Row gap="sm">
                                            <Rating
                                                label="Confidence"
                                                value={row.confidence}
                                                onValueChange={(confidence) =>
                                                    void cases.update(row.id, { confidence, updated: Date.now() })
                                                }
                                            />
                                            <span className="text-muted-foreground">{confidenceWord(row.confidence)}</span>
                                        </Row>
                                    ),
                                },
                                {
                                    term: 'Lead',
                                    value: (
                                        <Row gap="xs">
                                            <PersonAvatar name={row.lead} size="sm" />
                                            {row.lead}
                                        </Row>
                                    ),
                                },
                                {
                                    term: 'Analysts',
                                    value: (
                                        <Row gap="sm" wrap>
                                            {row.analysts.map((person) => (
                                                <Row key={person} gap="xs" inline>
                                                    <PersonAvatar name={person} size="sm" />
                                                    {person}
                                                </Row>
                                            ))}
                                        </Row>
                                    ),
                                },
                                { term: 'Opened', value: formatDay(row.opened), numeric: true },
                            ]}
                        />
                        <TagsField
                            id="case-tags"
                            label="Tags"
                            value={row.tags}
                            onValueChange={(tags) => void cases.update(row.id, { tags, updated: Date.now() })}
                            suggestions={tagSuggestions(desk)}
                        />
                    </Stack>
                </Section>
                <Section title="Latest" meta={counted(view.events.length, 'event')}>
                    <ActivityList
                        items={latest.map((event) => ({
                            id: event.id,
                            text: event.title,
                            when: formatAgo(event.at, desk.now),
                            tone:
                                event.tone === 'failed'
                                    ? 'critical'
                                    : event.tone === 'waiting'
                                      ? 'warning'
                                      : event.kind === 'analysis'
                                        ? 'good'
                                        : 'info',
                            ...(event.capture !== undefined
                                ? { action: { label: 'Open', onClick: () => navigate(`/cases/${row.id}/evidence/${event.capture ?? ''}`) } }
                                : event.entity !== undefined
                                  ? {
                                        action: {
                                            label: 'Open',
                                            onClick: () => navigate(`/cases/${row.id}/entities/${event.entity ?? ''}`),
                                        },
                                    }
                                  : {}),
                        }))}
                        head={false}
                        words={{ empty: 'Nothing has happened in the case yet.' }}
                    />
                </Section>
            </Columns>
        </Stack>
    )
}
