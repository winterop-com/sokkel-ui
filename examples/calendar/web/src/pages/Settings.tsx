import { Row } from '@winterop-com/sokkel-ui/Layout'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SelectField } from '@winterop-com/sokkel-ui/SelectField'
import { SettingsDialog, type SettingsGroup } from '@winterop-com/sokkel-ui/SettingsDialog'
import { useThemeSettings } from '@winterop-com/sokkel-ui/ThemePicker'
import type { AppearanceState } from '@winterop-com/sokkel-ui/hooks/use-appearance'
import { CORNERS, DEFAULT_APPEARANCE, type ThemeOption } from '@winterop-com/sokkel-ui/lib/appearance'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { CalendarDays, Clock, Palette } from 'lucide-react'
import { useState } from 'react'

import { DEFAULT_SETTINGS, setSettings, type Settings as Options, type View } from '../settings'
import { ZONES } from '../sim/zones'

const HOURS = Array.from({ length: 24 }, (_, hour) => ({ value: String(hour), label: `${String(hour).padStart(2, '0')}:00` }))

/** The calendar's settings as a dialog: its weeks and views, its hours and zone, and the look. */
export function Settings({
    options,
    appearance,
    themes,
    section,
    onClose,
}: {
    options: Options
    appearance: AppearanceState
    themes: readonly ThemeOption[]
    section?: string
    onClose: () => void
}) {
    const [active, setActive] = useState(section ?? 'calendar')
    const [search, setSearch] = useState('')
    const groups: SettingsGroup[] = [
        {
            id: 'calendar',
            title: 'Calendar',
            sections: [
                {
                    id: 'calendar',
                    label: 'Views',
                    icon: CalendarDays,
                    settings: [
                        {
                            id: 'defaultView',
                            title: 'Opens on',
                            description: 'The view the calendar shows when it opens.',
                            control: (
                                <Segmented<View>
                                    label="Opens on"
                                    value={options.defaultView}
                                    onValueChange={(defaultView) => setSettings({ defaultView })}
                                    options={[
                                        { value: 'day', label: 'Day' },
                                        { value: 'week', label: 'Week' },
                                        { value: 'month', label: 'Month' },
                                        { value: 'agenda', label: 'Agenda' },
                                    ]}
                                />
                            ),
                        },
                        {
                            id: 'weekStartsOn',
                            title: 'Week starts on',
                            description: 'The first day of the week in the week, the month and the mini month.',
                            control: (
                                <Segmented
                                    label="Week starts on"
                                    value={String(options.weekStartsOn)}
                                    onValueChange={(value) => setSettings({ weekStartsOn: value === '0' ? 0 : 1 })}
                                    options={[
                                        { value: '1', label: 'Monday' },
                                        { value: '0', label: 'Sunday' },
                                    ]}
                                />
                            ),
                        },
                        {
                            id: 'weekends',
                            title: 'Weekends',
                            description: 'Saturday and Sunday in the week view.',
                            control: (
                                <Switch
                                    aria-label="Weekends"
                                    checked={options.weekends}
                                    onCheckedChange={(weekends) => setSettings({ weekends })}
                                />
                            ),
                        },
                    ],
                },
                {
                    id: 'hours',
                    label: 'Hours and zone',
                    icon: Clock,
                    settings: [
                        {
                            id: 'workingHours',
                            title: 'Working hours',
                            description:
                                'The day and the week open at the first hour and shade the hours outside them, and a new event is placed inside them.',
                            layout: 'below',
                            control: (
                                <Row gap="md" wrap>
                                    <SelectField
                                        id="day-start"
                                        label="From"
                                        value={String(options.dayStart)}
                                        onValueChange={(value) => setSettings({ dayStart: Math.min(Number(value), options.dayEnd - 1) })}
                                        options={HOURS.slice(0, 23)}
                                    />
                                    <SelectField
                                        id="day-end"
                                        label="To"
                                        value={String(options.dayEnd)}
                                        onValueChange={(value) => setSettings({ dayEnd: Math.max(Number(value), options.dayStart + 1) })}
                                        options={HOURS.slice(1)}
                                    />
                                </Row>
                            ),
                        },
                        {
                            id: 'zone',
                            title: 'Time zone',
                            description: 'Every time is shown and typed in it. An event that repeats keeps to the clock it was made on.',
                            layout: 'below',
                            keywords: ['timezone', 'clock'],
                            control: (
                                <SelectField
                                    id="zone"
                                    label="Zone"
                                    value={options.zone}
                                    onValueChange={(zone) => setSettings({ zone })}
                                    options={ZONES.map((zone) => ({ value: zone.id, label: zone.label, detail: zone.id }))}
                                />
                            ),
                        },
                        {
                            id: 'secondZone',
                            title: 'Second time zone',
                            description: 'Its hours stand beside the first in the day and the week.',
                            layout: 'below',
                            keywords: ['timezone', 'clock'],
                            control: (
                                <SelectField
                                    id="second-zone"
                                    label="Zone"
                                    value={options.secondZone}
                                    onValueChange={(secondZone) => setSettings({ secondZone })}
                                    options={[
                                        { value: '', label: 'None' },
                                        ...ZONES.filter((zone) => zone.id !== options.zone).map((zone) => ({
                                            value: zone.id,
                                            label: zone.label,
                                            detail: zone.id,
                                        })),
                                    ]}
                                />
                            ),
                        },
                    ],
                },
            ],
        },
        {
            id: 'you',
            title: 'You',
            sections: [
                {
                    id: 'appearance',
                    label: 'Appearance',
                    icon: Palette,
                    settings: useThemeSettings({
                        value: appearance.settings,
                        onValueChange: appearance.setSettings,
                        themes,
                        corners: CORNERS,
                        system: true,
                    }),
                },
            ],
        },
    ]
    return (
        <SettingsDialog
            open
            onOpenChange={(next) => {
                if (!next) onClose()
            }}
            groups={groups}
            active={active}
            onActiveChange={setActive}
            search={search}
            onSearchChange={setSearch}
            onReset={(chosen) => {
                if (chosen === 'calendar') {
                    const { defaultView, weekStartsOn, weekends } = DEFAULT_SETTINGS
                    setSettings({ defaultView, weekStartsOn, weekends })
                }
                if (chosen === 'hours') {
                    const { dayStart, dayEnd, zone, secondZone } = DEFAULT_SETTINGS
                    setSettings({ dayStart, dayEnd, zone, secondZone })
                }
                if (chosen === 'appearance') appearance.setSettings({ ...DEFAULT_APPEARANCE })
            }}
        />
    )
}
