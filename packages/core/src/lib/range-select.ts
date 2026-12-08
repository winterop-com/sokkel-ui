/**
 * Selection by press and key, as a file manager or an editor's hierarchy selects: a plain press
 * selects only the item pressed, Cmd (Ctrl elsewhere) adds or removes one, and Shift selects the run
 * from the anchor to the item in the order the items are shown. Tree and AssetGrid share it.
 */

/** How an item was pressed: with Shift (`range`), with Cmd or Ctrl (`toggle`), or neither. */
export interface RangePress {
    range?: boolean
    toggle?: boolean
}

/** A selection and the item a Shift press counts its run from. */
export interface RangeSelection {
    selected: string[]
    anchor: string | null
}

/** The modifiers of a pointer or key event as a press: Shift ranges, Cmd or Ctrl toggles. */
export function pressOf(event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }): RangePress {
    return { range: event.shiftKey, toggle: event.metaKey || event.ctrlKey }
}

/** The ids from `from` to `to` in the order given, both ends counted; just `to` when either is not in it. */
export function rangeBetween(order: readonly string[], from: string, to: string): string[] {
    const a = order.indexOf(from)
    const b = order.indexOf(to)
    if (a < 0 || b < 0) return [to]
    const [start, end] = a < b ? [a, b] : [b, a]
    return order.slice(start, end + 1)
}

/**
 * The selection after `id` is pressed among the items in `order` (the order they are shown in).
 *
 * - Plain: `id` alone, and it becomes the anchor.
 * - Cmd or Ctrl: `id` added, or taken away when it was selected; it becomes the anchor.
 * - Shift: the run from the anchor to `id`, in place of the selection; with Cmd or Ctrl too, the run
 *   is added to it. The anchor stays, so a second Shift press moves the run's far end. With no
 *   anchor, the last item chosen is one; without one in `order`, Shift selects as a plain press does.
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
