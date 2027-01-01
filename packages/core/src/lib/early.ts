import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

/**
 * A part that an app loads before it draws it. `load` gets the module. After that, the first drawing of `Part` is
 * immediate.
 *
 * With `lazy` alone, the first drawing always waits for a promise, also when the module is there. React then shows the
 * fallback for at least 300 ms, and the keys that a person presses in that time are lost.
 */
export function early<M, P>(get: () => Promise<M>, pick: (module: M) => ComponentType<P>) {
    let loaded: M | undefined
    const load = async () => (loaded = await get())
    const Part = lazy(() => {
        if (loaded === undefined) return load().then((module) => ({ default: pick(module) }))
        const part = { default: pick(loaded) }
        // `lazy` reads a thenable that answers immediately in the same drawing.
        // oxlint-disable-next-line unicorn/no-thenable -- `lazy` calls only its `then`
        return { then: (done: (value: typeof part) => void) => done(part) } as unknown as Promise<typeof part>
    }) as LazyExoticComponent<ComponentType<P>>
    return { load, Part }
}
