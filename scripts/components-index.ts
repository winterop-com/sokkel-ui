/**
 * Write docs/components.md, the index of every exported component in the packages: its
 * package, the path an app imports it by, the first sentence of its doc comment and the story that
 * shows it. Agents working in an app read it to find a part before building one.
 *
 *   bun scripts/components-index.ts          write the index
 *   bun scripts/components-index.ts --check  fail when the index is not what the sources make
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'

const ROOT = join(import.meta.dirname, '..')
const OUT = join(ROOT, 'docs', 'components.md')
const STORIES = join(ROOT, 'src', 'stories')
const STORYBOOK = 'https://winterop-com.github.io/sokkel-ui/'

/** The add-ons that each carry one engine. */
export const ENGINE_ADDONS = ['charts', 'maps', 'graph', 'terminal', 'scene'] as const
/**
 * The app-parts add-ons, with no engine and no domain, each the parts of one kind of app: media, the
 * music and video app parts, and presentation, the slide decks and the titles over a picture.
 */
export const APP_PART_ADDONS = ['media', 'presentation'] as const
/** The add-ons that each hold one domain's parts; a new domain package is one more name here. */
export const DOMAIN_ADDONS = ['fhir', 'dhis2', 'tracking'] as const
/** Every add-on: each stands on the core alone. */
export const ADDONS = [...ENGINE_ADDONS, ...APP_PART_ADDONS, ...DOMAIN_ADDONS] as const
/** Every package, by its folder in `packages/`: the core, then the add-ons. */
export const PACKAGES = ['core', ...ADDONS] as const
export type PackageDir = (typeof PACKAGES)[number]

/** The folders under a package's `src` its build makes a module of every file in, as its `vite.config.ts` names them. */
const folders = (pkg: PackageDir): string[] => (pkg === 'core' ? ['components', 'hooks', 'lib'] : [''])

/** The reason a private client module's `.shared` beside it is private too. */
const SHARED = "the plain values of the private client module beside it, kept apart from its `'use client'`"
const KIND_BUILDER = "a chart kind's builder, reached through the registry `kinds` exports"
const KIND_LEGEND = "the legends of some kinds and the shaping they share with those kinds' builders, loaded through `kinds/legends`"

/**
 * The modules a package builds but does not export, each with the reason, by their path under the
 * package's `src`. Every other module is in the package's `exports` map, and a module is never in
 * both. A type a public part's props name is exported beside that part, never from here.
 */
