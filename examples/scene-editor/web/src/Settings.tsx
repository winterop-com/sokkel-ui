import { CORNERS, DEFAULT_APPEARANCE, TYPEFACES } from '@winterop-com/sokkel-ui/lib/appearance'
import { NumberField } from '@winterop-com/sokkel-ui/NumberField'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SettingsDialog, type SettingsGroup } from '@winterop-com/sokkel-ui/SettingsDialog'
import { useThemeSettings } from '@winterop-com/sokkel-ui/ThemePicker'
import { Database, Move3d, Palette, Play } from 'lucide-react'
import { useState } from 'react'

import { settingsSection, type Frame } from 'tidevann-shared/frame'
import { prefs as prefsStore } from './collections'
import { DEFAULT_PREFS, type Prefs } from './model'

const TIME_SCALES = [0.25, 0.5, 1, 2] as const

/** One snap step: a number in a range, kept only when it is one. */
function Step({
    id,
    label,
    value,
    min,
    max,
    step,
    suffix,
    onValueChange,
}: {
    id: string
    label: string
    value: number
    min: number
    max: number
    step: number
    suffix?: string
    onValueChange: (value: number) => void
}) {
    return (
        <NumberField
            id={id}
            label={label}
            bare
            value={value}
            min={min}
            max={max}
            step={step}
            suffix={suffix}
            onValueChange={(next) => {
                if (next !== null && next >= min && next <= max) onValueChange(next)
            }}
        />
    )
}

/** The person's settings, kept by the backend as each is changed; the look is kept in this browser. */
export function Settings({ prefs, frame, onClose }: { prefs: Prefs; frame: Frame; onClose: () => void }) {
    const [active, setActive] = useState(() => settingsSection(frame.route) ?? 'editing')
    const [search, setSearch] = useState('')
    const { settings, setSettings } = frame.appearance
    const set = (patch: Partial<Prefs>) => void prefsStore.update(prefs.id, patch)

    const groups: SettingsGroup[] = [
        {
            id: 'preferences',
            title: 'Preferences',
            sections: [
                {
                    id: 'editing',
                    label: 'Editing',
                    icon: Move3d,
                    settings: [
                        {
                            id: 'grid',
                            title: 'Ground grid',
                            description: 'Draw the ground grid and the X and Z axes under the scene.',
                            control: <Switch aria-label="Ground grid" checked={prefs.grid} onCheckedChange={(grid) => set({ grid })} />,
                            layout: 'trailing',
                            keywords: ['floor', 'axes'],
                        },
                        {
                            id: 'snap-move',
                            title: 'Move snap',
                            description: 'The step a moved object snaps to while snapping is on.',
                            control: (
                                <Step
                                    id="snap-move"
                                    label="Move snap"
                                    value={prefs.snapMove}
                                    min={0.05}
                                    max={10}
                                    step={0.05}
                                    suffix="m"
                                    onValueChange={(snapMove) => set({ snapMove })}
                                />
                            ),
                            keywords: ['grid', 'step', 'position'],
                        },
                        {
                            id: 'snap-rotate',
                            title: 'Rotate snap',
                            description: 'The step a turned object snaps to while snapping is on.',
                            control: (
                                <Step
                                    id="snap-rotate"
                                    label="Rotate snap"
                                    value={prefs.snapRotate}
                                    min={1}
                                    max={90}
                                    step={1}
                                    suffix="°"
                                    onValueChange={(snapRotate) => set({ snapRotate })}
                                />
                            ),
                            keywords: ['angle', 'degrees', 'step'],
                        },
                        {
                            id: 'snap-scale',
                            title: 'Scale snap',
                            description: 'The step a scaled object snaps to while snapping is on.',
                            control: (
                                <Step
                                    id="snap-scale"
                                    label="Scale snap"
                                    value={prefs.snapScale}
                                    min={0.01}
                                    max={1}
                                    step={0.01}
                                    onValueChange={(snapScale) => set({ snapScale })}
                                />
                            ),
                            keywords: ['size', 'step'],
                        },
                    ],
                },
                {
                    id: 'play',
                    label: 'Play',
                    icon: Play,
                    settings: [
                        {
                            id: 'time-scale',
                            title: 'Time scale',
                            description: 'How fast time runs while the scene plays: a quarter, half, normal or double speed.',
                            control: (
                                <Segmented<string>
                                    label="Time scale"
                                    value={String(prefs.timeScale)}
                                    onValueChange={(value) => set({ timeScale: Number(value) })}
                                    options={TIME_SCALES.map((scale) => ({ value: String(scale), label: `${String(scale)}×` }))}
                                />
                            ),
                            keywords: ['speed', 'slow motion', 'fast'],
                        },
                    ],
                },
                {
                    id: 'appearance',
                    label: 'Appearance',
                    icon: Palette,
                    settings: useThemeSettings({
                        value: settings,
                        onValueChange: setSettings,
                        themes: frame.themes,
                        corners: CORNERS,
                        typefaces: TYPEFACES,
                        system: true,
                    }),
                },
            ],
        },
        {
            id: 'demo',
            title: 'This demo',
            sections: [
                {
                    id: 'data',
                    reset: false,
                    label: 'Data',
                    icon: Database,
                    settings: [
                        {
                            id: 'reset',
                            title: 'Reset demo data',
                            description: 'Puts the scene, its scripts and these preferences back as they first were.',
                            control: (
                                <Button variant="outline" size="sm" onClick={frame.askReset}>
                                    Reset
                                </Button>
                            ),
                            layout: 'trailing',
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
            onReset={(section) => {
                if (section === 'editing')
                    set({
                        grid: DEFAULT_PREFS.grid,
                        snapMove: DEFAULT_PREFS.snapMove,
                        snapRotate: DEFAULT_PREFS.snapRotate,
                        snapScale: DEFAULT_PREFS.snapScale,
                    })
                if (section === 'play') set({ timeScale: DEFAULT_PREFS.timeScale })
                if (section === 'appearance') setSettings({ ...DEFAULT_APPEARANCE })
            }}
        />
    )
}
