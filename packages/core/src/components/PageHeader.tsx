'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useContext, type ReactNode } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { IconButton } from './IconButton'
import { identityOf } from './ItemHeading.shared'
import { Link } from './Link'
import { ShellTrailAsk, useShellTrail } from './shell-context'
import { Toolbar, type ToolbarItem } from './Toolbar'
import type { Crumb } from './TopBar'
import { PAGE_HEADER_PART } from './PageHeader.shared'

export { PAGE_HEADER_PART, PAGE_HEADER_WORDS } from './PageHeader.shared'

/** The words of the header, each with an English default. */
export interface PageHeaderWords {
    back: string
    /** The name of the trail, for assistive technology. */
    trail: string
    /** The button for the `items` that do not fit in the header. */
    more: string
    /** The chevron that opens the related actions of a split item. */
    moreWays: string
}

export interface PageHeaderProps {
    /** The page's title. It is text, or a part in its place, such as an `InlineEdit` with `variant="title"`. */
    title: ReactNode
    /** The code that addresses the thing. It shows under the title unless it is the title. */
    code?: string
    /** A short count beside the title, such as the number of loaded rows. */
    count?: ReactNode
    /** A sentence under the title that tells what is on the page. */
    description?: ReactNode
    /** Small facts under the title, such as a byline. */
    meta?: ReactNode
    /**
     * A picture before the title block and centered on it, such as an avatar, a project's mark or
     * an album's artwork. If there is a back button, the picture is after it.
     */
    aside?: ReactNode
    /** A part at the start of the actions, before all the buttons, such as a status chip. It never folds into More. */
    lead?: ReactNode
    /** Buttons, with the primary one last. */
    actions?: ReactNode
    /**
     * Actions before `actions`, drawn as outline buttons. When the header does not have room for
     * them, they move into a More menu, the last one first. The actions then take the room that the
     * title leaves.
     */
    items?: readonly ToolbarItem[]
    /** The primary action after `items`, as a filled button that never folds. It is the same item that `Toolbar` takes as `primary`. */
    primary?: ToolbarItem
    /** Shows only the words of `items` and `primary`. Their icons show only in More. */
    wordsOnly?: boolean
    /**
     * Gives the actions the room that the title leaves, and not their own width. Use it for one
     * part in `actions` that spans this room, measures itself and folds what does not fit, such as
     * a `Toolbar` with `items`. `items` turns it on.
     */
    actionsFill?: boolean
    /** The places above this page, with the farthest first. */
    trail?: readonly Crumb[]
    /**
     * Inside a `Shell`, where it is the default, gives the `trail` to the top bar and does not draw
     * it here. It uses `useShellTrail`, and the trail ends at the place above this page. Thus a
     * page never shows a second trail. `false` draws the trail here, also inside a shell. Outside a
     * shell, the header always draws it here.
     */
    trailInTop?: boolean
    /** Draws a back button before the title. */
    onBack?: () => void
    /** Keeps the title on one line, cut short with an ellipsis. Without it, the title wraps. */
    singleLine?: boolean
    words?: Partial<PageHeaderWords>
}

const COLUMN = ['col-start-1', 'col-start-2', 'col-start-3'] as const
const ROWS = ['row-span-1', 'row-span-2', 'row-span-3', 'row-span-4', 'row-span-5'] as const

/**
 * A page's title, its code under it in the code face, and its actions at the right, with the
 * primary one last. The actions stay on the title's row while the header has room for both. Thus
 * one small action stays beside a short title on a phone. A group that is too wide for that wraps
 * under the title and does not make the title narrower.
 *
 * `items` are actions that fold. They are before `actions`, and move into a More menu when the
 * header becomes narrower, the last one first. The header measures its own width for this, so that
 * the title keeps its full width and the row stays on one line. `actionsFill` gives the same room
 * to an app's own part in `actions` that measures itself. The title takes the width that it needs,
 * and the actions take the rest.
 *
 * The title is the thing's name, or its code when it has no name. A code that is the title does not
 * show again under it. `description` is a sentence under the title that tells what is on the page.
 * `meta` is a line of small facts under that, such as the author and the date. `aside` is a picture
 * before all of them, such as an avatar or artwork.
 *
 * `lead` puts a part that is not a button at the start of the actions, such as the run's status
 * chip. It stays when the items fold. A code that is cut short shows its full text on hover.
 *
 * A page that a person reaches from another page can show its place. `trail` shows the places above
 * it in small text over the title, nearest last, and each is a link back up. `onBack` adds a back
 * button level with the title, and the rest of the header aligns after it. Inside a `Shell`, the
 * trail goes to the shell's top bar and the header shows none (`trailInTop`, the default there).
 *
 * A long title wraps. `singleLine` keeps it on one line, cut short, with its full text on hover.
 * This is the default for a code that is the title.
 */