export const PRIVATE: Partial<Record<PackageDir, Record<string, string>>> = {
    core: {
        'components/code/guides': "`CodeEditor`'s bracket colors and indent guides",
        'components/code/markdown': "`CodeEditor`'s markdown language, which it carries by name",
        'components/code/shared':
            'a document several `CodeEditor`s edit as one; `SharedDocument`, `useSharedDocument` and `useSharedText` are exported by `CodeEditor`',
        'components/code/shared.shared': SHARED,
        'components/code/schema': "`CodeEditor`'s JSON Schema checks and completion; `CodeSchemaWords` is exported by `CodeEditor`",
        'components/code/steady': 'how `CodeEditor` tells a prop given afresh from one that changed',
        'components/code/steady.shared': SHARED,
        'components/markdown-view': '`Markdown` and `PlainMarkdown` as drawn, without their engines; both export its types',
        'components/markdown-view.shared': SHARED,
        'components/dashboard/range-times': 'the times a `TimeRangePicker` with `times` takes, loaded with its calendar',
        'components/day-pick': 'the calendar the date fields pick from, loaded on first use',
        'components/day-pick.shared': SHARED,
        'components/entry':
            'what the typed fields share: the value held as text, its issues and its frame; `EntryFieldProps` is exported by each field',
        'components/entry.shared': SHARED,
        'components/field-rows':
            'the gap `Columns` with `fields` hands each `Field` so a row of fields lines up, and the tone a control draws its own edge in',
        'components/stat-value': "a `Stat`'s value on one line, at the type step its own width fits its row in",
        'components/inline-edit-parts': 'the editors `InlineEdit` and the cells `tableEditing` edits share',
        'components/property-row-scrub': "where a bare field hands a `PropertyRow` its scrub handle, so the row's label scrubs it",
        'components/editor-draft': 'where an editor hands the typed field it draws its draft, so the editor holds the text typed',
        'components/SidebarButton': 'the button that opens and closes the sidebar, in the head of `Rail` and in `TopBar` with `sidebar`',
        'components/SidebarButton.shared': SHARED,
        'components/panel-strip':
            "the strip of a `SidePanel`'s tabs `Shell` draws on a phone with `panelStrip` and the types the context names",
        'components/panel-strip.shared': SHARED,
        'components/row-menu': "the items of a row's menu, from its button and a right-click, that `Tree` and `Rail` share",
        'components/option-list':
            'the searchable list `FilterChip`, `FilterBar` and their menus draw values in; `FilterOption` is exported by `FilterChip`',
        'components/emoji-data':
            'the emoji data set as `EmojiPicker` loads and searches it; `loadEmojiData`, `searchEmoji` and the types are exported by `EmojiPicker`',
        'components/composer-core':
            "the text both composers share (typing, Enter to send, the mention suggestions and a paste's files) and their unseen file picker",
        'components/composer-core.shared': SHARED,
        'components/Mentions':
            'the suggestions at the caret both composers share; `ComposerMentions` and the types it names are exported by `Composer` and `MessageComposer`',
        'components/Mentions.shared': SHARED,
        'components/media/CaptionsMenu':
            "the captions button and menu `VideoPlayer` draws; its words are `VideoPlayer`'s and its options are in `media/captions`",
        'components/media/video-controls':
            "whether a player draws its own controls, which a camera wall's tile turns off around the player it holds",
        'components/media/sound-delay': "how far `SoundVisualizer` holds its picture back behind the output's latency",
        'components/media/sound-source': 'what `SoundVisualizer` listens through; `SoundSource` is exported by `SoundVisualizer`',
        'components/mermaid-config': "the config `MermaidDiagram` hands mermaid, with the keys a diagram's own text may not set",
        'components/pickers': 'the popup the date and time fields pick in, and the list of times',
        'components/reasoning':
            "a model's thinking folded behind a line, which `AssistantReply` and `AnswerColumn` draw; `wordCount` is exported by `AssistantReply`",
        'components/reasoning.shared': SHARED,
        'components/schema/checker':
            '`validate` loaded on first use, for `SchemaForm` and `CodeEditor`; an app preloads it with `loadSchemaChecks`',
        'components/schema/checks': 'what the checker loads in one fetch: `validate` and the words for its issues',
        'components/schema/issue-words': "`SchemaForm`'s words for each issue, loaded with the checker",
        'components/schema/MapField': "`SchemaForm`'s key/value table for a map of scalars",
        'components/schema/MapField.shared': SHARED,
        'components/schema/patterns': "the checker's schema patterns, each tested only as far as it answers quickly",
        'components/door': 'the two panes and the form parts `SignIn`, `SignUp` and `Setup` share; their props are exported by each',
        'components/door.shared': SHARED,
        'components/drag-parts':
            'what `RailDrops` and `RepeatedDrag` hand the rail and a `RepeatedGroup` to drag with, so neither part loads the drag engine itself',
        'components/settings-parts':
            'the search, the sections, the rows and the reset `SettingsDialog` and `SettingsPage` draw with; their types are exported by each',
        'components/settings-parts.shared': SHARED,
        'components/shell-context': 'the contexts `Shell` hands the parts drawn inside it',
        'components/table-cell':
            'what a cell knows of the table it is drawn in, apart from `DataTable` so `TagChips` reads it without the table; `useTableCell` and `TableCell` are exported by `DataTable`',
        'components/table-cell.shared': SHARED,
        'components/table-reorder':
            "what `DataTable` drags its rows with, loaded the first time a table with `onReorder` or a `dragKind` is drawn; its words are `DataTable`'s",
        'components/table-reorder.shared': SHARED,
        'components/theme-swatch': "a theme's sample before its name, which the theme picker and a select field's options lead with",
        'components/calendar/calendar-drag':
            'what the week and month views move their events with, loaded the first time one is drawn with `onEventMove`',
        'components/clip-timeline-drag': "ClipTimeline's drag layer, loaded the first time a timeline that changes its clips is drawn",
        'components/run-timeline-drag': "RunTimeline's drag layer, loaded the first time a timeline that shifts runs is drawn",
        'components/time-axis': 'the ticks and lines of a time axis, which `RunTimeline` and `PlaybackTimeline` draw theirs with',
        'components/calendar/event-keys': "the keys that move and resize a calendar event, and the views' drag layer loader",
        'components/calendar/follow-press': "the press on an event's edge that resizes it",
        'components/channel-order':
            'what `ChannelList` puts a section in order with, loaded the first time a list with a section that has `onMove` is drawn',
        'components/drag-source-layer': 'what `DragSource` drags with, loaded the first time one is drawn with a `drag`',
        'components/reference-field-drop': 'what `ReferenceField` takes drops with, loaded the first time one is drawn',
        'components/tree-drag': "the tree's drag layer, loaded the first time a `Tree` with `onMove` or `onDrop` is drawn",
        'components/table-memory':
            "what `DataTable` keeps its rows' place with under its `scrollKey`, loaded the first time a table with one is drawn",
        'components/table-parts':
            "the pager's select, the rows' right-click menus and the own search `DataTable` loads the first time a table that pages, has row actions or a `searchBy` is drawn",
        'components/table-cards':
            "how `DataTable` places, draws and measures stacked cards that grow, loaded the first time a table's cards grow",
        'components/table-deferred':
            "what `DataTable` needs only after its first paint: Base UI's checkbox, the watch that measures its content cells again, and its menus' lists",
        'components/table-deferred.shared': SHARED,
        'components/ui/checkbox-look':
            "the checkbox's look, which `primitives/checkbox` wears and `DataTable` draws its selection boxes in until it has loaded, and `PlainCheckbox`, the box `CheckboxField` and `SchemaForm` draw in it",
        'components/ui/checkbox-look.shared': SHARED,
        'components/ui/cmdk': 'the searchable list of commands `primitives/command` draws, taken from cmdk without its dialog',
        'components/ui/cmdk.shared': SHARED,
        'components/ui/context-menu-engine': "Base UI's context menu, which `primitives/context-menu` loads on first use",
        'components/ui/deferred':
            "the loading the menus and the popover share: Base UI's parts fetched once a page is drawn, and the press or focus a stand-in trigger takes over to the real one",
        'components/ui/deferred.shared': SHARED,
        'components/ui/deferred-menu': "the stand-in triggers menus draw until Base UI's menu has loaded, and the loading",
        'components/ui/deferred-menu.shared': SHARED,
        'components/ui/menu-engine': "Base UI's menu, which `primitives/dropdown-menu` and `AccountMenu` load on first use",
        'components/ui/popover-engine': "Base UI's popover, which `primitives/popover` loads on first use",
        'hooks/use-drag-size': "the drag on a resizable edge, for the library's own panels",
        'hooks/use-file-drop': 'files dragged onto `DropZone` and `FileField`, which take them',
        'hooks/use-file-drop.shared': SHARED,
        'hooks/use-busy-release':
            'the wait after which a busy palette or dialog offers Stop waiting, and which closes it heeds then; their `busyRelease` options set it',
        'hooks/use-busy-release.shared': SHARED,
        'hooks/use-focus-after-close': 'the focus of `DocumentTabs` and `PaneTabs` when a key closes a tab',
        'hooks/use-keep-focus.shared': SHARED,
        'hooks/use-scroll-stop': 'the tab stop of a scroller with nothing in it to focus, for `Shell`, `Section` and `Inspector`',
        'hooks/use-scroll-stop.shared': SHARED,
        'lib/css-pixels': 'a length token in pixels, for a part that hands a size to an engine',
        'lib/early': 'the palette and the calendar, which load before they open and then draw at once',
        'lib/durations':
            'the waits in ms that tokens.json defines, which `useBusyRelease`, `useSearch` and a tooltip that takes a tap read',
        'lib/edit': "the edit cycle `InlineEdit` and `DataTable`'s editable cells share; their types are exported by both",
        'lib/finger': "the finger-sized hit area the primitives' bare triggers wear on a phone",
        'lib/focus': 'where focus goes when a popup closes',
        'lib/issue-edge':
            'the edge a control wears for an issue, which the primitives, `Field` and `IssueMark` draw from; `ISSUE_EDGE` is exported by `IssueMark`',
        'lib/jq-grammar': 'the jq grammar the highlighter loads',
        'lib/katex': "`Markdown`'s math engine, loaded the first time a message holds math",
        'lib/markdown-html':
            'what `Markdown` and `PlainMarkdown` read raw HTML with under `allowHtml`, loaded the first time a text allows it; an app preloads it with `loadHtml`',
        'lib/markdown-parse': 'how `Markdown` reads a text into its tree, without the YAML reader; `lib/markdown-tree` exports it with one',
        'lib/math': 'how `Markdown` reads math',
        'lib/overlay': 'the open overlays `useOverlay` keeps',
        'lib/popup': 'the look every popup wears: its ground, corners, edge and elevation',
        'lib/percent': 'how the library writes a share as a percent',
        'lib/percent.shared': SHARED,
        'lib/scroll-memory': "where `useScrollMemory` keeps a scroller's place",
        'lib/shortcuts': 'the key registry `useShortcuts` binds in; its types are exported by `hooks/use-shortcuts` and `ShortcutsDialog`',
        'lib/shortcut-groups':
            'what the shortcuts dialog lists, kept apart from the registry so only the dialog carries it; its types are exported by `ShortcutsDialog` and `Shell`',
        'lib/table': "the head text every table shares, a layout constant, and the columns' order, which `lib/list-views` exports",
        'lib/tap-tip': 'what a tooltip with `tap` does on a press by touch or pen, apart from Base UI so it is tested without a browser',
        'lib/theme-list': 'the theme list `lib/appearance` exports as `THEMES`',
        'lib/breakpoints': 'the breakpoints in px that tokens.json defines, which `MOBILE_QUERY` reads',
        'lib/uploads': 'the store behind `useUploads`, which exports its types',
        'lib/utils': '`cn` under the name the primitives import it by; an app uses `lib/cn`',
    },
    charts: {
        ChartDataTable: "a chart's rows as a table, which `ChartFrame` loads the first time its data view opens",
        'frame-data': "where a chart in a `ChartFrame` says what it draws, for the frame's data view",
        EChart: 'the raw ECharts wrapper `Chart` and the panels draw through; an app draws a chart with `Chart` and a kind, never with an ECharts option it builds',
        'EChart.shared': SHARED,
        engine: 'the ECharts parts a chart loads on first use',
        'kinds/axes': 'the axes, ticks and marks the builders share, apart from any builder',
        'kinds/words':
            'the words a chart writes itself, apart from the builders; `ChartWords`, `CHART_WORDS` and `CHART_PART` are exported by `kinds`',
        'kinds/boxplot': KIND_BUILDER,
        'kinds/bullet': KIND_BUILDER,
        'kinds/calendar': KIND_BUILDER,
        'kinds/candlestick': KIND_BUILDER,
        'kinds/categories': KIND_BUILDER,
        'kinds/dual': KIND_BUILDER,
        'kinds/fan': KIND_BUILDER,
        'kinds/flows': KIND_BUILDER,
        'kinds/funnel': KIND_BUILDER,
        'kinds/gauge': KIND_BUILDER,
        'kinds/hierarchy': KIND_BUILDER,
        'kinds/histogram': KIND_BUILDER,
        'kinds/legend-bullet': KIND_LEGEND,
        'kinds/legend-candles': KIND_LEGEND,
        'kinds/legend-fan': KIND_LEGEND,
        'kinds/legend-flows': KIND_LEGEND,
        'kinds/legend-histogram': KIND_LEGEND,
        'kinds/legend-range': KIND_LEGEND,
        'kinds/legend-rings': KIND_LEGEND,
        'kinds/legend-series': KIND_LEGEND,
        'kinds/legend-tree': KIND_LEGEND,
        'kinds/legend-waterfall': KIND_LEGEND,
        'kinds/legends': "each kind's legend, fetched the first time a frame lists one of its kind",
        'kinds/linked': KIND_BUILDER,
        'kinds/panels': 'the stacked panels and the zoom the linked and candlestick kinds share, apart from either builder',
        'kinds/load': "each kind's builder, fetched the first time a chart of that kind is drawn",
        'kinds/parallel': KIND_BUILDER,
        'kinds/points': KIND_BUILDER,
        'kinds/radar': KIND_BUILDER,
        'kinds/rings': KIND_BUILDER,
        'kinds/rose': KIND_BUILDER,
        'kinds/spec': "the spec's types, exported by `kinds`, and the helpers the builders and the panels share",
        'kinds/steps': KIND_BUILDER,
        'kinds/stream': KIND_BUILDER,
        'kinds/waterfall': KIND_BUILDER,
        'legend-table': "a legend's table mode, which `ChartLegend` loads the first time it draws one",
        look: "the theme's colors and sizes a builder reads; `ChartLook` is exported by `EChart`",
        'look.shared': SHARED,
        scales: 'the scales the kinds share',
        shapes: 'rows shaped for the kinds',
        stats: 'the arithmetic the kinds share',
        theme: 'the ECharts theme drawn from the tokens',
        'use-builder': "a kind's builder, loaded with the first chart of that kind",
        zoom: "the window a chart's zoom keeps",
        press: 'The category under a press or a key in EChart',
    },
    maps: {
        color: 'tokens resolved to colors maplibre can draw',
        context: "the map's context its layers, legends and controls share; `MapCorner` is exported by `MapView`",
        'context.shared': SHARED,
        control: "the button the map's own controls and its tools stand in its corners as",
        effects: "the WebGL layer and the frames the coverage sweep and the links' flow are drawn with",
        'effects.shared': SHARED,
        engine: 'maplibre, its stylesheet and its worker, loaded the first time a map is drawn; `loadMapEngine` in `MapView` fetches it ahead',
        globe: "the globe's sky",
        layer: 'what the layers share; `FeatureAccessor` is exported by each layer',
        'layer.shared': SHARED,
    },
    graph: {
        context: "the canvas's context its nodes and edges share",
        force: 'the live force layout `NetworkGraph`\'s `layout="force"` runs on d3-force',
        'force.shared': SHARED,
        'use-graph-layout': 'the elk layout `GraphCanvas` waits on',
    },
    terminal: {
        host: 'what `TerminalView` decides of its box and its links, apart from xterm',
        look: "the terminal's colors and type, read from the tokens",
        'look.shared': SHARED,
        session: "the text of `Terminal`'s entries; `TerminalEntry` is exported by `Terminal`",
    },
    scene: {
        context: 'what a `SceneCanvas` shares with the bars over it: its tool, space, view and camera',
        engine: 'three.js and the scene drawn on it, loaded the first time a canvas is drawn; `loadSceneEngine` in `SceneCanvas` fetches it ahead',
    },
    presentation: {
        'slide-look': "the classes the slide layouts share, each part's own look exported by the part",
    },
    media: {
        'bar-growth': "the player bar's layout sizes and how it grows; `MediaBarLayout` is exported by `MediaBar`",
        'cover-seed': 'the drawn covers, exported by `Artwork`',
        follow: 'where a list scrolls to keep the playing row in view',
        'media-session': 'the Media Session calls behind `useMediaSession`, which exports their types',
        'use-follow': 'a list keeping the playing row in view, for `TrackList`, `ChapterList` and `Lyrics`',
        'track-window': '`TrackList` drawn in part, loaded the first time a list is windowed',
    },
    fhir: {
        program: 'the tokens FHIRPath and CQL share; `ProgramState` is exported by `fhirpath` and `cql`',
    },
    dhis2: {
        tokens: 'the tokens both expression languages share; `ExpressionState` is exported by `expression` and `rule`',
    },
    tracking: {
        'simulate/clock': 'the simulated clock, exported by `simulate`',
        'simulate/coast': 'the simulated coast, its contacts, events and picture, exported by `simulate`',
        'simulate/flights': 'the simulated flights and their timetable, exported by `simulate`',
        'simulate/health': "the simulated server's answers to health checks, exported by `simulate`",
        'simulate/incidents': 'the simulated earthquakes, disasters and weather warnings, exported by `simulate`',
        'simulate/network': "the simulated machine's connections and hosts, exported by `simulate`",
        'simulate/orbits': "the simulated satellites' elements and the station's position, exported by `simulate`",
        'simulate/nmea': 'the AIS sentences the simulated coast writes its vessels as, exported by `simulate`',
    },
}

