import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'

import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { VideoPlayer } from '@winterop-com/sokkel-ui/media/VideoPlayer'
import { ChapterBadge } from '@winterop-com/sokkel-ui-presentation/ChapterBadge'
import type { VideoOverlaySize } from '@winterop-com/sokkel-ui-presentation/LowerThird'
import clip from '../media/fixtures/clip.webm?url'
import { HARBOR_CHAPTERS } from './fixtures/harbor'

/**
 * Where a long video stands among its chapters, at the upper right of the picture, in
 * `VideoPlayer`'s `overlay`. Each player stands at 0:24 of the clip, paused, in the third of ten
 * chapters.
 */
const meta: Meta = { title: 'Presentation/Chapter badge' }
export default meta

/** A player in the middle of a plain page. */
function Ground({ children }: { children: ReactNode }) {
    return <div className="min-h-svh bg-background p-4 text-foreground sm:p-8">{children}</div>
}

/** Following the player's playhead through `chapters`: 3 / 10, the third chapter's title, and a segment for each. */
export const Default: StoryObj = {
    render: () => (
        <Ground>
            <VideoPlayer src={`${clip}#t=24`} preload="auto" overlay={<ChapterBadge chapters={HARBOR_CHAPTERS} />} />
        </Ground>
    ),
}

/** Given the chapter as `index` and `count` with its `title`, as an app that keeps its own place does; the seventh of ten here. */
export const Given: StoryObj = {
    render: () => (
        <Ground>
            <VideoPlayer
                src={`${clip}#t=24`}
                preload="auto"
                overlay={<ChapterBadge index={6} count={10} title="Noon on the quay" tone="warning" />}
            />
        </Ground>
    ),
}

/** Thirty chapters: the segments shorten to fit the badge, still one for each. */
export const ManyChapters: StoryObj = {
    name: 'Many chapters',
    render: () => (
        <Ground>
            <VideoPlayer
                src={`${clip}#t=24`}
                preload="auto"
                overlay={<ChapterBadge index={11} count={30} title="Spring tide at the harbor wall" />}
            />
        </Ground>
    ),
}

const SIZES: VideoOverlaySize[] = ['sm', 'md', 'lg']

/** The three sizes, each stepping up the type scale as the player grows. */
export const Sizes: StoryObj = {
    render: () => (
        <Ground>
            <Stack>
                {SIZES.map((size) => (
                    <VideoPlayer
                        key={size}
                        src={`${clip}#t=24`}
                        preload="auto"
                        overlay={<ChapterBadge size={size} chapters={HARBOR_CHAPTERS} />}
                    />
                ))}
            </Stack>
        </Ground>
    ),
}
