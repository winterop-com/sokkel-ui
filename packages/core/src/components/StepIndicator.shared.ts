import type { WordsPart, WordMessages } from '../lib/words'
import type { StepState, StepIndicatorWords, WizardWords, WizardViewWords, WizardFinish, WizardMoves } from './StepIndicator'

/** Whether the step at `index` is done, the current one, or a later one. */
export function stepState(index: number, current: number): StepState {
    if (index < current) return 'done'
    return index === current ? 'current' : 'upcoming'
}

export const STEP_INDICATOR_WORDS: StepIndicatorWords = {
    step: (number, total) => `Step ${number.toLocaleString('en-US')} of ${total.toLocaleString('en-US')}`,
}

/** Where a catalog holds a step indicator's words, and the arguments its phrases name. */
export const STEP_INDICATOR_PART: WordsPart<StepIndicatorWords> = {
    id: 'stepIndicator',
    words: STEP_INDICATOR_WORDS,
    args: { step: 'number total' },
}

/** A step indicator's phrases as ICU messages in English, for the catalog. */
export const STEP_INDICATOR_MESSAGES: WordMessages<StepIndicatorWords> = { step: 'Step {number, number} of {total, number}' }

/** The English words of a wizard. */
export const WIZARD_WORDS: WizardWords = { ...STEP_INDICATOR_WORDS, next: 'Next', back: 'Back', cancel: 'Cancel' }

/** Where a catalog holds a wizard's words; its step's are the step indicator's own. */
export const WIZARD_PART: WordsPart<WizardWords> = { id: 'wizard', words: WIZARD_WORDS, from: [STEP_INDICATOR_PART] }

/** The English words of a wizard view. */
export const WIZARD_VIEW_WORDS: WizardViewWords = { ...WIZARD_WORDS, resize: 'Resize the column' }

/** Where a catalog holds a wizard view's words; the wizard's are the wizard's own. */
export const WIZARD_VIEW_PART: WordsPart<WizardViewWords> = { id: 'wizardView', words: WIZARD_VIEW_WORDS, from: [WIZARD_PART] }

/**
 * The possible moves at step `current` of `count`. Back is available from the second step. Next is
 * available until the last step, which has the finish button in its place. Next and the finish are
 * disabled with `why` while the step is not ready. While the finish is busy, the user cannot go
 * back to a done step.
 */
export function wizardMoves({
    count,
    current,
    onCurrentChange,
    finish,
    why,
    next,
}: {
    count: number
    current: number
    onCurrentChange: (index: number) => void
    finish: WizardFinish
    why?: string
    next: string
}): WizardMoves {
    const busy = finish.busy === true
    const last = current >= count - 1
    return {
        back: current > 0 ? () => onCurrentChange(current - 1) : undefined,
        confirm: last
            ? { label: finish.label, onConfirm: finish.onFinish, busy: finish.busy, busyLabel: finish.busyLabel, why }
            : { label: next, onConfirm: () => onCurrentChange(current + 1), why },
        step: busy ? undefined : onCurrentChange,
        busy,
    }
}
