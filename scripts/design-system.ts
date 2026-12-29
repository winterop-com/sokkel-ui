/**
 * Writes the design system for decks and mockups: the files of a Design System artifact, built from
 * the repo itself, so slides and mockups made with AI design tools match the apps. It reads
 * `packages/core/tokens/tokens.json` (the tidevann theme, light and dark), the fonts the core ships,
 * `docs/components.md`, the parts' doc comments and prop types, and bundles every component module of
 * the core with React from the page, so each preview (`scripts/design-system/parts.ts`) mounts the
 * real part.
 *
 *     bun run design-system                 # into dist/design-system/project
 *     bun run design-system --out <dir>     # into <dir>/project
 *     bun run design-system --created <iso> # a re-sync: keep the artifact's creation date
 *     bun run design-system --only A,frame  # only these parts' previews (names, or files under parts/)
 *
 * `bun scripts/design-system/check.ts` then mounts every preview in a browser, light and dark.
 *
 * Everything under project/ is written fresh each run and comes out the same for the same commit,
 * save the sync date and `lastChange.at`, which say when it ran, and the creation date, which is
 * when it ran unless `--created` gives the one the published artifact already has.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import { build as viteBuild, type Rollup } from 'vite'

import { LEFT_OUT, PARTS as ALL_PARTS, RENAMES, SLICES, type Part } from './design-system/parts'
import { colorUsage, sentence } from './design-system/usage'

const ROOT = resolve(import.meta.dirname, '..')
const CORE = join(ROOT, 'packages/core')
const COMPONENTS = join(CORE, 'src/components')
const TITLE = 'sokkel-ui'
const NAMESPACE = 'Sokkel'
const REPO = 'winterop-com/sokkel-ui'
const AUTHOR = 'Morten Hansen'
const REACT_VERSION = (JSON.parse(readFileSync(join(ROOT, 'node_modules/react/package.json'), 'utf8')) as { version: string }).version

const outArg = process.argv.indexOf('--out')
const OUT = resolve(outArg === -1 ? join(ROOT, 'dist/design-system') : process.argv[outArg + 1])
const PROJECT = join(OUT, 'project')
const WORK = `${OUT}-build`
const onlyArg = process.argv.indexOf('--only')
/** `--only` takes part names and the names of files under `parts/`, comma-separated. */
const ONLY =
    onlyArg === -1
        ? undefined
        : new Set((process.argv[onlyArg + 1] ?? '').split(',').flatMap((name) => SLICES[name]?.map((part) => part.name) ?? [name]))
const PARTS = ONLY ? ALL_PARTS.filter((part) => ONLY.has(part.name)) : ALL_PARTS

type Json = Record<string, unknown>
type ThemeValues = Record<string, unknown>

const tokens = JSON.parse(readFileSync(join(CORE, 'tokens/tokens.json'), 'utf8')) as {
    theme: Record<string, string>
    themes: Record<string, { $description: string; light: ThemeValues; dark: ThemeValues }>
    density: { $description: string; regular: Record<string, string> }
    textSize: { $description: string; default: string } & Record<string, Record<string, string> | string>
    $parts: Record<string, string>
    $contract: Record<string, string>
}
const LIGHT = tokens.themes.tidevann.light
const DARK = tokens.themes.tidevann.dark
const TEXT_LEVEL = tokens.textSize[tokens.textSize.default] as Record<string, string>

const git = (...args: string[]) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()
const SHA = git('rev-parse', '--short', 'HEAD')
const BRANCH = git('rev-parse', '--abbrev-ref', 'HEAD')
const REF = `${BRANCH === 'HEAD' ? 'main' : BRANCH}@${SHA}`
const NOW = new Date(process.env.SOURCE_DATE_EPOCH ? Number(process.env.SOURCE_DATE_EPOCH) * 1000 : Date.now())
const createdArg = process.argv.indexOf('--created')
const CREATED = createdArg === -1 ? NOW : new Date(process.argv[createdArg + 1] ?? '')
if (Number.isNaN(CREATED.getTime())) throw new Error('--created takes an ISO date, such as 2026-12-14T08:26:24.122Z')

const files = new Map<string, string | Buffer>()
const notSynced: string[] = []
const write = (path: string, content: string | Buffer) => files.set(path, content)

// ---------------------------------------------------------------- colors

const COLOR = /^(#[0-9a-f]{3,8}|(oklch|rgba?|hsla?)\([0-9.\s%/,-]+\))$/i
const ALIAS = /^var\(--([\w-]+)\)$/

interface ColorToken {
    name: string
    light: string
    dark: string
}

function colorTokens(): ColorToken[] {
    const candidates = Object.keys(LIGHT).filter((name) => !name.startsWith('typeface-') && typeof LIGHT[name] === 'string')
    const valueOf = (name: string, theme: ThemeValues) => String(theme[name] ?? LIGHT[name])
    const kept = new Set(
        candidates.filter((name) => [LIGHT, DARK].every((theme) => COLOR.test(valueOf(name, theme)) || ALIAS.test(valueOf(name, theme)))),
    )
    // An alias stays a color only while what it names is one, until no more drop.
    for (let changed = true; changed;) {
        changed = false
        for (const name of kept) {
            const broken = [LIGHT, DARK].some((theme) => {
                const alias = ALIAS.exec(valueOf(name, theme))
                return alias !== null && !kept.has(alias[1])
            })
            if (broken) {
                kept.delete(name)
                changed = true
            }
        }
    }
    const skipped = candidates.filter(
        (name) => !kept.has(name) && [LIGHT, DARK].some((theme) => /^(color-mix\(|transparent$)/.test(valueOf(name, theme))),
    )
    if (skipped.length > 0) {
        notSynced.push(
            `Colors mixed from other colors or see-through, which the token format cannot hold: ${skipped.map((name) => `\`${name}\``).join(', ')}. In the apps they are written with \`color-mix()\` or \`transparent\`.`,
        )
    }
    return candidates
        .filter((name) => kept.has(name))
        .map((name) => ({ name, light: tokenColor(valueOf(name, LIGHT)), dark: tokenColor(valueOf(name, DARK)) }))
}

const tokenColor = (value: string) => {
    const alias = ALIAS.exec(value)
    return alias ? `{${alias[1]}}` : value.toLowerCase()
}

