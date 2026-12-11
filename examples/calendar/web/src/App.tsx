import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import type { PaletteGroup } from '@winterop-com/sokkel-ui/CommandPalette'
import { NotFound } from '@winterop-com/sokkel-ui/NotFound'
import { PageState } from '@winterop-com/sokkel-ui/PageState'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { Search, type SearchResult } from '@winterop-com/sokkel-ui/Search'
import { Shell } from '@winterop-com/sokkel-ui/Shell'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { SeriesScopeDialog, type SeriesScope } from '@winterop-com/sokkel-ui/calendar/SeriesScopeDialog'
import type { CalendarEventChange } from '@winterop-com/sokkel-ui/calendar/WeekGrid'
import { useOverlayRoute } from '@winterop-com/sokkel-ui/hooks/use-overlay-route'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import { Toaster, toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { addDays, addMinutes, format, startOfDay } from 'date-fns'
import { CalendarDays, CalendarPlus, Eye, EyeOff, ListTodo, Settings as SettingsIcon } from 'lucide-react'
import { useEffect, useState } from 'react'

import { savingNote, useCollection, useSaving } from 'tidevann-shared/backend'
import { APPEARANCE, settingsSection, useFrame } from 'tidevann-shared/frame'
import { TidevannMark } from 'tidevann-shared/mark'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { EventDialog, type NewAt } from './EventDialog'
import { changeTimes, deleteEvent, REPLY_WORDS, shownEvents, type Shown } from './model'
import { Agenda, agendaQuery, matches } from './pages/Agenda'
import { CalendarView, type GridView } from './pages/CalendarView'
import { Settings } from './pages/Settings'
import { Detail } from './parts'
import { setHidden, settings, shown as shownStore, VIEWS, type View } from './settings'
import { CALENDARS, calendarOf, events, serverNow, startAnswering } from './sim/calendar'
import { dayKey, dayOf, wallIn, zoneLabel } from './sim/zones'
import { CARRIED } from './themes'

/** The server's clock, moved on each half minute. */
function useServerNow(): Date {
    const [now, setNow] = useState(serverNow)
    useEffect(() => {
        const timer = window.setInterval(() => setNow(serverNow()), 30_000)
        return () => window.clearInterval(timer)
    }, [])
    return now
}

/** What stands over the page: an event made or edited, or the question a repeating event's change asks. */
type Dialog =
    | { kind: 'new'; at: NewAt }
    | { kind: 'edit'; event: Shown }
    | { kind: 'change'; event: Shown; start: Date; end: Date }
    | { kind: 'delete'; event: Shown }

const VIEW_LABELS: Record<View, string> = { day: 'Day', week: 'Week', month: 'Month', agenda: 'Agenda' }

/** The calendar inside the shell: the rail, the search, the view the route names, and the dialogs over it. */
function Calendar({ frame }: { frame: ReturnType<typeof useFrame> }) {
    const options = useStore(settings)
    const { hidden } = useStore(shownStore)
    const { rows, error } = useCollection(events)
    const saving = savingNote(useSaving())
    const moment = useServerNow()
    const now = wallIn(moment, options.zone)
    const today = startOfDay(now)
    const overlay = useOverlayRoute(frame.route, 'settings')
    const [first, second] = overlay.route
    const view = (first === undefined || first === '' ? options.defaultView : first) as View
    const anchor = second === undefined ? today : dayOf(second)
    const missing = !VIEWS.includes(view) || anchor === undefined || overlay.route.length > 2
    const [openEvent, setOpenEvent] = useState<string | null>(null)
    const [dialog, setDialog] = useState<Dialog | null>(null)
    const [query, setQuery] = useState('')
    // An event's popover gives way to Settings opened over the page.
    if (overlay.open && openEvent !== null) setOpenEvent(null)
    const [lastGrid, setLastGrid] = useState<GridView>(options.defaultView === 'agenda' ? 'week' : options.defaultView)
    if (view !== 'agenda' && VIEWS.includes(view) && view !== lastGrid) setLastGrid(view)

    useEffect(
        () =>
            startAnswering((row, guest) =>
                toast.add({ title: `${guest.name}: ${REPLY_WORDS[guest.reply]}`, description: row.title, timeout: 5000 }),
            ),
        [],
    )

    const day = anchor ?? today
    /** A new event on the day shown: from the next half hour when that day is today and inside the working hours, else from their start. */
    const newAt = (): NewAt => {
        const start = new Date(day)
        const inside = now.getHours() >= options.dayStart && now.getHours() < options.dayEnd - 1
        if (day.getTime() === today.getTime() && inside) {
            start.setHours(now.getHours(), now.getMinutes() < 30 ? 30 : 60, 0, 0)
        } else {
            start.setHours(options.dayStart, 0, 0, 0)
        }
        return { start, end: addMinutes(start, 60), allDay: false }
    }
    const openNew = (at: NewAt = newAt()) => {
        setOpenEvent(null)
        setDialog({ kind: 'new', at })
    }
    const change = ({ event, start, end }: CalendarEventChange<Shown>) => {
        if (event.row.repeat === null) void changeTimes(event, start, end, options.zone, 'this')
        else setDialog({ kind: 'change', event, start, end })
    }
    const askDelete = (event: Shown) => {
        setOpenEvent(null)
        if (event.row.repeat === null) void deleteEvent(event, 'this')
        else setDialog({ kind: 'delete', event })
    }
    const edit = (event: Shown) => {
        setOpenEvent(null)
        setDialog({ kind: 'edit', event })
    }
    const renderDetail = (event: Shown) => <Detail event={event} onEdit={edit} onDelete={askDelete} />
    const choose = (scope: SeriesScope) => {
        if (dialog?.kind === 'change') void changeTimes(dialog.event, dialog.start, dialog.end, options.zone, scope)
        if (dialog?.kind === 'delete') void deleteEvent(dialog.event, scope)
        setDialog(null)
    }

    /** The events whose words match, each at its next time from today (or its last, for one past), at most eight. */
    const search = (text: string) => {
        const found = (rows ?? []).filter((row) => matches(row, text))
        const results: SearchResult[] = []
        for (const row of found) {
            const ahead = shownEvents([row], [], today, addDays(today, 365), options.zone).sort(
                (a, b) => a.start.getTime() - b.start.getTime(),
            )
            const behind = shownEvents([row], [], addDays(today, -365), today, options.zone).sort(
                (a, b) => b.start.getTime() - a.start.getTime(),
            )
            const next = ahead.find((one) => one.end >= now) ?? behind[0]
            if (next === undefined) continue
            results.push({
                id: `${next.id}|${dayKey(next.start)}`,
                title: row.title,
                detail: `${calendarOf(row.calendar).name}, ${format(next.start, row.allDay ? 'EEE d MMM' : 'EEE d MMM, HH:mm')}`,
                icon: CalendarDays,
            })
        }
        results.sort((a, b) => (a.id.split('|')[1] ?? '').localeCompare(b.id.split('|')[1] ?? ''))
        return [{ kind: 'events', title: 'Events', results: results.slice(0, 8), total: results.length }]
    }

    const gridHref = `#/${lastGrid}/${dayKey(day)}`
    const groups: RailGroup[] = [
        {
            id: 'calendar',
            entries: [
                {
                    id: 'calendar',
                    label: 'Calendar',
                    icon: CalendarDays,
                    href: gridHref,
                    description: 'Day, week and month',
                    active: view !== 'agenda' && !missing,
                },
                {
                    id: 'agenda',
                    label: 'Agenda',
                    icon: ListTodo,
                    href: `#/agenda/${dayKey(day)}`,
                    description: 'The days ahead as lists',
                    active: view === 'agenda' && !missing,
                },
            ],
        },
        {
            id: 'system',
            entries: [{ id: 'settings', label: 'Settings', icon: SettingsIcon, href: '#/settings', description: 'Views, hours, look' }],
        },
    ]
    const palette: PaletteGroup[] = [
        {
            title: 'Calendar',
            commands: [
                { id: 'new-event', label: 'New event', icon: CalendarPlus, onSelect: () => openNew() },
                ...(['day', 'week', 'month'] as const).map((each) => ({
                    id: `view-${each}`,
                    label: `Show the ${each}`,
                    icon: CalendarDays,
                    onSelect: () => navigate(`/${each}/${dayKey(day)}`),
                })),
                {
                    id: 'today',
                    label: 'Go to today',
                    icon: CalendarDays,
                    onSelect: () => navigate(`/${view === 'agenda' ? 'agenda' : lastGrid}/${dayKey(today)}`),
                },
            ],
        },
        {
            title: 'Calendars',
            commands: CALENDARS.map((calendar) => {
                const off = hidden.includes(calendar.id)
                return {
                    id: `toggle-${calendar.id}`,
                    label: off ? `Show ${calendar.name}` : `Hide ${calendar.name}`,
                    icon: off ? Eye : EyeOff,
                    onSelect: () => setHidden(calendar.id, !off),
                }
            }),
        },
        ...placeCommands(groups, (href) => navigate(href.slice(1)), { title: 'Go to' }),
        ...frame.palette,
    ]

    const shared = {
        now,
        rows: rows ?? [],
        hidden,
        options,
        renderDetail,
        openEvent,
        onOpenEventChange: setOpenEvent,
        onNew: () => openNew(),
    }
    const page =
        missing || anchor === undefined ? (
            <NotFound />
        ) : rows === undefined || error !== undefined ? (
            <PageState loading={rows === undefined && error === undefined} error={error}>
                {null}
            </PageState>
        ) : view === 'agenda' ? (
            <Agenda {...shared} anchor={anchor} />
        ) : (
            <CalendarView {...shared} view={view} anchor={anchor} onChange={change} onCreate={openNew} />
        )

    return (
        <>
            <Shell
                palette={palette}
                paletteFilter="terms"
                desktop={frame.desktop}
                route={overlay.route.join('/')}
                rail={
                    <Rail
                        mark={<TidevannMark />}
                        markHref="#/"
                        name="Calendar"
                        groups={groups}
                        foot={
                            <AccountMenu
                                name="ada"
                                where="tidevann.example.org"
                                onSettings={() => navigate('/settings')}
                                onAppearance={() => navigate(APPEARANCE)}
                            />
                        }
                    />
                }
                top={
                    <TopBar
                        trail={[{ label: 'Calendar', href: '#/' }, { label: missing ? 'Not found' : VIEW_LABELS[view] }]}
                        search={
                            <Search
                                query={query}
                                onQueryChange={setQuery}
                                search={search}
                                onOpen={(result) => {
                                    const [id, key] = result.id.split('|')
                                    setQuery('')
                                    navigate(`/day/${key ?? dayKey(today)}`)
                                    setOpenEvent(id ?? null)
                                }}
                                onSeeAll={(text) => {
                                    setQuery('')
                                    agendaQuery.set(text)
                                    navigate(`/agenda/${dayKey(today)}`)
                                }}
                                words={{ placeholder: 'Search events' }}
                            />
                        }
                    />
                }
                foot={
                    <StatusLine live={saving.live} tone={saving.tone} note={saving.note}>
                        <StatusItem label="time zone">{zoneLabel(options.zone)}</StatusItem>
                        <StatusItem label="calendars shown">{`${String(CALENDARS.length - hidden.length)} of ${String(CALENDARS.length)}`}</StatusItem>
                    </StatusLine>
                }
            >
                {page}
            </Shell>
            {overlay.open && (
                <Settings
                    options={options}
                    appearance={frame.appearance}
                    themes={frame.themes}
                    section={settingsSection(frame.route)}
                    onClose={overlay.close}
                />
            )}
            {(dialog?.kind === 'new' || dialog?.kind === 'edit') && (
                <EventDialog
                    key={dialog.kind === 'edit' ? dialog.event.id : 'new'}
                    editing={dialog.kind === 'edit' ? dialog.event : undefined}
                    at={dialog.kind === 'new' ? dialog.at : undefined}
                    zone={options.zone}
                    weekStartsOn={options.weekStartsOn}
                    today={today}
                    onClose={() => setDialog(null)}
                />
            )}
            {(dialog?.kind === 'change' || dialog?.kind === 'delete') && (
                <SeriesScopeDialog
                    open
                    onOpenChange={(open) => !open && setDialog(null)}
                    action={dialog.kind}
                    event={dialog.event.title}
                    onSelect={choose}
                />
            )}
        </>
    )
}

export function App() {
    const frame = useFrame(CARRIED)
    return (
        <TooltipProvider>
            <Toaster>
                <Calendar frame={frame} />
            </Toaster>
            {frame.dialogs}
        </TooltipProvider>
    )
}
