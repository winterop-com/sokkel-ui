'use client'

import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

import { DialogShell, type DialogConfirm } from './DialogShell'
import { FormBar } from './FormBar'
import { PageHeader } from './PageHeader'
import { Page } from './Shell'
import { SubNav } from './SubNav'
import { Button } from './ui/button'
import { Spinner } from './ui/spinner'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { STEP_INDICATOR_PART, WIZARD_PART, WIZARD_VIEW_PART, stepState, wizardMoves } from './StepIndicator.shared'

export {
    STEP_INDICATOR_MESSAGES,
    STEP_INDICATOR_PART,
    STEP_INDICATOR_WORDS,
    WIZARD_PART,
    WIZARD_VIEW_PART,
    WIZARD_VIEW_WORDS,
    WIZARD_WORDS,
    stepState,
    wizardMoves,
} from './StepIndicator.shared'

/** One step of a form that the user fills in step by step. */
export interface Step {
    id: string
    label: string
    /** What the step asks. It shows under the label where the steps are in a column. */
    description?: string
}

/** The state of a step relative to the current one. */
export type StepState = 'done' | 'current' | 'upcoming'

export interface StepIndicatorWords {
    /** The text of the current step for a screen reader. It also shows on a phone where there is no space for the labels. */
    step: (number: number, total: number) => string
}

export interface StepIndicatorProps {
    steps: readonly Step[]
    /** The index of the current step. */
    current: number
    /** Goes back to a done step. Without it, the steps only show. */
    onStep?: (index: number) => void
    /**
     * `horizontal` puts the steps in a row, as under the title of a dialog. `vertical` puts them in
     * a column, each with its description.
     */
    orientation?: 'horizontal' | 'vertical'
    className?: string
    words?: Partial<StepIndicatorWords>
}

/** A step's number in its circle: filled for the current step, checked once done, outlined still to come. */
function StepMark({ index, state }: { index: number; state: StepState }) {
    return (
        <span
            className={cn(
                'flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-2xs leading-none tabular-nums',
                state === 'current' && 'bg-primary text-primary-foreground',
                state === 'done' && 'bg-primary/15 text-foreground',
                state === 'upcoming' && 'border border-border-strong text-muted-foreground',
            )}
            aria-hidden
        >
            {state === 'done' ? <Check className="size-3" /> : index + 1}
        </span>
    )
}

/** A done step pressed to go back to, or a step only shown. */
function StepPress({
    pressable,
    onPress,
    className,
    children,
}: {
    pressable: boolean
    onPress: () => void
    className: string
    children: ReactNode
}) {
    if (!pressable) return <span className={cn(className, 'py-0.5')}>{children}</span>
    return (
        <button
            type="button"
            onClick={onPress}
            className={cn(
                className,
                '-mx-1 rounded-md px-1 py-0.5 text-left outline-none hover:bg-hover focus-visible:ring-focus focus-visible:ring-ring/50',
            )}
        >
            {children}
        </button>
    )
}

/**
 * The place of a person in a series of steps. Each step has a number and a name. A done step has a
 * check, and a press on it goes back to it. The current one is filled.
 *
 * In a row, only the current step shows its name on a phone. In a column (`vertical`), every step
 * shows its name with its description under it. A line joins the steps, and has the primary color as
 * far as the current step.
 */