/** The color a token stands for in a scheme, its aliases followed, as linear sRGB and alpha. */
function resolveColor(colors: Map<string, ColorToken>, name: string, scheme: 'light' | 'dark'): { rgb: number[]; alpha: number } {
    let value = colors.get(name)?.[scheme]
    for (let hops = 0; value?.startsWith('{') && hops < 16; hops += 1) value = colors.get(value.slice(1, -1))?.[scheme]
    if (value === undefined) throw new Error(`no color ${name}`)
    if (value.startsWith('#')) {
        const hex = value.length <= 5 ? value.slice(1).replace(/./g, '$&$&') : value.slice(1)
        const bytes = hex.match(/../g)!.map((pair) => parseInt(pair, 16) / 255)
        return { rgb: bytes.slice(0, 3).map(linear), alpha: bytes[3] ?? 1 }
    }
    const oklch = /^oklch\(([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\)$/.exec(value)
    if (!oklch) throw new Error(`cannot read ${name}: ${value}`)
    const l = Number(oklch[1]) / (oklch[2] ? 100 : 1)
    const c = Number(oklch[3])
    const h = (Number(oklch[4]) * Math.PI) / 180
    const a = c * Math.cos(h)
    const b = c * Math.sin(h)
    const lms = [
        l + 0.3963377774 * a + 0.2158037573 * b,
        l - 0.1055613458 * a - 0.0638541728 * b,
        l - 0.0894841775 * a - 1.291485548 * b,
    ].map((v) => v ** 3)
    const rgb = [
        4.0767416621 * lms[0] - 3.3077115913 * lms[1] + 0.2309699292 * lms[2],
        -1.2684380046 * lms[0] + 2.6097574011 * lms[1] - 0.3413193965 * lms[2],
        -0.0041960863 * lms[0] - 0.7034186147 * lms[1] + 1.707614701 * lms[2],
    ].map((v) => Math.min(1, Math.max(0, v)))
    return { rgb, alpha: 1 }
}

function linear(channel: number): number {
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

function contrast(colors: Map<string, ColorToken>, ink: string, ground: string, scheme: 'light' | 'dark'): number {
    const [a, b] = [ink, ground].map((name) => resolveColor(colors, name, scheme))
    if (a.alpha < 1 || b.alpha < 1) throw new Error(`${ink} on ${ground}: a see-through color has no contrast of its own`)
    const lum = (rgb: number[]) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
    const [hi, lo] = [lum(a.rgb), lum(b.rgb)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
}

// ---------------------------------------------------------------- other tokens

/** A length as written, a `var()` of another token followed to its literal value. */
function literal(value: string): string | undefined {
    for (let hops = 0; hops < 16; hops += 1) {
        const alias = ALIAS.exec(value)
        if (!alias) break
        const next =
            tokens.density.regular[alias[1].replace(/^density-/, '')] ?? TEXT_LEVEL[alias[1]] ?? tokens.theme[alias[1]] ?? LIGHT[alias[1]]
        if (typeof next !== 'string') return undefined
        value = next
    }
    return /^(-?[\d.]+(px|rem|em|%)?|0)$/.test(value) ? value : undefined
}

interface Elevation {
    x: number
    y: number
    blur: number
    spread: number
    color: string
}

function shadow(value: unknown, theme: ThemeValues): string {
    if (typeof value === 'string') {
        const alias = ALIAS.exec(value)
        if (!alias) throw new Error(`cannot read shadow ${value}`)
        return shadow(theme[alias[1]] ?? LIGHT[alias[1]], theme)
    }
    return (value as Elevation[])
        .map((one) => `${String(one.x)}px ${String(one.y)}px ${String(one.blur)}px ${String(one.spread)}px ${one.color}`)
        .join(', ')
}

const DENSITY_USAGE: Record<string, string> = {
    'page-inset-wide': "A page's side inset where its container is 40rem or wider.",
    'page-inset-narrow': "A page's side inset below 40rem.",
    'overlay-inset': "The room a popup keeps from the window's edges: the narrow page inset.",
    'page-top': "The room above a page's header.",
    'page-gap': "The gap between a page's header and its parts.",
    'panel-head': "A panel's head height.",
    'panel-pad': "A panel's padding.",
    row: 'A row of a list or a table.',
    'control-xs': 'The height of an xs control: a button, a field, a select, a toggle, a segmented control.',
    'control-sm': 'The height of an sm control.',
    control: 'The height of a control at its ordinary size (md), so a button beside a field beside a select stands level.',
    'control-lg': 'The height of an lg control.',
    'section-gap': 'The gap between sections of a page.',
    'inspector-pad': "An inspector's padding.",
    'inspector-gap': "The gap between an inspector's groups.",
    'chat-gap': 'The gap between messages in a conversation.',
    'chat-follow': 'The gap between messages that follow from the same author.',
    'chat-inset': "A conversation's side inset.",
    'channel-row': 'A row in a list of channels.',
}

const SPACING_USAGE: Record<string, string> = {
    'spacing-shell-top': "The shell's top bar height.",
    'spacing-shell-foot': "The shell's foot strip height.",
    'spacing-shell-tabs': "The shell's tab bar height on a phone.",
    'spacing-traffic-lights': "The room left for a desktop window's buttons beside the rail's mark.",
    'spacing-finger': 'The least height of a press target below md, a finger.',
    'spacing-switch-width': "A switch's width.",
    'spacing-switch-height': "A switch's height.",
    'spacing-switch-width-sm': "A small switch's width.",
    'spacing-switch-height-sm': "A small switch's height.",
    'spacing-panel-head': "A dashboard panel's head height.",
    'palette-inset': tokens.$parts['palette-inset'],
    'palette-row-inset-x': tokens.$parts['palette-row-inset-x'],
    'palette-row-inset-y': tokens.$parts['palette-row-inset-y'],
}

function spacingTokens(): Json[] {
    const out: Json[] = []
    for (const [key, value] of Object.entries(tokens.density.regular)) {
        const length = literal(value)
        if (length === undefined) {
            notSynced.push(`\`density-${key}\`, worked out from the container's width (\`${value}\`): the wide or the narrow page inset.`)
            continue
        }
        out.push({ name: `density-${key}`, value: length, usage: DENSITY_USAGE[key] })
    }
    for (const [name, usage] of Object.entries(SPACING_USAGE)) {
        const value = literal(String(tokens.theme[name] ?? LIGHT[name]))
        if (value === undefined) throw new Error(`no length for ${name}`)
        out.push({ name, value, usage: sentence(usage) })
    }
    return out
}

function radiusTokens(): Json[] {
    return [
        {
            name: 'radius',
            value: literal(String(LIGHT.radius)),
            usage: 'The one radius every corner derives from. Smaller and larger corners are worked out from it (see the brand book).',
        },
        { name: 'control-radius', value: literal(String(LIGHT['control-radius'])), usage: sentence(tokens.$parts['control-radius']) },
        { name: 'surface-radius', value: literal(String(LIGHT['surface-radius'])), usage: sentence(tokens.$parts['surface-radius']) },
    ]
}

const contract = (name: string) => sentence(tokens.$contract[name])

function shadowTokens(): Json[] {
    return ['elevation-surface', 'elevation-node', 'elevation-pop', 'elevation-dialog'].map((name) => ({
        name,
        value: { light: shadow(LIGHT[name], LIGHT), dark: shadow(DARK[name] ?? LIGHT[name], DARK) },
        usage: contract(name).replace(/, as layers of x, y, blur, spread \(px\) and color|, as layers/, ''),
    }))
}

// ---------------------------------------------------------------- type

const FAMILIES: Record<string, string> = {
    sans: 'typeface-sans',
    heading: 'typeface-heading',
    mono: 'typeface-mono',
    terminal: 'typeface-terminal',
}

function familyStack(key: string): string {
    let stack = String(LIGHT[key])
    for (let hops = 0; hops < 8 && stack.includes('var(--'); hops += 1) {
        stack = stack.replace(/var\(--([\w-]+)\)/g, (_, name: string) => String(LIGHT[name]))
    }
    return stack
}

const ROLE_FAMILY: Record<string, string> = { 'page-title': 'heading', 'section-title': 'heading', 'detail-title': 'heading' }

const ROLE_USAGE: Record<string, string> = {
    'page-title': "A page's title.",
    'detail-title': "The title of a detail pane, a card or a dialog's part.",
    'section-title': "A section's or a pane's title.",
    head: "A small head over a group: a group of fields, a panel's label.",
    'column-head': "A table's column and group heads, one step above the cells they head.",
    body: 'Body text: rows, paragraphs, values.',
    action: 'The words on a button, a tab and a menu entry.',
    label: "A field's label.",
    help: 'Help and hints under a field, a second line, a caption.',
    badge: 'The words in a badge and a chip.',
    statistic: 'A figure on a stat or a dashboard tile.',
    'statistic-hero': 'One figure written as large as it goes.',
    'media-title': "A track's or a video's title on its own screen.",
    'brand-name': "The app's name on its sign-in screen.",
    'welcome-title': 'The greeting on a first screen.',
    eyebrow: 'A short line in capitals over a title.',
}

function typeTokens(): Json {
    const resolveText = (value: string | undefined): string | undefined => (value === undefined ? undefined : (literal(value) ?? value))
    const roles: Json[] = []
    for (const key of Object.keys(tokens.theme)) {
        const role = /^text-([a-z-]+)--font-weight$/.exec(key)?.[1]
        if (!role) continue
        const size = resolveText(tokens.theme[`text-${role}`])
        const lineHeight = resolveText(tokens.theme[`text-${role}--line-height`])
        const weight = Number(literal(tokens.theme[key]) ?? String(LIGHT[ALIAS.exec(tokens.theme[key])?.[1] ?? ''] ?? tokens.theme[key]))
        const tracking = tokens.theme[`text-${role}--letter-spacing`]
        const style: Json = { name: role, fontSize: size, lineHeight, fontWeight: weight }
        if (tracking !== undefined) style.letterSpacing = literal(tracking) ?? tracking
        if (ROLE_FAMILY[role]) style.family = ROLE_FAMILY[role]
        style.usage = ROLE_USAGE[role] ?? `The ${role.replace(/-/g, ' ')} role.`
        roles.push(style)
    }
    const scale = ['2xs', 'xs', 'sm', 'base', 'title', 'page', 'stat', 'display'].map((step) => ({
        name: `step-${step}`,
        fontSize: TEXT_LEVEL[`text-${step}`] ?? tokens.theme[`text-${step}`],
        lineHeight: TEXT_LEVEL[`text-${step}--line-height`] ?? tokens.theme[`text-${step}--line-height`],
        fontWeight: 400,
        usage: `The text-${step} step of the scale every role takes its size from.`,
    }))
    const charts = ['graph-title', 'graph-small'].map((step) => ({
        name: step,
        fontSize: tokens.theme[`text-${step}`],
        lineHeight: tokens.theme[`text-${step}--line-height`],
        fontWeight: 400,
        usage: step === 'graph-title' ? "A graph node's title." : "A graph node's small print.",
    }))
    return {
        fonts: FONTS.map(({ family, file, weight, style, unicodeRange }) => ({ family, file, weight, style, unicodeRange })),
        families: Object.fromEntries(Object.entries(FAMILIES).map(([key, token]) => [key, familyStack(token)])),
        groups: [
            { name: 'Roles', family: 'sans', styles: roles },
            { name: 'Scale', family: 'sans', styles: scale },
            { name: 'Graphs', family: 'sans', styles: charts },
        ],
    }
}

// ---------------------------------------------------------------- fonts

interface Font {
    family: string
    file: string
    source: string
    weight: string
    style: string
    unicodeRange: string
}

/** The Latin letters, and `extra` for the arrows, the signs of mathematics and the check mark. */
const SUBSETS = ['latin', 'latin-ext', 'extra']

/** The faces the core's stylesheet loads, from the packages it imports them from, in the subsets above. */
function fontFaces(): Font[] {
    const faces: Font[] = []
    const fromFontsource = (css: string, subsets: readonly string[]) => {
        const path = join(CORE, 'node_modules', css)
        for (const block of readFileSync(path, 'utf8').matchAll(/@font-face\s*{([^}]*)}/g)) {
            const body = block[1]
            const url = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(body)?.[1]
            if (!url || !subsets.some((subset) => url.includes(`-${subset}-`))) continue
            faces.push({
                family: /font-family:\s*'([^']+)'/.exec(body)![1],
                file: `fonts/${url}`,
                source: join(dirname(path), 'files', url),
                weight: /font-weight:\s*([^;]+);/.exec(body)![1].trim(),
                style: /font-style:\s*([^;]+);/.exec(body)![1].trim(),
                unicodeRange: /unicode-range:\s*([^;]+);/
                    .exec(body)![1]
                    .split(',')
                    .map((range) => range.trim())
                    .join(', '),
            })
        }
    }
    fromFontsource('@fontsource-variable/ibm-plex-sans/wght.css', SUBSETS)
    for (const weight of ['400', '500', '600', '700']) fromFontsource(`@fontsource/ibm-plex-mono/${weight}.css`, SUBSETS)
    for (const weight of ['400', '700']) {
        const name = `jetbrains-mono-nl-nerd-font-mono-${weight}.woff2`
        faces.push({
            family: 'JetBrainsMonoNL Nerd Font Mono',
            file: `fonts/${name}`,
            source: join(CORE, 'src/styles/fonts', name),
            weight,
            style: 'normal',
            unicodeRange: '',
        })
    }
    return faces
}

const FONTS = fontFaces()

// ---------------------------------------------------------------- the token files

function tokensJson(colors: ColorToken[]): Json {
    const parts = tokens.$parts
    const byName = new Map(colors.map((color) => [color.name, color]))
    const colorEntries = colors.map((color) => {
        const usage = colorUsage(color.name, parts)
        if (!usage) throw new Error(`no usage note for the color ${color.name}`)
        for (const scheme of ['light', 'dark'] as const) {
            for (const ground of usage.text ?? []) {
                const ratio = contrast(byName, color.name, ground, scheme)
                if (ratio < 4.5) throw new Error(`${color.name} on ${ground} is ${ratio.toFixed(2)}:1 in ${scheme}, under 4.5`)
            }
            for (const ground of usage.mark ?? []) {
                const ratio = contrast(byName, color.name, ground, scheme)
                if (ratio < 3) throw new Error(`${color.name} on ${ground} is ${ratio.toFixed(2)}:1 in ${scheme}, under 3`)
            }
        }
        const grounds = [
            usage.text?.length ? ` Reads at 4.5:1 or more on ${usage.text.join(', ')} in both schemes.` : '',
            usage.mark?.length ? ` Holds 3:1 or more as a mark on ${usage.mark.join(', ')} in both schemes.` : '',
        ].join('')
        const value = color.dark === color.light ? color.light : { light: color.light, dark: color.dark }
        return { name: color.name, value, usage: usage.usage + grounds }
    })
    return {
        name: TITLE,
        version: 1,
        meta: {
            source: 'github',
            repo: REPO,
            ref: REF,
            package: 'packages/core',
            paths: {
                tokens: ['packages/core/tokens/tokens.json'],
                fonts: ['packages/core/src/styles/base.css', 'packages/core/src/styles/typography.css', 'packages/core/src/styles/fonts'],
                assets: [],
                docs: ['docs/components.md', 'docs/plan.md', 'AGENTS.md'],
            },
            components: Object.fromEntries(PARTS.map((part) => [part.name, `packages/core/src/components/${part.module}.tsx`])),
            synced: NOW.toISOString().slice(0, 10),
        },
        color: {
            themes: [
                { id: 'light', name: 'Light' },
                { id: 'dark', name: 'Dark' },
            ],
            tokens: colorEntries,
        },
        type: typeTokens(),
        spacing: { note: sentence(tokens.density.$description.split('. ')[0]), tokens: spacingTokens() },
        radius: { tokens: radiusTokens() },
        shadow: { tokens: shadowTokens() },
        zIndex: {
            note: 'The layers overlays stand on, in this order, so a popup opened in a dialog shows over it.',
            tokens: ['layer-drawer', 'layer-dialog', 'layer-popover', 'layer-toast'].map((name) => ({
                name,
                value: String(LIGHT[name]),
                usage: contract(name),
            })),
        },
        opacity: { tokens: [{ name: 'disabled-opacity', value: String(LIGHT['disabled-opacity']), usage: contract('disabled-opacity') }] },
        focus: {
            note: 'Keyboard focus is a solid outline in the ring color, drawn outside the part.',
            tokens: ['focus-ring-width', 'focus-ring-offset', 'invalid-ring-width'].map((name) => ({
                name,
                value: literal(String(LIGHT[name])),
                usage: contract(name),
            })),
        },
        breakpoint: {
            tokens: ['breakpoint-md', 'breakpoint-lg'].map((name) => ({ name, value: tokens.theme[name], usage: contract(name) })),
        },
        measure: {
            tokens: [
                { name: 'reading-measure', value: String(LIGHT['reading-measure']), usage: sentence(tokens.$parts['reading-measure']) },
            ],
        },
    }
}

/** tokens.css as the page compiles tokens.json: the first theme on :root, the second over it, the lengths, the type styles, the faces. */
function tokensCss(json: Json): string {
    const color = json.color as { tokens: { name: string; value: string | { light: string; dark: string } }[] }
    const css = (value: string) => (value.startsWith('{') ? `var(--${value.slice(1, -1)})` : value)
    const at = (value: string | { light: string; dark: string }, scheme: 'light' | 'dark') =>
        typeof value === 'string' ? value : value[scheme]
    const shadows = (json.shadow as { tokens: { name: string; value: { light: string; dark: string } }[] }).tokens
    const lines = [`/* ${TITLE} — generated from tokens.json */`, '', ':root,', '[data-theme="light"] {']
    for (const token of color.tokens) lines.push(`    --${token.name}: ${css(at(token.value, 'light'))};`)
    for (const token of shadows) lines.push(`    --${token.name}: ${token.value.light};`)
    lines.push('}', '', '[data-theme="dark"] {')
    for (const token of color.tokens) {
        const dark = at(token.value, 'dark')
        if (dark !== at(token.value, 'light') || dark.startsWith('{')) lines.push(`    --${token.name}: ${css(dark)};`)
    }
    for (const token of shadows) if (token.value.dark !== token.value.light) lines.push(`    --${token.name}: ${token.value.dark};`)
    lines.push('}', '', ':root {')
    for (const family of ['spacing', 'radius', 'zIndex', 'opacity', 'focus', 'breakpoint', 'measure']) {
        for (const token of (json[family] as { tokens: { name: string; value: string }[] }).tokens)
            lines.push(`    --${token.name}: ${token.value};`)
    }
    const type = json.type as { families: Record<string, string>; groups: { family: string; styles: Json[] }[] }
    for (const [key, stack] of Object.entries(type.families)) lines.push(`    --font-${key}: ${stack};`)
    lines.push('}')
    for (const group of type.groups) {
        for (const style of group.styles) {
            lines.push('', `.${String(style.name)} {`, `    font-family: var(--font-${String(style.family ?? group.family)});`)
            lines.push(
                `    font-size: ${String(style.fontSize)};`,
                `    line-height: ${String(style.lineHeight)};`,
                `    font-weight: ${String(style.fontWeight)};`,
            )
            if (style.letterSpacing !== undefined) lines.push(`    letter-spacing: ${String(style.letterSpacing)};`)
            lines.push('}')
        }
    }
    for (const font of FONTS) {
        lines.push(
            '',
            '@font-face {',
            `    font-family: '${font.family}';`,
            `    font-style: ${font.style};`,
            `    font-weight: ${font.weight};`,
            '    font-display: swap;',
        )
        lines.push(`    src: url('${font.file}') format('woff2');`)
        if (font.unicodeRange) lines.push(`    unicode-range: ${font.unicodeRange};`)
        lines.push('}')
    }
    return `${lines.join('\n')}\n`
}

/** Every token per scheme, for a deck or a canvas that reads values rather than CSS. */
function tokensMd(json: Json): string {
    const color = json.color as { tokens: { name: string; value: string | { light: string; dark: string }; usage: string }[] }
    const at = (value: string | { light: string; dark: string }, scheme: 'light' | 'dark') =>
        typeof value === 'string' ? value : value[scheme]
    const lines = [
        '<!-- @generated from tokens.json -->',
        '',
        `# ${TITLE} tokens`,
        '',
        `Every token of the tidevann theme, by family. A color is \`var(--<name>)\` in CSS (\`tokens.css\`); a value in braces names the token it takes its color from. Light is \`:root\` and \`[data-theme="light"]\`, dark \`[data-theme="dark"]\`.`,
        '',
        '## Colors',
        '',
        '| Token | Light | Dark | Usage |',
        '| --- | --- | --- | --- |',
    ]
    for (const token of color.tokens)
        lines.push(`| \`${token.name}\` | \`${at(token.value, 'light')}\` | \`${at(token.value, 'dark')}\` | ${token.usage} |`)
    const shadows = (json.shadow as { tokens: { name: string; value: { light: string; dark: string }; usage: string }[] }).tokens
    lines.push('', '## Shadows', '', '| Token | Light | Dark | Usage |', '| --- | --- | --- | --- |')
    for (const token of shadows) lines.push(`| \`${token.name}\` | \`${token.value.light}\` | \`${token.value.dark}\` | ${token.usage} |`)
    const titles: Record<string, string> = {
        spacing: 'Spacing',
        radius: 'Radius',
        zIndex: 'Layers',
        opacity: 'Opacity',
        focus: 'Focus',
        breakpoint: 'Breakpoints',
        measure: 'Measure',
    }
    for (const [family, title] of Object.entries(titles)) {
        lines.push('', `## ${title}`, '', '| Token | Value | Usage |', '| --- | --- | --- |')
        for (const token of (json[family] as { tokens: { name: string; value: string; usage: string }[] }).tokens)
            lines.push(`| \`${token.name}\` | \`${token.value}\` | ${token.usage} |`)
    }
    const type = json.type as { families: Record<string, string>; groups: { name: string; family: string; styles: Json[] }[] }
    lines.push('', '## Type', '', '| Family | Stack |', '| --- | --- |')
    for (const [key, stack] of Object.entries(type.families)) lines.push(`| \`--font-${key}\` | \`${stack}\` |`)
    for (const group of type.groups) {
        lines.push(
            '',
            `### ${group.name}`,
            '',
            '| Style | Size | Line height | Weight | Tracking | Usage |',
            '| --- | --- | --- | --- | --- | --- |',
        )
        for (const style of group.styles) {
            lines.push(
                `| \`${String(style.name)}\` | ${String(style.fontSize)} | ${String(style.lineHeight)} | ${String(style.fontWeight)} | ${String(style.letterSpacing ?? '')} | ${String(style.usage)} |`,
            )
        }
    }
    return `${lines.join('\n')}\n`
}

// ---------------------------------------------------------------- the bundle

/** The part of Bun's build API this script uses; the repository's types do not include Bun's. */
interface BunPluginBuild {
    onResolve(options: { filter: RegExp }, run: (args: { path: string }) => { path: string; namespace: string }): void
    onLoad(options: { filter: RegExp; namespace: string }, run: (args: { path: string }) => { loader: 'js'; contents: string }): void
}
interface BunPlugin {
    name: string
    setup(build: BunPluginBuild): void
}
declare const Bun: {
    build(config: {
        entrypoints: string[]
        format: 'iife'
        target: 'browser'
        minify: boolean
        define: Record<string, string>
        plugins: BunPlugin[]
    }): Promise<{ success: boolean; logs: unknown[]; outputs: { text(): Promise<string> }[] }>
}

const REACT_GLOBALS: BunPlugin = {
    name: 'react-globals',
    setup(build) {
        build.onResolve({ filter: /^react(-dom)?(\/.*)?$/ }, (args) => ({ path: args.path, namespace: 'react-globals' }))
        build.onLoad({ filter: /.*/, namespace: 'react-globals' }, (args) => {
            if (args.path === 'react/jsx-runtime' || args.path === 'react/jsx-dev-runtime') {
                return {
                    loader: 'js',
                    contents:
                        'var R=window.React;export var Fragment=R.Fragment;export function jsx(t,p,k){return R.createElement(t,k===undefined?p:Object.assign({},p,{key:k}))}export var jsxs=jsx;export var jsxDEV=jsx;',
                }
            }
            if (args.path === 'react') return { loader: 'js', contents: 'module.exports=window.React' }
            if (args.path === 'react-dom' || args.path === 'react-dom/client')
                return { loader: 'js', contents: 'module.exports=window.ReactDOM' }
            throw new Error(`no global for ${args.path}`)
        })
    },
}

/** Keeps a script safe to inline: no `</script` and no `<!--` in it, each written as the same string escaped. */
function inlineSafe(name: string, code: string): string {
    const safe = code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '\\x3C!--')
    if (/<\/script|<!--/i.test(safe)) throw new Error(`${name} still holds </script or <!--`)
    return safe
}

