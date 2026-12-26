'use client'

import type { ReactNode } from 'react'

import { CheckboxField } from '../CheckboxField'
import { DescriptionList, type Description } from '../DescriptionList'
import { PaneHeader } from '../PaneHeader'
import { PanelSection } from '../SidePanel'
import { Timeline, type TimelineEvent } from '../Timeline'
import { Badge } from '../ui/badge'
import { Progress } from '../ui/progress'
import { useWords } from '../../lib/words'
import { BOARD_CHECKLIST_PART, BOARD_ITEM_PANEL_PART } from './BoardItemPanel.shared'

export {
    BOARD_CHECKLIST_MESSAGES,
    BOARD_CHECKLIST_PART,
    BOARD_CHECKLIST_WORDS,
    BOARD_ITEM_PANEL_PART,
    BOARD_ITEM_PANEL_WORDS,
} from './BoardItemPanel.shared'

/** One step of a work item's checklist, and whether it is complete. */
export interface ChecklistStep {
    text: string
    done: boolean
}

/** The words of a checklist. `title` is the heading, with the number of complete steps and of all steps. */
export interface BoardChecklistWords {
    title: (done: number, total: number) => string
    progress: string
}

export interface BoardChecklistProps {
    steps: readonly ChecklistStep[]
    /** Called when the user sets or clears a step, with its place in `steps`. Without it the steps are read only. */
    onStepChange?: (index: number, done: boolean) => void
    words?: Partial<BoardChecklistWords>
}

/**
 * The checklist of a work item, as a section of its panel. The heading gives the number of complete
 * steps and of all steps, and a bar shows the same share. Each step has a checkbox. The words of a
 * complete step are quiet, with a line through them. The app controls the checklist: a change to a
 * checkbox calls `onStepChange`.
 */
export function BoardChecklist({ steps, onStepChange, words: given }: BoardChecklistProps) {
    const words = useWords(BOARD_CHECKLIST_PART, given)
    const done = steps.filter((step) => step.done).length
    return (
        <PanelSection title={words.title(done, steps.length)}>
            <Progress value={steps.length === 0 ? 0 : (done / steps.length) * 100} aria-label={words.progress} />
            <ul className="-mx-1 flex flex-col">
                {steps.map((step, index) => (
                    <li key={`${index}-${step.text}`}>
                        <CheckboxField
                            label={step.text}
                            checked={step.done}
                            quiet="checked"
                            disabled={onStepChange === undefined}
                            onCheckedChange={(next) => onStepChange?.(index, next)}
                        />
                    </li>
                ))}
            </ul>
        </PanelSection>
    )
}

/** The words of a work item's panel: the headings of its sections. */
export interface BoardItemPanelWords {
    description: string
    fields: string
    activity: string
    checklist: Partial<BoardChecklistWords>
}

export interface BoardItemPanelProps {
    /** The code of the item above its title, such as HRB-142. */
    code?: ReactNode
    title: ReactNode
    /** The column of the item, as a chip with the column's icon. */
    state?: { label: ReactNode; icon?: ReactNode }
    /** The labels of the item on the line of the chips, such as `BoardLabel`s. */
    labels?: ReactNode
    /** What the item is about, as prose. */
    description?: ReactNode
    /** The fields of the item as terms beside values: project, assignee, due date, reporter. */
    fields?: readonly Description[]
    /** The checklist of the item. The section shows only when there are steps. */
    checklist?: readonly ChecklistStep[]
    onChecklistChange?: (index: number, done: boolean) => void
    /** The history of the item, with the oldest event first. */
    activity?: readonly TimelineEvent[]
    words?: Partial<BoardItemPanelWords>
}

/**
 * One work item of a board, for the tab of a side panel. The head shows the code above the title,
 * and a line with the column's chip and the labels. Then come the description, the fields, the
 * checklist (`BoardChecklist`) and the activity. Each is a separate section, and shows only if the
 * app gives it.
 */
export function BoardItemPanel({
    code,
    title,
    state,
    labels,
    description,
    fields,
    checklist,
    onChecklistChange,
    activity,
    words: given,
}: BoardItemPanelProps) {
    const words = useWords(BOARD_ITEM_PANEL_PART, given)
    const chips = state !== undefined || labels !== undefined
    return (
        <>
            <PaneHeader size="lg" code={code} title={title}>
                {chips ? (
                    <>
                        {state !== undefined && (
                            <Badge variant="secondary">
                                {state.icon}
                                {state.label}
                            </Badge>
                        )}
                        {labels}
                    </>
                ) : undefined}
            </PaneHeader>
            {description !== undefined && (
                <PanelSection title={words.description}>
                    <div className="text-sm leading-6 text-pretty">{description}</div>
                </PanelSection>
            )}
            {fields !== undefined && fields.length > 0 && (
                <PanelSection title={words.fields}>
                    <DescriptionList items={fields} termWidth="auto" />
                </PanelSection>
            )}
            {checklist !== undefined && checklist.length > 0 && (
                <BoardChecklist steps={checklist} onStepChange={onChecklistChange} words={given?.checklist} />
            )}
            {activity !== undefined && activity.length > 0 && (
                <PanelSection title={words.activity}>
                    <Timeline events={activity} />
                </PanelSection>
            )}
        </>
    )
}
