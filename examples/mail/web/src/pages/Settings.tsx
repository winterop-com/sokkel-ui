import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SettingsDialog, type SettingsGroup } from '@winterop-com/sokkel-ui/SettingsDialog'
import { useThemeSettings } from '@winterop-com/sokkel-ui/ThemePicker'
import type { AppearanceState } from '@winterop-com/sokkel-ui/hooks/use-appearance'
import { CORNERS, DEFAULT_APPEARANCE, type ThemeOption } from '@winterop-com/sokkel-ui/lib/appearance'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { Textarea } from '@winterop-com/sokkel-ui/primitives/textarea'
import { BookOpen, Palette, PenLine } from 'lucide-react'
import { useState } from 'react'

import { DEFAULT_SETTINGS, setSettings, type Settings as Options } from '../settings'

/** The mail's settings as a dialog: how mail is read, how it is written, and the look. */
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
    const [active, setActive] = useState(section ?? 'reading')
    const [search, setSearch] = useState('')
    const groups: SettingsGroup[] = [
        {
            id: 'mail',
            title: 'Mail',
            sections: [
                {
                    id: 'reading',
                    label: 'Reading',
                    icon: BookOpen,
                    settings: [
                        {
                            id: 'density',
                            title: 'Density',
                            description:
                                'Comfortable gives each conversation three lines in the list; compact sets each on one, so more fit.',
                            control: (
                                <Segmented
                                    label="Density"
                                    value={options.density}
                                    onValueChange={(density) => setSettings({ density })}
                                    options={[
                                        { value: 'comfortable', label: 'Comfortable' },
                                        { value: 'compact', label: 'Compact' },
                                    ]}
                                />
                            ),
                        },
                        {
                            id: 'pane',
                            title: 'Reading pane',
                            description: 'Where an open conversation is read: beside the list, under it, or in its place.',
                            keywords: ['split', 'preview'],
                            control: (
                                <Segmented
                                    label="Reading pane"
                                    value={options.pane}
                                    onValueChange={(pane) => setSettings({ pane })}
                                    options={[
                                        { value: 'right', label: 'Right' },
                                        { value: 'below', label: 'Below' },
                                        { value: 'off', label: 'Off' },
                                    ]}
                                />
                            ),
                        },
                        {
                            id: 'markRead',
                            title: 'Mark as read when opened',
                            description: 'Off, a conversation stays unread until it is marked read.',
                            control: (
                                <Switch
                                    aria-label="Mark as read when opened"
                                    checked={options.markRead}
                                    onCheckedChange={(markRead) => setSettings({ markRead })}
                                />
                            ),
                        },
                    ],
                },
                {
                    id: 'writing',
                    label: 'Writing',
                    icon: PenLine,
                    settings: [
                        {
                            id: 'signature',
                            title: 'Signature',
                            description: 'Put under every new letter, reply and forward. Leave it empty for none.',
                            layout: 'below',
                            control: (
                                <Textarea
                                    aria-label="Signature"
                                    value={options.signature}
                                    rows={3}
                                    onChange={(event) => setSettings({ signature: event.target.value })}
                                />
                            ),
                        },
                        {
                            id: 'undo',
                            title: 'Undo send',
                            description: 'How long a sent letter waits before it goes, while Undo can still call it back.',
                            control: (
                                <Segmented
                                    label="Undo send"
                                    value={String(options.undo)}
                                    onValueChange={(undo) => setSettings({ undo: Number(undo) as Options['undo'] })}
                                    options={[
                                        { value: '5', label: '5 s' },
                                        { value: '10', label: '10 s' },
                                        { value: '20', label: '20 s' },
                                        { value: '30', label: '30 s' },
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
                const every = chosen === undefined
                if (every || chosen === 'reading') {
                    setSettings({
                        density: DEFAULT_SETTINGS.density,
                        pane: DEFAULT_SETTINGS.pane,
                        markRead: DEFAULT_SETTINGS.markRead,
                    })
                }
                if (every || chosen === 'writing')
                    setSettings({
                        signature: DEFAULT_SETTINGS.signature,
                        undo: DEFAULT_SETTINGS.undo,
                    })
                if (every || chosen === 'appearance') appearance.setSettings({ ...DEFAULT_APPEARANCE })
            }}
        />
    )
}
