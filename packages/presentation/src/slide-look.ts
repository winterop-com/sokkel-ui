/**
 * The classes the slide layouts share. A slide is laid out on the deck's stage at one size, 64 by 36
 * rem, and the stage scales it to the room it has, so every size here is the type scale's and the
 * spacing scale's and keeps its share of the slide at any size.
 */

/** A slide's frame: the whole stage, with the room a broadcast keeps clear at its edges. */
export const SLIDE_FRAME = 'absolute inset-0 flex min-h-0 flex-col p-12'

/** A slide's headline: large and bold in the stage's ink, balanced over its lines. */
export const SLIDE_HEADLINE = 'text-display font-bold text-balance text-terminal-foreground'

/** The largest line a slide draws, a title slide's headline: half again the display size. */
export const SLIDE_TITLE = 'text-[length:calc(var(--text-display)*1.5)] leading-tight font-bold text-balance text-terminal-foreground'

/** A figure standing alone on a slide: two and a half times the display size, in the accent. */
export const SLIDE_FIGURE = 'text-[length:calc(var(--text-display)*2.5)] leading-none font-bold tabular-nums text-terminal-accent'

/** A line under a headline: a step down the scale, muted. */
export const SLIDE_SUBTITLE = 'text-page text-pretty text-terminal-muted'

/** The kicker over a headline: small, letter-spaced, in capitals, in the tone's ink. */
export const SLIDE_KICKER = 'text-base font-semibold tracking-(--text-eyebrow--letter-spacing) uppercase'

/** A raised neutral ground on the stage, for a panel or a step's tile that is not the current one. */
export const SLIDE_RAISED = 'bg-terminal-foreground/10'

/** How a revealed part comes and goes: its opacity, color and ground eased, at once under reduced motion. */
export const SLIDE_REVEAL = 'transition-[opacity,background-color,color,visibility] duration-base ease-out motion-reduce:transition-none'
