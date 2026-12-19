'use client'

import type { useRender } from '@base-ui/react/use-render'
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useRef,
    useSyncExternalStore,
    type ComponentType,
    type ReactNode,
    type Ref,
    type RefObject,
} from 'react'
import type { Fetched, Missed } from './deferred.shared'

export { fetched, focusHandlers, type Fetched, type Missed } from './deferred.shared'

const nothing = () => undefined

/** The parts once they are here, fetching them after the first paint; undefined until then. */
export function useParts<T>(parts: Fetched<T>, given: T | undefined): T | undefined {
    const loaded = useSyncExternalStore(parts.subscribe, parts.get, nothing)
    useEffect(() => {
        if (given === undefined && loaded === undefined) parts.load()
    }, [parts, given, loaded])
    return given ?? loaded
}

const MissedContext = createContext<Missed | undefined>(undefined)

/** What the stand-in trigger under a root missed, kept by that root; undefined outside one. */
export function useMissedRecord(): Missed | undefined {
    return useContext(MissedContext)
}

export type RootChildren = ReactNode | ((arg: { payload: unknown }) => ReactNode)

/**
 * A root's children around its record of what their stand-in missed, given to Base UI's root once it
 * is here (`real`). The root keeps the record, as it outlives the swap its children go through.
 */
export function useMissed(children: RootChildren, disabled: boolean | undefined, real: boolean): RootChildren {
    const missed = useRef<Missed>({ focus: false, press: false, disabled: false }).current
    missed.disabled = disabled === true
    const wrap = (node: ReactNode) => <MissedContext.Provider value={missed}>{node}</MissedContext.Provider>
    if (typeof children !== 'function') return wrap(children)
    return real ? (arg: { payload: unknown }) => wrap(children(arg)) : wrap(children({ payload: undefined }))
}

/** A trigger's `render` as `useRender` takes it, whose state type wants an index signature Base UI's state types lack. */
export type StandInRender = useRender.RenderProp | undefined

/**
 * The real trigger's side of the swap: its element, and once it is mounted the focus and the
 * press or right click its stand-in was given, with the app's own handlers kept from running twice.
 */
export function useReplay<E extends Element>(given: Ref<E> | undefined) {
    const missed = useMissedRecord()
    const node: RefObject<E | null> = useRef<E>(null)
    const replaying = useRef(false)
    const ref = useCallback(
        (element: E | null) => {
            node.current = element
            if (typeof given !== 'function') {
                if (given !== undefined && given !== null) given.current = element
                return
            }
            // A ref that hands back a cleanup gets its cleanup, not a call with null, as React does.
            const cleanup = given(element)
            if (typeof cleanup !== 'function') return
            return () => {
                node.current = null
                cleanup()
            }
        },
        [given],
    )
    useLayoutEffect(() => {
        if (missed?.focus !== true) return
        missed.focus = false
        if (node.current instanceof HTMLElement) node.current.focus({ preventScroll: true })
    }, [missed])
    useEffect(() => {
        const element = node.current
        if (missed === undefined || !(element instanceof HTMLElement)) return
        replaying.current = true
        if (missed.press) element.click()
        if (missed.point !== undefined) {
            const { x, y } = missed.point
            element.dispatchEvent(
                new globalThis.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2 }),
            )
        }
        replaying.current = false
        missed.press = false
        missed.point = undefined
    }, [missed])
    /** Wraps one of the app's handlers so a replayed event does not reach it a second time. */
    const once = <A extends unknown[]>(handler: ((...args: A) => void) | undefined) =>
        handler === undefined
            ? undefined
            : (...args: A) => {
                  if (!replaying.current) handler(...args)
              }
    return { ref, once }
}

/** A part only an open popup draws, which renders once the parts are here and nothing before. */
export function loadedPart<Parts, K extends keyof Parts>(useHere: () => Parts | undefined, name: K): Parts[K] {
    function Part(props: object) {
        const here = useHere()
        if (here === undefined || here === null) return null
        const Real = here[name] as ComponentType<object>
        return <Real {...props} />
    }
    return Part as Parts[K]
}
