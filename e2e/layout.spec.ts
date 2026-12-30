import { existsSync, readFileSync } from 'node:fs'

import { expect, test } from '@playwright/test'

import { settled } from './settled.ts'
import { routeTiles } from './tiles.ts'

/**
 * Every story at the narrow widths the library supports: a foldable folded and unfolded, the
 * narrowest and widest phones, and tablets upright and on their side. A story passes when it renders
 * without throwing (no uncaught error, no Storybook error screen), its page never scrolls sideways,
 * so nothing runs past the edge of the screen, and no scroll area inside it scrolls sideways past
 * everything it shows: a swipe there would only bring an empty pane into view. A drawn diagram fits
 * its frame, and the buttons of a video player stay inside it.
 */
interface Entry {
    id: string
    type: string
    tags?: string[]
}

const INDEX = 'storybook-static/index.json'

const WIDTHS = {
    'foldable folded': 344,
    'phone narrow': 360,
    phone: 390,
    'phone wide': 430,
    'foldable open': 690,
    tablet: 768,
    'tablet wide': 1024,
}

/**
 * The scroll areas in the page that scroll sideways further than anything visible in them reaches,
 * each named with how far it scrolls and how far its content goes. Something laid out but not drawn
 * (hidden, transparent) widens a scroll area without showing there; the area's own end padding and
 * a few pixels of margin are allowed.
 */
