import { Toast as ToastPrimitive } from '@base-ui/react/toast'
import type { WordsPart } from '../../lib/words'
import type { ToastWords } from './toast'

export const toast = ToastPrimitive.createToastManager()

export const TOAST_WORDS: ToastWords = { close: 'Close toast', region: 'Notifications' }

/** Where a catalog holds a toast's words. */
export const TOAST_PART: WordsPart<ToastWords> = { id: 'toast', words: TOAST_WORDS }

export const createToastManager = ToastPrimitive.createToastManager
