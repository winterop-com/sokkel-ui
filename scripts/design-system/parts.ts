/**
 * The parts the design system carries: one for every module of the core in `docs/components.md`,
 * save those in `LEFT_OUT`, each mounted live in its preview from the bundle. A part's `name` is the
 * module's first name and `module` the file under packages/core/src/components that exports it; the
 * bundle puts every name the module's row lists on `window.Sokkel`. `preview` is the script the
 * preview runs, with `S` the namespace and `h` React's `createElement`. Every example uses
 * Tidevann's neutral workspace and renders the same each time: no clock, no randomness, no network.
 * The parts live in `parts/`, one file a slice of `docs/components.md`.
 */
import { parts as boardCalendarMediaSchema } from './parts/board-calendar-media-schema'
import { parts as chatAndFiles } from './parts/chat-and-files'
import { parts as codeAndDashboards } from './parts/code-and-dashboards'
import { parts as dataAToL } from './parts/data-a-to-l'
import { parts as dataMToV } from './parts/data-m-to-v'
import { parts as dialogsAndFeedback } from './parts/dialogs-and-feedback'
import { parts as formsAToP } from './parts/forms-a-to-p'
import { parts as formsPToY } from './parts/forms-p-to-y'
import { parts as frame } from './parts/frame'
import { parts as pageLayout } from './parts/page-layout'
import { parts as primitivesDisplay } from './parts/primitives-display'
import { parts as primitivesInputs } from './parts/primitives-inputs'
import { parts as primitivesOverlays } from './parts/primitives-overlays'

/** The groups the brand book lists the parts by, in its order. */
export const GROUPS = [
    'Frame',
    'Navigation',
    'Layout',
    'Actions',
    'Inputs',
    'Forms',
    'Overlays',
    'Menus',
    'Status',
    'Data',
    'Feedback',
    'Chat',
    'Files',
    'Code and documents',
    'Dashboards',
    'Board',
    'Calendar',
    'Media',
    'Video and cameras',
    'Tracking',
    'Wall screens',
    'Scene editor',
    'Drag and drop',
] as const

export type Group = (typeof GROUPS)[number]

export interface Part {
    name: string
    module: string
    group: Group
    height: number
    /** What the preview shows, a line in the part's README. */
    shows: string
    preview: string
    /**
     * Plain functions or values the preview needs besides the components, put on `window.Sokkel`
     * beside them: a module under packages/core/src (`lib/commands`) and the names it exports.
     */
    helpers?: { module: string; names: readonly string[] }
    /** Lucide icons the preview draws or hands a part, by their names in `lucide-react`; on `S.Icons`. */
    icons?: readonly string[]
}

/**
 * Names that two modules export, renamed on `window.Sokkel` so both are there: the module (as
 * `docs/components.md` gives its path, under packages/core/src/components) and its renames.
 */
export const RENAMES: Record<string, Record<string, string>> = {
    'ui/field': { Field: 'FieldPrimitive', FieldGroup: 'FieldGroupPrimitive' },
}

/** The core's modules the design system does not carry, by their first name, with the reason the brand book gives. */
export const LEFT_OUT: Record<string, string> = {
    MermaidDiagram:
        'its engine, Mermaid, is about 5 MB with its layouts, as much as the rest of the core together; draw a diagram as an image or mock it from the tokens',
}

/** The parts by the file under `parts/` that holds them, so `--only <file>` can try one file's parts. */
export const SLICES: Record<string, readonly Part[]> = {
    frame,
    'primitives-display': primitivesDisplay,
    'primitives-inputs': primitivesInputs,
    'primitives-overlays': primitivesOverlays,
    'page-layout': pageLayout,
    'dialogs-and-feedback': dialogsAndFeedback,
    'forms-a-to-p': formsAToP,
    'forms-p-to-y': formsPToY,
    'data-a-to-l': dataAToL,
    'data-m-to-v': dataMToV,
    'chat-and-files': chatAndFiles,
    'code-and-dashboards': codeAndDashboards,
    'board-calendar-media-schema': boardCalendarMediaSchema,
}

export const PARTS: readonly Part[] = Object.values(SLICES)
    .flat()
    .toSorted((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group))
