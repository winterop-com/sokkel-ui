import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'

import { createStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { Columns, Stack } from '@winterop-com/sokkel-ui/Layout'
import type { CaptionSettings } from '@winterop-com/sokkel-ui/media/captions'
import { VideoPlayer, type VideoTrack } from '@winterop-com/sokkel-ui/media/VideoPlayer'
import { ChapterBadge } from '@winterop-com/sokkel-ui-media/ChapterBadge'
import { LowerThird, type VideoOverlaySize, type VideoOverlayTone } from '@winterop-com/sokkel-ui-media/LowerThird'
import captions from './fixtures/captions.vtt?url'
import clip from './fixtures/clip.webm?url'
import { HARBOR_CHAPTERS } from './fixtures/harbor'

/**
 * A title over a video, as a documentary names who or what is on screen: in `VideoPlayer`'s
 * `overlay`, at the lower left of the picture. Each player stands at 0:24 of the clip, paused.
 */
const meta: Meta = { title: 'Media/Lower third' }
export default meta

const KICKER = 'Same project, new name'
const HEADLINE = 'Juniper → Larkspur · 2024'

/** The clip's English captions, on as it loads. */
const ENGLISH: VideoTrack[] = [{ src: captions, label: 'English', lang: 'en', default: true }]

/** A player in the middle of a plain page. */
function Ground({ children }: { children: ReactNode }) {
    return <div className="min-h-svh bg-background p-4 text-foreground sm:p-8">{children}</div>
}

/** A player with its own caption store, so what a viewer chose in another story does not carry over. */
function Captioned({ overlay, controls = false }: { overlay: ReactNode; controls?: boolean }) {
    const [store] = useState(() => createStore<Partial<CaptionSettings>>({}))
    return (
        <VideoPlayer
            src={`${clip}#t=24`}
            preload="auto"
            title="The harbor at dawn"
            tracks={ENGLISH}
            captionStore={store}
            defaultControlsVisible={controls}
            overlay={overlay}
        />
    )
}

/** The kicker in the theme's accent over the headline, with the accent's bar down the start edge. */
export const Default: StoryObj = {
    render: () => (
        <Ground>
            <VideoPlayer src={`${clip}#t=24`} preload="auto" overlay={<LowerThird kicker={KICKER} headline={HEADLINE} />} />
        </Ground>
    ),
}

/**
 * Shown for a span of the video: `from` 0:20 `to` 0:30, read off the player's playhead, so it slides
 * in at 0:20 and out at 0:30 (here it stands at 0:24). An app that holds it itself gives `open`.
 */
export const Timed: StoryObj = {
    render: () => (
        <Ground>
            <VideoPlayer
                src={`${clip}#t=24`}
                preload="auto"
                overlay={<LowerThird kicker="Harbor master" headline="Margaret" from={20} to={30} />}
            />
        </Ground>
    ),
}

const TONES: { tone: VideoOverlayTone; kicker: string; headline: string }[] = [
    { tone: 'primary', kicker: KICKER, headline: HEADLINE },
    { tone: 'neutral', kicker: 'Recorded', headline: 'The north pier, 06:40' },
    { tone: 'good', kicker: 'Back in service', headline: 'The harbor crane' },
    { tone: 'warning', kicker: 'Storm warning', headline: 'Gale from the north-west' },
    { tone: 'critical', kicker: 'Closed', headline: 'The outer breakwater' },
]

/** Each tone: the theme's accent, then plain, good, worrying and bad news, the bar and the kicker in its ink. */
export const Tones: StoryObj = {
    render: () => (
        <Ground>
            <Columns count={2} min="lg">
                {TONES.map((one) => (
                    <VideoPlayer
                        key={one.tone}
                        src={`${clip}#t=24`}
                        preload="auto"
                        overlay={<LowerThird tone={one.tone} kicker={one.kicker} headline={one.headline} />}
                    />
                ))}
            </Columns>
        </Ground>
    ),
}

const SIZES: VideoOverlaySize[] = ['sm', 'md', 'lg']

/** The three sizes, each stepping up the type scale as the player grows, so it keeps its share of the picture in full screen. */
export const Sizes: StoryObj = {
    render: () => (
        <Ground>
            <Stack>
                {SIZES.map((size) => (
                    <VideoPlayer
                        key={size}
                        src={`${clip}#t=24`}
                        preload="auto"
                        overlay={<LowerThird size={size} kicker={KICKER} headline={HEADLINE} />}
                    />
                ))}
            </Stack>
        </Ground>
    ),
}

/**
 * With captions on, it keeps above two lines of them, so the caption reads on its own line under it;
 * with the controls shown it keeps above them too, and the captions rise with it.
 */
export const WithCaptions: StoryObj = {
    name: 'With captions',
    render: () => (
        <Ground>
            <Stack>
                <Captioned overlay={<LowerThird kicker={KICKER} headline={HEADLINE} />} />
                <Captioned controls overlay={<LowerThird kicker={KICKER} headline={HEADLINE} />} />
            </Stack>
        </Ground>
    ),
}

/**
 * A documentary's frame: the lower third and the chapter badge over the same picture, captions on
 * and the controls shown, each in its corner.
 */
export const Documentary: StoryObj = {
    render: () => (
        <Ground>
            <Captioned
                controls
                overlay={
                    <>
                        <ChapterBadge chapters={HARBOR_CHAPTERS} />
                        <LowerThird kicker={KICKER} headline={HEADLINE} />
                    </>
                }
            />
        </Ground>
    ),
}
