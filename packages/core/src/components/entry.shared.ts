/** A small button inside a typed field's frame: the picker, a clear, a step. */
export const FRAME_BUTTON =
    'flex size-(--density-control-xs) shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid disabled:pointer-events-none disabled:opacity-disabled data-popup-open:bg-hover'

/** The size of a typed field: `md` in a form, `sm` and `xs` in a dense row, such as a row of an inspector. */
export type FieldSize = 'xs' | 'sm' | 'md'

/** A typed field's frame at each size: its height, inset and text; `md` and `sm` grow to a finger's height on a phone. */
export const FRAME_SIZES: Record<FieldSize, string> = {
    md: 'h-(--density-control) gap-1 px-2.5 max-md:min-h-finger md:text-sm',
    sm: 'h-(--density-control-sm) gap-1 px-2 max-md:min-h-finger md:text-xs',
    xs: 'h-(--density-control-xs) gap-0.5 px-1.5 md:text-xs [&>button]:size-4',
}
