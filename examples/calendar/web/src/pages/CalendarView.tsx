import { DayAgenda } from '@winterop-com/sokkel-ui/calendar/DayAgenda'
import { DayStrip } from '@winterop-com/sokkel-ui/calendar/DayStrip'
import { weekOf } from '@winterop-com/sokkel-ui/calendar/events'
import { MiniMonth } from '@winterop-com/sokkel-ui/calendar/MiniMonth'
import { MonthGrid, monthDays } from '@winterop-com/sokkel-ui/calendar/MonthGrid'
import { WeekGrid, type CalendarEventChange, type CalendarSlot } from '@winterop-com/sokkel-ui/calendar/WeekGrid'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { Fill, Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SubNav } from '@winterop-com/sokkel-ui/SubNav'
import { Toolbar, ToolbarTitle } from '@winterop-com/sokkel-ui/Toolbar'
import { useIsMobile } from '@winterop-com/sokkel-ui/hooks/use-mobile'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { addDays, addMonths, addWeeks, endOfMonth, format, isSameMonth, startOfMonth } from 'date-fns'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { mayChange, shownEvents, type Shown } from '../model'
import { CalendarToggles } from '../parts'
import type { Settings } from '../settings'
import type { CalendarId, EventRow } from '../sim/calendar'
import { dayKey, momentOf, zoneLabel, zoneOffset } from '../sim/zones'

export type GridView = 'day' | 'week' | 'month'

/** The days a week view shows: the whole week, or its weekdays alone. */
function weekDays(anchor: Date, options: Settings): Date[] {
    const week = weekOf(anchor, options.weekStartsOn)
    return options.weekends ? week : week.filter((day) => day.getDay() !== 0 && day.getDay() !== 6)
}

/** The title over a view: the day, the week's first and last days, or the month. */
function titleOf(view: GridView, anchor: Date, days: readonly Date[], phone: boolean): string {
    if (view === 'month') return format(anchor, phone ? 'MMM yyyy' : 'MMMM yyyy')
    if (view === 'day' || phone) return format(anchor, phone ? 'EEE d MMM' : 'EEEE d MMMM yyyy')
    const first = days[0] ?? anchor
    const last = days[days.length - 1] ?? anchor
    return isSameMonth(first, last)
        ? `${format(first, 'd')} - ${format(last, 'd MMMM yyyy')}`
        : `${format(first, 'd MMM')} - ${format(last, 'd MMM yyyy')}`
}

/**
 * The calendar's day, week and month: the mini month and the calendars beside the grid, the way
 * through the days above it, and the grid whose events open, drag and resize. On a phone the day
 * and the week are the week's strip of days over the chosen day's list.
 */
