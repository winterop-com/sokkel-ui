import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { DetectionGallery, type Sighting } from '@winterop-com/sokkel-ui/DetectionGallery'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { TagsField } from '@winterop-com/sokkel-ui/TagsField'
import { Toolbar } from '@winterop-com/sokkel-ui/Toolbar'
import { createStore, useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { detectionAt, detectionSpans } from '@winterop-com/sokkel-ui/lib/detections'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Card, CardContent } from '@winterop-com/sokkel-ui/primitives/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { History } from 'lucide-react'
import { useMemo } from 'react'

import { KEPT, LABEL_WORDS, marks, TAG_SUGGESTIONS } from '../data'
import { stillOf, viewOf } from '../feed'
import { formatAgo, formatClock } from '../format'
import { cameraOf, detectionsBetween, LABELS, type Label } from '../sim/world'
import { useWatch } from '../watch'
import { reviewCamera } from './Review'

/** One passage the finder saw, on one camera. */
interface Seen {
    id: string
    camera: string
    detection: string
    label: Label
    start: number
    end: number
    middle: number
    confidence: number | undefined
    box: { x: number; y: number; w: number; h: number } | undefined
}

const shownLabel = createStore<'all' | Label>('all', { key: 'sightings-label' })
const picked = createStore<string | undefined>(undefined)

/** What every recording camera's finder saw in the last half hour, newest first, with the tags people put on them. */
export function Sightings() {
    const watch = useWatch()
    const label = useStore(shownLabel)
    const chosen = useStore(picked)
    const minute = Math.floor(watch.now / 60) * 60
    const recording = watch.cameras.filter((row) => row.recordingSince !== null)
    const key = recording.map((row) => `${row.id}:${String(row.recordingSince)}`).join(' ')
    const seen = useMemo((): Seen[] => {
        const out: Seen[] = []
        for (const row of recording) {
            const view = viewOf(row.id)
            const from = Math.max(minute - KEPT, row.recordingSince ?? minute)
            const detections = detectionsBetween(row.id, view, from, minute, 1)
            for (const span of detectionSpans(detections, { hold: 1, gap: 2 })) {
                const detection = detections.find((one) => one.id === span.id)
                if (detection === undefined) continue
                const middle = Math.round((span.start + span.end) / 2)
                const box = detectionAt(detection, middle, { hold: 1, gap: 2 })
                out.push({
                    id: `${row.id}/${span.id}`,
                    camera: row.id,
                    detection: span.id,
                    label: detection.label as Label,
                    start: span.start,
                    end: span.end,
                    middle,
                    confidence: box?.confidence,
                    box,
                })
            }
        }
        return out.sort((a, b) => b.start - a.start)
    }, [key, minute])
    const alerted = new Set(watch.alerts.map((alert) => `${alert.camera}/${alert.detection}`))
    const listed = seen.filter((one) => label === 'all' || one.label === label)
    const sightings: Sighting[] = listed.slice(0, 120).map((one) => ({
        id: one.id,
        label: LABEL_WORDS[one.label].toLowerCase(),
        place: cameraOf(one.camera)?.name,
        when: formatClock(one.start),
        image: stillOf(one.camera, viewOf(one.camera), one.middle),
        box: one.box,
        confidence: one.confidence,
        alert: alerted.has(one.id),
    }))
    const sighting = seen.find((one) => one.id === chosen)
    const tags = watch.marks.find((mark) => mark.id === chosen)?.tags ?? []
    return (
        <Stack gap="section">
            <PageHeader title="Sightings" count={`${String(listed.length)} in the last half hour`} />
            <Toolbar>
                <Segmented
                    label="What was seen"
                    value={label}
                    onValueChange={(value) => shownLabel.set(value)}
                    options={[
                        { value: 'all', label: 'All', count: seen.length },
                        ...LABELS.map((each) => ({
                            value: each,
                            label: `${LABEL_WORDS[each]}s`,
                            count: seen.filter((one) => one.label === each).length,
                        })),
                    ]}
                />
            </Toolbar>
            {sighting !== undefined && (
                <Card size="sm">
                    <CardContent>
                        <Row gap="md" wrap className="items-start">
                            <DescriptionList
                                className="min-w-64 flex-1"
                                size="sm"
                                items={[
                                    { term: 'Seen', value: LABEL_WORDS[sighting.label] },
                                    { term: 'Camera', value: cameraOf(sighting.camera)?.name ?? sighting.camera },
                                    { term: 'When', value: `${formatClock(sighting.start)}, ${formatAgo(sighting.start, watch.now)}` },
                                    { term: 'For', value: `${String(Math.round(sighting.end - sighting.start))} seconds`, numeric: true },
                                    { term: 'Detection', value: sighting.detection, code: true },
                                ]}
                            />
                            <Stack gap="sm" className="min-w-64 flex-1">
                                <TagsField
                                    id="sighting-tags"
                                    label="Tags"
                                    value={tags}
                                    suggestions={TAG_SUGGESTIONS}
                                    max={6}
                                    normalize={(text) => text.trim().toLowerCase()}
                                    onValueChange={(next) => void marks.upsert(sighting.id, () => ({ tags: next }))}
                                />
                                <Row gap="sm">
                                    <Button size="sm" variant="outline" onClick={() => reviewCamera(sighting.camera, sighting.start)}>
                                        <History aria-hidden />
                                        Review
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => picked.set(undefined)}>
                                        Close
                                    </Button>
                                </Row>
                            </Stack>
                        </Row>
                    </CardContent>
                </Card>
            )}
            {sightings.length === 0 ? (
                <Empty>
                    <EmptyHeader>
                        <EmptyTitle>Nothing seen</EmptyTitle>
                        <EmptyDescription>No recording camera saw anything of this kind in the last half hour.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <DetectionGallery
                    sightings={sightings}
                    selected={chosen}
                    onSelect={(id) => picked.set(id === chosen ? undefined : id)}
                    min="sm"
                />
            )}
        </Stack>
    )
}
