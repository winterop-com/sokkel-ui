import type { WordsPart } from '../lib/words'
import type { DialogShellWords, DialogShellProps } from './DialogShell'

/**
 * The classes of a sheet that fills the screen below `md`. It has square corners and no edge or
 * shadow, because there is nothing around it.
 */
export const SHEET =
    'max-md:top-0 max-md:left-0 max-md:h-svh max-md:max-h-none max-md:w-screen max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-none max-md:border-0 max-md:shadow-none'

/** The English words of a dialog. A dialog with its own words starts from these. */
export const DIALOG_SHELL_WORDS: DialogShellWords = { cancel: 'Cancel', back: 'Back', close: 'Close', stopWaiting: 'Stop waiting' }

/** Where a catalog holds a dialog's words. */
export const DIALOG_SHELL_PART: WordsPart<DialogShellWords> = { id: 'dialogShell', words: DIALOG_SHELL_WORDS }

/** Makes a dialog dim while another one is open on top of it. */
export const NESTED =
    'data-nested-dialog-open:after:pointer-events-none data-nested-dialog-open:after:absolute data-nested-dialog-open:after:inset-0 data-nested-dialog-open:after:rounded-[inherit] data-nested-dialog-open:after:bg-shade/40'

/** The parts of the frame that a dialog draws, from its props. */
export function shellParts({
    confirm,
    actions,
    footer,
    dismissible = true,
}: Pick<DialogShellProps, 'confirm' | 'actions' | 'footer' | 'dismissible'>): { close: boolean; footer: boolean; cancel: boolean } {
    const confirms = confirm !== undefined
    return {
        close: !confirms && dismissible,
        footer: confirms || actions !== undefined || footer !== undefined,
        cancel: confirms && dismissible,
    }
}
