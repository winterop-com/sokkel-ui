import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'

import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { ChapterBadge } from '@winterop-com/sokkel-ui-presentation/ChapterBadge'
import { Deck } from '@winterop-com/sokkel-ui-presentation/Deck'
import { DeckPlayer } from '@winterop-com/sokkel-ui-presentation/DeckPlayer'
import { tuneUrl } from '../media/fixtures/tune'
import { chapterOfSlide, fitTalk, TALK, TALK_CAPTIONS, TALK_CHAPTERS, TALK_CUES, TALK_TIMED_CHAPTERS } from './fixtures/talk'

/**
 * A slide deck from one set of slides, given live or played to a narration: a short Tidevann talk on
 * how the harbor project's nightly-export moved from a cron line to the scheduler. Each deck takes
 * keys once it has focus: the arrows, Space, Page Up and Page Down, Home and End, F for full screen,
 * P for the presenter's view and C for captions.
 */
const meta: Meta = { title: 'Presentation/Deck' }
export default meta

/** A deck at the width of a plain page. */
function Ground({ children }: { children: ReactNode }) {
    return <div className="min-h-svh bg-background p-4 text-foreground sm:p-8">{children}</div>
}

/** The talk at its title slide, driven live: the bar under the stage, the progress line along its foot. */
export const Default: StoryObj = {
    render: () => (
        <Ground>
            <Deck slides={TALK} />
        </Ground>
    ),
}

/** The four steps, revealed one by one: at the third, the steps taken on raised tiles, the current one's in the accent, the last dimmed. */
export const Steps: StoryObj = {
    render: () => (
        <Ground>
            <Deck slides={TALK} defaultSlide={3} defaultStep={2} />
        </Ground>
    ),
}

/** The talk held by the app, with a chapter badge over every slide saying where it stands. */
export const Chapters: StoryObj = {
    render: function Render() {
        const [slide, setSlide] = useState(3)
        const chapter = chapterOfSlide(slide)
        return (
            <Ground>
                <Deck
                    slides={TALK}
                    slide={slide}
                    onSlideChange={setSlide}
                    defaultStep={1}
                    overlay={<ChapterBadge index={chapter} count={TALK_CHAPTERS.length} title={TALK_CHAPTERS[chapter].title} />}
                />
            </Ground>
        )
    },
}

/** The presenter's view: the slide, the next one, the speaker's notes and the time the talk has run, from the app's clock. */
export const Presenter: StoryObj = {
    render: () => (
        <Ground>
            <Deck slides={TALK} defaultSlide={2} defaultView="presenter" elapsed={754} />
        </Ground>
    ),
}

/**
 * The presenter's view in a window of its own: press P, or the presenter view's button, and it opens
 * beside this one, the slide, the next one, the notes and the time there, the slide alone here for
 * the audience. Both windows show the same deck and take its keys; closing the window comes back to
 * the audience's view. Where the browser blocks the window, the presenter's view shows here.
 */
export const PresenterWindow: StoryObj = {
    name: 'Presenter window',
    render: () => (
        <Ground>
            <Deck slides={TALK} defaultSlide={2} presenterWindow elapsed={754} />
        </Ground>
    ),
}

/**
 * The same slides as an explainer, at 0:29 of the narration: the slide and step from the cue in
 * force, the caption at the stage's foot in the viewer's caption settings, and the chapter badge
 * following the same position.
 */
export const Explainer: StoryObj = {
    render: () => (
        <Ground>
            <Deck
                slides={TALK}
                cues={TALK_CUES}
                captions={TALK_CAPTIONS}
                position={29}
                overlay={<ChapterBadge chapters={TALK_TIMED_CHAPTERS} position={29} />}
            />
        </Ground>
    ),
}

/** At 0:39, the picture with its lower third: the lower third keeps above the caption's two lines, as it does over a video. */
export const LowerThird: StoryObj = {
    name: 'Lower third',
    render: () => (
        <Ground>
            <Deck
                slides={TALK}
                cues={TALK_CUES}
                captions={TALK_CAPTIONS}
                position={39}
                overlay={<ChapterBadge chapters={TALK_TIMED_CHAPTERS} position={39} />}
            />
        </Ground>
    ),
}

/** The explainer with its narration, played through `AudioPlayer` under the stage: press play and the slides follow it. */
export const Narrated: StoryObj = {
    render: function Render() {
        const [src] = useState(tuneUrl)
        const { cues, captions } = fitTalk(8)
        return (
            <Ground>
                <DeckPlayer slides={TALK} src={src} duration={8} cues={cues} captions={captions} />
            </Ground>
        )
    },
}

/** A deck filling the height it is given, the stage fitted to the room the bar leaves, its slide centered on the dark ground. */
export const Filled: StoryObj = {
    render: () => (
        <Stack gap="none" className="h-svh bg-background p-4 text-foreground">
            <Deck slides={TALK} defaultSlide={5} fill />
        </Stack>
    ),
}
