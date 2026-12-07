import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SettingsDialog, type SettingsGroup } from '@winterop-com/sokkel-ui/SettingsDialog'
import { useThemeSettings } from '@winterop-com/sokkel-ui/ThemePicker'
import type { AppearanceState } from '@winterop-com/sokkel-ui/hooks/use-appearance'
import { CORNERS, DEFAULT_APPEARANCE, type ThemeOption } from '@winterop-com/sokkel-ui/lib/appearance'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { Palette, TrainFront } from 'lucide-react'
import { useState } from 'react'

import { DEFAULT_SETTINGS, setSettings, type Settings as Options } from '../settings'

/** The departures' settings as a dialog: how the boards are drawn, and the look. */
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
    const [active, setActive] = useState(section ?? 'boards')
    const [search, setSearch] = useState('')
    const groups: SettingsGroup[] = [
        {
            id: 'trains',
            title: 'Trains',
            sections: [
                {
                    id: 'boards',
                    label: 'Boards',
                    icon: TrainFront,
                    settings: [
                        {
                            id: 'via',
                            title: 'Stops',
                            description:
                                'Where each departure calls on the way. A troubled one says what is wrong in their place either way.',
                            control: <Switch aria-label="Stops" checked={options.via} onCheckedChange={(via) => setSettings({ via })} />,
                        },
                        {
                            id: 'twoLanguages',
                            title: 'Two languages',
                            description:
                                'The board’s head says Departures in Norwegian too, as a station shows it to travelers from abroad.',
                            control: (
                                <Switch
                                    aria-label="Two languages"
                                    checked={options.twoLanguages}
                                    onCheckedChange={(twoLanguages) => setSettings({ twoLanguages })}
                                />
                            ),
                        },
                        {
                            id: 'rows',
                            title: 'Departures shown',
                            description: 'How many a board lists.',
                            control: (
                                <Segmented
                                    label="Departures shown"
                                    value={String(options.rows)}
                                    onValueChange={(rows) => setSettings({ rows: Number(rows) as Options['rows'] })}
                                    options={[
                                        { value: '8', label: '8' },
                                        { value: '12', label: '12' },
                                        { value: '16', label: '16' },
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
                if (chosen === 'boards') setSettings(DEFAULT_SETTINGS)
                if (chosen === 'appearance') appearance.setSettings({ ...DEFAULT_APPEARANCE })
            }}
        />
    )
}
