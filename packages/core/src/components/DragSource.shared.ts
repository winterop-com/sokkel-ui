/** The group class of a thing that drags. Its grip shows while the pointer is on the thing or the thing has the focus. */
export const DRAG_GROUP = 'group/drag'

/**
 * A grip that shows only while the pointer is on its thing (a `DRAG_GROUP`) or the thing has the
 * focus. On a touch screen the grip never shows, because a finger drags the thing itself.
 */
export const GRIP_ON_HOVER =
    'pointer-coarse:hidden pointer-fine:opacity-0 pointer-fine:group-hover/drag:opacity-100 pointer-fine:group-focus-within/drag:opacity-100'