/** Every module a package builds, by its path under the package's `src` without the extension. */
export function modulesOf(pkg: PackageDir): string[] {
    const src = join(ROOT, 'packages', pkg, 'src')
    return folders(pkg)
        .flatMap((folder) => files(join(src, folder)))
        .filter((path) => /\.tsx?$/.test(path) && !/\.(test|d)\.tsx?$/.test(path))
        .map((path) => relative(src, path).replace(/\.tsx?$/, ''))
        .sort()
}

/** A package's name and its `exports` map, from its manifest. */
export function manifestOf(pkg: PackageDir): { name: string; exports: Exports } {
    return JSON.parse(readFileSync(join(ROOT, 'packages', pkg, 'package.json'), 'utf8')) as { name: string; exports: Exports }
}

/**
 * What the exports maps get wrong: a module neither exported nor private, a private module that is
 * exported, and a private module that no longer exists. Empty when every map is whole.
 */
export function exportProblems(): string[] {
    const problems: string[] = []
    for (const pkg of PACKAGES) {
        const { name, exports } = manifestOf(pkg)
        const modules = modulesOf(pkg)
        for (const module of modules) {
            const exported = importPath(name, exports, module) !== undefined
            const hidden = PRIVATE[pkg]?.[module] !== undefined
            if (!exported && !hidden) problems.push(`${pkg}:${module} is in neither the exports map of ${name} nor PRIVATE`)
            if (exported && hidden) problems.push(`${pkg}:${module} is private but the exports map of ${name} exports it`)
        }
        for (const module of Object.keys(PRIVATE[pkg] ?? {})) {
            if (!modules.includes(module)) problems.push(`${pkg}:${module} is listed in PRIVATE but is not a module`)
        }
    }
    return problems
}

