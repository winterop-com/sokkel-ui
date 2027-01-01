import { expect, test, type Page } from '@playwright/test'

/** The frame's keys driven as a person would, against their stories: the palette's keys, and the palette over the top bar's search. */
const open = async (page: Page, id: string) => {
    await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:light`)
    await page.locator('#storybook-root > *').first().waitFor()
}

test("a palette row draws its sequence's two presses with the word between", async ({ page }) => {
    await open(page, 'patterns-frame-keys--from-palette')
    await expect(page.getByRole('option', { name: /^Runs/ })).toContainText(/G\s*then\s*R/)
})

test('the palette is ready before its first opening, so nothing that a person types goes to the field below', async ({ page }) => {
    await open(page, 'patterns-frame-shell--search-results-story')
    await page.waitForLoadState('networkidle')
    await page.context().setOffline(true)
    await page.getByRole('combobox', { name: 'Search' }).click()
    await page.keyboard.press('Control+k')
    const palette = page.getByRole('dialog', { name: 'Command palette' })
    await expect(palette.locator(':focus')).toBeVisible()
})

test('the palette takes the letters that a person types directly after its first opening', async ({ page }) => {
    await open(page, 'patterns-frame-shell--search-results-story')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Control+k')
    await page.keyboard.type('runs', { delay: 30 })
    await expect(page.getByRole('dialog', { name: 'Command palette' }).getByRole('combobox')).toHaveValue('runs')
})

test("the search's results stay closed when the palette gives focus back to the search", async ({ page }) => {
    await open(page, 'patterns-frame-shell--search-results-story')
    const search = page.getByRole('combobox', { name: 'Search' })
    const results = page.locator('[data-slot="search-results"]')
    await search.click()
    await expect(results).toBeVisible()
    await page.keyboard.press('Control+k')
    const palette = page.getByRole('dialog', { name: 'Command palette' })
    await expect(palette).toBeVisible()
    // Escape before the palette has the focus is the search field's own, which empties it.
    await expect(palette.locator(':focus')).toBeVisible()
    await expect(results).toBeHidden()
    await page.keyboard.press('Escape')
    await expect(palette).toBeHidden()
    await expect(search).toBeFocused()
    await expect(results).toBeHidden()
    await search.click()
    await expect(results).toBeVisible()
})

/** A key pressed as a person would, a frame apart: dnd-kit listens for the keys that carry a held row only from the task after the one that picked it up. */
const press = async (page: Page, key: string) => {
    await page.keyboard.press(key)
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
}

test('a table row is picked up from its grip with Space, carried by the arrows and dropped with Space, or put back with Escape', async ({
    page,
}) => {
    await open(page, 'patterns-data-drag-and-drop--table-rows')
    const grips = page.locator('[data-row-grip]')
    const order = () => grips.evaluateAll((all) => all.map((grip) => grip.getAttribute('aria-label')))
    await expect(grips).toHaveCount(5)
    const first = (await order())[0] ?? ''
    await page.getByRole('button', { name: first }).focus()
    for (const key of ['Space', 'ArrowDown', 'ArrowDown', 'Space']) await press(page, key)
    await expect.poll(async () => (await order()).indexOf(first)).toBe(2)
    await page.getByRole('button', { name: first }).focus()
    for (const key of ['Enter', 'ArrowUp', 'Escape']) await press(page, key)
    await expect.poll(async () => (await order()).indexOf(first)).toBe(2)
})

test('the current screen keeps its place in a narrow trail, and a crumb that is not shown shows with the focus', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 600 })
    await open(page, 'patterns-frame-top-bar--narrow-trail')
    /** Which crumbs are in view in the bar of this width, and how wide the last one is. */
    const shown = (room: number) =>
        page.locator(`[data-room="${room}"] nav ol`).evaluate((list) => {
            const box = list.getBoundingClientRect()
            const seen = [...list.children].map((item) => {
                const at = item.getBoundingClientRect()
                return at.width > 0 && at.top >= box.top - 1 && at.bottom <= box.bottom + 1 && at.right <= box.right + 1
            })
            const last = list.lastElementChild?.firstElementChild
            return { seen, whole: last !== null && last !== undefined && last.scrollWidth <= last.clientWidth }
        })
    expect(await shown(420)).toEqual({ seen: [true, true, true], whole: true })
    expect(await shown(230)).toEqual({ seen: [true, true, true], whole: true })
    expect(await shown(170)).toEqual({ seen: [false, true, true], whole: true })
    expect(await shown(70)).toEqual({ seen: [false, false, true], whole: false })

    const harbor = page.locator('[data-room="170"]').getByRole('link', { name: 'Harbor and its piers' })
    await harbor.focus()
    expect((await shown(170)).seen[0]).toBe(true)
    await harbor.blur()
    expect((await shown(170)).seen).toEqual([false, true, true])
})

test('the keyboard stays near a control that goes away', async ({ page }) => {
    // Enter as a person presses it: the key down, a moment, and the key up.
    const enter = () => page.keyboard.press('Enter', { delay: 50 })
    await open(page, 'patterns-data-filter-chip--chosen')
    await page.keyboard.press('Tab')
    const clear = page.getByRole('button', { name: /^Clear/ }).first()
    const chip = page.locator('[data-slot="filter-chip"]').filter({ has: clear }).first()
    const first = await chip.evaluateHandle((node) => node)
    await clear.focus()
    await enter()
    await expect.poll(() => first.evaluate((node) => node?.contains(document.activeElement))).toBe(true)

    // Enter that stays down does not press the button that gets the focus after it.
    await open(page, 'primitives-inputs-file-field--chosen')
    await page.keyboard.press('Tab')
    const remove = page.getByRole('button', { name: /^Remove/ })
    const files = await remove.count()
    await remove.first().focus()
    await page.keyboard.down('Enter')
    for (let n = 0; n < 5; n++) await page.keyboard.down('Enter')
    await expect(remove).toHaveCount(files - 1)
    await page.keyboard.up('Enter')
    await expect(page.locator(':focus')).toHaveCount(1)
})

test('the times beside the slider of a recording of some hours are whole', async ({ page }) => {
    await open(page, 'media-audio-bar--long-recording')
    const times = page.locator('span').filter({ hasText: /^−?\d+:\d\d:\d\d$/ })
    await expect(times.first()).toBeVisible()
    const cut = await times.evaluateAll((all) =>
        all.filter((one) => one.scrollWidth > one.clientWidth || one.clientHeight > 24).map((one) => one.textContent),
    )
    expect(cut).toEqual([])
})

test('in a narrow window, the keyboard goes on in the mail that replaces the list', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await open(page, 'apps-mail--bulk-selection')
    const mail = page.locator('button').filter({ hasText: 'Harbor launch checklist' }).first()
    await mail.focus()
    await page.keyboard.press('Enter')
    await expect(mail).toBeHidden()
    await expect(page.locator('button:focus, a:focus')).toBeVisible()
})

test('the sidebar button stays in its place as the rail collapses and expands, and the keyboard stays on it', async ({ page }) => {
    for (const id of ['patterns-frame-shell--desktop', 'patterns-frame-rail--expanded', 'patterns-frame-shell--desktop-no-top-bar']) {
        await open(page, id)
        const shut = page.getByRole('button', { name: 'Expand the navigation', expanded: false })
        const shown = page.getByRole('button', { name: 'Collapse the navigation', expanded: true })
        const before = await shown.boundingBox()
        await shown.focus()
        await page.keyboard.press('ControlOrMeta+b')
        await expect(shut).toBeFocused()
        await expect(page.locator('aside[data-collapsed]')).toHaveCount(1)
        expect(await shut.boundingBox()).toEqual(before)
        await shut.click()
        await expect(shown).toBeFocused()
        expect(await shown.boundingBox()).toEqual(before)
    }
})
