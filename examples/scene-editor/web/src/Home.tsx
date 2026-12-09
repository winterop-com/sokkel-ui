import { useOverlayRoute } from '@winterop-com/sokkel-ui/hooks/use-overlay-route'
import { PageState } from '@winterop-com/sokkel-ui/PageState'

import { useCollection } from 'tidevann-shared/backend'
import type { Frame } from 'tidevann-shared/frame'
import { prefs as prefsStore, scenes, scripts } from './collections'
import { Editor } from './Editor'
import { DEFAULT_PREFS, type Prefs } from './model'
import { Settings } from './Settings'

/** The scene editor once its scene, scripts and settings have loaded, with Settings over it on `#/settings`. */
export function Home({ frame }: { frame: Frame }) {
    const settings = useOverlayRoute(frame.route, 'settings')
    const sceneRows = useCollection(scenes)
    const scriptRows = useCollection(scripts)
    const prefsRows = useCollection(prefsStore)
    const prefs: Prefs = prefsRows.rows?.[0] ?? { id: 'prefs', ...DEFAULT_PREFS }
    const scene = sceneRows.rows?.[0]

    if (scene === undefined || scriptRows.rows === undefined || prefsRows.rows === undefined)
        return (
            <PageState
                loading={sceneRows.error === undefined && scriptRows.error === undefined}
                error={sceneRows.error ?? scriptRows.error}
            >
                {null}
            </PageState>
        )

    return (
        <>
            <Editor key={scene.id} scene={scene} scripts={scriptRows.rows} prefs={prefs} frame={frame} />
            {settings.open && <Settings prefs={prefs} frame={frame} onClose={settings.close} />}
        </>
    )
}
