import { drawFrame } from 'tidevann-shared/clips/scenes'

import type { MailFile, Scene } from './data'

const drawn = new Map<string, string>()

/** Draws a scene as a still photo, once, and keeps it as a JPEG data URI. */
function photo(scene: Scene): string {
    const key = `${scene.kind}-${String(scene.hue)}-${String(scene.accent)}-${String(scene.seed)}`
    const kept = drawn.get(key)
    if (kept !== undefined) return kept
    const width = 1200
    const height = 800
    // The scene is drawn taller and its top cut off, where a clip writes its running time.
    const tall = Math.round(height / 0.9)
    const stage = document.createElement('canvas')
    stage.width = width
    stage.height = tall
    const context = stage.getContext('2d')
    if (context === null) return ''
    drawFrame(context, { ...scene, title: '', channel: '', duration: 1 }, 1.5 + (scene.seed % 7), width, tall, false)
    const out = document.createElement('canvas')
    out.width = width
    out.height = height
    out.getContext('2d')?.drawImage(stage, 0, tall - height, width, height, 0, 0, width, height)
    const uri = out.toDataURL('image/jpeg', 0.86)
    drawn.set(key, uri)
    return uri
}

/** An image file's picture: the one attached, or its scene drawn. */
export function pictureOf(file: MailFile): string | undefined {
    if (file.src !== undefined) return file.src
    if (file.scene !== undefined) return photo(file.scene)
    return undefined
}
