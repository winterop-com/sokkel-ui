/**
 * Playing the scene: each object's script started from where the object stands, then its
 * `update` called on every frame. The scene as edited is left as it was; Stop puts the view back.
 */

import type { LogLine } from '@winterop-com/sokkel-ui/LogView'
import { useCallback, useRef, useState } from 'react'

import { line } from './console'
import { LuaError, parse, Run, type Pose } from './lua'
import { roundVector, type Script, type Thing } from './model'

export type PlayState = 'stopped' | 'playing' | 'paused'

/** How long one step moves the scene on while it is paused, in seconds. */
export const STEP = 1 / 30

interface Running {
    id: string
    script: string
    run: Run
}

const poseOf = (thing: Thing): Pose => ({
    position: { x: thing.position[0], y: thing.position[1], z: thing.position[2] },
    rotation: { x: thing.rotation[0], y: thing.rotation[1], z: thing.rotation[2] },
    scale: { x: thing.scale[0], y: thing.scale[1], z: thing.scale[2] },
})

const said = (error: unknown) => (error instanceof LuaError ? `line ${String(error.line)}: ${error.message}` : String(error))

export interface Player {
    state: PlayState
    /** The objects as play has moved them, or undefined while stopped. */
    posed: Thing[] | undefined
    /** Seconds of scene time since play began. */
    time: number
    play: () => void
    pause: () => void
    stop: () => void
    step: () => void
    /** What the canvas calls on each frame while playing. */
    frame: (seconds: number) => void
}

export function usePlayer({
    things,
    scripts,
    timeScale,
    log,
}: {
    things: readonly Thing[]
    scripts: readonly Script[]
    timeScale: number
    log: (lines: LogLine[]) => void
}): Player {
    const [state, setState] = useState<PlayState>('stopped')
    const [posed, setPosed] = useState<Thing[] | undefined>(undefined)
    const [time, setTime] = useState(0)
    const running = useRef<Running[]>([])
    const base = useRef<Thing[]>([])
    const clock = useRef(0)
    /** What the scripts printed since the console was last told. */
    const printed = useRef<LogLine[]>([])

    const show = useCallback(() => {
        const poses = new Map(running.current.map((one) => [one.id, one.run.self]))
        setPosed(
            base.current.map((thing) => {
                const pose = poses.get(thing.id)
                if (pose === undefined) return thing
                return {
                    ...thing,
                    position: roundVector([pose.position.x, pose.position.y, pose.position.z]),
                    rotation: roundVector([pose.rotation.x, pose.rotation.y, pose.rotation.z]),
                    scale: roundVector([pose.scale.x, pose.scale.y, pose.scale.z]),
                }
            }),
        )
        setTime(clock.current)
    }, [])

    const advance = useCallback(
        (dt: number) => {
            clock.current += dt
            const failed: LogLine[] = []
            running.current = running.current.filter((one) => {
                one.run.time = clock.current
                try {
                    one.run.update(dt)
                    return true
                } catch (error) {
                    failed.push(line('error', one.script, `${said(error)}; stopped on ${nameOf(base.current, one.id)}`))
                    return false
                }
            })
            const lines = [...printed.current, ...failed]
            printed.current = []
            if (lines.length > 0) log(lines)
            show()
        },
        [log, show],
    )

    const start = useCallback(() => {
        base.current = [...things]
        clock.current = 0
        const lines: LogLine[] = [line('info', 'scene', `Playing with ${String(things.length)} objects`)]
        const byId = new Map(scripts.map((script) => [script.id, script]))
        const programs = new Map<string, ReturnType<typeof parse> | null>()
        running.current = []
        printed.current = []
        for (const thing of things) {
            if (thing.script === null) continue
            const script = byId.get(thing.script)
            if (script === undefined) {
                lines.push(line('warning', thing.name, `Its script ${thing.script} is not in the project`))
                continue
            }
            if (!programs.has(script.id)) {
                try {
                    programs.set(script.id, parse(script.source))
                } catch (error) {
                    programs.set(script.id, null)
                    lines.push(line('error', script.name, said(error)))
                }
            }
            const program = programs.get(script.id)
            if (program === null || program === undefined) continue
            const run = new Run(program, poseOf(thing), (text) =>
                printed.current.push(line('info', `${script.name} (${thing.name})`, text)),
            )
            try {
                run.start()
                running.current.push({ id: thing.id, script: script.name, run })
            } catch (error) {
                lines.push(line('error', script.name, `${said(error)}; not started on ${thing.name}`))
            }
        }
        log([...lines, ...printed.current])
        printed.current = []
        show()
    }, [things, scripts, log, show])

    const play = useCallback(() => {
        if (state === 'stopped') start()
        setState('playing')
    }, [state, start])

    const pause = useCallback(() => {
        if (state === 'playing') setState('paused')
    }, [state])

    const stop = useCallback(() => {
        if (state === 'stopped') return
        setState('stopped')
        running.current = []
        setPosed(undefined)
        setTime(0)
        log([line('info', 'scene', `Stopped after ${clock.current.toFixed(1)} s; the scene is back as edited`)])
    }, [state, log])

    const step = useCallback(() => {
        if (state === 'playing') return
        if (state === 'stopped') start()
        setState('paused')
        advance(STEP * timeScale)
    }, [state, start, advance, timeScale])

    const frame = useCallback((seconds: number) => advance(Math.min(seconds, 0.1) * timeScale), [advance, timeScale])

    return { state, posed, time, play, pause, stop, step, frame }
}

const nameOf = (things: readonly Thing[], id: string) => things.find((thing) => thing.id === id)?.name ?? id
