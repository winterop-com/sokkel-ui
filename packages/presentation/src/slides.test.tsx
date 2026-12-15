import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { LocaleProvider } from '@winterop-com/sokkel-ui/LocaleProvider'
import nb from '../messages/nb.json'
import { ComparisonSlide } from './ComparisonSlide'
import { Kicker } from './Kicker'
import { PictureSlide } from './PictureSlide'
import { QuoteSlide } from './QuoteSlide'
import { Slide } from './Slide'
import { StatementSlide } from './StatementSlide'
import { StepsSlide, stepStates } from './StepsSlide'
import { TitleSlide } from './TitleSlide'
import { SlideStepProvider } from './slide-step'

const STEPS = ['Fetch', 'Transform', 'Validate', 'Upload']

/** `node` drawn as a deck slide of `steps` steps draws it at `step`. */
const atStep = (node: React.ReactNode, step: number, steps: number) =>
    renderToStaticMarkup(<SlideStepProvider value={{ step, steps }}>{node}</SlideStepProvider>)

describe('the kicker', () => {
    it('is letter-spaced, in capitals, in the accent or a tone', () => {
        const html = renderToStaticMarkup(<Kicker>Harbor · 2026</Kicker>)
        expect(html).toContain('uppercase')
        expect(html).toContain('text-terminal-accent')
        expect(renderToStaticMarkup(<Kicker tone="warning">Juniper</Kicker>)).toContain('text-terminal-warning')
    })
})

describe('StepsSlide', () => {
    it('marks the steps done, current and later', () => {
        expect(stepStates(4, 1)).toEqual(['done', 'current', 'later', 'later'])
        expect(stepStates(3, undefined)).toEqual(['done', 'done', 'done'])
    })

    it('follows the step of the deck slide it is drawn in, the current tile in the accent', () => {
        const html = atStep(<StepsSlide items={STEPS} />, 2, 4)
        expect(html.match(/data-step="done"/g)?.length).toBe(2)
        expect(html).toContain('aria-current="step"')
        expect(html).toContain('bg-terminal-accent')
        expect(html).toContain('opacity-40')
    })

    it('hides the later steps in their places when asked, and shows every one outside a deck', () => {
        const hidden = atStep(<StepsSlide items={STEPS} later="hidden" />, 0, 4)
        expect(hidden.match(/aria-hidden="true"[^>]*data-step|data-step="later"[^>]*aria-hidden="true"/g)?.length).toBe(3)
        expect(hidden).toContain('invisible')
        const alone = renderToStaticMarkup(<StepsSlide items={STEPS} />)
        expect(alone).not.toContain('aria-current')
        expect(renderToStaticMarkup(<StepsSlide items={STEPS} step={3} />)).toContain('aria-current')
    })

    it('draws more than four steps a size down', () => {
        expect(renderToStaticMarkup(<StepsSlide items={STEPS} />)).toContain('size-14')
        expect(renderToStaticMarkup(<StepsSlide items={[...STEPS, 'Notify']} />)).toContain('size-11')
    })
})

describe('ComparisonSlide', () => {
    it('shows the side before alone at the first of two steps, then the side after', () => {
        const before = atStep(<ComparisonSlide before="A cron line" after="A scheduled job" />, 0, 2)
        expect(before).toMatch(/data-slot="comparison-after" aria-hidden="true"/)
        const after = atStep(<ComparisonSlide before="A cron line" after="A scheduled job" />, 1, 2)
        expect(after).not.toMatch(/data-slot="comparison-after" aria-hidden/)
        expect(renderToStaticMarkup(<ComparisonSlide before="A" after="B" />)).toContain('After')
    })

    it('says its labels in the language the app is in', () => {
        const html = renderToStaticMarkup(
            <LocaleProvider locale="nb" messages={nb}>
                <ComparisonSlide before="A" after="B" />
            </LocaleProvider>,
        )
        expect(html).toContain('Før')
        expect(html).toContain('Etter')
    })
})

describe('the other layouts', () => {
    it('draw a title, a statement, a figure and a quote', () => {
        expect(renderToStaticMarkup(<TitleSlide kicker="Harbor" headline="Nightly-export moves" subtitle="How" />)).toContain('<h2')
        const figure = renderToStaticMarkup(<StatementSlide figure="99.8%" statement="of nightly runs on time" />)
        expect(figure).toContain('data-slot="statement-figure"')
        expect(figure).toContain('text-terminal-accent')
        const quote = renderToStaticMarkup(<QuoteSlide quote="It just runs." name="Grace" role="Harbor project" />)
        expect(quote).toContain('<blockquote')
        expect(quote).toContain('<figcaption')
    })

    it('fill a free slide with what the app puts in it', () => {
        const html = renderToStaticMarkup(
            <Slide headline="Runs">
                <p>chart</p>
            </Slide>,
        )
        expect(html).toContain('data-slot="slide-body"')
    })

    it("slide a picture slide's lower third in at its second step", () => {
        const first = atStep(<PictureSlide src="harbor.png" alt="" headline="Where the export lands" />, 0, 2)
        expect(first).toContain('aria-hidden="true"')
        const second = atStep(<PictureSlide src="harbor.png" alt="" headline="Where the export lands" />, 1, 2)
        expect(second).toContain('data-open="true"')
        expect(renderToStaticMarkup(<PictureSlide src="harbor.png" />)).not.toContain('lower-third')
    })
})
