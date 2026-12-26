'use client'

import type { ImageSource } from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'

import { labelAnchor } from './basemap'
import { resolveColors } from './color'
import { useMapContext } from './context'
import type { Bounds } from './geometry'
import { classOf, scaleColors, type ColorScale } from './scale'
import { gridImageSize, mercatorRows } from './GridLayer.shared'

export { gridImageSize, gridValueAt, imageRows, mercatorRows } from './GridLayer.shared'

/**
 * Values on a regular grid of longitude and latitude. `values` contains `rows` rows of `columns` cells. The
 * northernmost row is first, and a row goes from west to east. Null is a cell without a value.
 */
export interface Grid {
    bounds: Bounds
    columns: number
    rows: number
    values: (number | null)[]
}

export interface GridLayerProps {
    /** The id of the layer. It is unique among the layers of the map. */
    id: string
    grid: Grid
    scale: ColorScale
    opacity?: number
    visible?: boolean
    /** Blends adjacent cells. By default, each cell is a square. */
    smooth?: boolean
}

/**
 * Values on a grid, such as rainfall or temperature, as one image across the bounds of the grid. Each cell
 * has the color of its class, and a cell without a value is transparent. The rows are at their latitudes in
 * Web Mercator. The layer draws again when the grid, the scale or the theme changes.
 */
export function GridLayer({ id, grid, scale, opacity = 0.85, visible = true, smooth = false }: GridLayerProps) {
    const { map, scope, reading, register } = useMapContext()
    const source = `wui-${id}`
    const colors = scaleColors(scale)
    const colorKey = JSON.stringify(colors)
    const image = useMemo(() => {
        const resolved = Object.values(resolveColors(scope, Object.fromEntries(colors.map((color, index) => [String(index), color]))))
        const bytes = resolved.map((color) => {
            const parts = color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0]
            return [parts[0], parts[1], parts[2], parts[3] === undefined ? 255 : Math.round(parts[3] * 255)]
        })
        const canvas = document.createElement('canvas')
        const [width, height] = gridImageSize(grid)
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        if (context === null) return ''
        const pixels = context.createImageData(width, height)
        if (grid.columns >= 1 && grid.rows >= 1)
            mercatorRows(grid, height).forEach((row, pixel) => {
                for (let column = 0; column < grid.columns; column += 1) {
                    const index = classOf(scale, grid.values[row * grid.columns + column] ?? null)
                    if (index !== null) pixels.data.set(bytes[index], (pixel * grid.columns + column) * 4)
                }
            })
        context.putImageData(pixels, 0, 0)
        return canvas.toDataURL('image/png')
        // `reading` advances when the theme changes, which is when the same colors resolve anew.
    }, [scope, grid, scale, colorKey, reading])
    const [west, south, east, north] = grid.bounds
    const coordinates: [[number, number], [number, number], [number, number], [number, number]] = [
        [west, north],
        [east, north],
        [east, south],
        [west, south],
    ]
    const latest = useRef({ image, coordinates, opacity, visible, smooth })
    useEffect(() => {
        latest.current = { image, coordinates, opacity, visible, smooth }
    })

    useEffect(() => {
        const current = latest.current
        map.addSource(source, { type: 'image', url: current.image, coordinates: current.coordinates })
        map.addLayer(
            {
                id: source,
                type: 'raster',
                source,
                layout: { visibility: current.visible ? 'visible' : 'none' },
                paint: {
                    'raster-opacity': current.opacity,
                    'raster-resampling': current.smooth ? 'linear' : 'nearest',
                    'raster-fade-duration': 0,
                },
            },
            labelAnchor(map),
        )
        return () => {
            if (map.getLayer(source) !== undefined) map.removeLayer(source)
            if (map.getSource(source) !== undefined) map.removeSource(source)
        }
    }, [map, source])

    const added = useRef(image)
    const placement = JSON.stringify(coordinates)
    useEffect(() => {
        if (added.current === image && placement === JSON.stringify(latest.current.coordinates)) return
        ;(map.getSource(source) as ImageSource | undefined)?.updateImage({ url: image, coordinates: latest.current.coordinates })
        added.current = image
    }, [map, source, image, placement])

    useEffect(() => {
        if (map.getLayer(source) === undefined) return
        map.setLayoutProperty(source, 'visibility', visible ? 'visible' : 'none')
        map.setPaintProperty(source, 'raster-opacity', opacity)
        map.setPaintProperty(source, 'raster-resampling', smooth ? 'linear' : 'nearest')
    }, [map, source, visible, opacity, smooth])

    useEffect(
        () =>
            register(source, {
                source,
                hitLayers: [],
                tolerance: 0,
                features: new Map(),
                bounds: [west, south, east, north],
                unreadable: 0,
            }),
        [register, source, west, south, east, north],
    )
    return null
}
