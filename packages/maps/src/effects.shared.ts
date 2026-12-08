import type { LngLat } from './geometry'
import { type MapTone, MAP_TONES } from './tone'
import type { CustomLayerInterface, Map as MapLibreMap, CustomRenderMethodInput } from 'maplibre-gl'
import type { GlMesh, GlUniforms, GlProgram } from './effects'

/** A position on the Web Mercator square, 0 to 1 from its top-left corner, as a custom layer's `projectTile` takes it. */
export function mercator([lng, lat]: LngLat): [number, number] {
    const clamped = Math.max(-85.051129, Math.min(85.051129, lat))
    const sine = Math.sin((clamped * Math.PI) / 180)
    return [(lng + 180) / 360, 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)]
}

/** The red, green and blue of an `rgb()` or `rgba()` color, each from 0 to 1; gray for one it cannot read. */
export function rgbOf(color: string): [number, number, number] {
    const parts = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(color)
    if (parts === null) return [0.5, 0.5, 0.5]
    return [Number(parts[1]) / 255, Number(parts[2]) / 255, Number(parts[3]) / 255]
}

/** Each tone's color as red, green and blue in `MAP_TONES` order, for a shader's `u_colors`. */
export function toneTriples(resolved: Record<MapTone, string>): Float32Array {
    return new Float32Array(MAP_TONES.flatMap((tone) => rgbOf(resolved[tone])))
}

/** A tone's place in `MAP_TONES`, which a shader reads its color by. */
export const toneIndex = (tone: MapTone): number => MAP_TONES.indexOf(tone)

/** A number from 0 to 1 drawn from an id, so each thing an effect animates starts at its own point. */
export function idPhase(id: string): number {
    let hash = 2166136261
    for (let index = 0; index < id.length; index += 1) hash = Math.imul(hash ^ id.charCodeAt(index), 16777619)
    return (hash >>> 0) / 4294967296
}

/**
 * A mesh from vertices given in full (64-bit) precision: the positions at `positions` (each the x of
 * an x, y pair within a vertex of `stride` values) made offsets from the middle of their extent,
 * which becomes the mesh's origin.
 */
export function relativeMesh(
    vertices: readonly number[],
    stride: number,
    positions: readonly number[],
    indices: readonly number[],
): GlMesh {
    let [west, north, east, south] = [Infinity, Infinity, -Infinity, -Infinity]
    for (let start = 0; start < vertices.length; start += stride) {
        for (const at of positions) {
            west = Math.min(west, vertices[start + at])
            east = Math.max(east, vertices[start + at])
            north = Math.min(north, vertices[start + at + 1])
            south = Math.max(south, vertices[start + at + 1])
        }
    }
    const origin: [number, number] = vertices.length === 0 ? [0, 0] : [(west + east) / 2, (north + south) / 2]
    const relative = Float32Array.from(vertices, (value, index) => {
        const within = index % stride
        if (positions.includes(within)) return value - origin[0]
        if (positions.includes(within - 1)) return value - origin[1]
        return value
    })
    return { vertices: relative, indices: Uint32Array.from(indices), origin }
}

/**
 * A 4 by 4 column-major matrix moved to take positions relative to `origin`: the matrix times a
 * translation by the origin, worked in 64-bit floats so the sum keeps its precision.
 */
export function fromOrigin(matrix: ArrayLike<number>, [x, y]: readonly [number, number]): Float64Array {
    const moved = Float64Array.from(matrix)
    for (let row = 0; row < 4; row += 1) moved[12 + row] = matrix[row] * x + matrix[4 + row] * y + matrix[12 + row]
    return moved
}

const PROJECTION_UNIFORMS = [
    'u_projection_matrix',
    'u_projection_tile_mercator_coords',
    'u_projection_clipping_plane',
    'u_projection_transition',
    'u_projection_fallback_matrix',
] as const

interface Compiled {
    program: WebGLProgram
    uniforms: Map<string, WebGLUniformLocation | null>
}

/**
 * A maplibre custom layer that draws one mesh of triangles with its own shaders in one draw call,
 * projected by maplibre's own `projectTile`, so it follows the flat map and the globe alike. Its
 * vertices are uploaded once, when set; a frame sets only uniforms.
 */
export class GlLayer implements CustomLayerInterface {
    readonly type = 'custom' as const
    readonly renderingMode = '2d' as const
    uniforms: GlUniforms
    private gl: WebGL2RenderingContext | null = null
    private compiled = new Map<string, Compiled | null>()
    private vao: WebGLVertexArrayObject | null = null
    private vertexBuffer: WebGLBuffer | null = null
    private indexBuffer: WebGLBuffer | null = null
    private mesh: GlMesh = { vertices: new Float32Array(0), indices: new Uint32Array(0), origin: [0, 0] }
    private uploaded = false

    constructor(
        readonly id: string,
        private readonly spec: GlProgram,
        uniforms: GlUniforms,
    ) {
        this.uniforms = uniforms
    }

    setMesh(mesh: GlMesh): void {
        this.mesh = mesh
        this.uploaded = false
    }