/** The area each core component outside a folder of its own belongs to, by module name. */
const CORE_AREAS: Record<string, string> = {
    // Frame: the app's shell and navigation.
    AccountMenu: 'Frame and navigation',
    AppBar: 'Frame and navigation',
    CommandPalette: 'Frame and navigation',
    Dock: 'Frame and navigation',
    DockLayout: 'Frame and navigation',
    Link: 'Frame and navigation',
    NavBar: 'Frame and navigation',
    PaneTabs: 'Frame and navigation',
    Rail: 'Frame and navigation',
    ResizeHandle: 'Frame and navigation',
    Shell: 'Frame and navigation',
    SidePanel: 'Frame and navigation',
    StatusLine: 'Frame and navigation',
    StatusServer: 'Frame and navigation',
    SubNav: 'Frame and navigation',
    TableOfContents: 'Frame and navigation',
    SchemeToggle: 'Frame and navigation',
    ThemePicker: 'Frame and navigation',
    LocaleProvider: 'Frame and navigation',
    ThemeCards: 'Frame and navigation',
    SchemeChoice: 'Frame and navigation',
    TopBar: 'Frame and navigation',
    Kiosk: 'Frame and navigation',
    ServerMenu: 'Frame and navigation',
    // Page layout: what a page is arranged with.
    Inspector: 'Page layout',
    FoldingRail: 'Page layout',
    ExampleList: 'Page layout',
    DetailSheet: 'Page layout',
    DetailPane: 'Page layout',
    Layout: 'Page layout',
    PageHeader: 'Page layout',
    PaneHeader: 'Page layout',
    Section: 'Page layout',
    SplitPane: 'Page layout',
    Toolbar: 'Page layout',
    Unfoldable: 'Page layout',
    WindowedPane: 'Page layout',
    GroupLabel: 'Page layout',
    Group: 'Page layout',
    // Forms and inputs.
    AddressInput: 'Forms and inputs',
    ComputedField: 'Forms and inputs',
    PeriodPicker: 'Forms and inputs',
    YesNoField: 'Forms and inputs',
    AsyncSelect: 'Forms and inputs',
    ReferenceField: 'Forms and inputs',
    SwatchPicker: 'Forms and inputs',
    CapabilityPicker: 'Forms and inputs',
    CheckboxField: 'Forms and inputs',
    ChoiceList: 'Forms and inputs',
    CodeField: 'Forms and inputs',
    CronField: 'Forms and inputs',
    DateField: 'Forms and inputs',
    DateTimeField: 'Forms and inputs',
    Field: 'Forms and inputs',
    FieldGroup: 'Forms and inputs',
    FilterBar: 'Forms and inputs',
    FileField: 'Forms and inputs',
    FilterChip: 'Forms and inputs',
    FormBar: 'Forms and inputs',
    InlineEdit: 'Forms and inputs',
    InlineField: 'Forms and inputs',
    NumberField: 'Forms and inputs',
    PhoneNumber: 'Data display',
    OneTimeCodeField: 'Forms and inputs',
    MoneyField: 'Forms and inputs',
    MoneyChoiceField: 'Forms and inputs',
    PeopleFilter: 'Forms and inputs',
    PermissionMatrix: 'Forms and inputs',
    PropertyRow: 'Forms and inputs',
    RepeatedGroup: 'Forms and inputs',
    SaveBar: 'Forms and inputs',
    SavedViews: 'Forms and inputs',
    Search: 'Forms and inputs',
    SearchField: 'Forms and inputs',
    QuickAdd: 'Forms and inputs',
    SearchResults: 'Forms and inputs',
    SecretField: 'Forms and inputs',
    SecretReveal: 'Forms and inputs',
    Segmented: 'Forms and inputs',
    SelectField: 'Forms and inputs',
    ChipBar: 'Forms and inputs',
    SettingRow: 'Forms and inputs',
    SettingCard: 'Forms and inputs',
    SliderField: 'Forms and inputs',
    VectorField: 'Forms and inputs',
    SwitchField: 'Forms and inputs',
    TextField: 'Forms and inputs',
    TimeField: 'Forms and inputs',
    ColorField: 'Forms and inputs',
    TagsField: 'Forms and inputs',
    Rating: 'Forms and inputs',
    Tour: 'Actions, dialogs and feedback',
    NotificationInbox: 'Actions, dialogs and feedback',
    TreeSelect: 'Forms and inputs',
    UnsavedChanges: 'Forms and inputs',
    SignIn: 'Forms and inputs',
    SignInArt: 'Forms and inputs',
    SignUp: 'Forms and inputs',
    Setup: 'Forms and inputs',
    // Data: tables, lists, trees and values.
    ActivityList: 'Data display',
    BarList: 'Data display',
    CheckList: 'Data display',
    ConsequenceList: 'Data display',
    Chip: 'Data display',
    Count: 'Data display',
    DataTable: 'Data display',
    DescriptionList: 'Data display',
    Money: 'Data display',
    Countdown: 'Data display',
    ProgressCell: 'Data display',
    CodeReadout: 'Data display',
    QrCode: 'Data display',
    LineItems: 'Data display',
    Dot: 'Data display',
    DueText: 'Data display',
    Highlight: 'Data display',
    TextLink: 'Data display',
    IssueMark: 'Data display',
    IssueMarks: 'Data display',
    ItemCard: 'Data display',
    ItemHeading: 'Data display',
    JsonTree: 'Data display',
    MetaLine: 'Data display',
    PersonAvatar: 'Data display',
    PersonRow: 'Data display',
    ListRow: 'Data display',
    ListRows: 'Data display',
    ProfileRow: 'Data display',
    RelativeTime: 'Data display',
    ApiLink: 'Data display',
    TagChips: 'Data display',
    ListingBar: 'Data display',
    SelectionBar: 'Data display',
    Stat: 'Data display',
    StatusChip: 'Data display',
    StatusProvider: 'Data display',
    StepIndicator: 'Data display',
    Timeline: 'Data display',
    Tree: 'Data display',
    // Drag and drop: things put in order or moved between places in a page.
    DragDrop: 'Drag and drop',
    DragSource: 'Drag and drop',
    Sortable: 'Drag and drop',
    RailDrops: 'Drag and drop',
    RepeatedDrag: 'Drag and drop',
    RunTimeline: 'Data display',
    ClipTimeline: 'Data display',
    PlaybackTimeline: 'Data display',
    Freshness: 'Data display',
    TrackGlyph: 'Data display',
    TrackCard: 'Data display',
    TrackRoster: 'Data display',
    DetectionOverlay: 'Data display',
    VideoFollow: 'Data display',
    CameraWall: 'Data display',
    DetectionTimeline: 'Data display',
    DetectionGallery: 'Data display',
    PictureZones: 'Data display',
    CameraControl: 'Data display',
    TaskCard: 'Data display',
    UptimeBar: 'Data display',
    StatusWall: 'Data display',
    AlertTicker: 'Data display',
    DepartureBoard: 'Data display',
    LineBadge: 'Data display',
    ServiceNotice: 'Data display',
    // Actions, dialogs and feedback.
    Banner: 'Actions, dialogs and feedback',
    Callout: 'Actions, dialogs and feedback',
    ConfirmCard: 'Actions, dialogs and feedback',
    CopyButton: 'Actions, dialogs and feedback',
    DownloadButton: 'Actions, dialogs and feedback',
    SplitButton: 'Actions, dialogs and feedback',
    DialogShell: 'Actions, dialogs and feedback',
    IconButton: 'Actions, dialogs and feedback',
    Loading: 'Actions, dialogs and feedback',
    ErrorBoundary: 'Actions, dialogs and feedback',
    NoAccess: 'Actions, dialogs and feedback',
    NotFound: 'Actions, dialogs and feedback',
    PageState: 'Actions, dialogs and feedback',
    PointMenu: 'Actions, dialogs and feedback',
    Problem: 'Actions, dialogs and feedback',
    PromptDialog: 'Actions, dialogs and feedback',
    KeyCaps: 'Actions, dialogs and feedback',
    SettingsDialog: 'Actions, dialogs and feedback',
    SettingsPage: 'Actions, dialogs and feedback',
    ShortcutsDialog: 'Actions, dialogs and feedback',
    StarButton: 'Actions, dialogs and feedback',
    TypedConfirmDialog: 'Actions, dialogs and feedback',
    // Chat and messaging.
    AnswerColumn: 'Chat and messaging',
    AssistantReply: 'Chat and messaging',
    ChannelHeader: 'Chat and messaging',
    ChannelList: 'Chat and messaging',
    ChatMessage: 'Chat and messaging',
    CommentThread: 'Chat and messaging',
    Composer: 'Chat and messaging',
    Conversation: 'Chat and messaging',
    ConversationHistory: 'Chat and messaging',
    MessageComposer: 'Chat and messaging',
    EmojiPicker: 'Chat and messaging',
    ReactionBar: 'Chat and messaging',
    CallBar: 'Chat and messaging',
    CallStage: 'Chat and messaging',
    CallTile: 'Chat and messaging',
    MessageRow: 'Chat and messaging',
    Letter: 'Chat and messaging',
    ToolCall: 'Chat and messaging',
    UsageLine: 'Chat and messaging',
    // Files and attachments.
    AssetGrid: 'Files and attachments',
    AttachmentList: 'Files and attachments',
    FileList: 'Files and attachments',
    FilePreview: 'Files and attachments',
    ImageAnnotations: 'Files and attachments',
    ImageLightbox: 'Files and attachments',
    SourceSheet: 'Files and attachments',
    UploadTray: 'Files and attachments',
    // Code, text and documents.
    AnsiText: 'Code, text and documents',
    Code: 'Code, text and documents',
    CodeEditor: 'Code, text and documents',
    InlineCode: 'Code, text and documents',
    ApiPlayground: 'Code, text and documents',
    DiffView: 'Code, text and documents',
    DocumentTabs: 'Code, text and documents',
    EditPreview: 'Code, text and documents',
    LogView: 'Code, text and documents',
    Markdown: 'Code, text and documents',
    PlainMarkdown: 'Code, text and documents',
    MermaidDiagram: 'Code, text and documents',
    ProseText: 'Code, text and documents',
    ShowMore: 'Code, text and documents',
}

