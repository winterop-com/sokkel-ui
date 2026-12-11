import { Agenda as AgendaList } from '@winterop-com/sokkel-ui/calendar/Agenda'
import { eventsOn } from '@winterop-com/sokkel-ui/calendar/events'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { Fill, Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageState } from '@winterop-com/sokkel-ui/PageState'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { Page } from '@winterop-com/sokkel-ui/Shell'
import { Toolbar, ToolbarTitle } from '@winterop-com/sokkel-ui/Toolbar'
import { useIsMobile } from '@winterop-com/sokkel-ui/hooks/use-mobile'
import { createStore, useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { addDays, format } from 'date-fns'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import type { ReactNode } from 'react'

import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { shownEvents, type Shown } from '../model'
import type { Settings } from '../settings'
import { calendarOf, type CalendarId, type EventRow } from '../sim/calendar'
import { dayKey } from '../sim/zones'

/** The days the agenda lists at once. */
const SPAN = 28

/** The days a search looks through. */
const SEARCH_SPAN = 365

/** The agenda's search, which the top bar's search hands its query to. */
export const agendaQuery = createStore('')

/** Whether an event matches every word of a query: its title, place, calendar or people. */
export function matches(row: EventRow, query: string): boolean {
    const text = [
        row.title,
        row.location ?? '',
        row.notes ?? '',
        calendarOf(row.calendar).name,
        row.organizer,
        ...row.guests.map((guest) => guest.name),
    ]
        .join(' ')
        .toLowerCase()
    return query
        .toLowerCase()
        .split(/\s+/)
        .filter((word) => word !== '')
        .every((word) => text.includes(word))
}

/**
 * The days ahead as one list, from the chosen day: four weeks at a time, each day with something
 * on it under its own head. A search looks through the coming year instead.
 */
export function Agenda({
    anchor,
    now,
    rows,
    hidden,
    options,
    renderDetail,
    openEvent,
    onOpenEventChange,
    onNew,
}: {
    anchor: Date
    now: Date
    rows: readonly EventRow[]
    hidden: readonly CalendarId[]
    options: Settings
    renderDetail: (event: Shown) => ReactNode
    openEvent: string | null
    onOpenEventChange: (id: string | null) => void
    onNew: () => void
}) {
    const phone = useIsMobile()
    const query = useStore(agendaQuery)
    const searching = query.trim() !== ''
    const span = searching ? SEARCH_SPAN : SPAN
    const last = addDays(anchor, span - 1)
    const found = rows.filter((row) => !searching || matches(row, query))
    const events = shownEvents(found, hidden, anchor, last, options.zone)
    const days = Array.from({ length: span }, (_, index) => addDays(anchor, index))
    const empty = days.every((day) => eventsOn(events, day).length === 0)
    const goTo = (day: Date) => navigate(`/agenda/${dayKey(day)}`)
    return (
        <Stack gap="none" className="h-full min-h-0">
            <Toolbar
                variant="pane"
                search={<SearchField value={query} onValueChange={agendaQuery.set} label="Search the agenda" shortcut={false} />}
                primary={{ id: 'new', label: 'New event', face: phone ? 'New' : undefined, icon: <Plus aria-hidden />, onSelect: onNew }}
            >
                <Button size="sm" variant="outline" onClick={() => goTo(now)}>
                    Today
                </Button>
                <Row gap="none">
                    <IconButton label="Previous four weeks" onClick={() => goTo(addDays(anchor, -SPAN))}>
                        <ChevronLeft aria-hidden />
                    </IconButton>
                    <IconButton label="Next four weeks" onClick={() => goTo(addDays(anchor, SPAN))}>
                        <ChevronRight aria-hidden />
                    </IconButton>
                </Row>
                <ToolbarTitle as="h1">
                    {searching || phone
                        ? `From ${format(anchor, phone ? 'd MMM' : 'd MMMM yyyy')}`
                        : `${format(anchor, 'd MMM')} - ${format(last, 'd MMM yyyy')}`}
                </ToolbarTitle>
            </Toolbar>
            <Fill scroll>
                <Page>
                    <PageState
                        loading={false}
                        empty={empty}
                        emptyMessage={searching ? `Nothing in the coming year matches "${query.trim()}".` : 'Nothing in these four weeks.'}
                    >
                        <AgendaList
                            days={days}
                            events={events}
                            now={now}
                            renderDetail={renderDetail}
                            openEvent={openEvent}
                            onOpenEventChange={onOpenEventChange}
                        />
                    </PageState>
                </Page>
            </Fill>
        </Stack>
    )
}