export function CalendarView({
    view,
    anchor,
    now,
    rows,
    hidden,
    options,
    renderDetail,
    openEvent,
    onOpenEventChange,
    onChange,
    onNew,
    onCreate,
}: {
    view: GridView
    anchor: Date
    now: Date
    rows: readonly EventRow[]
    hidden: readonly CalendarId[]
    options: Settings
    renderDetail: (event: Shown) => ReactNode
    openEvent: string | null
    onOpenEventChange: (id: string | null) => void
    onChange: (change: CalendarEventChange<Shown>) => void
    onNew: () => void
    /** Opens a new event on the stretch pressed or dragged on empty time. */
    onCreate: (slot: CalendarSlot) => void
}) {
    const phone = useIsMobile()
    const [mini, setMini] = useState(anchor)
    const [shownMonth, setShownMonth] = useState(anchor)
    // The mini month follows the day chosen elsewhere, and keeps a month leafed to by its own arrows.
    if (shownMonth.getTime() !== anchor.getTime()) {
        setShownMonth(anchor)
        setMini(anchor)
    }
    const days = view === 'day' ? [anchor] : weekDays(anchor, options)
    const month = monthDays(anchor, options.weekStartsOn)
    const from = view === 'month' || phone ? (month[0] ?? anchor) : (days[0] ?? anchor)
    const to = view === 'month' || phone ? (month[month.length - 1] ?? anchor) : (days[days.length - 1] ?? anchor)
    const events = shownEvents(rows, hidden, addDays(from, -7), addDays(to, 7), options.zone)
    const marked = shownEvents(rows, hidden, startOfMonth(mini), endOfMonth(mini), options.zone).map((event) => event.start)
    const goTo = (to: GridView, day: Date) => navigate(`/${to}/${dayKey(day)}`)
    const step = (by: number) =>
        goTo(view, view === 'day' ? addDays(anchor, by) : view === 'week' ? addWeeks(anchor, by) : addMonths(anchor, by))
    const canChange = (event: Shown) => mayChange(event.row)
    const shared = {
        now,
        renderDetail,
        openEvent,
        onOpenEventChange,
        onEventMove: onChange,
        onEventResize: onChange,
        canChange,
        onCreateEvent: onCreate,
    }
    const second = options.secondZone !== '' && options.secondZone !== options.zone ? options.secondZone : undefined
    // The second zone's offset at noon on the first day shown.
    const noon = new Date(days[0] ?? anchor)
    noon.setHours(12, 0, 0, 0)
    const secondZone =
        second === undefined
            ? undefined
            : { label: zoneLabel(second), offset: zoneOffset(momentOf(noon, options.zone), options.zone, second) }

    let grid: ReactNode
    if (phone) {
        grid = (
            <Fill scroll>
                {view === 'month' ? (
                    <MonthGrid
                        month={anchor}
                        events={events}
                        now={now}
                        selected={anchor}
                        weekStartsOn={options.weekStartsOn}
                        onSelectDay={(day) => goTo('month', day)}
                        className="h-80 shrink-0 border-b border-border"
                    />
                ) : (
                    <DayStrip
                        days={weekOf(anchor, options.weekStartsOn)}
                        value={anchor}
                        today={now}
                        onValueChange={(day) => goTo(view, day)}
                        className="shrink-0 border-b border-border px-2 py-2"
                    />
                )}
                <DayAgenda
                    day={anchor}
                    events={events}
                    now={now}
                    renderDetail={renderDetail}
                    openEvent={openEvent}
                    onOpenEventChange={onOpenEventChange}
                />
            </Fill>
        )
    } else if (view === 'month') {
        grid = (
            <MonthGrid
                {...shared}
                month={anchor}
                events={events}
                weekStartsOn={options.weekStartsOn}
                onSelectDay={(day) => goTo('day', day)}
                onMore={(day) => goTo('day', day)}
                className="flex-1"
            />
        )
    } else {
        grid = (
            <WeekGrid
                {...shared}
                days={days}
                events={events}
                scrollToHour={options.dayStart}
                workingHours={{ start: options.dayStart, end: options.dayEnd }}
                zoneLabel={second === undefined ? undefined : zoneLabel(options.zone)}
                secondZone={secondZone}
                onSelectDay={(day) => goTo('day', day)}
                className="flex-1"
            />
        )
    }

    const noun = view === 'day' ? 'day' : view === 'week' ? 'week' : 'month'
    return (
        <Row gap="none" align="stretch" className="h-full min-h-0">
            <SubNav label="Calendars" from="lg">
                <Stack gap="xl">
                    <MiniMonth
                        month={mini}
                        onMonthChange={setMini}
                        value={anchor}
                        onValueChange={(day) => goTo(view === 'month' ? 'day' : view, day)}
                        now={now}
                        weekStartsOn={options.weekStartsOn}
                        range={view === 'week' ? { start: days[0] ?? anchor, end: days[days.length - 1] ?? anchor } : undefined}
                        marked={marked}
                    />
                    <CalendarToggles />
                </Stack>
            </SubNav>
            <Stack gap="none" className="min-w-0 flex-1">
                <Toolbar
                    variant="pane"
                    primary={{
                        id: 'new',
                        label: 'New event',
                        face: phone ? 'New' : undefined,
                        icon: <Plus aria-hidden />,
                        onSelect: onNew,
                    }}
                    end={
                        <Segmented<GridView>
                            label="View"
                            value={view}
                            options={[
                                { value: 'day', label: 'Day' },
                                { value: 'week', label: 'Week' },
                                { value: 'month', label: 'Month' },
                            ]}
                            onValueChange={(next) => goTo(next, anchor)}
                        />
                    }
                >
                    <Button size="sm" variant="outline" onClick={() => goTo(view, now)}>
                        Today
                    </Button>
                    <Row gap="none">
                        <IconButton label={`Previous ${noun}`} onClick={() => step(-1)}>
                            <ChevronLeft aria-hidden />
                        </IconButton>
                        <IconButton label={`Next ${noun}`} onClick={() => step(1)}>
                            <ChevronRight aria-hidden />
                        </IconButton>
                    </Row>
                    <ToolbarTitle as="h1">{titleOf(view, anchor, days, phone)}</ToolbarTitle>
                </Toolbar>
                {grid}
            </Stack>
        </Row>
    )
}
