import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'

import { Chart } from '@winterop-com/sokkel-ui-charts/Chart'
import { ComparisonSlide } from '@winterop-com/sokkel-ui-presentation/ComparisonSlide'
import { Deck } from '@winterop-com/sokkel-ui-presentation/Deck'
import { PictureSlide } from '@winterop-com/sokkel-ui-presentation/PictureSlide'
import { QuoteSlide } from '@winterop-com/sokkel-ui-presentation/QuoteSlide'
import { Slide } from '@winterop-com/sokkel-ui-presentation/Slide'
import { StatementSlide } from '@winterop-com/sokkel-ui-presentation/StatementSlide'
import { StepsSlide } from '@winterop-com/sokkel-ui-presentation/StepsSlide'
import { TitleSlide } from '@winterop-com/sokkel-ui-presentation/TitleSlide'
import { LIGHTHOUSE } from '../fixtures/photos'
import { RUN_ROWS } from '../fixtures/runRows'
import { EXPORT_STEPS } from './fixtures/talk'

/**
 * The slide layouts, each alone on a deck's stage: a title, numbered steps, a statement or a big
 * number, a comparison, a quote, a picture with a lower third, and a free slide holding a chart.
 * Each is laid out at one size and scaled to the stage, so it reads the same at any width.
 */
const meta: Meta = { title: 'Presentation/Slide layouts' }
export default meta

/** One slide on a stage with no bar and no progress line, at `step` of `steps`. */
function One({ children, steps, step }: { children: ReactNode; steps?: number; step?: number }) {
    return (
        <div className="min-h-svh bg-background p-4 text-foreground sm:p-8">
            <Deck slides={[{ content: children, steps }]} defaultStep={step} controls={false} progress={false} />
        </div>
    )
}

/** A title slide: the kicker in the accent, the largest headline a slide draws, a muted subtitle. */
export const Title: StoryObj = {
    render: () => (
        <One>
            <TitleSlide
                kicker="Harbor · Tidevann"
                headline="Nightly-export moves to the scheduler"
                subtitle="How the harbor project's export left a cron line behind"
            />
        </One>
    ),
}

/** Numbered steps at the second of four: the first taken, the second current in the accent, the rest dimmed. */
export const Steps: StoryObj = {
    render: () => (
        <One steps={4} step={1}>
            <StepsSlide kicker="Nightly-export · 02:00" headline="Four steps, every night" items={EXPORT_STEPS} />
        </One>
    ),
}

/** The steps still to come hidden in their places, so the list never moves as it fills. */
export const StepsHidden: StoryObj = {
    name: 'Steps hidden',
    render: () => (
        <One steps={4} step={1}>
            <StepsSlide kicker="Nightly-export · 02:00" headline="Four steps, every night" items={EXPORT_STEPS} later="hidden" />
        </One>
    ),
}

/** Six steps, drawn a size down so they fit, the fifth current. */
export const ManySteps: StoryObj = {
    name: 'Many steps',
    render: () => (
        <One steps={6} step={4}>
            <StepsSlide
                kicker="Rebuild-index"
                headline="From a fresh copy to the search"
                items={[
                    'Fetch the catalog',
                    'Transform each record',
                    'Validate the fields',
                    'Upload the index',
                    'Notify the api',
                    'Swap the alias',
                ]}
            />
        </One>
    ),
}

/** One statement in the middle of the stage, as large as a headline. */
export const Statement: StoryObj = {
    render: () => (
        <One>
            <StatementSlide kicker="The problem" statement="One cron line on one host ran the whole export." />
        </One>
    ),
}

/** A big number in the accent, the statement under it saying what it counts, and a muted detail. */
export const Figure: StoryObj = {
    render: () => (
        <One>
            <StatementSlide
                kicker="Since the move"
                figure="99.8%"
                statement="of nightly runs done before six"
                detail="412 nights on the scheduler"
            />
        </One>
    ),
}

/** Before → after, at the second of two steps: the side after in, edged and labeled in the accent. */
export const Comparison: StoryObj = {
    render: () => (
        <One steps={2} step={1}>
            <ComparisonSlide
                kicker="The move"
                headline="Same job, new home"
                before="A cron line on one host, no retries, no log"
                after="A scheduled job on the worker, retried twice, every run logged"
            />
        </One>
    ),
}

/** The same comparison at its first step: the side before alone, the side after keeping its place. */
export const ComparisonBefore: StoryObj = {
    name: 'Comparison before',
    render: () => (
        <One steps={2} step={0}>
            <ComparisonSlide
                kicker="The move"
                headline="Same job, new home"
                before="A cron line on one host, no retries, no log"
                after="A scheduled job on the worker, retried twice, every run logged"
            />
        </One>
    ),
}

/** A quotation: the mark in the accent, the words large, who said it under them. */
export const Quote: StoryObj = {
    render: () => (
        <One>
            <QuoteSlide
                kicker="From the harbor team"
                quote="We stopped watching the export. It just runs."
                name="Grace"
                role="Harbor project"
            />
        </One>
    ),
}

/** A picture filling the stage, with a lower third naming it at its lower left. */
export const Picture: StoryObj = {
    render: () => (
        <One>
            <PictureSlide
                src={LIGHTHOUSE}
                alt="The lighthouse at the end of the breakwater"
                kicker="Larkspur project"
                headline="The lighthouse sensors"
            />
        </One>
    ),
}

/** A free slide holding a chart from the charts package, which fills the room under the headline. */
export const Free: StoryObj = {
    render: () => (
        <One>
            <Slide kicker="Runs" headline="Rows moved, by project">
                <Chart
                    kind="bar"
                    label="Rows moved per job, stacked by project"
                    rows={RUN_ROWS}
                    x="job"
                    y="rows"
                    series="project"
                    stack="stacked"
                />
            </Slide>
        </One>
    ),
}
