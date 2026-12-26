/**
 * Selection by press and key, as in a file manager or in the hierarchy of an editor. A plain press
 * selects only the pressed item, and Cmd (Ctrl on other systems) adds or removes one. Shift selects
 * the range from the anchor to the item, in the order of the items on the screen. Tree and AssetGrid
 * share it.
 */

/** The type of a press on an item: with Shift (`range`), with Cmd or Ctrl (`toggle`), or with neither. */
export interface RangePress {
    range?: boolean
    toggle?: boolean
}

/** A selection, and the item from which a Shift press counts its range. */
export interface RangeSelection {
    selected: string[]
    anchor: string | null
}

/** Changes the modifiers of a pointer or key event into a press. Shift is a range, and Cmd or Ctrl is a toggle. */
export function pressOf(event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }): RangePress {
    return { range: event.shiftKey, toggle: event.metaKey || event.ctrlKey }
}

/**
 * The ids from `from` to `to` in the given order, with both ends. It is only `to` when one of the two
 * is not in the order.
 */
export function rangeBetween(order: readonly string[], from: string, to: string): string[] {
    const a = order.indexOf(from)
    const b = order.indexOf(to)
    if (a < 0 || b < 0) return [to]
    const [start, end] = a < b ? [a, b] : [b, a]
    return order.slice(start, end + 1)
}

/**
 * The selection after a press on `id` among the items in `order` (their order on the screen).
 *
 * - Plain: selects only `id`, which becomes the anchor.
 * - Cmd or Ctrl: adds `id`, or removes it when it is selected. It becomes the anchor.
 * - Shift: selects the range from the anchor to `id`, in place of the selection. With Cmd or Ctrl
 *   too, it adds the range to the selection. The anchor stays, so a second Shift press moves the far
 *   end of the range. Without an anchor, the last chosen item is the anchor. If that is not in
 *   `order`, Shift has the effect of a plain press.
 */
export function rangeSelect(order: readonly string[], selection: RangeSelection, id: string, press: RangePress = {}): RangeSelection {
    const { selected } = selection
    // With no anchor yet, as for a choice given from outside, the run counts from the last item chosen.
    const anchor = selection.anchor ?? selected.at(-1) ?? null
    if (press.range === true && anchor !== null && order.includes(anchor)) {
        const run = rangeBetween(order, anchor, id)
        if (press.toggle !== true) return { selected: run, anchor }
        const held = new Set(selected)
        return { selected: [...selected, ...run.filter((each) => !held.has(each))], anchor }
    }
    if (press.toggle === true) {
        return {
            selected: selected.includes(id) ? selected.filter((each) => each !== id) : [...selected, id],
            anchor: id,
        }
    }
    return { selected: [id], anchor: id }
}