export function StepIndicator({ steps, current, onStep, orientation = 'horizontal', className, words: given }: StepIndicatorProps) {
    const words = useWords(STEP_INDICATOR_PART, given)
    const label = words.step(current + 1, steps.length)
    if (orientation === 'vertical') {
        return (
            <nav aria-label={label} className={className}>
                <ol className="flex flex-col">
                    {steps.map((step, index) => {
                        const state = stepState(index, current)
                        return (
                            <li key={step.id} aria-current={state === 'current' ? 'step' : undefined} className="relative pb-5 last:pb-0">
                                {index < steps.length - 1 && (
                                    <span
                                        className={cn(
                                            'absolute top-6 bottom-0 left-2.5 w-px -translate-x-1/2',
                                            state === 'done' ? 'bg-primary/40' : 'bg-border',
                                        )}
                                        aria-hidden
                                    />
                                )}
                                <StepPress
                                    pressable={state === 'done' && onStep !== undefined}
                                    onPress={() => onStep?.(index)}
                                    className="flex w-full min-w-0 items-start gap-3"
                                >
                                    <StepMark index={index} state={state} />
                                    <span className="flex min-w-0 flex-col">
                                        <span
                                            className={cn(
                                                'text-sm leading-5',
                                                state === 'current' ? 'font-medium text-foreground' : 'text-muted-foreground',
                                            )}
                                        >
                                            {step.label}
                                        </span>
                                        {step.description !== undefined && (
                                            <span className="text-xs text-muted-foreground">{step.description}</span>
                                        )}
                                    </span>
                                </StepPress>
                            </li>
                        )
                    })}
                </ol>
            </nav>
        )
    }
    return (
        <nav aria-label={label} className={cn('flex flex-col gap-2', className)}>
            <ol className="flex items-center gap-2">
                {steps.map((step, index) => {
                    const state = stepState(index, current)
                    const here = state === 'current'
                    return (
                        <li
                            key={step.id}
                            aria-current={here ? 'step' : undefined}
                            className={cn('flex min-w-0 items-center gap-2', here ? 'shrink-0' : 'shrink')}
                        >
                            {index > 0 && (
                                <span
                                    className={cn('h-px w-4 shrink-0 sm:w-6', index <= current ? 'bg-primary/40' : 'bg-border')}
                                    aria-hidden
                                />
                            )}
                            <StepPress
                                pressable={state === 'done' && onStep !== undefined}
                                onPress={() => onStep?.(index)}
                                className="flex min-w-0 items-center gap-2"
                            >
                                <StepMark index={index} state={state} />
                                <span
                                    className={cn(
                                        'truncate text-xs',
                                        here ? 'font-medium text-foreground' : 'text-muted-foreground max-sm:hidden',
                                    )}
                                >
                                    {step.label}
                                </span>
                            </StepPress>
                        </li>
                    )
                })}
            </ol>
        </nav>
    )
}

/** The words of a series of steps, in a dialog and on a page. */
export interface WizardWords extends StepIndicatorWords {
    next: string
    back: string
    cancel: string
}

/** The words of a wizard dialog. */
export type WizardDialogWords = WizardWords

/** The words of a wizard page. */
export interface WizardViewWords extends WizardWords {
    /** The name of the edge that resizes the column of steps. */
    resize: string
}

/** The finish button of the last step. */
export interface WizardFinish {
    label: string
    onFinish: () => void
    /** The work is in progress. The button spins, and the user cannot move between the steps until the work ends. */
    busy?: boolean
    busyLabel?: string
}

/**
 * A step after the finish, such as the progress of the work that the finish started. It shows when
 * `current` is after the last step, with its own buttons in the footer.
 */
export interface WizardAfter extends Step {
    /** The buttons of the step in the footer, in place of Back and the finish, such as Open and Set up another. */
    actions: ReactNode
}

/** The moves that a series of steps has at its current step. */
export interface WizardMoves {
    /** Goes one step back. It is absent on the first step. */
    back?: () => void
    /** Next, or the finish on the last step. It is disabled with the step's `why`. */
    confirm: DialogConfirm
    /** Goes back to a done step. It is absent while the finish is busy. */
    step?: (index: number) => void
    /** Whether the finish is in progress, so that Back also waits. */
    busy: boolean
}

