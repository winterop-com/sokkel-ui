import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { ServiceNotice } from '@winterop-com/sokkel-ui/ServiceNotice'
import { Toolbar } from '@winterop-com/sokkel-ui/Toolbar'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { useState } from 'react'

import { useNow } from '../clock'
import { holds, lineOf, noticesFor, stamp, type Notice } from '../sim/network'

type Shown = 'ongoing' | 'planned'

const OPERATORS = [
    { label: 'Tidevann trains', href: 'https://example.org/trains' },
    { label: 'Tidevann buses', href: 'https://example.org/buses' },
]

/** Whether a notice is under way now (or holds today), or still ahead. */
const ongoing = (notice: Notice, now: number) => notice.from <= now && (notice.to === null || notice.to >= now)

/** Every incident and every stretch of work on the lines: what is under way, and what is planned, searched by a station or a line. */
export function Traffic() {
    const now = useNow()
    const minute = Math.floor(now / 60) * 60
    const [shown, setShown] = useState<Shown>('ongoing')
    const [search, setSearch] = useState('')
    const notices = noticesFor(minute)
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const of = (which: Shown) => notices.filter((notice) => (which === 'ongoing') === ongoing(notice, minute))
    const listed = of(shown).filter((notice) =>
        words.every((word) =>
            `${notice.title} ${notice.stations.join(' ')} ${notice.lines.map((code) => `${code} ${lineOf(code)?.name ?? ''}`).join(' ')}`
                .toLowerCase()
                .includes(word),
        ),
    )
    return (
        <Stack gap="section">
            <PageHeader
                title="Traffic"
                count={`${String(of('ongoing').filter((notice) => holds(notice, minute)).length)} affecting trains now`}
            />
            <Toolbar>
                <Segmented
                    label="Notices shown"
                    value={shown}
                    onValueChange={setShown}
                    options={[
                        { value: 'ongoing', label: 'Ongoing', count: of('ongoing').length },
                        { value: 'planned', label: 'Planned', count: of('planned').length },
                    ]}
                />
                <SearchField value={search} onValueChange={setSearch} placeholder="Station or line" />
            </Toolbar>
            {listed.length === 0 ? (
                <Empty>
                    <EmptyHeader>
                        <EmptyTitle>No notices</EmptyTitle>
                        <EmptyDescription>
                            {words.length > 0 ? 'Nothing on the lines matches the search.' : 'Nothing to tell of here.'}
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <Stack gap="md">
                    {listed.map((notice) => (
                        <ServiceNotice
                            key={notice.id}
                            title={notice.title}
                            kind={notice.kind}
                            from={stamp(notice.from)}
                            to={notice.to === null ? undefined : stamp(notice.to)}
                            updated={stamp(notice.updated)}
                            lines={notice.lines.flatMap((code) => {
                                const line = lineOf(code)
                                return line === undefined ? [] : [{ code: line.code, hue: line.hue, name: line.name }]
                            })}
                            stations={notice.stations}
                            links={OPERATORS}
                        >
                            {notice.body}
                        </ServiceNotice>
                    ))}
                </Stack>
            )}
        </Stack>
    )
}