export function PageHeader({
    title,
    code,
    count,
    description,
    meta,
    aside,
    lead,
    actions,
    items,
    primary,
    wordsOnly,
    actionsFill,
    trail,
    trailInTop = true,
    onBack,
    singleLine,
    words,
}: PageHeaderProps) {
    const inShell = useContext(ShellTrailAsk) !== undefined
    const toTop = trailInTop && inShell
    useShellTrail(toTop ? trail : undefined, { ends: 'ancestor' })
    const said = useWords(PAGE_HEADER_PART, words)
    const identity = identityOf(title, code)
    const showCode = identity.code !== undefined
    // A code standing as the title is cut short rather than wrapped, unless the app says otherwise.
    const oneLine = singleLine ?? identity.codeIsHeading
    const back = onBack !== undefined
    const beside = aside !== undefined && aside !== null
    const led = lead !== undefined && lead !== null && lead !== false
    const trailed = !toTop && trail !== undefined && trail.length > 0
    const folding = (items !== undefined && items.length > 0) || primary !== undefined
    const fill = actionsFill ?? folding
    // Beside actions that fill, from 32rem up the row stays one line: the title takes its own width up
    // to 60% of it, cut short or wrapped past that, and the actions the rest, folding what does not fit.
    // A title with more under it takes a fair share of the row. A title alone takes its own width in a
    // narrow header, so a short one keeps its actions beside it on a phone, and in a wide one the room
    // its actions leave, wrapping there rather than pushing them under it.
    const basis = fill
        ? 'flex-[0_1_auto] @lg/page-header:max-w-[60%]'
        : description !== undefined || meta !== undefined
          ? 'flex-[1_1_16rem]'
          : 'flex-[1_1_auto] @lg/page-header:flex-[1_1_0%] @lg/page-header:min-w-32'
    // Beside a back button or an aside the header is a grid: the button level with the title, the
    // aside down the side of every line, and every other line in the last column so it starts where
    // the title starts.
    const grid = back || beside
    const column = grid && COLUMN[Number(back) + Number(beside)]
    const rows = Number(trailed) + 1 + Number(showCode) + Number(description !== undefined) + Number(meta !== undefined)
    return (
        <div className="@container/page-header">
            <div className={cn('flex flex-wrap items-end justify-between gap-x-4 gap-y-3', fill && '@lg/page-header:flex-nowrap')}>
                <div
                    className={cn(
                        'min-w-0',
                        basis,
                        grid && 'grid items-center gap-x-2',
                        grid && (back && beside ? 'grid-cols-[auto_auto_minmax(0,1fr)]' : 'grid-cols-[auto_minmax(0,1fr)]'),
                        beside && 'gap-x-3',
                    )}
                >
                    {back && (
                        <IconButton
                            label={said.back}
                            onClick={onBack}
                            className={cn('col-start-1', trailed ? 'row-start-2' : 'row-start-1')}
                        >
                            <ChevronLeft aria-hidden />
                        </IconButton>
                    )}
                    {beside && (
                        <div className={cn('row-start-1 flex shrink-0 items-center', COLUMN[Number(back)], ROWS[rows - 1])}>{aside}</div>
                    )}
                    {trailed && (
                        <nav aria-label={said.trail} className={cn('min-w-0', column)}>
                            <ol className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                                {trail.map((crumb, index) => {
                                    const face = cn('truncate', crumb.code === true && 'font-mono')
                                    return (
                                        <li key={`${crumb.label}-${String(index)}`} className="flex min-w-0 items-center gap-1">
                                            {crumb.href === undefined ? (
                                                <span className={face}>{crumb.label}</span>
                                            ) : (
                                                <Link href={crumb.href} className={cn(face, 'transition-colors hover:text-foreground')}>
                                                    {crumb.label}
                                                </Link>
                                            )}
                                            <ChevronRight className="size-3 shrink-0 text-faint" aria-hidden />
                                        </li>
                                    )
                                })}
                            </ol>
                        </nav>
                    )}
                    <div className={cn('flex min-w-0 items-baseline gap-2', column)}>
                        <h1
                            title={oneLine && typeof identity.heading === 'string' ? identity.heading : undefined}
                            className={cn(
                                'min-w-0 font-heading text-page-title text-page-title-ink',
                                oneLine ? 'truncate' : 'text-pretty break-words',
                                identity.codeIsHeading && 'font-mono',
                            )}
                        >
                            {identity.heading}
                        </h1>
                        {count !== undefined && <span className="shrink-0 text-help text-muted-foreground tabular-nums">{count}</span>}
                    </div>
                    {showCode && (
                        <p title={code} className={cn('truncate font-mono text-xs text-muted-foreground', column)}>
                            {code}
                        </p>
                    )}
                    {description !== undefined && (
                        <p className={cn('mt-1 max-w-prose text-sm text-muted-foreground', column)}>{description}</p>
                    )}
                    {meta !== undefined && (
                        <div
                            className={cn(
                                'mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground',
                                column,
                            )}
                        >
                            {meta}
                        </div>
                    )}
                </div>
                {/* At least room for More and the primary action beside the title before the actions wrap under it. */}
                {folding ? (
                    <div data-slot="page-header-actions" className="flex min-w-0 flex-[1_1_8rem] items-center justify-end gap-2">
                        <Toolbar
                            items={items}
                            primary={primary}
                            wordsOnly={wordsOnly}
                            itemsLead={led ? lead : undefined}
                            itemVariant="outline"
                            itemsAlign="end"
                            className="flex-1"
                            words={{ more: said.more, moreWays: said.moreWays }}
                        />
                        {actions !== undefined && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
                    </div>
                ) : fill ? (
                    (actions !== undefined || led) && (
                        <div data-slot="page-header-actions" className="flex min-w-0 flex-[1_1_8rem] items-center gap-2">
                            {led && <div className="flex shrink-0 items-center">{lead}</div>}
                            <div className="min-w-0 flex-1">{actions}</div>
                        </div>
                    )
                ) : (
                    (actions !== undefined || led) && (
                        // No wider than the header, so a group wrapped under the title wraps its own buttons too.
                        <div data-slot="page-header-actions" className="flex max-w-full shrink-0 flex-wrap items-center gap-2">
                            {lead}
                            {actions}
                        </div>
                    )
                )}
            </div>
        </div>
    )
}