async function bundle(entry: string, plugins: BunPlugin[]): Promise<string> {
    const result = await Bun.build({
        entrypoints: [entry],
        format: 'iife',
        target: 'browser',
        minify: true,
        define: { 'process.env.NODE_ENV': '"production"' },
        plugins,
    })
    if (!result.success) throw new Error(result.logs.map(String).join('\n'))
    return result.outputs[0].text()
}

async function libraries(): Promise<Json[]> {
    mkdirSync(WORK, { recursive: true })
    writeFileSync(join(WORK, 'react.js'), "window.React = require('react')\n")
    writeFileSync(join(WORK, 'react-dom.js'), "window.ReactDOM = Object.assign({}, require('react-dom'), require('react-dom/client'))\n")
    const react = await bundle(join(WORK, 'react.js'), [])
    const onlyReact: BunPlugin = {
        name: 'react-global',
        setup(build) {
            build.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'react-global' }))
            build.onLoad({ filter: /.*/, namespace: 'react-global' }, () => ({ loader: 'js', contents: 'module.exports=window.React' }))
        },
    }
    const reactDom = await bundle(join(WORK, 'react-dom.js'), [onlyReact])
    const out: Json[] = []
    for (const [name, global, code] of [
        ['react', 'React', react],
        ['react-dom', 'ReactDOM', reactDom],
    ] as const) {
        const file = `components/lib/${name}.production.min.js`
        const text = `/* ${name} ${REACT_VERSION}, MIT license, Copyright (c) Meta Platforms, Inc. and affiliates. */\n${inlineSafe(file, code)}`
        if (text.length > 2 * 1024 * 1024) throw new Error(`${file} is over 2 MB`)
        write(file, text)
        out.push({ name, version: REACT_VERSION, global, file })
    }
    return out
}

