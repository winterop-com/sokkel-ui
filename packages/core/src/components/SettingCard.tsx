import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { SettingRow } from './SettingRow'
import type { Setting } from './settings-parts'

export interface SettingCardProps {
    /** The settings, in the same form as for a settings dialog or page. */
    settings?: readonly Setting[]
    /** The app's own rows after the settings, such as a dense `SettingRow`. */
    children?: ReactNode
    className?: string
}

/**
 * Dense settings on one plain card, with lines between them. They are the rows of a section in a
 * `SettingsPage`, for use on any page. Each row has the smallest row height of the density, with its
 * control in the middle of that height.
 */
export function SettingCard({ settings = [], children, className }: SettingCardProps) {
    return (
        <div
            data-slot="setting-card"
            className={cn(
                'flex min-w-0 flex-col divide-y divide-border rounded-surface border border-border bg-card px-(--density-panel-pad) text-card-foreground',
                className,
            )}
        >
            {settings.map((setting) => (
                <SettingRow
                    key={setting.id}
                    dense
                    title={setting.title}
                    description={setting.description}
                    note={setting.note}
                    error={setting.error}
                    control={setting.control}
                    layout={setting.layout}
                />
            ))}
            {children}
        </div>
    )
}
