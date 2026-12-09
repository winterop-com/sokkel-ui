import { LogView, type LogLine } from '@winterop-com/sokkel-ui/LogView'

/** What the scene, its scripts and the editor said, filtered by level and text, repeats folded; set edge to edge in its pane and filling it. */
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
            framed={false}
            className="flex-1"
            empty="Play the scene to see what its scripts print."
        />
    )
}