/** Mermaid, which the bundle leaves out: a diagram's drawing fails, and the part says so in its own words. */
const NO_MERMAID: BunPlugin = {
    name: 'no-mermaid',
    setup(build) {
        build.onResolve({ filter: /^mermaid$/ }, (args) => ({ path: args.path, namespace: 'no-mermaid' }))
        build.onLoad({ filter: /.*/, namespace: 'no-mermaid' }, () => ({
            loader: 'js',
            contents:
                "var no=function(){return Promise.reject(new Error('Mermaid is not in this design system'))};module.exports={default:{initialize:function(){},parse:no,render:no}}",
        }))
    },
}

/** The bundle's limit: the artifact carries each file whole, and every preview loads this one. */
const BUNDLE_LIMIT = 6 * 1024 * 1024

async function componentsBundle(): Promise<void> {
    const names: string[] = []
    const lines: string[] = []
    const add = (path: string, exported: readonly string[], renames: Record<string, string> = {}) => {
        lines.push(`import { ${exported.map((name) => (renames[name] ? `${name} as ${renames[name]}` : name)).join(', ')} } from '${path}'`)
        names.push(...exported.map((name) => renames[name] ?? name))
    }
    for (const row of BUNDLED) add(join(COMPONENTS, row.module), row.names, RENAMES[row.module])
    for (const part of PARTS) if (part.helpers) add(join(CORE, 'src', part.helpers.module), part.helpers.names)
    const icons = [...new Set(ALL_PARTS.flatMap((part) => part.icons ?? []))].sort()
    // Imported under a prefix, as an icon may share a component's name (`Command`).
    if (icons.length > 0) lines.push(`import { ${icons.map((icon) => `${icon} as Icon_${icon}`).join(', ')} } from 'lucide-react'`)
    const twice = names.filter((name, index) => names.indexOf(name) !== index)
    if (twice.length > 0) throw new Error(`two modules put ${[...new Set(twice)].join(', ')} on window.${NAMESPACE}; name one in RENAMES`)
    lines.push(
        'const page = window as unknown as Record<string, Record<string, unknown> | undefined>',
        `page.${NAMESPACE} = Object.assign(page.${NAMESPACE} ?? {}, { ${names.join(', ')}, Icons: { ${icons.map((icon) => `${icon}: Icon_${icon}`).join(', ')} } })`,
    )
    writeFileSync(join(WORK, 'entry.ts'), `${lines.join('\n')}\n`)
    const code = await bundle(join(WORK, 'entry.ts'), [REACT_GLOBALS, NO_MERMAID])
    const header = { format: 4, namespace: NAMESPACE, components: PARTS.map((part) => ({ name: part.name })) }
    const text = `/* @ds-bundle: ${JSON.stringify(header)} */\n${inlineSafe('components/bundle.js', code)}`
    if (text.length > BUNDLE_LIMIT)
        throw new Error(
            `components/bundle.js is ${(text.length / 1024 / 1024).toFixed(1)} MB, over ${String(BUNDLE_LIMIT / 1024 / 1024)} MB`,
        )
    write('components/bundle.js', text)
}

