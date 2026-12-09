import { LogView, type LogLine } from '@winterop-com/sokkel-ui/LogView'

/** What the scene, its scripts and the editor said, filtered by level and text, repeats folded. */
export function Console({ lines, onClear }: { lines: readonly LogLine[]; onClear: () => void }) {
    return (
        <LogView
            lines={lines}
            follow
            filter
            defaultLevels={['info', 'warning', 'error']}
            defaultCollapse
            onClear={onClear}
            numbered={false}
            empty="Play the scene to see what its scripts print."
        />
    )
}