/** The area of a component in a folder of its own, by the folder's path under the package's sources. */
const FOLDER_AREAS: Record<string, string> = {
    'core:components/board': 'Board',
    'core:components/calendar': 'Calendar',
    'core:components/dashboard': 'Dashboard frame',
    'core:components/media': 'Media',
    'core:components/schema': 'Schema',
    'charts:': 'Charts',
    'charts:dashboard': 'Dashboard chart panels',
    'maps:': 'Maps',
    'graph:': 'Graph',
    'terminal:': 'Terminal',
    'scene:': 'Scene',
    'media:': 'Media',
    'presentation:': 'Presentation',
}

/** The order areas are listed in within a package; an area not named here follows, by name. */
const AREA_ORDER = [
    'Primitives',
    'Frame and navigation',
    'Page layout',
    'Forms and inputs',
    'Data display',
    'Actions, dialogs and feedback',
    'Chat and messaging',
    'Files and attachments',
    'Code, text and documents',
    'Drag and drop',
    'Dashboard frame',
    'Board',
    'Calendar',
    'Media',
    'Presentation',
    'Schema',
    'Charts',
    'Dashboard chart panels',
    'Maps',
    'Graph',
    'Terminal',
]

/** The first sentence of a doc comment's text, on one line. */
export function firstSentence(doc: string): string {
    const text = doc
        .split('\n')
        .map((line) => line.replace(/^\s*\/?\*+\/?\s?/, '').replace(/\s*\*+\/\s*$/, ''))
        .join('\n')
        .split(/\n\s*@/)[0]
        .replace(/\s+/g, ' ')
        .trim()
    // A sentence ends at a stop followed by a capital, a backtick, an opening mark or the end; "e.g. a" does not end one.
    const end = /[.!?](?=\s+[A-Z`*"(_]|\s*$)/.exec(text)
    return end ? text.slice(0, end.index + 1) : text
}

/** The doc comment written right before `index` in `source`, or undefined when none is. */
export function docBefore(source: string, index: number): string | undefined {
    const before = source.slice(0, index).trimEnd()
    if (!before.endsWith('*/')) return undefined
    const start = before.lastIndexOf('/**')
    if (start < 0) return undefined
    return before.slice(start)
}

/** A component name: PascalCase, not a constant written in capitals. */
const isComponentName = (name: string) => /^[A-Z]/.test(name) && /[a-z]/.test(name)

/** The components a module exports, in source order, each with its doc comment. */
export function exportedComponents(source: string): { name: string; doc?: string }[] {
    const found = new Map<string, { index: number; doc?: string }>()
    for (const match of source.matchAll(/^export (?:default )?(?:async )?(?:function|const|class) ([A-Za-z0-9_]+)/gm)) {
        if (isComponentName(match[1])) found.set(match[1], { index: match.index, doc: docBefore(source, match.index) })
    }
    for (const match of source.matchAll(/^export \{([^}]*)\}(?!\s*from)/gm)) {
        for (const part of match[1].split(',')) {
            const spec = part.trim()
            if (spec === '' || spec.startsWith('type ')) continue
            const [local, exported = local] = spec.split(/\s+as\s+/)
            if (!isComponentName(exported) || found.has(exported)) continue
            const declaration = new RegExp(`^(?:function|const|class) ${local}\\b`, 'm').exec(source)
            found.set(exported, {
                index: declaration?.index ?? match.index,
                doc: declaration ? docBefore(source, declaration.index) : undefined,
            })
        }
    }
    return [...found].sort(([, a], [, b]) => a.index - b.index).map(([name, { doc }]) => (doc === undefined ? { name } : { name, doc }))
}

/** PascalCase of a module's file name: `alert-dialog` is `AlertDialog`. */
export function pascal(name: string): string {
    return name
        .split(/[-_]/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('')
}

type Exports = Record<string, string | { import?: string; types?: string }>

/**
 * The path an app imports a source module by, from its package's `exports` map, or undefined when
 * the map does not reach it. `module` is the path under the package's `src`, without its extension.
 */
export function importPath(packageName: string, exports: Exports, module: string): string | undefined {
    let best: { path: string; length: number } | undefined
    for (const [key, target] of Object.entries(exports)) {
        const built = typeof target === 'string' ? target : target.import
        if (built === undefined || !built.startsWith('./dist/') || !built.endsWith('.js')) continue
        const source = built.slice('./dist/'.length, -'.js'.length)
        const star = source.indexOf('*')
        if (star < 0) {
            if (source === module && (best === undefined || source.length > best.length)) {
                best = { path: `${packageName}/${key.slice(2)}`, length: source.length }
            }
            continue
        }
        const prefix = source.slice(0, star)
        const suffix = source.slice(star + 1)
        if (!module.startsWith(prefix) || !module.endsWith(suffix) || module.length < prefix.length + suffix.length) continue
        if (best !== undefined && prefix.length <= best.length) continue
        const middle = module.slice(prefix.length, module.length - suffix.length)
        best = { path: `${packageName}/${key.slice(2).replaceAll('*', middle)}`, length: prefix.length }
    }
    return best?.path
}

/** Storybook's id for a title or a story name: lower case, with a dash for every run of other characters. */
export function sanitize(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
}

/** A story's name from its export name, as Storybook makes it: `LayerPanel` is `Layer Panel`. */
export function storyName(exported: string): string {
    return exported
        .replace(/_/g, ' ')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
        .replace(/([a-zA-Z])([0-9])/g, '$1 $2')
        .replace(/([0-9])([a-zA-Z])/g, '$1 $2')
        .replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
        .trim()
}

/** The id of a story, from its file's title and its export name. */
export function storyId(title: string, exported: string): string {
    return `${sanitize(title)}--${sanitize(storyName(exported))}`
}

interface StoryFile {
    title: string
    /** The first story the file exports, which the link opens. */
    first: string
    /** Every story the file exports, by its export name and the name it is shown by. */
    stories?: { exported: string; name: string }[]
    /** The library modules it imports, by their import paths. */
    imports: Set<string>
}

/** The library modules a source imports by name. */
export function libraryImports(source: string): string[] {
    return [...source.matchAll(/from '(@winterop-com\/sokkel-ui[^']*)'/g)].map((match) => match[1])
}

/** A story file's title, first story and every story, or undefined when it has no title or no story. */
export function readStoryFile(source: string): { title: string; first: string; stories: { exported: string; name: string }[] } | undefined {
    const meta = /^const meta\b[^=]*=\s*\{[\s\S]*?\btitle:\s*'([^']+)'/m.exec(source)
    if (!meta) return undefined
    const first = /^export (?:const|function) ([A-Z]\w*)/m.exec(source)
    if (!first) return undefined
    // A story's shown name is its `name` when it opens with one, else the one Storybook makes from its export.
    const stories = [...source.matchAll(/^export const ([A-Z]\w*)[^=\n]*=\s*\{\s*(?:name:\s*'([^']+)')?/gm)].map((match) => ({
        exported: match[1],
        name: match[2] ?? storyName(match[1]),
    }))
    return { title: meta[1], first: first[1], stories }
}

/** The library modules a story file draws, its own imports and those of the local files it imports. */
function drawnModules(path: string, seen = new Set<string>()): Set<string> {
    const found = new Set<string>()
    if (seen.has(path)) return found
    seen.add(path)
    const source = readFileSync(path, 'utf8')
    for (const module of libraryImports(source)) found.add(module)
    for (const match of source.matchAll(/from '(\.{1,2}\/[^']+)'/g)) {
        const base = join(dirname(path), match[1])
        const local = [base, `${base}.tsx`, `${base}.ts`, join(base, 'index.tsx'), join(base, 'index.ts')].find(
            (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
        )
        if (local && /\.tsx?$/.test(local)) for (const module of drawnModules(local, seen)) found.add(module)
    }
    return found
}

/** A letter-only key for comparing a component name with a story title: `Data table` and `DataTable` match. */
const key = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '')

/** The story in a file named for a component, by the name it is shown by: Patterns/Feedback's Banner shows Banner. */
const namedFor = (story: StoryFile, name: string) => story.stories?.find((one) => key(one.name) === key(name))

/**
 * The story that best shows a module: one whose title names it, then one whose file is named for
 * it, then a story of its own name in another file (opened at that story), then one whose title is
 * part of its name or holds it, then the story file outside the app compositions that draws it
 * among the fewest library modules.
 */
export function pickStory(module: string, name: string, stories: (StoryFile & { file: string })[]): StoryFile | undefined {
    const showing = stories.filter((story) => story.imports.has(module))
    const score = (story: StoryFile & { file: string }) => {
        const leaf = story.title.split('/').pop() ?? story.title
        // A title may join the words a module runs together with "and": Drag and drop shows DragDrop.
        if (key(leaf) === key(name) || key(leaf.replace(/\band\b/gi, '')) === key(name)) return 0
        if (key(basename(story.file).replace(/\.stories\.tsx?$/, '')) === key(name)) return 1
        if (namedFor(story, name) && !story.title.startsWith('Apps/')) return 1.5
        if (key(name).includes(key(leaf)) || key(leaf).includes(key(name))) return 2
        if (story.title.startsWith('Apps/')) return 4
        return 3
    }
    const best = showing.sort((a, b) => score(a) - score(b) || a.imports.size - b.imports.size || a.title.localeCompare(b.title))[0]
    if (best === undefined || score(best) !== 1.5) return best
    return { ...best, first: namedFor(best, name)?.exported ?? best.first }
}

function files(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) return files(path)
        return [path]
    })
}

export interface Entry {
    pkg: string
    area: string
    module: string
    path: string
    names: string[]
    description: string
    story?: string
    /** The component whose story shows this one, when no story imports it directly. */
    via?: string
}

/** The area a module belongs to: its primitive group, its folder's area or its named area. */
function areaOf(pkg: PackageDir, module: string, story: StoryFile | undefined): string {
    if (pkg === 'core' && module.startsWith('components/ui/')) {
        const group = story?.title.startsWith('Primitives/') ? story.title.split('/')[1] : undefined
        return group ? `Primitives: ${group}` : 'Primitives'
    }
    const folder = dirname(module) === '.' ? '' : dirname(module)
    if (pkg === 'core' && folder === 'components') return CORE_AREAS[basename(module)] ?? 'Other'
    return FOLDER_AREAS[`${pkg}:${folder}`] ?? 'Other'
}

/** Every exported component module in the packages, with its import path, description and story. */
export function collect(): Entry[] {
    const stories = files(STORIES)
        .filter((path) => /\.stories\.tsx?$/.test(path))
        .flatMap((path) => {
            const story = readStoryFile(readFileSync(path, 'utf8'))
            return story ? [{ ...story, file: path, imports: drawnModules(path) }] : []
        })
    const entries: Entry[] = []
    for (const pkg of PACKAGES) {
        const dir = join(ROOT, 'packages', pkg)
        const manifest = manifestOf(pkg)
        for (const file of files(join(dir, 'src')).sort()) {
            if (!file.endsWith('.tsx') || /\.(test|stories)\.tsx$/.test(file)) continue
            const module = relative(join(dir, 'src'), file).replace(/\.tsx$/, '')
            if (pkg === 'core' && !module.startsWith('components/')) continue
            const source = readFileSync(file, 'utf8')
            const components = exportedComponents(source)
            if (components.length === 0) continue
            // A private module has no path; one neither exported nor private is named by `exportProblems`.
            const path = importPath(manifest.name, manifest.exports, module)
            if (path === undefined) continue
            const own = pascal(basename(module))
            const main = components.find((component) => component.name === own) ?? components[0]
            const names = [main.name, ...components.filter((component) => component !== main).map((component) => component.name)]
            const doc = main.doc
            const story = pickStory(path, main.name, stories)
            entries.push({
                pkg: manifest.name,
                area: areaOf(pkg, module, story),
                module: `${pkg}:${module}`,
                path,
                names,
                description: doc === undefined ? '' : firstSentence(doc),
                ...(story ? { story: `${STORYBOOK}?path=/story/${storyId(story.title, story.first)}` } : {}),
            })
        }
    }
    // A part no story imports is shown through the component that imports it, at any depth.
    for (let found = true; found;) {
        found = false
        for (const entry of entries.filter((candidate) => candidate.story === undefined)) {
            const leaf = entry.path.split('/').pop()
            const parent = entries.find((other) => {
                if (other === entry || other.story === undefined) return false
                const [pkg, module] = other.module.split(':')
                return readFileSync(join(ROOT, 'packages', pkg, 'src', `${module}.tsx`), 'utf8').includes(`/${leaf}'`)
            })
            if (parent) {
                entry.story = parent.story
                entry.via = parent.via ?? parent.names[0]
                found = true
            }
        }
    }
    return entries
}