/** The core's stylesheet as an app builds it, over every part and the previews, its faces left to tokens.css and its dark scheme also answering the page's `data-theme`. */
async function componentsCss(): Promise<void> {
    const previews = join(WORK, 'previews')
    mkdirSync(previews, { recursive: true })
    for (const [path, content] of files) if (path.endsWith('preview.html')) writeFileSync(join(previews, path.replace(/\//g, '_')), content)
    const rel = (path: string) => relative(WORK, path)
    const entry = [
        `@import '${rel(join(CORE, 'src/styles/base.css'))}';`,
        `@source '${rel(join(CORE, 'src/components'))}';`,
        `@source '${rel(join(CORE, 'src/hooks'))}';`,
        `@source '${rel(join(CORE, 'src/lib'))}';`,
        `@source not '${rel(join(CORE, 'src'))}/**/*.test.*';`,
        `@source '${rel(previews)}';`,
    ]
    writeFileSync(join(WORK, 'entry.css'), `${entry.join('\n')}\n`)
    const result = (await viteBuild({
        configFile: false,
        root: ROOT,
        logLevel: 'error',
        plugins: [tailwindcss()],
        build: { write: false, cssMinify: true, rollupOptions: { input: join(WORK, 'entry.css') } },
    })) as Rollup.RollupOutput
    const asset = result.output.find((one): one is Rollup.OutputAsset => one.type === 'asset' && one.fileName.endsWith('.css'))
    if (!asset) throw new Error('the stylesheet did not build')
    let css = String(asset.source)
    css = css.replace(/@font-face\{[^}]*\}/g, '')
    css = css.replace(/\.dark(?![\w\\-])/g, ':is(.dark,[data-theme=dark])')
    if (/<\/style/i.test(css)) throw new Error('components/bundle.css holds </style')
    if (/url\(/.test(css.replace(/url\(["']?data:[^)]*\)/g, ''))) throw new Error('components/bundle.css links a file')
    write('components/bundle.css', `${css}\n`)
}

// ---------------------------------------------------------------- types and guidelines

/** A declaration and the doc comment before it, from `export interface|type <name>` to its end. */
function declaration(source: string, name: string): string | undefined {
    const start = new RegExp(`^export (interface|type) ${name}\\b`, 'm').exec(source)
    if (!start) return undefined
    const lines = source.slice(start.index).split('\n')
    let depth = 0
    const out: string[] = []
    for (const [index, line] of lines.entries()) {
        out.push(line)
        for (const char of line.replace(/\/\/.*$|'[^']*'|"[^"]*"|`[^`]*`/g, '')) {
            if ('{(['.includes(char)) depth += 1
            if ('})]'.includes(char)) depth -= 1
        }
        const next = lines[index + 1] ?? ''
        if (depth === 0 && !/^\s*[&|]/.test(next) && !/[=&|,]\s*$/.test(line)) break
    }
    return `${docBefore(source, start.index)}${out.join('\n')}`
}

function docBefore(source: string, index: number): string {
    const before = source.slice(0, index).trimEnd()
    if (!before.endsWith('*/')) return ''
    const open = before.lastIndexOf('/**')
    return open === -1 ? '' : `${before.slice(open)}\n`
}

const sourceOf = (module: string) => {
    const path = join(COMPONENTS, `${module}.tsx`)
    const shared = join(COMPONENTS, `${module}.shared.ts`)
    return readFileSync(path, 'utf8') + (existsSync(shared) ? `\n${readFileSync(shared, 'utf8')}` : '')
}

/** A name as it stands on the namespace: its own, or the one `RENAMES` gives it. */
const onPage = (module: string, name: string) => RENAMES[module]?.[name] ?? name

function typesFile(): string {
    const out = [
        `// ${TITLE}: the props of the parts on window.${NAMESPACE}, from their source in packages/core/src/components.`,
        '// Documentation, not checked: a type a part names from elsewhere in the library is left as its name.',
        "import type * as React from 'react'",
        '',
    ]
    const seen = new Set<string>()
    const globals: string[] = []
    for (const row of BUNDLED) {
        const source = sourceOf(row.module)
        out.push(`// ${onPage(row.module, row.names[0])}: ${row.path}`, '')
        const blocks: string[] = []
        for (const name of row.names) {
            const props = declaration(source, `${name}Props`)
            if (props && !seen.has(`${name}Props`)) {
                seen.add(`${name}Props`)
                blocks.push(props)
            }
            const generic = props ? /^export (?:interface|type) \w+Props(<[^>]+>)/m.exec(props)?.[1] : undefined
            const params = generic ? generic.replace(/ extends [^,>]+/g, '').replace(/ = [^,>]+/g, '') : ''
            const shown = onPage(row.module, name)
            blocks.push(
                `export declare function ${shown}${generic ?? ''}(props: ${props ? `${name}Props${params}` : 'Record<string, unknown>'}): React.ReactElement`,
            )
            globals.push(`${shown}: typeof ${shown}`)
        }
        // The types the props name from the same module, one level deep.
        const named = new Set([...blocks.join('\n').matchAll(/\b([A-Z]\w+)\b/g)].map((match) => match[1]))
        for (const name of [...named].sort()) {
            if (seen.has(name) || row.names.includes(name)) continue
            const found = declaration(source, name)
            if (found) {
                seen.add(name)
                blocks.unshift(found)
            }
        }
        out.push(blocks.join('\n\n'), '')
    }
    out.push(`declare global {`, `    interface Window {`, `        ${NAMESPACE}: { ${globals.join('; ')} }`, '    }', '}', '')
    return out.join('\n')
}

interface IndexRow {
    names: string[]
    path: string
    /** The file under packages/core/src/components, without its extension. */
    module: string
    what: string
    story?: string
}

/** The core's component modules, a row each, from its section of `docs/components.md`. */
function coreRows(): IndexRow[] {
    const doc = readFileSync(join(ROOT, 'docs/components.md'), 'utf8')
    const section = doc.split('\n## @winterop-com/sokkel-ui\n')[1]?.split('\n## ')[0]
    if (!section) throw new Error('docs/components.md has no section for the core')
    const rows: IndexRow[] = []
    for (const line of section.split('\n')) {
        const cells = /^\| (.+?) \| `([^`]+)` \| (.*?) \| (?:\[story\]\((.+?)\))?.*\|$/.exec(line)
        if (!cells) continue
        const names = cells[1]
            .replace(/\*\*/g, '')
            .split(',')
            .map((name) => name.trim())
        const module = cells[2].replace(/^@winterop-com\/sokkel-ui\//, '').replace(/^primitives\//, 'ui/')
        rows.push({ names, path: cells[2], module, what: cells[3], story: cells[4] })
    }
    return rows
}

const ROWS = coreRows()
/** The rows the bundle carries: every one but those left out. */
const BUNDLED = ROWS.filter((row) => !(row.names[0] in LEFT_OUT))

/** Every row has a part or a reason it is left out, and every part a row of its own. */
function checkCoverage(): void {
    const problems: string[] = []
    const byModule = new Map<string, Part[]>()
    for (const part of ALL_PARTS) byModule.set(part.module, [...(byModule.get(part.module) ?? []), part])
    for (const row of ROWS) {
        const parts = byModule.get(row.module) ?? []
        const name = onPage(row.module, row.names[0])
        if (row.names[0] in LEFT_OUT) {
            if (parts.length > 0) problems.push(`${name} is left out and has a part`)
        } else if (parts.length === 0) problems.push(`${name} (${row.module}) has no part and is not in LEFT_OUT`)
        else if (parts.length > 1) problems.push(`${name} has ${String(parts.length)} parts`)
        else if (parts[0].name !== name) problems.push(`the part for ${row.module} is named ${parts[0].name}, not ${name}`)
    }
    for (const part of ALL_PARTS)
        if (!ROWS.some((row) => row.module === part.module)) problems.push(`${part.name}: no row for ${part.module}`)
    for (const name of Object.keys(LEFT_OUT))
        if (!ROWS.some((row) => row.names[0] === name)) problems.push(`LEFT_OUT names ${name}, which is no row`)
    if (problems.length > 0) throw new Error(`the parts do not cover the core:\n${problems.join('\n')}`)
}

/** The doc comment over the part's function, its first sentence aside. */
function partDoc(source: string, name: string): string {
    const match = new RegExp(`^(?:export )?function ${name}\\b`, 'm').exec(source)
    if (!match) return ''
    return docBefore(source, match.index)
        .replace(/^\/\*\*|\*\/\s*$/g, '')
        .split('\n')
        .map((line) => line.replace(/^\s*\* ?/, ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
}

/** Each prop of a part with the first sentence of its doc comment, from the top level of its props interface. */
function propList(source: string, name: string): { name: string; type: string; optional: boolean; doc: string }[] {
    const block = declaration(source, `${name}Props`)
    if (!block || !/^export interface/m.test(block)) return []
    const body = block.slice(block.indexOf('{', block.indexOf(`${name}Props`)) + 1)
    const props: { name: string; type: string; optional: boolean; doc: string }[] = []
    let depth = 0
    let doc = ''
    for (const line of body.split('\n')) {
        const trimmed = line.trim()
        if (depth === 0) {
            if (trimmed.startsWith('/**')) doc = ''
            if (/^\/?\*/.test(trimmed)) doc += ` ${trimmed.replace(/^\/\*\*|\*\/$|^\*\/?/g, '').trim()}`
            const prop = /^(\w+)(\?)?:\s*(.+)$/.exec(trimmed)
            if (prop) {
                props.push({ name: prop[1], optional: prop[2] === '?', type: prop[3].replace(/\s+$/, ''), doc: firstSentence(doc.trim()) })
                doc = ''
            }
        }
        for (const char of trimmed.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, '')) {
            if ('{(['.includes(char)) depth += 1
            if ('})]'.includes(char)) depth -= 1
        }
    }
    return props
}

function firstSentence(text: string): string {
    const end = /\.(\s|$)/.exec(text)
    return end ? text.slice(0, end.index + 1) : text
}

function partReadme(part: Part): string {
    const row = ROWS.find((one) => one.module === part.module)
    if (!row) throw new Error(`${part.name} is not in docs/components.md at ${part.module}`)
    const path = row.path
    const source = sourceOf(part.module)
    const own = row.names[0]
    const doc = partDoc(source, own)
    const summary = row.what || firstSentence(doc) || `${part.name}.`
    const rest = doc.startsWith(summary.replace(/\.$/, '')) ? doc.slice(summary.length).trim() : doc && doc !== summary ? doc : ''
    const lines = [`# ${part.name}`, '', summary]
    if (rest) lines.push('', rest)
    lines.push(
        '',
        `Import it from \`${path}\`${
            row.names.length > 1
                ? `, with ${row.names
                      .slice(1)
                      .map((name) => `\`${name}\``)
                      .join(', ')}`
                : ''
        }. On this system's pages it is \`window.${NAMESPACE}.${part.name}\`${
            row.names.length > 1
                ? `, and the others beside it (${row.names
                      .slice(1)
                      .map((name) => `\`${NAMESPACE}.${onPage(row.module, name)}\``)
                      .join(', ')})`
                : ''
        }.`,
    )
    const props = propList(source, own)
    const required = props.filter((prop) => !prop.optional && prop.name !== 'children')
    if (required.length > 0)
        lines.push(
            '',
            `The consumer gives ${required.map((prop) => `\`${prop.name}\``).join(', ')}${props.some((prop) => prop.name === 'children') ? ' and its children' : ''}; everything else has a default.`,
        )
    if (props.length > 0) {
        lines.push('', '## Props', '', '| Prop | Type | What it does |', '| --- | --- | --- |')
        for (const prop of props)
            lines.push(
                `| \`${prop.name}${prop.optional ? '?' : ''}\` | \`${prop.type.replace(/\|/g, '\\|')}\` | ${prop.doc.replace(/\|/g, '\\|')} |`,
            )
    } else {
        lines.push(
            '',
            `Its props are \`${own}Props\` in \`components/index.d.ts\`: the primitive's own, from Base UI, with the library's options.`,
        )
    }
    lines.push('', '## The preview', '', part.shows)
    if (row.story) lines.push('', `The catalog shows it in [this story](${row.story}).`)
    return `${lines.join('\n')}\n`
}

function preview(part: Part): string {
    return [
        `<!-- @dsCard group="${part.group}" height=${String(part.height)} -->`,
        '<!doctype html>',
        '<html lang="en">',
        '<head><meta charset="utf-8"><title>' + part.name + '</title></head>',
        '<body>',
        '<div id="root" class="p-4"></div>',
        '<script>',
        `var S = window.${NAMESPACE}, h = React.createElement;`,
        "function render(element) { ReactDOM.createRoot(document.getElementById('root')).render(element) }",
        part.preview.trim(),
        '</script>',
        '</body>',
        '</html>',
        '',
    ].join('\n')
}

// ---------------------------------------------------------------- the brand book

function readme(libs: Json[]): string {
    const themes = Object.keys(tokens.themes).filter((name) => name !== 'tidevann')
    const groups = [...new Set(PARTS.map((part) => part.group))]
    const leftOut = Object.entries(LEFT_OUT)
    const lines = [
        `${TITLE} is a React component library for work apps: dashboards, consoles, editors and wall screens. All its apps have one frame and one look. This system is that look, for slides and mockups. If you draw with these tokens and parts, a slide matches the apps.`,
        '',
        'The look here is **tidevann**, the base theme. It has cool gray surfaces and one calm blue, in a light and a dark scheme. The examples are from Tidevann, a fictional app with the same name as the theme. Use its names, and never an invented brand: jobs such as `nightly-export`, `sync-inventory`, `rebuild-index`, `send-digest` and `import-orders`; people ada, grace, linus and margaret; the projects harbor, juniper and larkspur; the services api, worker and scheduler; hosts on example.org.',
        '',
        '## Content fundamentals',
        '',
        '- Write short, plain American English. Do not use emoji or exclamation marks.',
        '- Do not repeat a noun that the page already gives. On Runs, the button is **New**, not "New run", and the search field is **Search**. Keep the noun where nothing near it names the thing: a dialog title, global navigation, the command palette and the label of an icon-only button. Also keep it beside actions that make different things ("New folder" beside "Upload files").',
        '- Start the label of a button with a verb, in sentence case: **Run now**, **Export**, **View logs**. Use one primary action in a view, and put it last.',
        '- Write a state in lower case, with a space for each underscore: `succeeded`, `failed`, `running`, `queued`, `waiting`, `pending`, `cancelled`, `skipped`, `completed with errors`. Always show the word of a state, never only its color.',
        '- Set identifiers (a job, a host, a file) in the code font, exactly as a person types them: `nightly-export`, `worker.example.org`.',
        '- Use tabular figures in a column, so that the numbers align. Write a change with its sign (`+12%`, `−0.4%`). Use the minus sign U+2212 if the locale uses it.',
        '',
        '## Visual foundations',
        '',
        '### Color',
        '',
        `- Use \`background\` for the page, \`card\` for content on it, and \`popover\` for popups. Text is \`foreground\`, and less important text is \`muted-foreground\`. Use \`faint\` only for marks, never for words.`,
        '- `primary` is the only accent. Use it for the main button, the current place, a selected checkbox and focus. Use `primary-ink` for text in the accent color, and `primary-foreground` for text on a primary fill.',
        '- Four tones show a condition: `good`, `warning`, `critical` and `info`. Use the tone itself for dots, bars, light tints and edges. Use its ink for text (`good-ink`, `warning-ink`, `critical-ink`, `info-ink`). Run states have their own pairs (`status-<state>` and `status-<state>-ink`).',
        '- Six kind colors (`kind-blue`, `kind-violet`, `kind-green`, `kind-pink`, `kind-teal`, `kind-jade`, each with an `-ink`) make labels and people easy to tell apart. They have no other meaning.',
        '- Use `chart-1` to `chart-5` in this order in charts. Use `chart-<n>-ink` for a value beside the chart.',
        '- Every text color has a contrast of 4.5:1 or more on the backgrounds that its note names, in light and in dark.',
        '',
        '### Type',
        '',
        '- The font for words is IBM Plex Sans (`--font-sans`, a variable font). The font for code, identifiers and typed text is IBM Plex Mono (`--font-mono`). The terminal font is JetBrains Mono NL as a Nerd Font (`--font-terminal`). The weights are 400, 450 (medium), 500 (semibold) and 600 (bold). They are one step lighter than their names.',
        '- Set text by its role, never by a size and a weight that you choose: `page-title`, `section-title`, `body`, `label`, `help`, `badge`, `action`, `column-head`, `statistic`. In the apps the role is the class `text-<role>`.',
        `- The roles get their sizes from the scale \`step-2xs\` to \`step-display\`. The values here are for the default text size, "normal", from the \`md\` breakpoint up. On a phone the sizes are larger, so that the text of a field is never less than 16px. A user can select small, normal, large or larger in Settings.`,
        '- The head of a column is one step larger than its cells, at medium weight in the foreground color.',
        "- Mono beside sans is sized by its x-height (`mono-x-height`), so code in a sentence reads at the sentence's size.",
        '',
        '### Space, corners and depth',
        '',
        '- The density sets the spacing and the height of controls. The default is regular. A control is `density-control` high (2rem), and its other sizes are `density-control-sm` and `density-control-lg`. A row is `density-row` high. The padding of a page is `density-page-inset-wide` on a wide screen. In the compact density, each of these is one step smaller.',
        '- All corners come from `radius` (4.5px). Controls use `control-radius`. Surfaces (cards, boxed sections, popups, dialogs) use `surface-radius`. The apps calculate the other corners: a chip is `radius` minus 2px, `radius-sm` is `radius` minus 1px, and a composer is two times `control-radius`. Do not draw a pill unless a part does.',
        '- Use few and light shadows: `elevation-surface` for a card, `elevation-pop` for a popup and the drawer, and `elevation-dialog` for a dialog. A thin `border` line and the background separate most surfaces, not a shadow.',
        '- All popups have one look: the popover colors, `surface-radius`, a 1px `border-strong` edge and `elevation-pop`. The highlighted row in a list of choices is `accent` with `accent-foreground`.',
        '- Keyboard focus is a solid outline in `ring`. It is `focus-ring-width` wide and `focus-ring-offset` outside the part. A disabled part has `disabled-opacity`.',
        '- Motion is short and slows down at its end: 100ms for popups and dialogs, and 200ms for the rail, the drawer and a sheet. With reduced motion, nothing moves. A backdrop does not blur the page below it.',
        '',
        '### Layout',
        '',
        '- Design for the desktop first. Phones, foldables and tablets must also work. Below `breakpoint-md` (48rem), every touch target is at least `spacing-finger` high, and the rail becomes a drawer.',
        '- Every app has the same frame. The rail is on the left, with the places of the app and the account in its foot. The top bar has the trail. The page has a header: the title, then the actions, with the primary action last. If the app has live state, a status line is along the bottom. Settings open as a dialog over the page.',
        '- Use one table for every list: `DataTable`, for a short or a long list, flat or as a tree.',
        '',
        '## Iconography',
        '',
        `- Icons are [Lucide](https://lucide.dev) (\`lucide-react\`), drawn as lines, at the size of the text beside them. The label of an icon-only button tells what it does. The icons of the cards are on \`window.${NAMESPACE}.Icons\` by their Lucide names (\`${NAMESPACE}.Icons.Play\`). Get other icons from lucide.dev.`,
        `- ${TITLE} has no logo. Write the name as plain text. The Tidevann mark in the stories is for the fictional example app and is not part of this system.`,
        '- Show a state as a dot beside its word, never only a dot.',
        '',
        '## Components',
        '',
        `The parts in this system come from the code of the library. They are all components of the core: ${String(PARTS.length)} parts${leftOut.length > 0 ? ` (all but ${leftOut.map(([name]) => `\`${name}\``).join(', ')}; see Not synced)` : ''}. \`components/bundle.js\` puts them on \`window.${NAMESPACE}\`, with the smaller parts that each module exports, and \`components/bundle.css\` gives their styles. Each card shows the live part with the data of Tidevann. The groups are:`,
        '',
        ...groups.map(
            (group) =>
                `- ${group}: ${PARTS.filter((part) => part.group === group)
                    .map((part) => `\`${part.name}\``)
                    .join(', ')}.`,
        ),
        '',
        `The add-on packages have more parts: charts, maps, graphs, the terminal, 3D scenes, music and video, and presentations. \`docs/components.md\` in the repository lists them all. Draw a mockup of such a part with these tokens and the most similar card.`,
        '',
        '## Not synced',
        '',
        `- Themes: only tidevann, light and dark. The library's ${String(themes.length)} other themes are listed in the Themes section, by name and look.`,
        '- The compact density, and the small, large and larger text sizes. The values here are regular and normal.',
        `- Durations and curves (\`motion-fast\` 100ms, \`motion-base\` 200ms, \`motion-ease\`, \`busy-release\`, \`wait-shown\`, \`tip-hold\`): the format has no place for motion, so the text above gives them.`,
        '- The corners that `calc()` makes from `radius` (`radius-sm`, `radius-chip`, `radius-composer`, `radius-3xl`). The text above gives them.',
        ...notSynced.map((line) => `- ${line}`),
        '- The add-ons with an engine of their own, which are not in the bundle: charts (`@winterop-com/sokkel-ui-charts`, ECharts), maps (`-maps`, maplibre), graph (`-graph`, React Flow), terminal (`-terminal`, xterm.js), scene (`-scene`, three.js). The media (`-media`) and presentation (`-presentation`) add-ons are also not in the bundle. The domain add-ons (`-fhir`, `-dhis2`, `-tracking`) draw nothing.',
        `- Components: the full core is built, with the library's own build and the React of the page: ${String(PARTS.length)} parts, each with its card.${leftOut.map(([name, reason]) => ` \`${name}\` is left out: ${reason}.`).join('')}`,
        '- Logos and icons: none. The library has no logo, and its icons come from Lucide.',
        '',
        '---',
        '',
        '## Consuming this system (generated — do not edit)',
        '',
        `- Slides deck: use the colors, type and lengths in \`project/tokens.css\`. They are custom properties, and \`[data-theme="dark"]\` on the root gives the dark scheme. The values are also in \`project/tokens.json\` and \`project/api/tokens.md\`. The fonts are in \`project/fonts/\`, and \`project/tokens.css\` declares them.`,
        `- Design canvas: load \`project/tokens.css\`, then \`project/components/bundle.css\`, then the scripts ${libs.map((lib) => `\`project/${String(lib.file)}\``).join(' and ')} (React ${REACT_VERSION} as \`window.React\` and \`window.ReactDOM\`), then \`project/components/bundle.js\`, which sets \`window.${NAMESPACE}\`. Mount a part with \`ReactDOM.createRoot(el).render(React.createElement(${NAMESPACE}.Button, null, 'Run now'))\`. Dark is \`data-theme="dark"\` (or the class \`dark\`) on \`<html>\`.`,
        ...PARTS.map(
            (part) =>
                `- ${part.name}: \`window.${NAMESPACE}.${part.name}\`; props in \`project/components/index.d.ts\` (\`${part.name}Props\`), guidelines in \`project/components/${part.name}/README.md\`.`,
        ),
        '',
    ]
    return lines.join('\n')
}

