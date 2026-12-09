import { CodeEditor, defineLanguage } from '@winterop-com/sokkel-ui/CodeEditor'
import { lua } from '@codemirror/legacy-modes/mode/lua'

import { problemOf } from '../lua'
import type { Script } from '../model'

const LUA = defineLanguage({ ...lua, name: 'lua' })

/** A script in the editor: Lua, its first problem marked where it is as it is typed, saved as it changes. */
export function ScriptEditor({ script, onChange }: { script: Script; onChange: (source: string) => void }) {
    const problem = problemOf(script.source)
    const lines = script.source.split('\n').length
    return (
        <CodeEditor
            label={script.name}
            value={script.source}
            onValueChange={onChange}
            language={LUA}
            variant="pane"
            marks={
                problem === undefined ? [] : [{ line: Math.min(Math.max(problem.line, 1), lines), tone: 'error', message: problem.message }]
            }
            className="h-full"
        />
    )
}