const cell = (text: string) => text.replace(/\|/g, '\\|')

/** The index as Markdown: a section per package, a table per area. */
export function render(entries: Entry[]): string {
    const lines = [
        '# Components',
        '',
        '<!-- Generated by scripts/components-index.ts from the packages and the stories. Run `bun run components` to rewrite it; never edit it by hand. -->',
        '',
        'This page lists every exported component in the sokkel-ui packages, by package and area. Each row gives',
        'the import path, what the component is (the first sentence of its doc comment) and a story that shows it.',
        '',
        'Look here before you build a UI part in an app. If a part is almost right, add an option to it in the',
        'library. Do not make a local copy.',
        '',
        'A row is one module. Its first name is the main component. The other names are the parts that it exports',
        'with it, from the same path. Hooks are under `@winterop-com/sokkel-ui/hooks/*`, and helpers are under',
        '`@winterop-com/sokkel-ui/lib/*`. The chart kinds and the fields that they read are in `docs/charts.md`.',
        '',
        '## What an app uses',
        '',
        'Every app has the same frame:',
        '',
        "- `Shell` with a `Rail` of the app's places.",
        '- The command palette on ⌘K or Ctrl+K, through the `palette` of `Shell`. `placeCommands` and',
        '  `appearanceCommands` in `@winterop-com/sokkel-ui/lib/commands` give its first groups.',
        '- An `AccountMenu` in the foot of the rail. It is `local` until the app has sign-in.',
        '- A `StatusLine` as the `foot` of the shell, if the app has live state to show.',
        '',
        'Commands, keys and settings:',
        '',
        "- `useCommands` (`hooks/use-commands`) adds a screen's own groups to the palette while the screen is mounted.",
        '- `useShortcuts` (`hooks/use-shortcuts`) binds the keys of a screen. `ShortcutsDialog` lists them.',
        '- `useKeepFocus` (`hooks/use-keep-focus`) gives the focus to the nearest control when the one that has it goes away.',
        '  `Shell`, `SignIn`, `SignUp` and `Setup` use it already.',
        '- `useOverlay`, `useScrollMemory` and `useReducedMotion` are also in `hooks/`.',
        '- Settings are a `SettingsDialog` over the page that opened it. It has a route of its own (`#/settings`)',
        '  through `useOverlayRoute` (`hooks/use-overlay-route`).',
        '',
        'The window and the rail:',
        '',
        '- In a desktop window with a hidden title bar, `desktop` of `Shell` makes the top strip move the window. It',
        '  also leaves space for the buttons of the window (`lib/desktop`).',
        '- `setFullscreen` of `desktop` replaces the full screen of the browser in every part that uses full screen.',
        '  These parts all use `lib/fullscreen`.',
        '- A work page with panes of its own makes the rail narrow or hides it with `useRailMode`. The `railMode` of',
        '  `Shell` does the same.',
        '',
        'The look and the state of the app:',
        '',
        '- `useAppearance` and `useScheme` (`hooks/use-appearance`, `hooks/use-scheme`) keep the look and apply it.',
        '- The lists of options are in `@winterop-com/sokkel-ui/lib/appearance`. `setAppearanceStorage` there keeps',
        "  the look in the app's own storage.",
        '- A script applies the look before the page draws. Use `appearanceScript()` inline, or the file',
        '  `@winterop-com/sokkel-ui/appearance.js`.',
        '- `useStored` (`hooks/use-stored`) keeps other state across reloads.',
        '- `useUploads` (`hooks/use-uploads`) keeps the files that upload, and gives them to `AttachmentList`.',
        '- `useRefresh` (`hooks/use-refresh`) refreshes a page with the interval and the pause of `RefreshControl`.',
        '',
        'Sound and video, in `@winterop-com/sokkel-ui-media` unless a path tells you otherwise:',
        '',
        '- `useMediaSession` (`use-media-session`) tells the operating system what plays, for the media keys and the',
        '  lock screen. Use it with `MediaBar`.',
        '- `useQueue` (`use-queue`) keeps a queue, its order, shuffle and repeat. The pure helpers are in `queue`.',
        '- `timeline` finds the file for a time in a book of many files.',
        '- `useFramePosition` (`use-frame-position`) reads a position that moves on every animation frame.',
        '- `parseLyrics` in `lrc` reads LRC lyrics.',
        "- `VideoPlayer` keeps the caption settings of a viewer through `useStored` or the app's own store. The",
        '  options and the types are in `@winterop-com/sokkel-ui/media/captions`.',
        '- `useVideoStats` (`@winterop-com/sokkel-ui/media/video-stats`) reads the stats of the video each second, for `VideoStatsOverlay`.',
        '',
        'A domain package adds to the core as a plugin. An app installs it one time with `registerPlugins`',
        '(`@winterop-com/sokkel-ui/lib/plugins`):',
        '',
        '- `fhir` (`@winterop-com/sokkel-ui-fhir/plugin`) gives `CodeEditor` FHIRPath and CQL, by name and by media type.',
        '- `dhis2` (`@winterop-com/sokkel-ui-dhis2/plugin`) gives `CodeEditor` the expression languages of DHIS2. The',
        '  package also has the health checks of a DHIS2 server as data (`checks`).',
        '',
        '`@winterop-com/sokkel-ui-tracking` draws nothing and needs no plugin:',
        '',
        '- `adsb`, `ais`, `orbits` and `network` read data of flights, vessels, satellites and network connections',
        '  into tracks.',
        '- `events` reads feeds of earthquakes, disasters and weather warnings into incidents.',
        '- `checks` reads the answers of server health checks into statuses.',
        '- `geo` gives the geodesy and the grid references for a map console.',
        '',
    ]
    const packages = [...new Set(entries.map((entry) => entry.pkg))]
    lines.push(
        ...packages.map((pkg) => `- [\`${pkg}\`](#${sanitize(pkg)}): ${entries.filter((entry) => entry.pkg === pkg).length} modules`),
        '',
    )
    for (const pkg of packages) {
        lines.push(`## ${pkg}`, '')
        const inPackage = entries.filter((entry) => entry.pkg === pkg)
        const rank = (area: string) => {
            const index = AREA_ORDER.indexOf(area.split(':')[0])
            return index < 0 ? AREA_ORDER.length : index
        }
        const areas = [...new Set(inPackage.map((entry) => entry.area))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
        for (const area of areas) {
            lines.push(`### ${area}`, '', '| Component | Import | What it is | Story |', '| --- | --- | --- | --- |')
            for (const entry of inPackage
                .filter((candidate) => candidate.area === area)
                .sort((a, b) => a.names[0].localeCompare(b.names[0]))) {
                const [main, ...parts] = entry.names
                const names = parts.length > 0 ? `**${main}**, ${parts.join(', ')}` : `**${main}**`
                const story = entry.story ? `[story](${entry.story})${entry.via ? ` (in ${entry.via})` : ''}` : ''
                lines.push(`| ${names} | \`${entry.path}\` | ${cell(entry.description)} | ${story} |`)
            }
            lines.push('')
        }
    }
    return lines.join('\n')
}

if (import.meta.main) {
    const problems = exportProblems()
    if (problems.length > 0) {
        console.error(
            `the exports maps are not whole:\n${problems.join('\n')}\nexport each module in its package.json, or name it in PRIVATE in scripts/components-index.ts`,
        )
        process.exit(1)
    }
    const entries = collect()
    const markdown = render(entries)
    const unplaced = entries.filter((entry) => entry.area === 'Other').map((entry) => entry.module)
    if (unplaced.length > 0) {
        console.error(`no area for ${unplaced.join(', ')}: name one in CORE_AREAS or FOLDER_AREAS in scripts/components-index.ts`)
        process.exit(1)
    }
    if (process.argv.includes('--check')) {
        if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== markdown) {
            console.error('docs/components.md is not what the packages and stories make: run bun run components')
            process.exit(1)
        }
        console.log(`docs/components.md matches the packages: ${entries.length} modules`)
    } else {
        writeFileSync(OUT, markdown)
        const undocumented = entries.filter((entry) => entry.description === '').map((entry) => entry.path)
        const unshown = entries.filter((entry) => entry.story === undefined).map((entry) => entry.path)
        console.log(`wrote docs/components.md: ${entries.length} modules`)
        if (undocumented.length > 0) console.log(`without a doc comment: ${undocumented.join(', ')}`)
        if (unshown.length > 0) console.log(`without a story: ${unshown.join(', ')}`)
    }
}
