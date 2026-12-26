import type { WordsPart } from '../lib/words'
import type { CallBarShortcuts, CallBarWords } from './CallBar'

/** ⌘D (Ctrl D) for the microphone and ⌘E (Ctrl E) for the camera. */
export const CALL_BAR_SHORTCUTS: Required<CallBarShortcuts> = {
    microphone: { key: 'd', mod: true },
    camera: { key: 'e', mod: true },
}

export const CALL_BAR_WORDS: CallBarWords = {
    label: 'Call controls',
    mute: 'Mute',
    unmute: 'Unmute',
    microphoneDevices: 'Microphone settings',
    cameraOff: 'Turn off camera',
    cameraOn: 'Turn on camera',
    cameraDevices: 'Camera settings',
    microphone: 'Microphone',
    camera: 'Camera',
    share: 'Share screen',
    reactions: 'Reactions',
    raiseHand: 'Raise hand',
    more: 'More options',
    leave: 'Leave',
    shortcutGroup: 'Call',
    shortcutMicrophone: 'Mute or unmute',
    shortcutCamera: 'Turn the camera on or off',
    reactionBar: {},
}

/** Where a catalog holds a call bar's words. The words of its reaction bar are in the entry for that bar. */
export const CALL_BAR_PART: WordsPart<CallBarWords> = { id: 'callBar', words: CALL_BAR_WORDS }
