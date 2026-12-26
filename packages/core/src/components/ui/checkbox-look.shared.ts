import { INVALID_EDGE } from '../../lib/issue-edge'

/** The box of the checkbox, which uses its `data-checked` and `data-indeterminate`. */
export const CHECKBOX = `peer relative flex size-4 shrink-0 items-center justify-center rounded-sm border border-input transition-colors outline-none group-has-disabled/field:opacity-disabled group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:opacity-disabled aria-invalid:aria-checked:border-primary data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:bg-input/30 dark:data-indeterminate:bg-primary data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:data-checked:border-primary dark:data-checked:bg-primary ${INVALID_EDGE}`

/** The mark inside a checked or indeterminate box. */
export const CHECKBOX_INDICATOR = 'grid place-content-center text-current transition-none [&>svg]:size-3.5'
