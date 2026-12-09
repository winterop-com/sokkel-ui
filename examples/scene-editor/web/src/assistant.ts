/**
 * The scene's assistant, simulated: it reads a request about the object in the chat's context and
 * makes the change it names (move, turn, scale, color, hide or show, duplicate, delete, add an
 * object, or a script's speed), saying what it did. What it cannot read, it says so, with what it
 * can do.
 */

import { localNumber, setLocalNumber } from './lua'
import { copyOf, PREFABS, round, roundVector, thingOf, type PrefabId, type Script, type Thing } from './model'

export interface Answer {
    text: string
    /** The objects after the change, when it made one. */
    things?: Thing[]
    /** A script changed, when it changed one. */
    script?: Script
    /** The object to select after the change. */
    select?: string | null
}

const COLORS: Record<string, string> = {
    red: '#b22222',
    green: '#2e8b57',
    blue: '#4682b4',
    yellow: '#ffd700',
    orange: '#ff8c00',
    white: '#f5f5f5',
    black: '#1f1f1f',
    gray: '#808080',
    grey: '#808080',
    brown: '#8b4513',
    purple: '#6a5acd',
}

const AXES: Record<string, [number, number]> = {
    up: [1, 1],
    down: [1, -1],
    left: [0, -1],
    right: [0, 1],
    forward: [2, -1],
    back: [2, 1],
    backward: [2, 1],
}

const HELP =
    'I can change the object in context: **move** it up, down, left, right, forward or back by some meters, **turn** it by degrees, **scale** it, color it (red, green, blue, yellow, orange, white, gray), **hide** or **show** it, **duplicate** or **delete** it, and make its script **faster** or **slower**. I can also **add** a buoy, a skiff, a trawler, a rock, a pier or a lighthouse.'

const amount = (text: string, fallback: number) => {
    const found = /(-?\d+(?:\.\d+)?)/.exec(text)
    return found === null ? fallback : Number(found[1])
}

const fixed = (vector: readonly number[]) => vector.map((value) => String(round(value))).join(', ')

