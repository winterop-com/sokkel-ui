import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SettingsDialog, type SettingsGroup } from '@winterop-com/sokkel-ui/SettingsDialog'
import { useThemeSettings } from '@winterop-com/sokkel-ui/ThemePicker'
import type { AppearanceState } from '@winterop-com/sokkel-ui/hooks/use-appearance'
import { CORNERS, DEFAULT_APPEARANCE, type ThemeOption } from '@winterop-com/sokkel-ui/lib/appearance'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { Bell, Palette, ScanSearch } from 'lucide-react'
import { useState } from 'react'

import { DEFAULT_SETTINGS, setSettings, type Settings as Options } from '../settings'

/** What a section's Reset to defaults puts back. */
const SECTION_KEYS: Record<string, (keyof Options)[]> = {
    finder: ['look', 'trail', 'ids', 'zones'],
    alerts: ['toasts'],
}

/** A switch for a setting's row. */
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
    return <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
}

/** The watch's settings as a dialog: how the finder's boxes are drawn, how alerts are told, and the look. */
export function Settings({
    options,
    appearance,
    themes,
    section,
    onTour,
    onClose,
}: {
    options: Options
    appearance: AppearanceState
    themes: readonly ThemeOption[]
    /** The section shown first, as the account menu's Appearance names; Finder when none. */
    section?: string
    /** Starts the tour again, over the page. */
    onTour: () => void
    onClose: () => void
}) {
    const [active, setActive] = useState(section ?? 'finder')
    const [search, setSearch] = useState('')
    const groups: SettingsGroup[] = [
        {
            id: 'watch',
            title: 'Watch',
            sections: [
                {
                    id: 'finder',
                    label: 'Finder',
                    icon: ScanSearch,
                    settings: [
                        {
                            id: 'look',
                            title: 'Boxes',
                            description:
                                'How each thing the finder sees is drawn over the picture: its whole outline, its corners, or a dot for a crowd.',
                            keywords: ['detection', 'outline', 'brackets', 'marker'],
                            control: (
                                <Segmented
                                    label="Boxes"
                                    value={options.look}
                                    onValueChange={(look) => setSettings({ look })}
                                    options={[
                                        { value: 'box', label: 'Outline' },
                                        { value: 'brackets', label: 'Corners' },
                                        { value: 'marker', label: 'Dot' },
                                    ]}
                                />
                            ),
                            layout: 'below',
                        },
                        {
                            id: 'trail',
                            title: 'Trails',
                            description: 'The seconds of each thing’s path drawn behind it.',
                            control: (
                                <Segmented
                                    label="Trails"
                                    value={String(options.trail)}
                                    onValueChange={(trail) => setSettings({ trail: Number(trail) as Options['trail'] })}
                                    options={[
                                        { value: '0', label: 'None' },
                                        { value: '2', label: '2 s' },
                                        { value: '5', label: '5 s' },
                                    ]}
                                />
                            ),
                        },
                        {
                            id: 'ids',
                            title: 'Ids on the boxes',
                            description: 'Each box’s tag also says the finder’s id for it, as the alerts name it.',
                            control: <Toggle label="Ids on the boxes" checked={options.ids} onChange={(ids) => setSettings({ ids })} />,
                        },
                        {
                            id: 'zones',
                            title: 'Zones on the picture',
                            description: 'Draws each camera’s zones over its live picture. They are always drawn while one is edited.',
                            control: (
                                <Toggle label="Zones on the picture" checked={options.zones} onChange={(zones) => setSettings({ zones })} />
                            ),
                        },
                    ],
                },
                {
                    id: 'alerts',
                    label: 'Alerts',
                    icon: Bell,
                    settings: [
                        {
                            id: 'toasts',
                            title: 'Tell critical alerts',
                            description: 'A notice in the corner as a critical zone is entered, beside the count on the bell.',
                            keywords: ['notification', 'toast'],
                            control: (
                                <Toggle
                                    label="Tell critical alerts"
                                    checked={options.toasts}
                                    onChange={(toasts) => setSettings({ toasts })}
                                />
                            ),
                        },
                        {
                            id: 'tour',
                            title: 'The tour',
                            description: 'The few steps shown on a first visit, over the page again.',
                            control: (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        onClose()
                                        onTour()
                                    }}
                                >
                                    Take the tour
                                </Button>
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
                const keys = chosen === undefined ? [] : (SECTION_KEYS[chosen] ?? [])
                setSettings(Object.fromEntries(keys.map((key) => [key, DEFAULT_SETTINGS[key]])) as Partial<Options>)
                if (chosen === 'appearance') appearance.setSettings({ ...DEFAULT_APPEARANCE })
            }}
        />
    )
}
