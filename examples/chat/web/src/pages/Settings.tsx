import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SettingsDialog, type SettingsGroup } from '@winterop-com/sokkel-ui/SettingsDialog'
import { useThemeSettings } from '@winterop-com/sokkel-ui/ThemePicker'
import type { AppearanceState } from '@winterop-com/sokkel-ui/hooks/use-appearance'
import { CORNERS, DEFAULT_APPEARANCE, type ThemeOption } from '@winterop-com/sokkel-ui/lib/appearance'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { MessageSquare, Palette, Users } from 'lucide-react'
import { useState } from 'react'

import { DEFAULT_SETTINGS, setSettings, type Pace, type Settings as Options } from '../settings'

/** The chat's settings as a dialog: how conversations behave, how lively the teammates are, and the look. */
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
    const [active, setActive] = useState(section ?? 'conversations')
    const [search, setSearch] = useState('')
    const groups: SettingsGroup[] = [
        {
            id: 'chat',
            title: 'Chat',
            sections: [
                {
                    id: 'conversations',
                    label: 'Conversations',
                    icon: MessageSquare,
                    settings: [
                        {
                            id: 'formatting',
                            title: 'Formatting toolbar',
                            description: 'Show bold, lists, links and code above the message box when a conversation opens.',
                            control: (
                                <Switch
                                    aria-label="Formatting toolbar"
                                    checked={options.formatting}
                                    onCheckedChange={(formatting) => setSettings({ formatting })}
                                />
                            ),
                        },
                        {
                            id: 'typing',
                            title: 'Who is typing',
                            description: 'Say under the messages who is writing in the conversation or the thread.',
                            control: (
                                <Switch
                                    aria-label="Who is typing"
                                    checked={options.typing}
                                    onCheckedChange={(typing) => setSettings({ typing })}
                                />
                            ),
                        },
                    ],
                },
                {
                    id: 'teammates',
                    label: 'Teammates',
                    icon: Users,
                    settings: [
                        {
                            id: 'pace',
                            title: 'How lively',
                            description:
                                'How often ada’s teammates post, reply and react on their own. Whatever is chosen, they answer when written to or mentioned.',
                            control: (
                                <Segmented
                                    label="How lively"
                                    value={options.pace}
                                    onValueChange={(pace: Pace) => setSettings({ pace })}
                                    options={[
                                        { value: 'off', label: 'Only answer' },
                                        { value: 'calm', label: 'Calm' },
                                        { value: 'busy', label: 'Busy' },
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
                if (chosen === 'conversations') setSettings({ formatting: DEFAULT_SETTINGS.formatting, typing: DEFAULT_SETTINGS.typing })
                if (chosen === 'teammates') setSettings({ pace: DEFAULT_SETTINGS.pace })
                if (chosen === 'appearance') appearance.setSettings({ ...DEFAULT_APPEARANCE })
            }}
        />
    )
}