/** The answer to `prompt` about `thing` (none when the chat has no object in context). */
export function answer(prompt: string, thing: Thing | undefined, things: Thing[], scripts: readonly Script[]): Answer {
    const said = prompt.toLowerCase()

    const added = /\b(add|place|put|new)\b/.test(said) ? (Object.keys(PREFABS) as PrefabId[]).find((id) => said.includes(id)) : undefined
    if (added !== undefined) {
        const at = thing === undefined ? ([0, 0, 0] as const) : roundVector([thing.position[0] + 2, 0, thing.position[2] + 2])
        const made = thingOf(added, things, at)
        return {
            text: `Added **${made.name}** at ${fixed(made.position)}${thing === undefined ? '' : `, beside ${thing.name}`}, and selected it.`,
            things: [...things, made],
            select: made.id,
        }
    }

    if (thing === undefined)
        return { text: `Select an object in the viewport or the hierarchy first, so I know which one you mean. ${HELP}` }
    const set = (patch: Partial<Thing>) => things.map((one) => (one.id === thing.id ? { ...one, ...patch } : one))

    if (/\b(delete|remove)\b/.test(said))
        return { text: `Deleted **${thing.name}**.`, things: things.filter((one) => one.id !== thing.id), select: null }

    if (/\b(duplicate|copy|clone)\b/.test(said)) {
        const named = copyOf(thing, things)
        return {
            text: `Duplicated **${thing.name}** as **${named.name}**, a step to the side.`,
            things: [...things, named],
            select: named.id,
        }
    }

    if (/\bhide\b/.test(said))
        return {
            text: `**${thing.name}** is hidden; show it again from the hierarchy's eye or by asking.`,
            things: set({ visible: false }),
        }
    if (/\bshow\b/.test(said)) return { text: `**${thing.name}** is shown.`, things: set({ visible: true }) }

    const color = Object.keys(COLORS).find((name) => new RegExp(`\\b${name}\\b`).test(said))
    if (color !== undefined) return { text: `Painted **${thing.name}** ${color}.`, things: set({ color: COLORS[color] }) }

    if (/\b(move|raise|lower|lift|shift)\b/.test(said)) {
        const way =
            Object.keys(AXES).find((name) => new RegExp(`\\b${name}\\b`).test(said)) ??
            (said.includes('raise') || said.includes('lift') ? 'up' : said.includes('lower') ? 'down' : undefined)
        if (way === undefined) return { text: 'Which way: up, down, left, right, forward or back?' }
        const [axis, sign] = AXES[way] ?? [1, 1]
        const by = Math.abs(amount(said, 1))
        const position = [...thing.position]
        position[axis] = (position[axis] ?? 0) + sign * by
        const next = roundVector(position)
        return { text: `Moved **${thing.name}** ${way} by ${String(by)} m, to ${fixed(next)}.`, things: set({ position: next }) }
    }

    if (/\b(turn|rotate|spin)\b/.test(said)) {
        const by = amount(said, 90) * (/\b(left|counter)/.test(said) ? -1 : 1)
        const rotation = roundVector([thing.rotation[0], (((thing.rotation[1] + by) % 360) + 360) % 360, thing.rotation[2]])
        return { text: `Turned **${thing.name}** by ${String(by)} degrees about Y, to ${String(rotation[1])}.`, things: set({ rotation }) }
    }

    if (/\b(scale|bigger|larger|smaller|shrink|grow)\b/.test(said)) {
        const factor = /\b(smaller|shrink)\b/.test(said)
            ? 0.5
            : /\b(bigger|larger|grow)\b/.test(said) && !/\d/.test(said)
              ? 2
              : amount(said, 1)
        if (factor <= 0) return { text: 'A scale has to be more than 0.' }
        const scale = roundVector(thing.scale.map((value) => value * factor))
        return { text: `Scaled **${thing.name}** by ${String(factor)}, to ${fixed(scale)}.`, things: set({ scale }) }
    }

    if (/\b(faster|slower|speed)\b/.test(said)) {
        const script = scripts.find((one) => one.id === thing.script)
        if (script === undefined) return { text: `**${thing.name}** has no script to speed up or slow down. Give it one in the inspector.` }
        const name = ['speed', 'period', 'lap'].find((key) => localNumber(script.source, key) !== undefined)
        const now = name === undefined ? undefined : localNumber(script.source, name)
        if (name === undefined || now === undefined)
            return { text: `${script.name} sets no \`speed\`, \`period\` or \`lap\` I could change; edit it in its tab.` }
        const quicker = !said.includes('slower')
        // A speed grows to go faster; a period or a lap shrinks.
        const factor = name === 'speed' ? (quicker ? 2 : 0.5) : quicker ? 0.5 : 2
        const next = round(now * factor)
        return {
            text: `Set \`${name}\` in ${script.name} from ${String(now)} to ${String(next)}; it plays ${quicker ? 'faster' : 'slower'} on every object that runs it. Undo covers the scene, not scripts: ask again or edit it in its tab to change it back.`,
            script: { ...script, source: setLocalNumber(script.source, name, next) },
        }
    }

    return { text: `I did not catch that. ${HELP}` }
}

/** The answer to a request of several clauses (“make it blue and move it up 2”), each made in turn on what the one before left. */
export function answerAll(prompt: string, thing: Thing | undefined, things: Thing[], scripts: readonly Script[]): Answer {
    const clauses = prompt
        .split(/\s*(?:,|;|\band then\b|\bthen\b|\band\b)\s*/i)
        .map((clause) => clause.trim())
        .filter((clause) => clause !== '')
    if (clauses.length <= 1) return answer(prompt, thing, things, scripts)
    let now = things
    let about = thing
    let script: Script | undefined
    let select: string | null | undefined
    const texts: string[] = []
    for (const clause of clauses) {
        const one = answer(clause, about, now, script === undefined ? scripts : scripts.map((s) => (s.id === script?.id ? script : s)))
        texts.push(one.text)
        if (one.things !== undefined) now = one.things
        if (one.script !== undefined) script = one.script
        if (one.select !== undefined) select = one.select
        about = select === undefined ? now.find((one) => one.id === about?.id) : (now.find((one) => one.id === select) ?? undefined)
    }
    return { text: texts.join('\n\n'), things: now === things ? undefined : now, script, select }
}
