/** The sizes of a swatch picker: the minimum width of a tile, and the text size of its name. */
export type SwatchPickerSize = 'sm' | 'md' | 'lg'

/**
 * The columns of each size and the text size of its names. The tiles have at least this width, and
 * share the remaining space of the row.
 */
export const SWATCH_PICKER_SIZES: Record<SwatchPickerSize, { grid: string; text: string }> = {
    sm: { grid: 'grid-cols-[repeat(auto-fill,minmax(--spacing(16),1fr))]', text: 'text-2xs' },
    md: { grid: 'grid-cols-[repeat(auto-fill,minmax(--spacing(22),1fr))]', text: 'text-xs' },
    lg: { grid: 'grid-cols-[repeat(auto-fill,minmax(--spacing(32),1fr))]', text: 'text-xs' },
}
