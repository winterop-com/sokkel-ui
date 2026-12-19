import { Popover as Parts } from '@base-ui/react/popover'

/**
 * The parts of Base UI's popover the library draws with, in a module of their own so a page fetches
 * them after it is drawn rather than with it. Named one by one, so the popover's other parts stay out.
 */
export const Popover = {
    Root: Parts.Root,
    Trigger: Parts.Trigger,
    Portal: Parts.Portal,
    Positioner: Parts.Positioner,
    Popup: Parts.Popup,
    Title: Parts.Title,
    Description: Parts.Description,
}
