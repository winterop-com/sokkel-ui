import type { Simulation, SimulationLinkDatum } from 'd3-force'
import type { ForceEngine, ForceBody } from './force'

let engine: Promise<ForceEngine> | undefined

/** Loads d3-force once; a load that fails is tried again the next time. */
export function loadForce(): Promise<ForceEngine> {
    engine ??= import('d3-force').catch((error: unknown) => {
        engine = undefined
        throw error
    })
    return engine
}

/** How long a link pulls toward, between the two bodies' middles. */
export const FORCE_LINK = 110

/** Ticks run at once before the first drawing, so it already shows the network's shape; the rest settle live. */
export const FORCE_WARM_TICKS = 150

/**
 * A simulation of the bodies and their links, stopped: links pull linked bodies to `FORCE_LINK`
 * apart, every body pushes the others away, none overlaps another, and a weak pull toward the
 * middle keeps parts with no link between them in view. d3-force starts bodies with no place on a
 * spiral and jiggles them from a seeded source, so the same network settles the same way each time.
 */
export function forceSimulation(
    using: ForceEngine,
    bodies: ForceBody[],
    links: readonly { source: string; target: string }[],
): Simulation<ForceBody, SimulationLinkDatum<ForceBody>> {
    return using
        .forceSimulation(bodies)
        .force(
            'link',
            using
                .forceLink<ForceBody, SimulationLinkDatum<ForceBody>>(links.map((link) => ({ ...link })))
                .id((body) => body.id)
                .distance(FORCE_LINK),
        )
        .force('charge', using.forceManyBody<ForceBody>().strength(-380).distanceMax(600))
        .force(
            'collide',
            using.forceCollide<ForceBody>((body) => body.radius),
        )
        .force('x', using.forceX<ForceBody>(0).strength(0.07))
        .force('y', using.forceY<ForceBody>(0).strength(0.07))
        .alphaMin(0.004)
        .stop()
}

/** Ticks a simulation until it settles or `most` ticks have run. */
export function settle(simulation: Simulation<ForceBody, SimulationLinkDatum<ForceBody>>, most: number): void {
    for (let tick = 0; tick < most && simulation.alpha() >= simulation.alphaMin(); tick += 1) simulation.tick()
}