function emptyScroll(): string[] {
    const found: string[] = []
    for (const box of document.body.querySelectorAll<HTMLElement>('*')) {
        const style = getComputedStyle(box)
        if (!/auto|scroll/.test(style.overflowX)) continue
        const shown = box.clientWidth
        if (shown === 0 || box.scrollWidth <= shown + 1 || !box.checkVisibility()) continue
        const start = box.getBoundingClientRect().left + box.clientLeft - box.scrollLeft
        const shows = (element: Element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
        let reach = 0
        for (const inner of box.querySelectorAll('*')) {
            const rect = inner.getBoundingClientRect()
            if (rect.width === 0 || rect.height === 0 || !shows(inner)) continue
            reach = Math.max(reach, rect.right - start)
        }
        // Text reaches as far as its lines run, which its element's box can stop short of (a log's long lines in a pre).
        const texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
        const range = document.createRange()
        for (let text = texts.nextNode(); text !== null; text = texts.nextNode()) {
            if (text.parentElement === null || (text.textContent ?? '').trim() === '' || !shows(text.parentElement)) continue
            range.selectNodeContents(text)
            reach = Math.max(reach, range.getBoundingClientRect().right - start)
        }
        if (box.scrollWidth > Math.max(reach + parseFloat(style.paddingRight), shown) + 8) {
            const slot = box.dataset.slot === undefined ? '' : `[data-slot=${box.dataset.slot}]`
            const name = `${box.tagName.toLowerCase()}${slot}.${[...box.classList].slice(0, 4).join('.')}`
            found.push(
                `${name} scrolls to ${String(box.scrollWidth)}px, its content reaches ${String(Math.round(reach))}px of ${String(shown)}px shown`,
            )
        }
    }
    return found
}

/** The buttons that a video player shows past its edge, which it cuts off. */
function cutControls(): string[] {
    return [...document.querySelectorAll('[data-slot=video-player][data-controls=shown]')].flatMap((player) => {
        const { left, right } = player.getBoundingClientRect()
        return (
            [...player.querySelectorAll('button')]
                // what is on the picture itself goes past the edge with a picture that is zoomed
                .filter((button) => button.closest('[data-slot=video-view]') === null)
                .map((button) => ({ name: button.getAttribute('aria-label') ?? button.textContent, at: button.getBoundingClientRect() }))
                .filter(({ at }) => at.width > 0 && (at.left < left - 1 || at.right > right + 1))
                .map(({ name }) => `the button ${name} is cut off by its player`)
        )
    })
}

/**
 * The drawn diagrams that run past their frame, which would cut them off: a diagram is drawn whole at
 * any width. One expanded into its window pans there, so a frame that scrolls is left out.
 */
function cutDiagrams(): string[] {
    const found: string[] = []
    for (const frame of document.body.querySelectorAll<HTMLElement>('[data-slot=mermaid-diagram]')) {
        const svg = frame.querySelector('svg')
        if (svg === null || !frame.checkVisibility() || /auto|scroll/.test(getComputedStyle(frame).overflowX)) continue
        const box = frame.getBoundingClientRect()
        const drawn = svg.getBoundingClientRect()
        if (drawn.left < box.left - 1 || drawn.right > box.right + 1)
            found.push(`a diagram ${String(Math.round(drawn.width))}px wide in a frame of ${String(Math.round(box.width))}px`)
    }
    return found
}

/** Seconds each story took on CI, which `bun scripts/layout-durations.ts <run id>` refreshes. */
const DURATIONS = 'e2e/layout-durations.json'

/**
 * The stories of one shard when `LAYOUT_SHARD` is `<n>/<total>`, as CI runs them, else every story.
 * Longest first, each story goes to the shard with the least time so far, so the shards take about
 * as long as each other; a story not measured yet counts as the median. A shard runs its stories
 * longest first too, so no long one starts last.
 */
function shard(all: Entry[]): Entry[] {
    const spec = process.env.LAYOUT_SHARD
    if (spec === undefined || spec === '') return all
    const [current, total] = spec.split('/').map(Number)
    if (!Number.isInteger(current) || !Number.isInteger(total) || current < 1 || current > total)
        throw new Error(`LAYOUT_SHARD="${spec}" is not <n>/<total>`)
    const measured = existsSync(DURATIONS) ? (JSON.parse(readFileSync(DURATIONS, 'utf8')) as Record<string, number>) : {}
    const known = Object.values(measured).toSorted((a, b) => a - b)
    const median = known.length === 0 ? 1 : known[Math.floor(known.length / 2)]
    const cost = (story: Entry) => measured[story.id] ?? median
    const ordered = all.toSorted((a, b) => cost(b) - cost(a) || (a.id < b.id ? -1 : 1))
    const load = Array.from({ length: total }, () => 0)
    const mine: Entry[] = []
    for (const story of ordered) {
        const least = load.indexOf(Math.min(...load))
        load[least] += cost(story)
        if (least === current - 1) mine.push(story)
    }
    return mine
}

const stories: Entry[] = existsSync(INDEX)
    ? shard(
          Object.values((JSON.parse(readFileSync(INDEX, 'utf8')) as { entries: Record<string, Entry> }).entries).filter(
              (entry) => entry.type === 'story' && !entry.tags?.includes('no-screenshot'),
          ),
      )
    : []

for (const story of stories) {
    test(`layout ${story.id}`, async ({ page }) => {
        // A story tagged slow, such as the theme gallery, takes as long to settle at each width as the screenshots allow it.
        test.setTimeout(story.tags?.includes('slow') ? 8 * 60_000 : 3 * 60_000)
        await routeTiles(page, false)
        const thrown: string[] = []
        // Leaving a page for the next width cancels what it still loads, such as the theme gallery's
        // frames, and a frame whose fetch is cancelled throws "Failed to fetch" before the next page
        // commits. That is the leaving, not the story: errors count only from the new page's commit on.
        let leaving = false
        page.on('pageerror', (error) => {
            if (!leaving) thrown.push(error.message)
        })
        page.on('framenavigated', (frame) => {
            if (frame === page.mainFrame()) leaving = false
        })
        const over: string[] = []
        for (const [name, width] of Object.entries(WIDTHS)) {
            await page.setViewportSize({ width, height: 900 })
            leaving = true
            await page.goto(`/iframe.html?id=${story.id}&viewMode=story&globals=theme:dark`)
            await settled(page, { videos: false })
            const wide = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth))
            if (wide > width + 1) over.push(`${name} (${String(width)}px): the page is ${String(wide)}px wide`)
            for (const area of await page.evaluate(emptyScroll)) over.push(`${name} (${String(width)}px): ${area}`)
            for (const cut of await page.evaluate(cutDiagrams)) over.push(`${name} (${String(width)}px): ${cut}`)
            for (const cut of await page.evaluate(cutControls)) over.push(`${name} (${String(width)}px): ${cut}`)
            const failed = await page.evaluate(() => document.body.classList.contains('sb-show-errordisplay'))
            if (failed) thrown.push(`${name}: Storybook shows its error screen`)
        }
        expect(thrown, thrown.join('\n')).toEqual([])
        expect(over, over.join('\n')).toEqual([])
    })
}