export interface WizardDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: ReactNode
    description?: ReactNode
    steps: readonly Step[]
    current: number
    onCurrentChange: (index: number) => void
    /** The finish button of the last step. */
    finish: WizardFinish
    /**
     * A step after the finish, from which the user cannot go back, such as the progress of the work
     * that it started. It is the last name in the indicator, and shows when `current` is
     * `steps.length`. The steps before it are then done and the user cannot press them. There is no
     * Back, and its own `actions` are the buttons of the footer.
     */
    after?: WizardAfter
    /** Why the user cannot go to the next step yet. */
    why?: string
    width?: 'sm' | 'md' | 'lg' | 'xl'
    footer?: ReactNode
    /** The `IssueCount` of the current step, beside the buttons. */
    count?: ReactNode
    /** The body of the current step. */
    children?: ReactNode
    words?: Partial<WizardDialogWords>
}

/**
 * A dialog that the user fills in step by step. It has the step indicator under the title, the body
 * of the current step, and Back and Next in the footer. The button of the last step finishes. If a
 * step is not ready, Next is disabled and shows why. `after` adds a step after the finish, such as
 * the progress of the work that it started, with its own buttons and no way back. `WizardView` shows
 * the same steps on a page.
 */
export function WizardDialog({
    open,
    onOpenChange,
    title,
    description,
    steps,
    current,
    onCurrentChange,
    finish,
    after,
    why,
    width = 'lg',
    footer,
    count,
    children,
    words: given,
}: WizardDialogProps) {
    const words = useWords(WIZARD_PART, given)
    const moves = wizardMoves({ count: steps.length, current, onCurrentChange, finish, why, next: words.next })
    const finished = after !== undefined && current >= steps.length
    const shown = after === undefined ? steps : [...steps, after]
    return (
        <DialogShell
            open={open}
            onOpenChange={onOpenChange}
            width={width}
            title={title}
            description={description}
            header={
                <StepIndicator
                    steps={shown}
                    current={finished ? steps.length : current}
                    onStep={finished ? undefined : moves.step}
                    words={{ step: words.step }}
                    className="-mx-4 border-y border-border px-4 py-2.5"
                />
            }
            back={finished ? undefined : moves.back}
            confirm={finished ? undefined : moves.confirm}
            actions={finished ? after.actions : undefined}
            footer={footer}
            count={count}
            words={{ cancel: words.cancel, back: words.back }}
        >
            {children}
        </DialogShell>
    )
}

/** The width of the body of a wizard page. */
export type WizardWidth = 'form' | 'wide' | 'full'

export interface WizardViewProps {
    title: string
    /** A sentence under the title that tells what the steps make. */
    description?: ReactNode
    steps: readonly Step[]
    current: number
    onCurrentChange: (index: number) => void
    /** The finish button of the last step. */
    finish: WizardFinish
    /**
     * A step after the finish, from which the user cannot go back, such as the progress of the work
     * that it started. It is the last name in the list of steps, and shows when `current` is
     * `steps.length`. The steps before it are then done and the user cannot press them. There is no
     * Back or Cancel, and its own `actions` are the buttons of the footer.
     */
    after?: WizardAfter
    /** Why the user cannot go to the next step yet. */
    why?: string
    /** Adds Cancel at the start of the footer, which leaves the page without the finish. */
    onCancel?: () => void
    /** The place of the steps: in a column at the side (the default), or along the top above the body of the step. */
    layout?: 'side' | 'top'
    /**
     * The width of the page around the body of the step. `form` (the default) has the reading width
     * of a form, and `wide` is wider, for a table or a board. `full` uses all the space, and its
     * body also fills the height, for a step that is a map or a canvas. Set it for the current step,
     * so that the steps with a form keep their width.
     */
    width?: WizardWidth
    /** A note in the footer, such as how much is filled in, or when the app saved the draft. */
    footer?: ReactNode
    /** The `IssueCount` of the current step, beside the buttons. */
    count?: ReactNode
    /** The body of the current step. */
    children?: ReactNode
    className?: string
    words?: Partial<WizardViewWords>
}

