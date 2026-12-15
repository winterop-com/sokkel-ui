import type { MediaChapter } from '@winterop-com/sokkel-ui/lib/chapters'
import { Chart } from '@winterop-com/sokkel-ui-charts/Chart'
import type { ChartSpec } from '@winterop-com/sokkel-ui-charts/kinds'
import { ComparisonSlide } from '@winterop-com/sokkel-ui-presentation/ComparisonSlide'
import type { DeckCaption, DeckCue, DeckSlide } from '@winterop-com/sokkel-ui-presentation/Deck'
import { PictureSlide } from '@winterop-com/sokkel-ui-presentation/PictureSlide'
import { QuoteSlide } from '@winterop-com/sokkel-ui-presentation/QuoteSlide'
import { Slide } from '@winterop-com/sokkel-ui-presentation/Slide'
import { StatementSlide } from '@winterop-com/sokkel-ui-presentation/StatementSlide'
import { StepsSlide } from '@winterop-com/sokkel-ui-presentation/StepsSlide'
import { TitleSlide } from '@winterop-com/sokkel-ui-presentation/TitleSlide'
import { HARBOR_DUSK } from '../../fixtures/photos'
import { RUN_ROWS, RUN_STATES } from '../../fixtures/runRows'

/** The four steps nightly-export runs, in order. */
export const EXPORT_STEPS = ['Fetch', 'Transform', 'Validate', 'Upload']

/** Every run of the month by job, stacked by state, each state in its status color. */
const RUNS_BY_STATE: ChartSpec = {
    rows: RUN_ROWS,
    x: 'job',
    series: 'state',
    seriesOrder: [...RUN_STATES],
    statuses: true,
    stack: 'stacked',
}

/**
 * A short talk on how the harbor project's nightly-export moved from a cron line to the scheduler:
 * a title, the problem, the move before and after, its four steps, where the export lands, how it
 * has run since, every run in a chart, and a quote.
 */
export const TALK: DeckSlide[] = [
    {
        id: 'title',
        title: 'Nightly-export moves to the scheduler',
        content: (
            <TitleSlide
                kicker="Harbor · Tidevann"
                headline="Nightly-export moves to the scheduler"
                subtitle="How the harbor project's export left a cron line behind"
            />
        ),
        notes: 'Open with the night it failed twice and Ada ran it by hand before the morning.',
    },
    {
        id: 'problem',
        title: 'The problem',
        content: <StatementSlide kicker="The problem" statement="One cron line on one host ran the whole export." />,
        notes: 'Nobody had touched the host in two years. Nothing told us when a run failed.',
    },
    {
        id: 'move',
        title: 'Before and after',
        steps: 2,
        content: (
            <ComparisonSlide
                kicker="The move"
                headline="Same job, new home"
                before="A cron line on one host, no retries, no log"
                after="A scheduled job on the worker, retried twice, every run logged"
            />
        ),
        notes: 'Show the before first. The after comes in on the next press.',
    },
    {
        id: 'steps',
        title: 'Four steps, every night',
        steps: EXPORT_STEPS.length,
        content: <StepsSlide kicker="Nightly-export · 02:00" headline="Four steps, every night" items={EXPORT_STEPS} />,
        notes: 'One press per step. Validate is the one that used to fail silently.',
    },
    {
        id: 'lands',
        title: 'Where the export lands',
        steps: 2,
        content: (
            <PictureSlide
                src={HARBOR_DUSK}
                alt="The harbor at dusk, a breakwater and two boats"
                kicker="Harbor project"
                headline="Where the export lands"
            />
        ),
        notes: 'The archive sits with the harbor team; they read it first thing.',
    },
    {
        id: 'since',
        title: 'On time',
        content: (
            <StatementSlide
                kicker="Since the move"
                figure="99.8%"
                statement="of nightly runs done before six"
                detail="412 nights on the scheduler"
            />
        ),
        notes: 'One late night, during the worker upgrade in May.',
    },
    {
        id: 'runs',
        title: 'Every run, by state',
        content: (
            <Slide kicker="Runs" headline="Every run, by state">
                <Chart kind="bar" label="Runs per job, stacked by state" {...RUNS_BY_STATE} />
            </Slide>
        ),
        notes: 'Failed runs now show up here, not in an inbox.',
    },
    {
        id: 'quote',
        title: 'We stopped watching the export',
        content: <QuoteSlide quote="We stopped watching the export. It just runs." name="Grace" role="Harbor project" />,
    },
]

/** The talk's three chapters, by the slide each starts at. */
export const TALK_CHAPTERS = [
    { title: 'The problem', slide: 0 },
    { title: 'The move', slide: 2 },
    { title: 'Since the move', slide: 5 },
]

/** The chapter a slide falls in, counted from 0. */
export function chapterOfSlide(slide: number): number {
    let found = 0
    TALK_CHAPTERS.forEach((chapter, index) => {
        if (chapter.slide <= slide) found = index
    })
    return found
}

/** The talk as an explainer: the moment of the narration each slide and step shows at, over 64 seconds. */
export const TALK_CUES: DeckCue[] = [
    { start: 0, slide: 0 },
    { start: 6, slide: 1 },
    { start: 12, slide: 2, step: 0 },
    { start: 17, slide: 2, step: 1 },
    { start: 22, slide: 3, step: 0 },
    { start: 25, slide: 3, step: 1 },
    { start: 28, slide: 3, step: 2 },
    { start: 31, slide: 3, step: 3 },
    { start: 35, slide: 4, step: 0 },
    { start: 38, slide: 4, step: 1 },
    { start: 44, slide: 5 },
    { start: 50, slide: 6 },
    { start: 57, slide: 7 },
]

/** The narration's captions, in step with the cues. */
export const TALK_CAPTIONS: DeckCaption[] = [
    { start: 0, end: 5.5, text: "This is how the harbor project's nightly export moved." },
    { start: 6, end: 11.5, text: 'For two years, one cron line on one host ran all of it.' },
    { start: 12, end: 16.5, text: 'So we gave the same job a new home.' },
    { start: 17, end: 21.5, text: 'On the worker it retries twice, and every run is logged.' },
    { start: 22, end: 24.5, text: 'Every night at two, it fetches,' },
    { start: 25, end: 27.5, text: 'transforms,' },
    { start: 28, end: 30.5, text: 'validates,' },
    { start: 31, end: 34.5, text: 'and uploads.' },
    { start: 35, end: 43.5, text: "The files land in the harbor's archive by morning." },
    { start: 44, end: 49.5, text: 'Since the move, almost every run is done before six.' },
    { start: 50, end: 56.5, text: 'Failed runs now show up here, not in an inbox.' },
    { start: 57, end: 64, text: 'As Grace put it: we stopped watching the export.' },
]

/** The explainer's chapters as a chapter badge reads them, each starting at its first slide's cue. */
export const TALK_TIMED_CHAPTERS: MediaChapter[] = TALK_CHAPTERS.map((chapter) => ({
    title: chapter.title,
    start: TALK_CUES.find((cue) => cue.slide === chapter.slide)?.start ?? 0,
}))

/** The cues and captions laid over a narration `seconds` long in place of 64. */
export function fitTalk(seconds: number): { cues: DeckCue[]; captions: DeckCaption[] } {
    const share = seconds / 64
    return {
        cues: TALK_CUES.map((cue) => ({ ...cue, start: cue.start * share })),
        captions: TALK_CAPTIONS.map((caption) => ({ ...caption, start: caption.start * share, end: caption.end * share })),
    }
}
