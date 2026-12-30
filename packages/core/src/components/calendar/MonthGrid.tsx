'use client'

import { differenceInCalendarDays, isSameDay, isSameMonth } from 'date-fns'
import {
    Fragment,
    useId,
    useRef,
    useState,
    type MouseEvent as ReactMouseEvent,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
} from 'react'

import { cn } from '../../lib/cn'
import { dateTimeWriter } from '../../lib/dates'
import { KIND_WASH } from '../../lib/kind'
import { useLocale, useWords } from '../../lib/words'
import type { CalendarEventDrag } from './calendar-drag'
import { movedBy, resizedBy, type CalendarEventChange } from './event-change'
import { useCalendarDrag, useEventKeys } from './event-keys'
import { EventPopover, useOpenEvent } from './EventPopover'
import { CALENDAR_PART, eventsOn, type CalendarEvent, type CalendarSlot, type CalendarWords } from './events'
import { followPress } from './follow-press'
import { Dot } from '../Dot'
import { monthDays } from './MonthGrid.shared'

export { monthDays } from './MonthGrid.shared'

export type { CalendarEventChange } from './event-change'
export type { CalendarSlot } from './events'

export interface MonthGridProps<E extends CalendarEvent> {
    month: Date
    events: readonly E[]
    now?: Date
    /** The chosen day. It has a mark on a phone, where the user presses a day to see its events. */
    selected?: Date
    /** The maximum number of events in a day. A line then gives the number of the others. */
    max?: number
    weekStartsOn?: 0 | 1
    renderDetail?: (event: E) => ReactNode
    openEvent?: string | null
    onOpenEventChange?: (id: string | null) => void
    onSelectEvent?: (event: E) => void
    onSelectDay?: (day: Date) => void
    onMore?: (day: Date) => void
    /**
     * Called when the user drags an event to another day, or moves it with Alt and the arrows. Left
     * and right move it by a day, and up and down by a week. The change gives the new start and end,
     * with the same times and length.
     */
    onEventMove?: (change: CalendarEventChange<E>) => void
    /** Called when the user drags the last day of an event by its right end, or moves it with Alt, Shift and the arrows. */
    onEventResize?: (change: CalendarEventChange<E>) => void
    /** Whether the user can move and resize an event. Without it, the user can change every event. */
    canChange?: (event: E) => boolean
    /**
     * Called when the user presses an empty part of a day, or drags across days, for a new all-day
     * event. The slot gives the first and last day. On a phone, a press on the day chooses the day.
     */
    onCreateEvent?: (slot: CalendarSlot) => void
    className?: string
    words?: Partial<CalendarWords>
}

/**
 * A month as a grid of days, each with its events in order. An all-day event is a bar. A timed event
 * is a dot, the time and the title. A day with more than `max` events shows the first ones and the
 * number of the others, and a press on that number calls `onMore`. Days outside the month are faint,
 * and today has the accent color.
 *
 * Below the `md` breakpoint, a day is too narrow for titles, so it shows one dot for each event. The
 * full day is then the control, and a press on it calls `onSelectDay`.
 *
 * With `onEventMove`, the user drags an event to another day, and the days that it would cover have a
 * light ground. With `onEventResize`, the user drags the last day of an event by its right end. From
 * the keyboard, Alt with the arrows moves the focused event, by a day sideways or by a week up and
 * down. With Shift also, it moves the last day. The drag engine loads only for a grid that moves its
 * events.
 *
 * With `onCreateEvent`, an empty part of a day makes a new event, at the `md` breakpoint and wider. A
 * press gives that day. A drag across days gives the first and last day, and puts a light ground on
 * the days. The number of the day is then the control that calls `onSelectDay`.
 */
