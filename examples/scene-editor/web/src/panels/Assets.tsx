import { AssetGrid, type AssetItem } from '@winterop-com/sokkel-ui/AssetGrid'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Plus } from 'lucide-react'

import { PREFABS, type PrefabId, type Script } from '../model'

/** The project's assets: the scene, the prefabs to add to it and the scripts. A double-click or Enter opens one. */
export function Assets({
    sceneName,
    scripts,
    onAddPrefab,
    onOpenScript,
    onOpenScene,
    onNewScript,
}: {
    sceneName: string
    scripts: readonly Script[]
    onAddPrefab: (prefab: PrefabId) => void
    onOpenScript: (id: string) => void
    onOpenScene: () => void
    onNewScript: () => void
}) {
    const items: AssetItem[] = [
        { id: 'scene:pier-scene', name: sceneName, kind: 'scene' },
        ...Object.values(PREFABS).map((prefab): AssetItem => ({ id: `prefab:${prefab.id}`, name: prefab.name, kind: 'prefab' })),
        ...scripts.map((script): AssetItem => ({ id: `script:${script.id}`, name: script.name, kind: 'script' })),
    ]
    return (
        <AssetGrid
            label="Assets"
            items={items}
            onOpen={(item) => {
                const [kind, id] = item.id.split(':') as [string, string]
                if (kind === 'prefab') onAddPrefab(id as PrefabId)
                else if (kind === 'script') onOpenScript(id)
                else onOpenScene()
            }}
            toolbar={
                <Button variant="outline" size="xs" onClick={onNewScript}>
                    <Plus aria-hidden />
                    New script
                </Button>
            }
        />
    )
}
