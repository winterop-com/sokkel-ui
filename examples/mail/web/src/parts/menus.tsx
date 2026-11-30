import { DateTimeField } from '@winterop-com/sokkel-ui/DateTimeField'
import { DialogShell } from '@winterop-com/sokkel-ui/DialogShell'
import { Dot } from '@winterop-com/sokkel-ui/Dot'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
    DropdownMenuTrigger,
} from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { AlarmClockOff, CalendarClock, Clock, Tag } from 'lucide-react'
import { useState } from 'react'

import { snooze, snoozeTimes, toggleLabel, unsnooze } from '../actions'
import { LABELS, type Thread } from '../data'
import { aheadTime } from '../format'

/** A moment as the date and time field holds it, `YYYY-MM-DDTHH:mm`, in the reader's own zone. */
function local(at: number): string {
    const day = new Date(at)
    const two = (value: number) => String(value).padStart(2, '0')
    return `${String(day.getFullYear())}-${two(day.getMonth() + 1)}-${two(day.getDate())}T${two(day.getHours())}:${two(day.getMinutes())}`
}

/** Snoozes the conversations until a moment picked from the usual ones or in a dialog; offers to wake them when they sleep. */
export function SnoozeMenu({ ids, sleeping, onDone }: { ids: readonly string[]; sleeping: boolean; onDone?: () => void }) {
    const [picking, setPicking] = useState(false)
    const now = Date.now()
    const [picked, setPicked] = useState<string | null>(() => local(now + 86_400_000))
    const pickedAt = picked === null ? Number.NaN : new Date(picked).getTime()
    const ahead = Number.isFinite(pickedAt) && pickedAt > now
    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger
                    render={
                        <IconButton label="Snooze" disabled={ids.length === 0}>
                            <Clock aria-hidden />
                        </IconButton>
                    }
                />
                <DropdownMenuContent align="start" className="w-64">
                    <DropdownMenuGroup>
                        <DropdownMenuLabel>Snooze until</DropdownMenuLabel>
                        {snoozeTimes(now).map((time) => (
                            <DropdownMenuItem
                                key={time.id}
                                onClick={() => {
                                    snooze(ids, time.at)
                                    onDone?.()
                                }}
                            >
                                {time.label}
                                <DropdownMenuShortcut>{aheadTime(time.at, now)}</DropdownMenuShortcut>
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setPicking(true)}>
                        <CalendarClock aria-hidden />
                        Pick a date and time
                    </DropdownMenuItem>
                    {sleeping && (
                        <DropdownMenuItem
                            onClick={() => {
                                unsnooze(ids)
                                onDone?.()
                            }}
                        >
                            <AlarmClockOff aria-hidden />
                            Unsnooze
                        </DropdownMenuItem>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
            <DialogShell
                open={picking}
                onOpenChange={setPicking}
                width="sm"
                title="Snooze until"
                confirm={{
                    label: 'Snooze',
                    why: ahead ? undefined : 'Pick a moment still to come.',
                    onConfirm: () => {
                        if (!ahead) return
                        snooze(ids, pickedAt)
                        setPicking(false)
                        onDone?.()
                    },
                }}
            >
                <DateTimeField
                    id="snooze-until"
                    label="When it comes back"
                    clock={24}
                    step={30}
                    value={picked}
                    onValueChange={setPicked}
                    min={local(now)}
                    required
                    help="It leaves the inbox until then, and comes back unread."
                />
            </DialogShell>
        </>
    )
}

/** Puts labels on the conversations or takes them off, each label ticked when every one wears it. */
export function LabelMenu({ all, ids }: { all: readonly Thread[]; ids: readonly string[] }) {
    const chosen = all.filter((thread) => ids.includes(thread.id))
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <IconButton label="Label" disabled={ids.length === 0}>
                        <Tag aria-hidden />
                    </IconButton>
                }
            />
            <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuGroup>
                    <DropdownMenuLabel>Labels</DropdownMenuLabel>
                    {LABELS.map((label) => (
                        <DropdownMenuCheckboxItem
                            key={label.id}
                            checked={chosen.length > 0 && chosen.every((thread) => thread.labels.includes(label.id))}
                            onCheckedChange={() => toggleLabel(all, ids, label.id)}
                        >
                            <Dot color={label.color} size="sm" />
                            {label.label}
                        </DropdownMenuCheckboxItem>
                    ))}
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