export function MonthGrid<E extends CalendarEvent>({
    month,
    events,
    now,
    selected,
    max = 3,
    weekStartsOn = 1,
    renderDetail,
    openEvent,
    onOpenEventChange,
    onSelectEvent,
    onSelectDay,
    onMore,
    onEventMove,
    onEventResize,
    canChange,
    onCreateEvent,
    className,
    words: given,
}: MonthGridProps<E>) {
    const words = useWords(CALENDAR_PART, given)
    const dayName = dateTimeWriter(useLocale(), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    const root = useRef<HTMLDivElement>(null)
    const [open, setOpen] = useOpenEvent(openEvent, onOpenEventChange)
    const days = monthDays(month, weekStartsOn)
    const weeks = days.length / 7
    const kind = useId()
    const layer = useCalendarDrag(onEventMove !== undefined)
    const keys = useEventKeys({ view: 'month', step: 15, words, canChange, onEventMove, onEventResize, root })
    const [resizing, setResizing] = useState<CalendarEventChange<E> | null>(null)
    const [landing, setLanding] = useState<{ id: string; shift: number } | null>(null)
    const [draft, setDraft] = useState<{ from: number; to: number } | null>(null)
    // A click after a drawn stretch was put back with Escape, which makes nothing.
    const unclick = useRef(false)
    const shown =
        resizing === null
            ? events
            : events.map((event) => (event.id === resizing.event.id ? { ...event, start: resizing.start, end: resizing.end } : event))
    const indexOf = (date: Date) => differenceInCalendarDays(date, days[0])
    const moved = landing === null ? undefined : events.find((event) => event.id === landing.id)
    /** Whether the day at `index` lies under where the carried event would land. */
    const covered = (index: number) =>
        moved !== undefined &&
        landing !== null &&
        index >= indexOf(moved.start) + landing.shift &&
        index <= indexOf(moved.end) + landing.shift

    /** The day under a point, by its index, or undefined. */
    const dayAt = (point: { x: number; y: number }) => {
        const cell = document.elementFromPoint(point.x, point.y)?.closest<HTMLElement>('[data-calendar-day]')
        return cell?.dataset.calendarDay === undefined ? undefined : Number(cell.dataset.calendarDay)
    }
    const slotOf = (from: number, to: number): CalendarSlot => ({
        start: days[Math.min(from, to)],
        end: days[Math.max(from, to)],
        allDay: true,
    })
    /** Whether a press landed on a control, such as an event, rather than on the day's empty room. */
    const onControl = (target: EventTarget) => target instanceof Element && target.closest('button, a, [role="button"]') !== null
    /** Follows a mouse press on a day's empty room across days, washing them, and hears them when let go. */
    const pressDay = (index: number) => (press: ReactPointerEvent<HTMLElement>) => {
        unclick.current = false
        if (onCreateEvent === undefined || press.pointerType === 'touch' || onControl(press.target)) return
        let moved = false
        const stretch = (point: { x: number; y: number }) => {
            const to = dayAt(point)
            return to === undefined ? null : { from: Math.min(index, to), to: Math.max(index, to) }
        }
        followPress(
            press,
            'default',
            (point) => {
                moved = true
                setDraft(stretch(point))
            },
            (point) => {
                setDraft(null)
                if (point === null) {
                    unclick.current = moved
                    return
                }
                const covers = stretch(point)
                if (covers !== null) onCreateEvent(slotOf(covers.from, covers.to))
            },
        )
    }
    const clickDay = (index: number) => (click: ReactMouseEvent<HTMLElement>) => {
        if (onCreateEvent === undefined || onControl(click.target) || unclick.current) {
            unclick.current = false
            return
        }
        onCreateEvent(slotOf(index, index))
    }
    const drafted = (index: number) => draft !== null && index >= draft.from && index <= draft.to

    /** Follows a press on an event's right end and hears the last day it gives. */
    const resize = (event: E) => (press: ReactPointerEvent<HTMLElement>) => {
        const changeAt = (point: { x: number; y: number }) => {
            const cell = document.elementFromPoint(point.x, point.y)?.closest<HTMLElement>('[data-calendar-day]')
            const index = cell?.dataset.calendarDay === undefined ? undefined : Number(cell.dataset.calendarDay)
            return index === undefined ? undefined : resizedBy(event, index - indexOf(event.end))
        }
        followPress(
            press,
            'col-resize',
            (point) => {
                const change = changeAt(point)
                if (change !== undefined) setResizing(change)
            },
            (point) => {
                setResizing(null)
                const change = point === null ? undefined : changeAt(point)
                if (change !== undefined && change.end.getTime() !== event.end.getTime()) onEventResize?.(change)
            },
        )
    }
    const changes = (event: E) => keys.changes(event)
    /** The event's chip, dragged when the grid moves events and the engine is here. */
    const dragged = (event: E, day: number, preview: () => ReactNode, draw: (drag: CalendarEventDrag | undefined) => ReactNode) =>
        layer !== undefined && onEventMove !== undefined && changes(event) ? (
            <layer.CalendarDragEvent kind={kind} id={event.id} day={day} label={event.title} preview={preview}>
                {draw}
            </layer.CalendarDragEvent>
        ) : (
            draw(undefined)
        )

    const view = (
        <div ref={root} className={cn('flex min-h-0 flex-col', className)}>
            <div className="grid shrink-0 grid-cols-7 border-b border-border">
                {days.slice(0, 7).map((day) => (
                    <div key={day.toISOString()} className="px-2 py-2 text-xs text-muted-foreground max-md:text-center">
                        {words.weekday(day)}
                    </div>
                ))}
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-7" style={{ gridTemplateRows: `repeat(${weeks}, minmax(0, 1fr))` }}>
                {days.map((day, index) => {
                    const inMonth = isSameMonth(day, month)
                    const today = now !== undefined && isSameDay(day, now)
                    const chosen = selected !== undefined && isSameDay(day, selected)
                    const all = eventsOn(shown, day)
                    const listed = all.length > max ? all.slice(0, max - 1) : all
                    const hidden = all.length - listed.length
                    const cell = (ref?: (element: HTMLElement | null) => void) => (
                        <div
                            key={day.toISOString()}
                            ref={ref}
                            data-calendar-day={index}
                            data-over={covered(index) || undefined}
                            data-creates={onCreateEvent === undefined ? undefined : true}
                            onPointerDown={onCreateEvent === undefined ? undefined : pressDay(index)}
                            onClick={onCreateEvent === undefined ? undefined : clickDay(index)}
                            aria-current={today ? 'date' : undefined}
                            className={cn(
                                'relative flex min-h-0 min-w-0 flex-col gap-0.5 overflow-hidden border-border p-1',
                                index % 7 !== 0 && 'border-l',
                                index >= 7 && 'border-t',
                                !inMonth && 'bg-muted/40 dark:bg-muted/20',
                                chosen && 'max-md:bg-accent',
                                (covered(index) || drafted(index)) && 'bg-primary/5 outline-2 -outline-offset-2 outline-ring outline-solid',
                            )}
                        >
                            {onSelectDay !== undefined && (
                                <button
                                    type="button"
                                    aria-label={dayName.format(day)}
                                    className={cn(
                                        'absolute inset-0 z-0 outline-none focus-visible:ring-focus focus-visible:ring-ring focus-visible:ring-inset',
                                        onCreateEvent !== undefined && 'md:hidden',
                                    )}
                                    onClick={() => onSelectDay(day)}
                                />
                            )}
                            <span
                                className={cn(
                                    'pointer-events-none relative flex size-6 shrink-0 items-center justify-center self-start rounded-full text-xs tabular-nums max-md:self-center',
                                    !inMonth && 'text-faint',
                                    today && 'bg-primary font-medium text-primary-foreground',
                                    onCreateEvent !== undefined && onSelectDay !== undefined && 'md:hidden',
                                )}
                            >
                                {words.dayNumber(day)}
                            </span>
                            {onCreateEvent !== undefined && onSelectDay !== undefined && (
                                <button
                                    type="button"
                                    aria-label={dayName.format(day)}
                                    className={cn(
                                        'relative flex size-6 shrink-0 items-center justify-center self-start rounded-full text-xs tabular-nums outline-none hover:bg-hover focus-visible:ring-focus focus-visible:ring-ring max-md:hidden',
                                        !inMonth && 'text-faint',
                                        today && 'bg-primary font-medium text-primary-foreground hover:bg-primary',
                                    )}
                                    onClick={() => onSelectDay(day)}
                                >
                                    {words.dayNumber(day)}
                                </button>
                            )}
                            <div className="relative flex flex-col gap-0.5 max-md:hidden">
                                {listed.map((event) => {
                                    const look = cn(
                                        'flex h-5 min-w-0 items-center gap-1.5 rounded-sm px-1.5 text-left text-xs',
                                        event.allDay === true ? cn('font-medium', KIND_WASH[event.color ?? 'blue']) : 'hover:bg-hover',
                                        event.muted === true && 'opacity-60',
                                    )
                                    const face = (
                                        <>
                                            {event.allDay !== true && (
                                                <>
                                                    <Dot kind={event.color ?? 'blue'} size="sm" />
                                                    <span className="shrink-0 text-muted-foreground tabular-nums">
                                                        {words.time(event.start)}
                                                    </span>
                                                </>
                                            )}
                                            <span className="truncate">{event.title}</span>
                                        </>
                                    )
                                    return (
                                        <Fragment key={event.id}>
                                            {dragged(
                                                event,
                                                index,
                                                () => (
                                                    <div className={cn(look, 'h-full bg-card')}>{face}</div>
                                                ),
                                                (drag) => (
                                                    <EventPopover
                                                        event={event}
                                                        open={open === event.id}
                                                        onOpenChange={(next) => setOpen(next ? event.id : null)}
                                                        detail={renderDetail}
                                                        onSelect={onSelectEvent}
                                                        trigger={
                                                            changes(event)
                                                                ? {
                                                                      ref: drag?.ref,
                                                                      ...drag?.press,
                                                                      'data-event-id': event.id,
                                                                      onKeyDown: keys.keyDown(event),
                                                                      'aria-keyshortcuts':
                                                                          'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight',
                                                                      'aria-description': words.changeKeys,
                                                                  }
                                                                : undefined
                                                        }
                                                        className={cn(
                                                            look,
                                                            'relative data-open:ring-2 data-open:ring-ring',
                                                            !inMonth && 'opacity-70',
                                                            drag !== undefined && 'touch-manipulation select-none',
                                                            drag?.dragging === true && 'opacity-40',
                                                        )}
                                                    >
                                                        {face}
                                                        {onEventResize !== undefined && changes(event) && isSameDay(event.end, day) && (
                                                            <span
                                                                aria-hidden
                                                                data-no-drag
                                                                onPointerDown={resize(event)}
                                                                className="absolute inset-y-0 right-0 w-1.5 cursor-col-resize touch-none"
                                                            />
                                                        )}
                                                    </EventPopover>
                                                ),
                                            )}
                                        </Fragment>
                                    )
                                })}
                                {hidden > 0 && (
                                    <button
                                        type="button"
                                        className="flex h-5 items-center rounded-sm px-1.5 text-left text-xs font-medium text-muted-foreground hover:bg-hover hover:text-foreground"
                                        onClick={() => onMore?.(day)}
                                    >
                                        {words.more(hidden)}
                                    </button>
                                )}
                            </div>
                            {all.length > 0 && (
                                <div className="pointer-events-none relative flex flex-wrap justify-center gap-0.5 md:hidden">
                                    {all.slice(0, 4).map((event) => (
                                        <Dot key={event.id} kind={event.color ?? 'blue'} size="sm" />
                                    ))}
                                </div>
                            )}
                        </div>
                    )
                    return layer === undefined ? (
                        cell()
                    ) : (
                        <layer.CalendarDay key={day.toISOString()} kind={kind} index={index} label={dayName.format(day)}>
                            {cell}
                        </layer.CalendarDay>
                    )
                })}
            </div>
            {keys.live}
        </div>
    )

    if (layer === undefined) return view
    return (
        <layer.CalendarDragArea
            kind={kind}
            onMove={(carry) => {
                const shift = carry.over === null ? null : carry.over - carry.value.day
                setLanding((last) =>
                    shift === null ? null : last?.id === carry.value.id && last.shift === shift ? last : { id: carry.value.id, shift },
                )
            }}
            onEnd={(carry) => {
                setLanding(null)
                const event = events.find((each) => each.id === carry.value.id)
                const shift = carry.over === null ? 0 : carry.over - carry.value.day
                if (event !== undefined && shift !== 0) onEventMove?.(movedBy(event, shift))
            }}
            onCancel={() => setLanding(null)}
        >
            {view}
        </layer.CalendarDragArea>
    )
}
