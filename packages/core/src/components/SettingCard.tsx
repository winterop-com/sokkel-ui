import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { SettingRow } from './SettingRow'
import type { Setting } from './settings-parts'

export interface SettingCardProps {
    /** The settings, as a settings dialog or page takes them. */
    settings?: readonly Setting[]
    /** Rows of the app's own after them, such as a dense `SettingRow`. */
    children?: ReactNode
    className?: string
}

/**
 * Dense settings on one quiet card, ruled apart: the rows a `SettingsPage` gathers a section in, for
 * any page. Each stands as low as the density has a row, its control in the middle of its height.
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