function themesSection(): string {
    const lines = [
        '# Themes',
        '',
        `This system shows tidevann, the base theme. The library has ${String(Object.keys(tokens.themes).length - 1)} more. The name of each tells how it looks, and each has a light and a dark scheme. An app imports the themes that it offers, and sets one on \`<html data-theme>\`. A theme contains only its differences from tidevann. It can also change parts of the frame: the font of headings, the background of a section head, the head of a table, and the corners.`,
        '',
        '| Theme | Its look |',
        '| --- | --- |',
    ]
    for (const [name, theme] of Object.entries(tokens.themes)) lines.push(`| \`${name}\` | ${theme.$description} |`)
    lines.push('', 'This system has only tidevann. For a slide or mockup of an app with another theme, get the values from that app.', '')
    return lines.join('\n')
}

// ---------------------------------------------------------------- the cover

function cover(): string {
    return `<!-- @dsCard height=288 -->
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${TITLE}</title>
<style>
  html, body { margin: 0; height: 100%; }
  body { background: var(--background); color: var(--foreground); font-family: var(--font-sans); overflow: hidden; }
  .cover { position: relative; height: 288px; overflow: hidden; }
  .art { position: absolute; top: 0; left: 480px; width: 480px; height: 288px; }
  .art svg { display: block; width: 480px; height: 288px; }
  .primary { fill: var(--primary); }
  .card { fill: var(--card); stroke: var(--border-strong); stroke-width: 1px; }
  .ink { fill: var(--foreground); }
  .accent { fill: var(--accent); }
  .good { fill: var(--status-succeeded); }
  .failed { fill: var(--status-failed); }
  .running { fill: var(--status-running); }
  .queued { fill: var(--status-queued); }
  .faint { fill: var(--faint); }
  .words { position: absolute; left: 32px; bottom: 32px; max-width: 440px; }
  .name { margin: 0; font-size: 104px; line-height: .92; font-weight: 600; letter-spacing: -0.03em; color: var(--foreground); }
  .tag { margin: 12px 0 0 4px; font-size: 14px; line-height: 20px; color: var(--muted-foreground); }
</style>
</head>
<body>
<div class="cover">
<div class="art" aria-hidden="true">
<svg viewBox="0 0 480 288" width="480" height="288">
<!--
  blocks      primary 176x200 bleeding off the top (the one accent, largest) · card 208x112 with its border-strong hairline · foreground 112x96 (the ink) · accent 208x56 (the tint), about 40% of 960x288
  arrangement a flush grid of panels, as a dashboard lays its tiles: one tall primary slab, a card and an ink tile beside it, the accent strip under them, all on a 16px gutter
  pattern     status dots, from "a state is a dot beside its word": rows of 8px dots at a 24px pitch in the run-state colors (succeeded, running, queued, failed, faint) cut into the card, as a status column reads
  scales      gutters 16px (density-panel-pad plus a step), pitch 24px, corners rx 4.5 (radius / surface-radius), dots rx half their side
-->
<rect class="primary" x="16" y="-8" width="176" height="200" rx="4.5"/>
<rect class="card" x="208.5" y="16.5" width="207" height="111" rx="4.5"/>
<rect class="ink" x="432" y="16" width="112" height="96" rx="4.5"/>
<rect class="accent" x="208" y="144" width="320" height="56" rx="4.5"/>
<rect class="primary" x="16" y="208" width="176" height="56" rx="4.5"/>
<rect class="card" x="208.5" y="216.5" width="111" height="47" rx="4.5"/>
<rect class="good" x="232" y="40" width="8" height="8" rx="4"/>
<rect class="good" x="256" y="40" width="8" height="8" rx="4"/>
<rect class="running" x="280" y="40" width="8" height="8" rx="4"/>
<rect class="good" x="304" y="40" width="8" height="8" rx="4"/>
<rect class="good" x="328" y="40" width="8" height="8" rx="4"/>
<rect class="failed" x="352" y="40" width="8" height="8" rx="4"/>
<rect class="good" x="376" y="40" width="8" height="8" rx="4"/>
<rect class="good" x="232" y="64" width="8" height="8" rx="4"/>
<rect class="queued" x="256" y="64" width="8" height="8" rx="4"/>
<rect class="good" x="280" y="64" width="8" height="8" rx="4"/>
<rect class="good" x="304" y="64" width="8" height="8" rx="4"/>
<rect class="running" x="328" y="64" width="8" height="8" rx="4"/>
<rect class="good" x="352" y="64" width="8" height="8" rx="4"/>
<rect class="faint" x="376" y="64" width="8" height="8" rx="4"/>
<rect class="good" x="232" y="88" width="8" height="8" rx="4"/>
<rect class="good" x="256" y="88" width="8" height="8" rx="4"/>
<rect class="good" x="280" y="88" width="8" height="8" rx="4"/>
<rect class="failed" x="304" y="88" width="8" height="8" rx="4"/>
<rect class="good" x="328" y="88" width="8" height="8" rx="4"/>
<rect class="good" x="352" y="88" width="8" height="8" rx="4"/>
<rect class="running" x="376" y="88" width="8" height="8" rx="4"/>
<rect class="good" x="232" y="236" width="8" height="8" rx="4"/>
<rect class="running" x="256" y="236" width="8" height="8" rx="4"/>
<rect class="queued" x="280" y="236" width="8" height="8" rx="4"/>
</svg>
</div>
<div class="words">
<h1 class="name">${TITLE}</h1>
<p class="tag">One frame and one look for work apps.</p>
</div>
</div>
</body>
</html>
`
}

