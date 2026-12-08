/** A swatch picker's sizes: how wide a tile is at least, and its name's text. */
export type SwatchPickerSize = 'sm' | 'md' | 'lg'

/** Each size's columns (tiles at least this wide, sharing the row's rest) and its names' text. */
export const SWATCH_PICKER_SIZES: Record<SwatchPickerSize, { grid: string; text: string }> = {
    sm: { grid: 'grid-cols-[repeat(auto-fill,minmax(--spacing(16),1fr))]', text: 'text-2xs' },
    md: { grid: 'grid-cols-[repeat(auto-fill,minmax(--spacing(22),1fr))]', text: 'text-xs' },
    lg: { grid: 'grid-cols-[repeat(auto-fill,minmax(--spacing(32),1fr))]', text: 'text-xs' },
}