    onAdd(_: MapLibreMap, context: WebGLRenderingContext | WebGL2RenderingContext): void {
        // A style rebuilt in full drops the layer without `onRemove`, and the same layer is added again.
        this.dispose()
        if (!('createVertexArray' in context)) return
        const gl = context
        this.gl = gl
        this.vao = gl.createVertexArray()
        this.vertexBuffer = gl.createBuffer()
        this.indexBuffer = gl.createBuffer()
        gl.bindVertexArray(this.vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer)
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer)
        const stride = this.spec.attributes.reduce((sum, [, size]) => sum + size, 0) * 4
        let offset = 0
        this.spec.attributes.forEach(([, size], location) => {
            gl.enableVertexAttribArray(location)
            gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset)
            offset += size * 4
        })
        gl.bindVertexArray(null)
        this.uploaded = false
    }

    onRemove(): void {
        this.dispose()
    }

    /** Deletes what the layer holds on the GPU, if anything; safe to call again. */
    private dispose(): void {
        const gl = this.gl
        if (gl !== null) {
            for (const each of this.compiled.values()) if (each !== null) gl.deleteProgram(each.program)
            if (this.vao !== null) gl.deleteVertexArray(this.vao)
            if (this.vertexBuffer !== null) gl.deleteBuffer(this.vertexBuffer)
            if (this.indexBuffer !== null) gl.deleteBuffer(this.indexBuffer)
        }
        this.compiled.clear()
        this.vao = null
        this.vertexBuffer = null
        this.indexBuffer = null
        this.gl = null
        this.uploaded = false
    }

    private program(shaderData: CustomRenderMethodInput['shaderData']): Compiled | null {
        const gl = this.gl
        if (gl === null) return null
        const held = this.compiled.get(shaderData.variantName)
        if (held !== undefined) return held
        const shader = (type: number, source: string) => {
            const made = gl.createShader(type)
            if (made === null) return null
            gl.shaderSource(made, source)
            gl.compileShader(made)
            if (gl.getShaderParameter(made, gl.COMPILE_STATUS) !== true) {
                console.error(`The ${this.id} layer's shader did not compile.`, gl.getShaderInfoLog(made))
                gl.deleteShader(made)
                return null
            }
            return made
        }
        const vertex = shader(
            gl.VERTEX_SHADER,
            `#version 300 es\nprecision highp float;\n${shaderData.vertexShaderPrelude}\n${shaderData.define}\n${this.spec.vertex}`,
        )
        const fragment = shader(gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;\nout vec4 fragColor;\n${this.spec.fragment}`)
        let compiled: Compiled | null = null
        if (vertex !== null && fragment !== null) {
            const program = gl.createProgram()
            gl.attachShader(program, vertex)
            gl.attachShader(program, fragment)
            this.spec.attributes.forEach(([name], location) => gl.bindAttribLocation(program, location, name))
            gl.linkProgram(program)
            if (gl.getProgramParameter(program, gl.LINK_STATUS) === true) compiled = { program, uniforms: new Map() }
            else {
                console.error(`The ${this.id} layer's shaders did not link.`, gl.getProgramInfoLog(program))
                gl.deleteProgram(program)
            }
        }
        if (vertex !== null) gl.deleteShader(vertex)
        if (fragment !== null) gl.deleteShader(fragment)
        this.compiled.set(shaderData.variantName, compiled)
        return compiled
    }

    render(_: WebGLRenderingContext | WebGL2RenderingContext, input: CustomRenderMethodInput): void {
        const gl = this.gl
        if (gl === null || this.mesh.indices.length === 0) return
        const compiled = this.program(input.shaderData)
        if (compiled === null) return
        gl.useProgram(compiled.program)
        gl.bindVertexArray(this.vao)
        if (!this.uploaded) {
            gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer)
            gl.bufferData(gl.ARRAY_BUFFER, this.mesh.vertices, gl.STATIC_DRAW)
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.mesh.indices, gl.STATIC_DRAW)
            this.uploaded = true
        }
        const at = (name: string) => {
            if (!compiled.uniforms.has(name)) compiled.uniforms.set(name, gl.getUniformLocation(compiled.program, name))
            return compiled.uniforms.get(name) ?? null
        }
        // Positions are offsets from the mesh's origin. A flat matrix takes the origin in; the globe adds it
        // to the offset through the tile's corner on the Mercator square, as it does a tile's own corner.
        const projection = input.defaultProjectionData
        const { origin } = this.mesh
        const globe = input.shaderData.define.includes('GLOBE')
        const [x, y, width, height] = projection.tileMercatorCoords
        gl.uniformMatrix4fv(at(PROJECTION_UNIFORMS[0]), false, globe ? projection.mainMatrix : fromOrigin(projection.mainMatrix, origin))
        gl.uniform4f(at(PROJECTION_UNIFORMS[1]), x + origin[0] * width, y + origin[1] * height, width, height)
        gl.uniform4f(at(PROJECTION_UNIFORMS[2]), ...projection.clippingPlane)
        gl.uniform1f(at(PROJECTION_UNIFORMS[3]), projection.projectionTransition)
        gl.uniformMatrix4fv(at(PROJECTION_UNIFORMS[4]), false, fromOrigin(projection.fallbackMatrix, origin))
        gl.uniform2f(at('u_viewport'), gl.drawingBufferWidth, gl.drawingBufferHeight)
        this.uniforms(gl, at, input)
        gl.drawElements(gl.TRIANGLES, this.mesh.indices.length, gl.UNSIGNED_INT, 0)
        gl.bindVertexArray(null)
    }
}
