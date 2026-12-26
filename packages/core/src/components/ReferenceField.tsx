'use client'

import { Crosshair, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { INVALID_EDGE } from '../lib/issue-edge'
import { useWords } from '../lib/words'
import { type FieldSize } from './entry.shared'
import { AsyncSelect, pageOf, type AsyncLoad } from './AsyncSelect'
import type { DragData } from './DragDrop'
import { acceptsReference, REFERENCE_FIELD_PART, REFERENCE_FIELD_SIZES, referenceOf } from './ReferenceField.shared'

export {
    REFERENCE_FIELD_MESSAGES,
    REFERENCE_FIELD_PART,
    REFERENCE_FIELD_SIZES,
    REFERENCE_FIELD_WORDS,
    acceptsReference,
    referenceOf,
} from './ReferenceField.shared'

export type { AsyncLoad, AsyncPage } from './AsyncSelect'

export type { FieldSize } from './entry.shared'

/** One object or asset that a field refers to. */
export interface Reference {
    id: string
    label: string
    /** The type of the thing, such as `texture` or `prefab`. The field compares it with `accept`. */
    kind?: string
}

/** The words of a reference field. */
export interface ReferenceFieldWords {
    /** The text while the field refers to nothing. */
    none: string
    /** The button that opens the search list. */
    pick: string
    /** The button that empties the field. */
    clear: string
    /** The text while a person drags a thing that the field takes over it. */
    drop: (item: string) => string
}

export interface ReferenceFieldProps {
    id?: string
    /** The thing that the field refers to, when the app controls it with `onValueChange`. */
    value?: Reference | null
    defaultValue?: Reference | null
    onValueChange?: (value: Reference | null) => void
    /** The kinds that the field takes, from the list and from a drop. Without it, the field takes every kind. */
    accept?: readonly string[]
    /** All the things that the field can refer to. The search text filters them in the browser. */
    options?: readonly Reference[]
    /** Answers a search with the things that the field can refer to, as `load` of `AsyncSelect` does. */
    loadOptions?: AsyncLoad<Reference>
    /** The icon of a thing, before its name in the field and in the list, such as the icon of its kind. */
    renderIcon?: (reference: Reference) => ReactNode
    /** The name of the field for a screen reader, where no label names it. */
    label?: string
    /** The height and text of the field: `md` in a form, `sm` and `xs` in a dense row such as in an inspector. */
    size?: FieldSize
    disabled?: boolean
    invalid?: boolean
    className?: string
    words?: Partial<ReferenceFieldWords>
}

type DropLayer = typeof import('./reference-field-drop')
let dropLayer: DropLayer | undefined
let dropLoad: Promise<DropLayer> | undefined

/** The drag engine's side of a reference field, fetched the first time one is drawn. */
function useDropLayer(): DropLayer | undefined {
    const [loaded, setLoaded] = useState(dropLayer)
    useEffect(() => {
        if (loaded !== undefined) return
        let live = true
        dropLoad ??= import('./reference-field-drop').then(
            (module) => (dropLayer = module),
            (error: unknown) => {
                dropLoad = undefined
                throw error
            },
        )
        dropLoad.then(
            (module) => {
                if (live) setLoaded(module)
            },
            () => undefined,
        )
        return () => {
            live = false
        }
    }, [loaded])
    return loaded ?? dropLayer
}

/**
 * A field that refers to one object or asset, such as a texture, a clip or a prefab in a scene. It
 * shows the icon and the name, a button that clears it, and a pick button. The pick button opens a
 * search list of the things that the field can refer to, limited to the kinds in `accept`. The list
 * is an `AsyncSelect` over `options`, or over `loadOptions` for a search that the app answers.
 *
 * `size` makes it the same as the other fields of a row: `md` in a form, `sm` and `xs` in a dense
 * row such as an inspector's `PropertyRow`.
 *
 * Inside a `DragDrop`, a person can also drop a thing on it, such as a tile of an asset grid. The
 * drag must carry an `id` (in its `value`, or its `value.row`) of a kind that the field takes. While
 * such a thing is over the field, the field has a dashed edge in the primary color and tells what
 * the drop sets. The drag engine loads the first time a field shows.
 */
export function ReferenceField({
    id,
    value,
    defaultValue = null,
    onValueChange,
    accept,
    options,
    loadOptions,
    renderIcon,
    label,
    size = 'md',
    disabled = false,
    invalid = false,
    className,
    words: given,
}: ReferenceFieldProps) {
    const words = useWords(REFERENCE_FIELD_PART, given)
    const [own, setOwn] = useState<Reference | null>(defaultValue)
    const current = value === undefined ? own : value
    const set = (next: Reference | null) => {
        if (value === undefined) setOwn(next)
        onValueChange?.(next)
    }
    const box = useRef<HTMLDivElement | null>(null)
    const target = `reference-field:${useId()}`
    const layer = useDropLayer()
    const data = useMemo<DragData>(
        () => ({
            kind: target,
            label: label ?? words.pick,
            accepts: (drag) => {
                const reference = referenceOf(drag)
                return reference !== null && acceptsReference(reference, accept)
            },
        }),
        [target, label, words.pick, accept],
    )
    const taken = (items: readonly Reference[]) => items.filter((item) => acceptsReference(item, accept))
    const source =
        loadOptions !== undefined
            ? {
                  load: (async (query, signal, cursor) => {
                      const answer = pageOf(await loadOptions(query, signal, cursor))
                      return { ...answer, items: taken(answer.items) }
                  }) as AsyncLoad<Reference>,
              }
            : { items: taken(options ?? []) }

    const draw = (ref: ((element: HTMLElement | null) => void) | undefined, over: DragData | null) => {
        const coming = over === null ? null : referenceOf(over)
        const shown = coming ?? current
        return (
            <div
                ref={(element) => {
                    box.current = element
                    ref?.(element)
                }}
                data-slot="reference-field"
                data-drop-over={coming !== null || undefined}
                aria-invalid={invalid || undefined}
                className={cn(
                    'flex w-full min-w-0 items-center rounded-control border border-input bg-field text-foreground',
                    REFERENCE_FIELD_SIZES[size],
                    INVALID_EDGE,
                    coming !== null && 'border-dashed border-primary bg-accent text-accent-foreground',
                    disabled && 'cursor-not-allowed bg-input/50 opacity-disabled',
                    className,
                )}
            >
                {shown !== null && renderIcon !== undefined && (
                    <span
                        aria-hidden
                        className={cn(
                            'flex shrink-0 items-center text-muted-foreground',
                            size === 'xs' ? '[&_svg]:size-3.5' : '[&_svg]:size-4',
                        )}
                    >
                        {renderIcon(shown)}
                    </span>
                )}
                <span className={cn('min-w-0 flex-1 truncate', shown === null && 'text-muted-foreground')}>
                    {coming !== null ? words.drop(coming.label) : (current?.label ?? words.none)}
                </span>
                {current !== null && !disabled && coming === null && (
                    <button
                        type="button"
                        aria-label={words.clear}
                        title={words.clear}
                        onClick={() => set(null)}
                        className="flex size-(--density-control-xs) shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                    >
                        <X className="size-3.5" aria-hidden />
                    </button>
                )}
                <AsyncSelect<Reference>
                    {...source}
                    id={id}
                    value={current}
                    onValueChange={set}
                    itemKey={(item) => item.id}
                    itemLabel={(item) => item.label}
                    itemMark={renderIcon}
                    disabled={disabled}
                    pickButton={{ icon: <Crosshair aria-hidden />, label: words.pick }}
                    anchor={box}
                />
            </div>
        )
    }

    if (layer === undefined) return draw(undefined, null)
    return (
        <layer.ReferenceDrop id={target} data={data} disabled={disabled} onDrop={(drag) => set(referenceOf(drag))}>
            {(drop) => draw(drop.ref, drop.over)}
        </layer.ReferenceDrop>
    )
}
