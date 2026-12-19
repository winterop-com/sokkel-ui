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

/** One object or asset a field points at. */
export interface Reference {
    id: string
    label: string
    /** What sort of thing it is, such as `texture` or `prefab`, which `accept` is held to. */
    kind?: string
}

/** The words a reference field says. */
export interface ReferenceFieldWords {
    /** Said while it points at nothing. */
    none: string
    /** The button that opens the search list. */
    pick: string
    /** The button that points it at nothing. */
    clear: string
    /** Said while a thing it takes is dragged over it. */
    drop: (item: string) => string
}

export interface ReferenceFieldProps {
    id?: string
    /** What it points at, held from outside with `onValueChange`. */
    value?: Reference | null
    defaultValue?: Reference | null
    onValueChange?: (value: Reference | null) => void
    /** The kinds it takes, from the list and from a drop; every kind without it. */
    accept?: readonly string[]
    /** Every thing it can point at, held here and narrowed as the search is typed. */
    options?: readonly Reference[]
    /** Answers a search with the things it can point at, as `AsyncSelect`'s `load` does. */
    loadOptions?: AsyncLoad<Reference>
    /** A thing's icon, before its name in the field and in the list, such as its kind's. */
    renderIcon?: (reference: Reference) => ReactNode
    /** What the field is called, for a screen reader, where no label names it. */
    label?: string
    /** The field's height and text: `md` in a form, `sm` and `xs` in a dense row such as an inspector's. */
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
 * Points at one object or asset, such as a texture, a clip or a prefab in a scene: its icon and
 * name in a field, a button that clears it, and a pick button that opens a search list of the
 * things it can point at (an `AsyncSelect` over `options`, or `loadOptions` for a search the app
 * answers), narrowed to the kinds it `accept`s.
 *
 * `size` draws it as the other fields of a row: `md` in a form, `sm` and `xs` in a dense row such as
 * an inspector's `PropertyRow`.
 *
 * Inside a `DragDrop` it also takes a thing dropped on it, such as an asset grid's tile or a row of
 * a listing: a drag that carries an `id` (in its `value`, or its `value.row`) of a kind it takes.
 * While one is over it, the field's edge is dashed in the primary color and it says what dropping
 * sets. The drag engine is loaded the first time a field is drawn.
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