/** The page's width for each of `WizardView`'s widths; `full` stretches to the scroller's height. */
const PAGE_WIDTH: Record<WizardWidth, string> = { form: 'max-w-3xl', wide: 'max-w-6xl', full: 'min-h-full' }

/**
 * A form that the user fills in step by step, as a page of the app inside `Shell`, with the moves of
 * `WizardDialog`. The steps are in a `SubNav` at the side (or along the top with `layout="top"`).
 * Beside them are the title of the page and the body of the current step. A `FormBar` across the
 * foot has Back, and Next or the finish on the last step.
 *
 * If a step is not ready, Next is disabled and shows why. A press on a done step goes back to it.
 * `onCancel` adds Cancel at the start of the footer. `after` adds a step after the finish, such as
 * the progress of the work that it started, with its own buttons and no way back.
 *
 * Below the `lg` breakpoint, the steps are along the top for any layout, and on a phone only the
 * current one shows its name. `width` makes the page wider for a step that needs the space, such as
 * a map. It is `wide`, or `full` with a body that fills the remaining height of the page.
 */
export function WizardView({
    title,
    description,
    steps,
    current,
    onCurrentChange,
    finish,
    after,
    why,
    onCancel,
    layout = 'side',
    width = 'form',
    footer,
    count,
    children,
    className,
    words: given,
}: WizardViewProps) {
    const words = useWords(WIZARD_VIEW_PART, given)
    const moves = wizardMoves({ count: steps.length, current, onCurrentChange, finish, why, next: words.next })
    const side = layout === 'side'
    const shut = moves.confirm.why !== undefined || moves.busy
    const finished = after !== undefined && current >= steps.length
    const shown = after === undefined ? steps : [...steps, after]
    const at = finished ? steps.length : current
    const step = finished ? undefined : moves.step
    return (
        <div data-slot="wizard-view" className={cn('flex h-full min-h-0 flex-col', className)}>
            <div className="flex min-h-0 flex-1">
                {side && (
                    <SubNav label={title} defaultSize={256} words={{ resize: words.resize }}>
                        <StepIndicator
                            steps={shown}
                            current={at}
                            onStep={step}
                            orientation="vertical"
                            words={{ step: words.step }}
                            className="px-2 pt-1"
                        />
                    </SubNav>
                )}
                <div className="min-w-0 flex-1 overflow-y-auto">
                    <Page className={PAGE_WIDTH[width]}>
                        <PageHeader title={title} description={description} />
                        <StepIndicator
                            steps={shown}
                            current={at}
                            onStep={step}
                            words={{ step: words.step }}
                            className={cn('border-y border-border py-2.5', side && 'lg:hidden')}
                        />
                        <div data-slot="wizard-body" className={cn('flex flex-col gap-4', width === 'full' && 'min-h-0 flex-1')}>
                            {children}
                        </div>
                    </Page>
                </div>
            </div>
            {finished ? (
                <FormBar note={footer}>
                    {count}
                    {after.actions}
                </FormBar>
            ) : (
                <FormBar
                    note={footer}
                    start={
                        onCancel === undefined ? undefined : (
                            <Button variant="ghost" size="sm" disabled={moves.busy} onClick={onCancel}>
                                {words.cancel}
                            </Button>
                        )
                    }
                >
                    {count}
                    {moves.back !== undefined && (
                        <Button variant="outline" size="sm" disabled={moves.busy} onClick={moves.back}>
                            {words.back}
                        </Button>
                    )}
                    <Button
                        size="sm"
                        reason={moves.confirm.why}
                        aria-disabled={moves.busy || undefined}
                        className={cn(moves.busy && 'cursor-progress')}
                        onClick={shut ? undefined : moves.confirm.onConfirm}
                    >
                        {moves.busy && <Spinner aria-hidden role={undefined} aria-label={undefined} />}
                        {moves.busy ? (moves.confirm.busyLabel ?? moves.confirm.label) : moves.confirm.label}
                    </Button>
                </FormBar>
            )}
        </div>
    )
}
