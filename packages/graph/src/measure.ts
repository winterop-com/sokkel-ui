'use client'

import { useEffect, useState } from 'react'
import { FACE_CLASS, measureByCharacters } from './measure.shared'

export { FACE_CLASS, measureByCharacters } from './measure.shared'

/**
 * The faces for the words of a node. Its title is in the sans face or the code face, and its small line is in
 * the code face. The notes of a fan-out are in the small sans face.
 */
export type TextFace = 'title' | 'title-mono' | 'small-mono' | 'small'

/** Gives the width of a text in one face, in pixels. */
export type Measure = (text: string, face: TextFace) => number

/** The font shorthand each face resolves to on this page, read from a probe drawn with its classes. */
function fontsOf(): Record<TextFace, string> {
    const probe = document.createElement('span')
    probe.style.position = 'absolute'
    probe.style.visibility = 'hidden'
    document.body.append(probe)
    const fonts = Object.fromEntries(
        (Object.keys(FACE_CLASS) as TextFace[]).map((face) => {
            probe.className = FACE_CLASS[face]
            const style = getComputedStyle(probe)
            return [face, `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`]
        }),
    ) as Record<TextFace, string>
    probe.remove()
    return fonts
}

/** A measure that sets text in the page's own fonts on a canvas, falling back to the characters. */
function fontMeasure(): Measure {
    const fonts = fontsOf()
    const context = document.createElement('canvas').getContext('2d')
    const widths = new Map<string, number>()
    return (text, face) => {
        if (context === null) return measureByCharacters(text, face)
        const key = `${face}\u0000${text}`
        const held = widths.get(key)
        if (held !== undefined) return held
        context.font = fonts[face]
        const width = Math.ceil(context.measureText(text).width)
        widths.set(key, width)
        return width
    }
}

/**
 * The measure with which a graph sizes its nodes, and whether it is final. It uses the number of characters
 * until every face has loaded, and then the fonts.
 */
export function useMeasure(): { measure: Measure; ready: boolean } {
    const [measure, setMeasure] = useState<Measure | null>(null)
    useEffect(() => {
        let current = true
        const fonts = fontsOf()
        const loads = 'fonts' in document ? Object.values(fonts).map((font) => document.fonts.load(font)) : []
        void Promise.all(loads)
            .catch(() => undefined)
            .then(() => {
                if (current) setMeasure(() => fontMeasure())
            })
        return () => {
            current = false
        }
    }, [])
    return measure === null ? { measure: measureByCharacters, ready: false } : { measure, ready: true }
}
