import type { ReactNode } from 'react'

import { Code } from './Code'
import { DetailSheet, type DetailSheetWords } from './DetailSheet'

export interface SourceSheetProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: ReactNode
    description?: ReactNode
    /** The source. An object shows as indented JSON. */
    value: string | object
    language?: string
    /** The width in pixels, when the app controls it with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether a person can drag the left edge to resize the sheet. */
    resizable?: boolean
    minSize?: number
    /** The maximum width of the sheet in a drag. The default is most of the window. */
    maxSize?: number
    /** The width of the sheet when it opens. A double click on the edge returns to it. */
    defaultSize?: number
    words?: Partial<DetailSheetWords>
}

/**
 * The source of a record in a sheet from the right. It shows what the server has for the record,
 * highlighted, with a copy button. A screen opens it from a "View source" action. The user can then
 * see the raw form with one press and stay on the page. It is a `DetailSheet` with the source as its
 * body, and it resizes in the same way. A drag on its left edge changes the width, which starts at
 * `defaultSize`, and `resizable={false}` makes it fixed.
 */
export function SourceSheet({
    open,
    onOpenChange,
    title,
    description,
    value,
    language = 'json',
    size,
    onSizeChange,
    resizable = true,
    minSize,
    maxSize,
    defaultSize = 576,
    words,
}: SourceSheetProps) {
    const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2)
    return (
        <DetailSheet
            open={open}
            onOpenChange={onOpenChange}
            title={title}
            description={description}
            size={size}
            onSizeChange={onSizeChange}
            resizable={resizable}
            minSize={minSize}
            maxSize={maxSize}
            defaultSize={defaultSize}
            words={words}
        >
            <Code value={text} language={language} lineNumbers size="sm" />
        </DetailSheet>
    )
}
