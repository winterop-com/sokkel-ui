import type { ReactNode } from 'react'

import { DescriptionList, type Description } from './DescriptionList'
import { PanelSection } from './SidePanel'

/** One block of a detail pane with a title: a sentence, the facts, then any other content. */
export interface DetailPaneSection {
    id: string
    title: string
    /** A sentence above the facts, such as who did what. */
    summary?: ReactNode
    /** The facts, as terms beside their values. */
    facts?: readonly Description[]
    /** The content after the facts: a preview, the steps of a run, a change. */
    content?: ReactNode
    /** Small buttons at the end of the section's heading, which act on the full section. */
    actions?: ReactNode
}

export interface DetailPaneProps {
    sections: readonly DetailPaneSection[]
    /** The actions for the thing, on a line after the sections, such as Download and Rename. */
    actions?: ReactNode
    /** The width of the term column in each section: a CSS length, or `auto` for its longest term. */
    termWidth?: string
}

/**
 * The detail of one thing in the tab of a side panel. The thing is the run, the file or the event
 * that the user chose in the page beside it, for example. The sections have titles and are one
 * below the other. Each has an optional sentence and its facts as terms beside their values. Then
 * comes any other content (a preview, the steps of a run, a change). The actions for the thing are
 * on a line at the end.
 *
 * Every section takes the width of the panel and has a rule below it, as in `PanelSection`. The
 * terms of each section align in one column.
 */
export function DetailPane({ sections, actions, termWidth = 'auto' }: DetailPaneProps) {
    return (
        <>
            {sections.map((section) => (
                <PanelSection key={section.id} title={section.title} actions={section.actions}>
                    {section.summary !== undefined && <p className="text-sm text-pretty">{section.summary}</p>}
                    {section.facts !== undefined && section.facts.length > 0 && (
                        <DescriptionList items={section.facts} termWidth={termWidth} />
                    )}
                    {section.content}
                </PanelSection>
            ))}
            {actions !== undefined && <div className="flex flex-wrap items-stretch gap-2 px-4 py-3">{actions}</div>}
        </>
    )
}
