import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SettingsDialog, type SettingsGroup } from '@winterop-com/sokkel-ui/SettingsDialog'
import { useThemeSettings } from '@winterop-com/sokkel-ui/ThemePicker'
import type { AppearanceState } from '@winterop-com/sokkel-ui/hooks/use-appearance'
import { CORNERS, DEFAULT_APPEARANCE, type ThemeOption } from '@winterop-com/sokkel-ui/lib/appearance'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { Database, FileText, NotebookPen, Palette, Radar } from 'lucide-react'
import { useState } from 'react'

import { DEFAULT_SETTINGS, setSettings, type Settings as Options } from '../settings'

/** The workbench's settings as a dialog: the collectors, the report, the notes, the look and the demo data. */
export function Settings({
    options,
    appearance,
    themes,
    section,
    onReset,
    onClose,
}: {
    options: Options
    appearance: AppearanceState
    themes: readonly ThemeOption[]
    section?: string
    /** Asks whether to put the demo data back. */
    onReset: () => void
    onClose: () => void
}) {
    const [active, setActive] = useState(section ?? 'collectors')
    const [search, setSearch] = useState('')
    const groups: SettingsGroup[] = [
        {
            id: 'work',
            title: 'Work',
            sections: [
                {
                    id: 'collectors',
                    label: 'Collectors',
                    icon: Radar,
                    settings: [
                        {
                            id: 'collecting',
                            title: 'Collect',
                            description:
                                'Whether the collectors read their sources at all. A paused source, or a closed case, rests either way.',
                            control: (
                                <Switch
                                    aria-label="Collect"
                                    checked={options.collecting}
                                    onCheckedChange={(collecting) => setSettings({ collecting })}
                                />
                            ),
                        },
                        {
                            id: 'every',
                            title: 'Run every',
                            description: 'How often a collector runs; each run takes the source that has waited longest.',
                            control: (
                                <Segmented
                                    label="Run every"
                                    value={String(options.every)}
                                    onValueChange={(every) => setSettings({ every: Number(every) as Options['every'] })}
                                    options={[
                                        { value: '10', label: '10 s' },
                                        { value: '30', label: '30 s' },
                                        { value: '60', label: '1 min' },
                                    ]}
                                />
                            ),
                        },
                        {
                            id: 'notify',
                            title: 'Tell what happens',
                            description:
                                'Say in the corner when a collector sees something happen, such as a vessel near a site or a new filing.',
                            control: (
                                <Switch
                                    aria-label="Tell what happens"
                                    checked={options.notify}
                                    onCheckedChange={(notify) => setSettings({ notify })}
                                />
                            ),
                        },
                    ],
                },
                {
                    id: 'report',
                    label: 'Report',
                    icon: FileText,
                    settings: [
                        {
                            id: 'hashes',
                            title: 'Hashes',
                            description: 'List each cited capture’s SHA-256 beside it, so a reader can check it.',
                            control: (
                                <Switch
                                    aria-label="Hashes"
                                    checked={options.hashes}
                                    onCheckedChange={(hashes) => setSettings({ hashes })}
                                />
                            ),
                        },
                        {
                            id: 'entities',
                            title: 'Entities and links',
                            description: 'List the case’s entities and the links between them after the findings.',
                            control: (
                                <Switch
                                    aria-label="Entities and links"
                                    checked={options.entities}
                                    onCheckedChange={(entities) => setSettings({ entities })}
                                />
                            ),
                        },
                    ],
                },
                {
                    id: 'notes',
                    label: 'Notes',
                    icon: NotebookPen,
                    settings: [
                        {
                            id: 'wrap',
                            title: 'Wrap lines',
                            description: 'Fold long lines at the editor’s edge instead of scrolling sideways.',
                            control: (
                                <Switch aria-label="Wrap lines" checked={options.wrap} onCheckedChange={(wrap) => setSettings({ wrap })} />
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
                {
                    id: 'data',
                    label: 'Demo data',
                    icon: Database,
                    reset: false,
                    settings: [
                        {
                            id: 'reset',
                            title: 'Reset demo data',
                            description: 'Put every case back as it started: its entities, evidence, notes and findings.',
                            control: (
                                <Button variant="outline" onClick={onReset}>
                                    Reset
                                </Button>
                            ),
                        },
                    ],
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
                if (chosen === 'collectors')
                    setSettings({ collecting: DEFAULT_SETTINGS.collecting, every: DEFAULT_SETTINGS.every, notify: DEFAULT_SETTINGS.notify })
                if (chosen === 'report') setSettings({ hashes: DEFAULT_SETTINGS.hashes, entities: DEFAULT_SETTINGS.entities })
                if (chosen === 'notes') setSettings({ wrap: DEFAULT_SETTINGS.wrap })
                if (chosen === 'appearance') appearance.setSettings({ ...DEFAULT_APPEARANCE })
            }}
        />
    )
}