// ---------------------------------------------------------------- main

async function main(): Promise<void> {
    rmSync(WORK, { recursive: true, force: true })
    mkdirSync(WORK, { recursive: true })

    const colors = colorTokens()
    const json = tokensJson(colors)
    write('tokens.json', `${JSON.stringify(json, null, 2)}\n`)
    write('tokens.css', tokensCss(json))
    write('api/tokens.md', tokensMd(json))
    for (const font of FONTS) write(font.file, readFileSync(font.source))

    if (!ONLY) checkCoverage()
    const missing = ONLY ? [...ONLY].filter((name) => !PARTS.some((part) => part.name === name)) : []
    if (missing.length > 0) throw new Error(`--only names no part: ${missing.join(', ')}`)
    const libs = await libraries()
    await componentsBundle()
    for (const part of PARTS) {
        write(`components/${part.name}/preview.html`, preview(part))
        write(`components/${part.name}/README.md`, partReadme(part))
    }
    write('components/index.d.ts', typesFile())
    write('components/Cover/preview.html', cover())
    await componentsCss()

    const css = String(files.get('components/bundle.css'))
    const type = json.type as { groups: { styles: { name: string }[] }[] }
    for (const style of type.groups.flatMap((group) => group.styles)) {
        if (new RegExp(`\\.${style.name.replace(/[.-]/g, '\\$&')}(?![\\w\\\\-])`).test(css))
            throw new Error(`the type style ${style.name} is also a class in bundle.css`)
    }

    write('README.md', readme(libs))
    write('Themes.md', themesSection())
    write(
        'design-system.json',
        `${JSON.stringify(
            {
                v: 3,
                layout: 'files',
                createdOnFiles: { v: 1, at: CREATED.toISOString() },
                editing: 'code',
                title: TITLE,
                namespace: NAMESPACE,
                libraries: libs,
                sections: {},
                groups: [],
                assetGroups: {},
                blobs: {},
                docs: { readme: 'project/README.md', sections: [] },
                lastChange: {
                    by: AUTHOR,
                    via: `GitHub · ${REPO}@${SHA}`,
                    at: NOW.toISOString(),
                    note: `Synced from ${REF}: tidevann's tokens, ${String(FONTS.length)} font files and ${String(PARTS.length)} parts.`,
                },
            },
            null,
            2,
        )}\n`,
    )

    rmSync(PROJECT, { recursive: true, force: true })
    for (const [path, content] of [...files].sort(([a], [b]) => a.localeCompare(b))) {
        const target = join(PROJECT, path)
        mkdirSync(dirname(target), { recursive: true })
        writeFileSync(target, content)
    }
    rmSync(WORK, { recursive: true, force: true })
    const bytes = [...files.values()].reduce((sum, content) => sum + Buffer.byteLength(content), 0)
    console.log(`design-system: ${String(files.size)} files, ${(bytes / 1024).toFixed(0)} kB, in ${relative(ROOT, PROJECT) || PROJECT}`)
}

await main()
