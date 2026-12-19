// @vitest-environment happy-dom
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { CalendarClock, Eye, Files, Folder, FolderOpen, Gauge, Play, Server, Workflow } from 'lucide-react'
import { act, createElement, Fragment, useState, type ComponentType, type ReactElement, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { API_LINK_WORDS, ApiLink } from '@winterop-com/sokkel-ui/ApiLink'
import { CheckboxField, CheckboxList } from '@winterop-com/sokkel-ui/CheckboxField'
import { ChoiceList } from '@winterop-com/sokkel-ui/ChoiceList'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { GroupLabel } from '@winterop-com/sokkel-ui/GroupLabel'
import { ITEM_CARD_WORDS, ItemCard } from '@winterop-com/sokkel-ui/ItemCard'
import { Badge, type BadgeProps } from '@winterop-com/sokkel-ui/primitives/badge'
import { CHIP_WORDS, Chip, type ChipProps } from '@winterop-com/sokkel-ui/Chip'
import { StatusChip } from '@winterop-com/sokkel-ui/StatusChip'
import { FILTER_BAR_WORDS, FilterBar, type Filter, type FilterField } from '@winterop-com/sokkel-ui/FilterBar'
import { FILTER_CHIP_WORDS, FilterChip, type FilterChipProps } from '@winterop-com/sokkel-ui/FilterChip'
import { SERVER_MENU_WORDS, ServerMenu } from '@winterop-com/sokkel-ui/ServerMenu'
import { SORTABLE_WORDS, SortableGrid, sortableStep } from '@winterop-com/sokkel-ui/Sortable'
import { Stat } from '@winterop-com/sokkel-ui/Stat'
import { Unfoldable } from '@winterop-com/sokkel-ui/Unfoldable'
import { Board, BOARD_ALIGN, BOARD_GRIP_WORDS, BOARD_LANE_WORDS, BoardHeads, BoardLane } from '@winterop-com/sokkel-ui/board/Board'
import { BOARD_CARD_WORDS, BoardCard } from '@winterop-com/sokkel-ui/board/BoardCard'
import { BOARD_COLUMN_WORDS, BoardColumn, BoardColumnHead } from '@winterop-com/sokkel-ui/board/BoardColumn'
import { BOARD_CHECKLIST_WORDS, BOARD_ITEM_PANEL_WORDS, BoardChecklist, BoardItemPanel } from '@winterop-com/sokkel-ui/board/BoardItemPanel'
import { Banner, BANNER_WORDS, type BannerTone } from '@winterop-com/sokkel-ui/Banner'
import { CALL_BAR_SHORTCUTS, CALL_BAR_WORDS, CallBar, type CallBarProps } from '@winterop-com/sokkel-ui/CallBar'
import { CallStage, CALL_STAGE_WORDS } from '@winterop-com/sokkel-ui/CallStage'
import { Agenda, AGENDA_WORDS } from '@winterop-com/sokkel-ui/calendar/Agenda'
import {
    RepeatField,
    REPEAT_FIELD_WORDS,
    sayRepeat,
    type RepeatFieldWords,
    type RepeatFrequency,
    type RepeatRule,
} from '@winterop-com/sokkel-ui/calendar/RepeatField'
import { SERIES_SCOPE_DIALOG_WORDS, type SeriesAction } from '@winterop-com/sokkel-ui/calendar/SeriesScopeDialog'
import { CALL_TILE_WORDS, CallTile } from '@winterop-com/sokkel-ui/CallTile'
import { CHART_LEGEND_WORDS, ChartLegend } from '@winterop-com/sokkel-ui-charts/ChartLegend'
import { CHART_WORDS, KINDS } from '@winterop-com/sokkel-ui-charts/kinds'
import { BarGauge } from '@winterop-com/sokkel-ui-charts/dashboard/BarGauge'
import { PANEL_CHART_WORDS, PANEL_WORDS } from '@winterop-com/sokkel-ui-charts/dashboard/series'
import {
    COMMAND_PALETTE_WORDS,
    CommandPalette,
    PALETTE_SEARCH_WORDS,
    type CommandPaletteProps,
    type PaletteCommand,
} from '@winterop-com/sokkel-ui/CommandPalette'
import {
    COMPOSER_DICTATION_WORDS,
    COMPOSER_WORDS,
    Composer,
    type ComposerAttachment,
    type ComposerMentions,
    type ComposerProps,
} from '@winterop-com/sokkel-ui/Composer'
import {
    CLIP_TIMELINE_FIT,
    CLIP_TIMELINE_WORDS,
    CLIP_TIMELINE_ZOOM,
    ClipTimeline,
    type ClipTimelineProps,
    type TimelineClip,
    type TimelineTrack,
} from '@winterop-com/sokkel-ui/ClipTimeline'
import { SCHEMA_FORM_WORDS, SchemaForm, useSchemaForm } from '@winterop-com/sokkel-ui/schema/SchemaForm'
import { DataTable, DATA_TABLE_WORDS, headEntered, headStep, type DataColumn, type DataTableProps } from '@winterop-com/sokkel-ui/DataTable'
import {
    DASHBOARD_PANEL_WORDS,
    DashboardGrid,
    DashboardPanel,
    SPAN,
    type DashboardPanelProps,
    type PanelSpan,
} from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { DASHBOARD_ARRANGE_WORDS, DashboardArrange, type DashboardArrangeWords } from '@winterop-com/sokkel-ui/dashboard/DashboardArrange'
import { DASHBOARD_EDIT_WORDS } from '@winterop-com/sokkel-ui/dashboard/DashboardEdit'
import { DASHBOARD_ROW_WORDS, DashboardRow, type DashboardRowWords } from '@winterop-com/sokkel-ui/dashboard/DashboardRow'
import {
    REFRESH_WORDS,
    RefreshControl,
    TIME_RANGE_WORDS,
    TimeRangePicker,
    type RefreshControlProps,
    type RefreshWords,
    type TimeRangeWords,
} from '@winterop-com/sokkel-ui/dashboard/TimeRange'
import { VariablesBar } from '@winterop-com/sokkel-ui/dashboard/VariablesBar'
import { STAT_PANEL_WORDS, StatPanel, type StatPanelProps } from '@winterop-com/sokkel-ui/dashboard/StatPanel'
import { THRESHOLD_LEGEND_WORDS, ThresholdLegend } from '@winterop-com/sokkel-ui/dashboard/ThresholdLegend'
import { CODE_EDITOR_WORDS, CodeEditor, SCHEMA_WORDS, sayIssue, type CodeEditorProps } from '@winterop-com/sokkel-ui/CodeEditor'
import { COMPUTED_FIELD_WORDS, ComputedField, type ComputedFieldProps } from '@winterop-com/sokkel-ui/ComputedField'
import { DATE_FIELD_WORDS, DateField } from '@winterop-com/sokkel-ui/DateField'
import { DetailPane } from '@winterop-com/sokkel-ui/DetailPane'
import { DIALOG_SHELL_WORDS, DialogShell, type DialogShellProps } from '@winterop-com/sokkel-ui/DialogShell'
import { EMOJI_PICKER_WORDS, EmojiPicker, type EmojiPickerProps } from '@winterop-com/sokkel-ui/EmojiPicker'
import { Field, FIELD_WORDS } from '@winterop-com/sokkel-ui/Field'
import { useOverlayRoute } from '@winterop-com/sokkel-ui/hooks/use-overlay-route'
import { usePaletteShortcut } from '@winterop-com/sokkel-ui/hooks/use-palette-shortcut'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { ISSUE_COUNT_WORDS, ISSUE_WORDS, IssueCount } from '@winterop-com/sokkel-ui/IssueMark'
import { JSON_TREE_WORDS, JsonTree } from '@winterop-com/sokkel-ui/JsonTree'
import { Letter, LETTER_WORDS } from '@winterop-com/sokkel-ui/Letter'
import { MESSAGE_COMPOSER_WORDS, MessageComposer, type MessageComposerProps } from '@winterop-com/sokkel-ui/MessageComposer'
import { PageHeader, PAGE_HEADER_WORDS, type PageHeaderProps } from '@winterop-com/sokkel-ui/PageHeader'
import { PageState, PAGE_STATE_WORDS, type PageStateProps } from '@winterop-com/sokkel-ui/PageState'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { DialogFooter, DialogHeader } from '@winterop-com/sokkel-ui/primitives/dialog'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    standInOpens,
} from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { Kbd } from '@winterop-com/sokkel-ui/primitives/kbd'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    type SelectTriggerProps,
} from '@winterop-com/sokkel-ui/primitives/select'
import { createToastManager, TOAST_WORDS, Toaster } from '@winterop-com/sokkel-ui/primitives/toast'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@winterop-com/sokkel-ui/primitives/tooltip'
import {
    REACTION_BAR_WORDS,
    REACTION_CHIPS_WORDS,
    ReactionBar,
    ReactionChips,
    type ChatReaction,
    type ReactionBarProps,
} from '@winterop-com/sokkel-ui/ReactionBar'
import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import { Rail, RAIL_SIZE, RAIL_WORDS, type RailGroup, type RailProps } from '@winterop-com/sokkel-ui/Rail'
import { RailDrops } from '@winterop-com/sokkel-ui/RailDrops'
import { ResizeHandle, type ResizeHandleProps } from '@winterop-com/sokkel-ui/ResizeHandle'
import {
    RUN_TIMELINE_WORDS,
    RunTimeline,
    timelineTicks,
    type RunTimelineLane,
    type RunTimelineProps,
} from '@winterop-com/sokkel-ui/RunTimeline'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { SwitchField } from '@winterop-com/sokkel-ui/SwitchField'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { SECRET_FIELD_WORDS, SecretField, type SecretFieldProps } from '@winterop-com/sokkel-ui/SecretField'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { Section, type SectionProps } from '@winterop-com/sokkel-ui/Section'
import { SelectField, type SelectFieldProps } from '@winterop-com/sokkel-ui/SelectField'
import { Problem, PROBLEM_WORDS } from '@winterop-com/sokkel-ui/Problem'
import { FRESHNESS_WORDS, Freshness, freshnessTick, type FreshnessProps } from '@winterop-com/sokkel-ui/Freshness'
import { PLAYBACK_TIMELINE_WORDS, PlaybackTimeline, scrubTime, type PlaybackTimelineProps } from '@winterop-com/sokkel-ui/PlaybackTimeline'
import { TASK_CARD_WORDS, TASK_STATES, TaskCard, taskStatuses, type TaskCardProps } from '@winterop-com/sokkel-ui/TaskCard'
import { TRACK_CARD_WORDS, TrackCard, type TrackCardProps } from '@winterop-com/sokkel-ui/TrackCard'
import { DETECTION_OVERLAY_WORDS, DetectionOverlay, type DetectionOverlayProps } from '@winterop-com/sokkel-ui/DetectionOverlay'
import { VIDEO_FOLLOW_WORDS, VideoFollow, type VideoFollowProps } from '@winterop-com/sokkel-ui/VideoFollow'
import { CAMERA_WALL_WORDS, CameraWall, type CameraWallProps } from '@winterop-com/sokkel-ui/CameraWall'
import { VIDEO_PLAYER_WORDS } from '@winterop-com/sokkel-ui/media/VideoPlayer'
import { DETECTION_TIMELINE_WORDS, DetectionTimeline, type DetectionTimelineProps } from '@winterop-com/sokkel-ui/DetectionTimeline'
import { DETECTION_GALLERY_WORDS, DetectionGallery, type DetectionGalleryProps } from '@winterop-com/sokkel-ui/DetectionGallery'
import { PICTURE_ZONES_WORDS, PictureZones, type PictureZone, type PictureZonesProps } from '@winterop-com/sokkel-ui/PictureZones'
import { CAMERA_CONTROL_WORDS, CameraControl, type CameraControlProps, type CameraMove } from '@winterop-com/sokkel-ui/CameraControl'
import { COLOR_FIELD_WORDS, COLOR_PICKER_WORDS, ColorField, ColorPicker } from '@winterop-com/sokkel-ui/ColorField'
import { NumberField } from '@winterop-com/sokkel-ui/NumberField'
import { NUMBER_FIELD_WORDS } from '@winterop-com/sokkel-ui/NumberField.shared'
import { LineItems } from '@winterop-com/sokkel-ui/LineItems'
import { LINE_ITEMS_WORDS } from '@winterop-com/sokkel-ui/LineItems.shared'
import { Money } from '@winterop-com/sokkel-ui/Money'
import { MONEY_WORDS } from '@winterop-com/sokkel-ui/Money.shared'
import { OneTimeCodeField } from '@winterop-com/sokkel-ui/OneTimeCodeField'
import { PHONE_NUMBER_WORDS, PhoneNumber } from '@winterop-com/sokkel-ui/PhoneNumber'
import { CODE_READOUT_WORDS, CodeReadout } from '@winterop-com/sokkel-ui/CodeReadout'
import { COUNTDOWN_WORDS, Countdown } from '@winterop-com/sokkel-ui/Countdown'
import { MoneyChoiceField } from '@winterop-com/sokkel-ui/MoneyChoiceField'
import { MONEY_CHOICE_FIELD_WORDS } from '@winterop-com/sokkel-ui/MoneyChoiceField.shared'
import { MoneyField } from '@winterop-com/sokkel-ui/MoneyField'
import { SliderField } from '@winterop-com/sokkel-ui/SliderField'
import { PROPERTY_LABEL_WIDTH, PropertyGroup, PropertyRow } from '@winterop-com/sokkel-ui/PropertyRow'
import { VECTOR_FIELD_WORDS, VectorField } from '@winterop-com/sokkel-ui/VectorField'
import { TAGS_FIELD_WORDS, TagsField, type TagsFieldProps } from '@winterop-com/sokkel-ui/TagsField'
import { Meter, MeterLabel, MeterValue, type MeterProps } from '@winterop-com/sokkel-ui/primitives/meter'
import { RATING_WORDS, Rating, type RatingProps } from '@winterop-com/sokkel-ui/Rating'
import { DepartureBoard, DEPARTURE_BOARD_WORDS } from '@winterop-com/sokkel-ui/DepartureBoard'
import { LineBadge, type LineHue } from '@winterop-com/sokkel-ui/LineBadge'
import { ServiceNotice, SERVICE_NOTICE_WORDS } from '@winterop-com/sokkel-ui/ServiceNotice'
import { AssetGrid, ASSET_GRID_WORDS, ASSET_TILE_SIZE, gridStep, type AssetGridProps } from '@winterop-com/sokkel-ui/AssetGrid'
import { TOUR_WORDS, Tour } from '@winterop-com/sokkel-ui/Tour'
import { NOTIFICATION_INBOX_WORDS, NotificationInbox, type NotificationInboxProps } from '@winterop-com/sokkel-ui/NotificationInbox'
import {
    STATUS_WALL_WORDS,
    StatusTile,
    StatusWall,
    WALL_STATUSES,
    wallSeriesPath,
    type StatusTileProps,
    type StatusWallProps,
    type WallStatus,
} from '@winterop-com/sokkel-ui/StatusWall'
import { ALERT_TICKER_WORDS, AlertTicker, type AlertTickerItem, type AlertTickerProps } from '@winterop-com/sokkel-ui/AlertTicker'
import { Kiosk, type KioskProps } from '@winterop-com/sokkel-ui/Kiosk'
import { TrackGlyph, type TrackGlyphProps } from '@winterop-com/sokkel-ui/TrackGlyph'
import { TRACK_ROSTER_WORDS, TrackRoster, type TrackRosterItem, type TrackRosterProps } from '@winterop-com/sokkel-ui/TrackRoster'
import { TRACK_NAMES_WORDS } from '@winterop-com/sokkel-ui/lib/tracks'
import { MARKDOWN_WORDS, PlainMarkdown } from '@winterop-com/sokkel-ui/PlainMarkdown'
import { PERIOD_PICKER_WORDS, PeriodPicker, type PeriodPickerProps } from '@winterop-com/sokkel-ui/PeriodPicker'
import { ProblemLine } from '@winterop-com/sokkel-ui/ProseText'
import { PROMPT_DIALOG_WORDS, PromptDialog, type PromptDialogProps } from '@winterop-com/sokkel-ui/PromptDialog'
import { REPEATED_GROUP_WORDS, RepeatedGroup, type RepeatedGroupProps } from '@winterop-com/sokkel-ui/RepeatedGroup'
import { SettingRow } from '@winterop-com/sokkel-ui/SettingRow'
import { SETTINGS_DIALOG_WORDS, SettingsDialog } from '@winterop-com/sokkel-ui/SettingsDialog'
import { Shell, SHELL_PANEL_WORDS, SHELL_WORDS, ShellPanel, type ShellProps } from '@winterop-com/sokkel-ui/Shell'
import { PanelSection, SIDE_PANEL_WORDS, SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { PANE_TABS_WORDS, PaneTabs } from '@winterop-com/sokkel-ui/PaneTabs'
import { DOCK_LAYOUT_WORDS, DOCK_PANE_MIN, DOCK_PANE_SIZE, DockLayout } from '@winterop-com/sokkel-ui/DockLayout'
import { AXIS_GIZMO_WORDS, AxisGizmo, SCENE_VIEWS, type SceneView } from '@winterop-com/sokkel-ui-scene/AxisGizmo'
import { SCENE_CANVAS_WORDS, SceneCanvas, type SceneCanvasProps } from '@winterop-com/sokkel-ui-scene/SceneCanvas'
import { TRANSFORM_SPACE_WORDS, TransformSpace } from '@winterop-com/sokkel-ui-scene/TransformSpace'
import { SCENE_TOOLS, TRANSFORM_TOOLS_WORDS, TransformTools, toolOfKey } from '@winterop-com/sokkel-ui-scene/TransformTools'
import { OVERLAY_INSET, placeViewportOverlay, VIEWPORT_PLACEMENTS, ViewportOverlay } from '@winterop-com/sokkel-ui-scene/ViewportOverlay'
import { CHAPTER_BADGE_WORDS, ChapterBadge } from '@winterop-com/sokkel-ui-presentation/ChapterBadge'
import { LowerThird, VIDEO_OVERLAY_SIZES, VIDEO_OVERLAY_TONES } from '@winterop-com/sokkel-ui-presentation/LowerThird'
import { COMPARISON_SLIDE_WORDS, ComparisonSlide } from '@winterop-com/sokkel-ui-presentation/ComparisonSlide'
import { Deck, DECK_VIEWS, DECK_WORDS, deckKeyAction, type DeckKeyAction } from '@winterop-com/sokkel-ui-presentation/Deck'
import { DECK_PLAYER_WORDS, deckPlayerPlays } from '@winterop-com/sokkel-ui-presentation/DeckPlayer'
import { Kicker } from '@winterop-com/sokkel-ui-presentation/Kicker'
import { PICTURE_SLIDE_FITS } from '@winterop-com/sokkel-ui-presentation/PictureSlide'
import { QuoteSlide } from '@winterop-com/sokkel-ui-presentation/QuoteSlide'
import { Slide } from '@winterop-com/sokkel-ui-presentation/Slide'
import { StatementSlide } from '@winterop-com/sokkel-ui-presentation/StatementSlide'
import { STEPS_SLIDE_LATER, StepsSlide } from '@winterop-com/sokkel-ui-presentation/StepsSlide'
import { TitleSlide } from '@winterop-com/sokkel-ui-presentation/TitleSlide'
import { StatusItem, StatusLine, type StatusLineProps } from '@winterop-com/sokkel-ui/StatusLine'
import { StatusServer } from '@winterop-com/sokkel-ui/StatusServer'
import { TextField } from '@winterop-com/sokkel-ui/TextField'
import { ThemePicker, type ThemePickerProps } from '@winterop-com/sokkel-ui/ThemePicker'
import { TIME_FIELD_WORDS, TimeField, type TimeFieldProps } from '@winterop-com/sokkel-ui/TimeField'
import { TopBar, TOP_BAR_WORDS, type TopBarProps } from '@winterop-com/sokkel-ui/TopBar'
import { formatMessage } from '@winterop-com/sokkel-ui/lib/message-format'
import { YES_NO_FIELD_WORDS, YesNoField, type YesNoFieldProps } from '@winterop-com/sokkel-ui/YesNoField'
import { TREE_WORDS, Tree, type TreeNode, type TreeProps } from '@winterop-com/sokkel-ui/Tree'
import { TREE_SELECT_WORDS, TreeSelect, type TreeSelectProps } from '@winterop-com/sokkel-ui/TreeSelect'
import type { FeatureCollection } from 'geojson'
import { CoverageLayer, SWEEP } from '@winterop-com/sokkel-ui-maps/CoverageLayer'
import { UNIT_SYMBOLS } from '@winterop-com/sokkel-ui-maps/geodesy'
import { LINK_WORDS, LinkLayer, type LinkLayerProps, type MapLink } from '@winterop-com/sokkel-ui-maps/LinkLayer'
import { ZoneLayer, type Zone, type ZoneLayerProps } from '@winterop-com/sokkel-ui-maps/ZoneLayer'
import type { LngLat } from '@winterop-com/sokkel-ui-maps/geometry'
import { MAP_COMPASS_WORDS, MapCompass } from '@winterop-com/sokkel-ui-maps/MapCompass'
import { MapLayerToggle } from '@winterop-com/sokkel-ui-maps/MapLayerToggle'
import { MapNote } from '@winterop-com/sokkel-ui-maps/MapNote'
import { MAP_COORDINATES_WORDS, MapCoordinates, scaleBar } from '@winterop-com/sokkel-ui-maps/MapCoordinates'
import { MAP_FOLLOW_WORDS, MapFollow } from '@winterop-com/sokkel-ui-maps/MapFollow'
import { MAP_GO_TO_WORDS, MapGoTo } from '@winterop-com/sokkel-ui-maps/MapGoTo'
import { boxArea, MapArea, MAP_AREA_WORDS } from '@winterop-com/sokkel-ui-maps/MapArea'
import { MapSearch, MAP_SEARCH_WORDS } from '@winterop-com/sokkel-ui-maps/MapSearch'
import { MAP_RULER_WORDS, MapRuler } from '@winterop-com/sokkel-ui-maps/MapRuler'
import { TRACK_WORDS, TrackLayer, type Track, type TrackLayerProps } from '@winterop-com/sokkel-ui-maps/TrackLayer'
import { MapContext, type MapContextValue } from '../packages/maps/src/context'
import { defaultKeymap } from '@codemirror/commands'
import { EditorView } from '@codemirror/view'
import { labelRegistry } from '../packages/maps/src/layer'
import { COMPONENT_SECTION_WORDS, ComponentSection, type ComponentSectionProps } from '@winterop-com/sokkel-ui/Inspector'
import { SwatchPicker, type SwatchPickerProps } from '@winterop-com/sokkel-ui/SwatchPicker'
import { ASYNC_SELECT_WORDS } from '@winterop-com/sokkel-ui/AsyncSelect'
import { REFERENCE_FIELD_WORDS, ReferenceField } from '@winterop-com/sokkel-ui/ReferenceField'

// A part's checks are made once, live probes and all, inside its first test; on a busy machine that
// takes longer than the 5 seconds a test gets by default.
vi.setConfig({ testTimeout: 60_000 })

/**
 * sokkel-ui against the sokkel-design contract. `design/` holds the contract's parts and patterns
 * at the commit `design/pin.json` names (`bun run design` keeps it), and each spec is checked
 * against what can be read from the components without a browser: drawn by React on the server, or
 * read from their sources. For each part:
 *
 *   words     every word the spec lists is the component's English default, and every default is in the spec;
 *             a word said as a function says what each of the spec's samples says (zero, one, many, each value it interpolates)
 *   messages  each word's message id is in the packages' catalogs with the English the spec gives, and that
 *             ICU message says the word, and what each of its samples says
 *   options   each option's values are the component's variant keys or prop values, no more and no fewer
 *   sizes     each size's lengths are the tokens and steps its classes use (heights by density token)
 *   paints    each state's ground, edge, ink, rule, ring, radius, text and opacity are the classes the
 *             state's selector picks, with the cascade's own precedence, in light and in dark
 *   keys      each binding does what it says when its key is pressed on the part drawn in a page (happy-dom),
 *             or, where a press cannot reach it, is handled where the source shows it
 *   layout    each length a part's layout gives that its classes or its source show
 *
 * Where the code and the spec differ, the spec's `drift` entries for sokkel-ui say so on purpose:
 * `DRIFT` names the checks each entry covers, and a covered check that no longer differs fails, so
 * fixed drift leaves the spec. `PENDING` holds differences where the spec is to change, until the
 * pin moves past the change. Anything else that differs fails. What cannot be read without a
 * browser is said beside each part, with the reason, rather than passed in silence.
 */

// The palette's dialog opens in a portal, which a server drawing leaves out: there its box is drawn in place, with the
// classes the palette gives it. Drawn in the page, it is the dialog itself.
vi.mock('@winterop-com/sokkel-ui/primitives/command', async (original) => {
    const module = await original<typeof import('@winterop-com/sokkel-ui/primitives/command')>()
    const react = await import('react')
    const never = () => () => undefined
    return {
        ...module,
        CommandDialog: (props: Parameters<typeof module.CommandDialog>[0]) =>
            react.useSyncExternalStore(
                never,
                () => true,
                () => false,
            )
                ? react.createElement(module.CommandDialog, props)
                : react.createElement('div', { 'data-slot': 'dialog-content', className: props.className }, props.children),
    }
})

// Base UI's menu, which a menu drawn in the page fetches after its first paint, never arrives here: once it has, an open
// menu's parts would draw in the server drawings below with no root around them. Menus in the page stay stand-ins.
vi.mock('../packages/core/src/components/ui/menu-engine', () => ({ Menu: undefined }))

// No canvas paints in happy-dom, so the maps' colors cannot be resolved to rgb: each style layer keeps the CSS color it is given,
// which names its tokens.
vi.mock('../packages/maps/src/color', () => ({
    resolveColors: <K extends string>(_scope: HTMLElement, colors: Record<K, string>) => ({ ...colors }),
}))

const ROOT = join(__dirname, '..')
const CORE = join(ROOT, 'packages', 'core', 'src')

/** A module's text, with the plain values its `'use client'` module keeps in the `.shared` module beside it. */
function withShared(file: string): string {
    const shared = ['.ts', '.tsx'].map((ext) => file.replace(/\.tsx?$/, `.shared${ext}`)).find((path) => existsSync(path))
    const text = readFileSync(file, 'utf8')
    return shared === undefined ? text : `${text}\n${readFileSync(shared, 'utf8')}`
}

function source(path: string): string {
    return withShared(join(CORE, path))
}

/** The look every popup wears (`lib/popup`), laid under the popup's own classes. */
const POPUP_LOOK = /export const POPUP = '([^']+)'/.exec(source('lib/popup.ts'))?.[1] ?? ''

/** The busy wait a part holds for: `busy-release` when its `busyRelease` defaults to the token's generated constant. */
const BUSY_WAIT = /export const BUSY_RELEASE = (\d+)\b/.exec(source('lib/durations.ts'))?.[1]
const busyReleaseIn = (text: string, anchor: string) =>
    defaultIn(text, anchor, 'busyRelease') === 'BUSY_RELEASE' &&
    /'busy-release'/.test(readFileSync(join(ROOT, 'scripts', 'build-tokens.ts'), 'utf8'))
        ? 'busy-release'
        : undefined
/**
 * A wait a part holds for, by its token: the token's name when the token builds its constant into
 * `lib/durations` and the part's source holds the wait by that constant (`uses`).
 */
const waitToken = (token: string, constant: string, uses: boolean) =>
    uses &&
    new RegExp(`export const ${constant} = \\d+\\b`).test(source('lib/durations.ts')) &&
    new RegExp(`duration\\('${token}'\\)`).test(readFileSync(join(ROOT, 'scripts', 'build-tokens.ts'), 'utf8'))
        ? token
        : undefined

/** The elevation a part's classes put under it, by its token: `shadow-pop` is elevation-pop, `shadow-dialog` elevation-dialog. */
const elevationOf = (layers: readonly string[], on: readonly string[] = []) =>
    resolve(layers, on, (name) => {
        const token = /^shadow-(pop|dialog|none)$/.exec(name)?.[1]
        return token === undefined ? undefined : token === 'none' ? 'none' : `elevation-${token}`
    }) ?? 'none'

// The contract

type Length = number | string | { regular: number; compact: number }

interface Ring {
    color: string
    width: number
    offset?: number
    inset?: 'start' | 'all'
    dark?: { color: string }
}

interface Paint {
    ground?: string
    edge?: string
    ink?: string
    rule?: string
    mark?: string
    placeholder?: string
    ring?: Ring
    text?: string
    weight?: number
    radius?: string
    opacity?: number
    underline?: boolean
    note?: string
    dark?: Paint
}

interface Effect {
    piece?: string
    opacity?: number
    offsetY?: number
    ring?: Ring
    focusable?: boolean
    presses?: boolean
    cursor?: string
}

interface Spec {
    id: string
    kind: 'part' | 'pattern'
    /** `preview` while a new part's looks may still move: its sizes, paints and layout are not checked. */
    status?: 'preview' | 'stable'
    options?: Record<string, { values?: string[]; default?: unknown; context?: string }>
    sizes?: Record<string, Record<string, Length | null | undefined>>
    layout?: Record<string, Length | { value: Length; note?: string }>
    states: Record<string, { status?: 'today' | 'proposed'; effect?: Effect }>
    variants?: Record<string, Record<string, Paint>>
    pieces?: Record<string, Record<string, Paint>>
    keyboard: { keys: string[]; does: string; when?: string }[]
    words: Record<string, string | { one: string; other: string }>
    /** Each word's message id and its English in the catalogs, or null where the catalogs hold none. */
    messages?: Record<string, { id: string; en: string; with?: Record<string, unknown> } | null>
    samples?: Record<string, { with: Record<string, string | number | boolean>; says: string }[]>
    routes?: Record<string, string>
    drift?: { renderer: string; what: string; spec: string; today: string }[]
}

const DESIGN = join(ROOT, 'design')
const index = JSON.parse(readFileSync(join(DESIGN, 'index.json'), 'utf8')) as {
    parts: { id: string; file: string }[]
    patterns: { id: string; file: string }[]
}
const SPECS = new Map<string, Spec>(
    [...index.parts, ...index.patterns].map((entry) => [entry.id, JSON.parse(readFileSync(join(DESIGN, entry.file), 'utf8')) as Spec]),
)

// The tokens the classes name, read from the core's styles

const STYLES = readdirSync(join(CORE, 'styles'))
    .filter((name) => name.endsWith('.css'))
    .map((name) => readFileSync(join(CORE, 'styles', name), 'utf8'))
    .join('\n')
const COLORS = new Set([...STYLES.matchAll(/--color-([a-z0-9-]+):/g)].map((match) => match[1]))
/** Colors set as plain custom properties, with no class of their own: read where a part paints with `var()`, such as a gradient's dots. */
const RAW_COLORS = new Set([...STYLES.matchAll(/^\s+--([a-z0-9-]+): #[0-9a-f]{3,8};/gm)].map((match) => match[1]))
const SPACING = new Set([...STYLES.matchAll(/--spacing-([a-z0-9-]+):/g)].map((match) => match[1]))
/** The styles without the text size levels, which move the steps from the md breakpoint up: a spec gives the regular sizes. */
const REGULAR_TEXT = STYLES.replace(/^@media \(min-width: [^)]+\) \{\n {4}(?::root|html\[data-text-size=)[\s\S]*?\n\}\n/gm, '')
/** Each text size and role: its size, line height and weight as tokens.css writes them. */
const TEXT = new Map<string, { size: string; leading?: string; weight?: string; tracking?: string }>()
for (const match of REGULAR_TEXT.matchAll(/--text-([a-z0-9]+(?:-[a-z0-9]+)*)(--line-height|--font-weight|--letter-spacing)?: ([^;]+);/g)) {
    const [, name, part, value] = match
    const entry = TEXT.get(name) ?? { size: '' }
    if (part === undefined) entry.size = value
    else if (part === '--line-height') entry.leading = value
    else if (part === '--font-weight') entry.weight = value
    else entry.tracking = value
    TEXT.set(name, entry)
}
/** The weight each `font-*` class sets: normal is Tailwind's 400, the rest the weight tokens tokens.css writes. */
const WEIGHTS: Record<string, number> = {
    'font-normal': 400,
    ...Object.fromEntries([...STYLES.matchAll(/--font-weight-([a-z]+): (\d+);/g)].map((match) => [`font-${match[1]}`, Number(match[2])])),
}
/** The `font-*` class a style's weight is: a number, or a weight token (`var(--font-weight-semibold)`). */
const weightClass = (value: string) => {
    const token = /^var\(--font-weight-([a-z]+)\)$/.exec(value)?.[1]
    return token === undefined ? (Object.entries(WEIGHTS).find(([, weight]) => String(weight) === value)?.[0] ?? '') : `font-${token}`
}

// Drawing a component on the server, and finding its elements

interface El {
    tag: string
    attrs: Record<string, string>
    text: string
    parent: El | undefined
}

const ENTITIES: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#x27;': "'",
    '&#39;': "'",
}
const decode = (text: string) => text.replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (entity) => ENTITIES[entity])

/** Every element of server-drawn markup, in document order, with its attributes, its text and its parent. */
function parse(html: string): El[] {
    const all: El[] = []
    const open: El[] = []
    for (const match of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g)) {
        const [, closing, tag, attributes, selfClosing, text] = match
        if (text !== undefined) {
            for (const element of open) element.text += decode(text)
        } else if (closing === '/') {
            while (open.length > 0 && open.pop()?.tag !== tag);
        } else {
            const attrs = Object.fromEntries(
                [...attributes.matchAll(/\s+([^\s=>/]+)(?:="([^"]*)")?/g)].map(([, name, value]) => [name, decode(value ?? '')]),
            )
            const element: El = { tag, attrs, text: '', parent: open.at(-1) }
            all.push(element)
            if (selfClosing !== '/') open.push(element)
        }
    }
    return all
}

function draw<P extends object>(component: ComponentType<P>, props: P, ...children: ReactNode[]): El[] {
    return parse(renderToStaticMarkup(createElement(component, props, ...children)))
}

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

/** Draws an element in the page (happy-dom), hands its box to `look`, and takes it down after. */
function live<T>(element: ReactElement, look: (box: HTMLElement) => T): T {
    const box = document.createElement('div')
    document.body.append(box)
    const root = createRoot(box)
    try {
        act(() => root.render(element))
        return look(box)
    } finally {
        act(() => root.unmount())
        box.remove()
    }
}

/** Draws an element in the page as `live` does, for a look that waits on the page. */
async function liveWaiting<T>(element: ReactElement, look: (box: HTMLElement) => Promise<T>): Promise<T> {
    const box = document.createElement('div')
    document.body.append(box)
    const root = createRoot(box)
    try {
        await act(async () => root.render(element))
        return await look(box)
    } finally {
        act(() => root.unmount())
        box.remove()
    }
}

/**
 * Lets the page run its timers, effects and fetches until `found` holds, for ten seconds at most;
 * whether it held. It returns as soon as `found` holds, so the room is only spent on a busy machine.
 */
async function until(found: () => boolean): Promise<boolean> {
    for (let round = 0; round < 500 && !found(); round++) await act(() => new Promise((done) => setTimeout(done, 20)))
    return found()
}

/** Presses a key on an element, as a browser sends it, and returns the event; nothing when there is no element. */
function press(target: Element | null | undefined, key: string, init: KeyboardEventInit = {}): KeyboardEvent | undefined {
    if (target === null || target === undefined) return undefined
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
    act(() => {
        target.dispatchEvent(event)
    })
    return event
}

/** Presses a key as `press` does, and lets the page finish what the press queued, such as a focus moved a microtask later. */
async function pressWaiting(
    target: Element | null | undefined,
    key: string,
    init: KeyboardEventInit = {},
): Promise<KeyboardEvent | undefined> {
    if (target === null || target === undefined) return undefined
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
    await act(async () => {
        target.dispatchEvent(event)
        await Promise.resolve()
    })
    return event
}

const classesOf = (element: El | undefined) => element?.attrs.class ?? ''

function ancestors(element: El): string[] {
    const found: string[] = []
    for (let up = element.parent; up !== undefined; up = up.parent) found.push(classesOf(up))
    return found
}

/** The quoted string that follows the anchors, each found after the one before, in a source: classes no server drawing reaches. */
function literalAfter(text: string, ...anchors: string[]): string {
    let at = 0
    for (const anchor of anchors) {
        const found = text.indexOf(anchor, at)
        if (found < 0) return ''
        at = found + anchor.length
    }
    return /(['"])((?:(?!\1).)*)\1/.exec(text.slice(at))?.[2] ?? ''
}

// Classes, and what the cascade picks from them

interface Utility {
    mods: string[]
    name: string
    important: boolean
}

/** A class split into its variants and its utility, at the colons outside brackets. */
function utility(token: string): Utility {
    const parts: string[] = []
    let depth = 0
    let start = 0
    for (let at = 0; at < token.length; at += 1) {
        const char = token[at]
        if (char === '[' || char === '(') depth += 1
        else if (char === ']' || char === ')') depth -= 1
        else if (char === ':' && depth === 0) {
            parts.push(token.slice(start, at))
            start = at + 1
        }
    }
    const name = token.slice(start)
    return {
        mods: parts,
        name: name.replace(/^!|!$/g, ''),
        important: name.startsWith('!') || name.endsWith('!'),
    }
}

/** Variants that hold wherever the part is drawn: a guard that only turns a state off, or a selector that reaches the piece itself. */
const GUARDS = new Set([
    'not-aria-disabled',
    'not-aria-[haspopup]',
    '[&>:first-child]',
    '[&>:first-child:not([data-field-edge=own])]',
    '[&>[data-track]>*]',
])

/**
 * Where a piece is drawn in one state: its classes as layers (a later layer wins a tie, as a part
 * laid over a primitive does), the variants the state turns on, and the classes of the elements
 * around it, which pass their ink down.
 */
interface Where {
    layers: string[]
    on: string[]
    around?: string[]
    /** The classes of the piece's mark (its icon), for a paint that colors it. */
    mark?: string
    /** Whether the drawn element takes focus: no `disabled` attribute and not taken out of the tab order. */
    focusable?: boolean
}

interface Skip {
    skip: string
}

const skip = (reason: string): Skip => ({ skip: reason })
const isSkip = (value: unknown): value is Skip => typeof value === 'object' && value !== null && 'skip' in value

type Reader = (name: string) => string | undefined

/**
 * The value the cascade gives a property: of the classes whose every variant is on, the one with
 * the most variants (as many selectors, as much weight), an important one over all, and a later
 * layer, then a later class, on a tie.
 */
function resolve(layers: readonly string[], on: readonly string[], read: Reader): string | undefined {
    const active = new Set(on)
    let best: { score: number; layer: number; at: number; value: string } | undefined
    layers.forEach((classes, layer) => {
        classes
            .split(/\s+/)
            .filter(Boolean)
            .forEach((token, at) => {
                const { mods, name, important } = utility(token)
                const value = read(name)
                if (value === undefined || !mods.every((mod) => active.has(mod) || GUARDS.has(mod))) return
                // The dark variant is the stylesheet's own, written after Tailwind's: it wins a tie with one of those.
                const score = (important ? 1000 : 0) + mods.length + (mods.includes('dark') ? 0.5 : 0)
                if (best === undefined || score >= best.score) best = { score, layer, at, value }
            })
    })
    return best?.value
}

/** A color class's value in the contract's grammar: `primary/80`, `mix(a, b 5%)`, `mix-oklab(a 8%, b)`, `none`. */
function color(value: string): string | undefined {
    if (value === 'transparent') return 'none'
    if (value === 'inherit') return 'inherit'
    // currentColor, at an alpha or not: the piece's own ink, read where the color is asked for.
    if (/^current(\/\d+)?$/.test(value)) return value
    const oklch = /^\[color-mix\(in_oklch,var\(--([a-z0-9-]+)\),var\(--([a-z0-9-]+)\)_(\d+)%\)\]$/.exec(value)
    if (oklch !== null) return `mix(${oklch[1]}, ${oklch[2]} ${oklch[3]}%)`
    const oklab = /^\[color-mix\(in_oklab,var\(--([a-z0-9-]+)\)_(\d+)%,var\(--([a-z0-9-]+)\)\)\]$/.exec(value)
    if (oklab !== null) return `mix-oklab(${oklab[1]} ${oklab[2]}%, ${oklab[3]})`
    const token = /^([a-z][a-z0-9-]*)(\/\d+)?$/.exec(value)
    if (token !== null && COLORS.has(token[1])) return value
    const raw = /^\(--([a-z0-9-]+)\)$/.exec(value)
    return raw !== null && RAW_COLORS.has(raw[1]) ? raw[1] : undefined
}

const prefixed =
    (...prefixes: string[]): Reader =>
    (name) => {
        const prefix = prefixes.find((one) => name.startsWith(one))
        return prefix === undefined ? undefined : color(name.slice(prefix.length))
    }

/** A length class's value in the contract's grammar: px, `density.<name>` or a length token. */
function length(value: string): string | undefined {
    if (value === 'px') return '1'
    if (/^\d+(\.\d+)?$/.test(value)) return String(Number(value) * 4)
    const density = /^\(--density-([a-z0-9-]+)\)$/.exec(value)
    if (density !== null) return `density.${density[1]}`
    const token = /^\(--([a-z0-9-]+)\)$/.exec(value)
    if (token !== null) return token[1]
    const px = /^\[(\d+(?:\.\d+)?)px\]$/.exec(value)
    if (px !== null) return px[1]
    const rem = /^\[(\d+(?:\.\d+)?)rem\]$/.exec(value)
    if (rem !== null) return String(Number(rem[1]) * 16)
    return SPACING.has(value) ? `spacing-${value}` : undefined
}

const lengthOf =
    (...prefixes: string[]): Reader =>
    (name) => {
        const prefix = prefixes.find((one) => name.startsWith(one))
        return prefix === undefined ? undefined : length(name.slice(prefix.length))
    }

/** The ring widths the theme names (`ring-focus`, `outline-focus`), by the token each stands for. */
const RING_WIDTHS: Record<string, string> = {
    focus: 'focus-ring-width',
    invalid: 'invalid-ring-width',
}

const READ = {
    ground: prefixed('bg-'),
    edge: prefixed('border-'),
    rule: prefixed('border-b-', 'border-t-', 'border-l-', 'border-', 'divide-'),
    /** A rule drawn with no color class of its own: its width alone. */
    ruleWidth: (name: string) => (/^(?:border|border-[tblrxy]|divide-[xy])$/.test(name) ? '1' : undefined),
    ink: prefixed('text-'),
    ringColor: (name: string) =>
        prefixed('ring-', 'outline-')(name) ?? /^shadow-\[inset_\d+px_0_0_var\(--([a-z0-9-]+)\)\]$/.exec(name)?.[1],
    ringWidth: (name: string) => {
        if (name === 'ring' || name === 'outline') return '1'
        const inset = /^shadow-\[inset_(\d+)px_0_0_var\(--[a-z0-9-]+\)\]$/.exec(name)
        if (inset !== null) return inset[1]
        const token = /^(?:ring|outline)-(focus|invalid)$/.exec(name)?.[1]
        if (token !== undefined) return RING_WIDTHS[token]
        return /^(?:ring|outline)-(\d+)$/.exec(name)?.[1]
    },
    ringOffset: (name: string) =>
        /^-?(?:ring|outline)-offset-focus(?:-inset)?$/.test(name) ? 'focus-ring-offset' : /^(?:ring|outline)-offset-(\d+)$/.exec(name)?.[1],
    /** Whether an outline is drawn inside the box (`outline-offset-focus-inset`, or a negative `-outline-offset-focus`) or outside it. */
    ringInset: (name: string) =>
        /^(?:(?:ring|outline)-offset-focus-inset|-(?:ring|outline)-offset-focus)$/.test(name)
            ? 'all'
            : /^(?:ring|outline)-offset-/.test(name)
              ? 'outside'
              : undefined,
    opacity: (name: string) => {
        if (name === 'opacity-disabled') return 'disabled-opacity'
        const match = /^opacity-(\d+)$/.exec(name)
        return match === null ? undefined : String(Number(match[1]) / 100)
    },
    underline: (name: string) => (name === 'underline' ? 'true' : name === 'no-underline' ? 'false' : undefined),
    radius: (name: string) => {
        if (name.startsWith('rounded-[min(var(--control-radius),')) return 'radius-control'
        const match = /^rounded-(control|surface|composer|chip|mini|thumb|xs|sm|md|lg|xl|none|full)$/.exec(name)
        return match === null ? undefined : `radius-${match[1]}`
    },
    radiusMax: (name: string) => /^rounded-\[min\(var\(--control-radius\),(\d+)px\)\]$/.exec(name)?.[1],
    weight: (name: string) => (name in WEIGHTS ? String(WEIGHTS[name]) : /^font-\[number:var\(--([a-z0-9-]+)\)\]$/.exec(name)?.[1]),
    size: (name: string) => {
        const match = /^text-(.+)$/.exec(name)
        if (match === null) return undefined
        if (TEXT.has(match[1])) return match[1]
        return match[1].startsWith('[length:') ? match[1] : undefined
    },
    cursor: (name: string) => /^cursor-([a-z-]+)$/.exec(name)?.[1],
    translateY: (name: string) => (name === 'translate-y-px' ? '1' : lengthOf('translate-y-')(name)),
    height: lengthOf('h-', 'size-'),
    minHeight: lengthOf('min-h-'),
    width: lengthOf('w-', 'size-'),
    minWidth: lengthOf('min-w-'),
    padX: lengthOf('px-'),
    padY: lengthOf('py-'),
    pad: lengthOf('p-'),
    padStart: lengthOf('pl-', 'ps-'),
    padEnd: lengthOf('pr-'),
    gap: lengthOf('gap-'),
    gapX: lengthOf('gap-x-'),
    square: lengthOf('size-'),
} satisfies Record<string, Reader>

/** The ink a piece wears: its own, else the nearest ink around it, else what the page gives (`inherit`). */
function inkOf(where: Where, on: string[]): string {
    // `text-current` passes the ink around it on, as no ink of its own does.
    const own = resolve(where.layers, on, READ.ink)
    if (own !== undefined && own !== 'current') return own
    for (const classes of where.around ?? []) {
        const passed = resolve([classes], on.includes('dark') ? ['dark'] : [], READ.ink)
        if (passed !== undefined && passed !== 'current') return passed
    }
    return 'inherit'
}

/**
 * The text role the classes set: a role's own class, or a size and weight that are a role's (a
 * size with no weight of its own takes the weight around it). Given the role the spec wants, a
 * size that makes it is named by it. A plain size (`text.2xs`, `text.emoji`) is a role of its own,
 * at 400 unless the paint names its weight (`plainWeight`).
 */
function roleOf(where: Where, on: string[], wanted: string, plainWeight = '400'): string {
    const size = resolve(where.layers, on, READ.size)
    if (size === undefined) return 'none'
    const entry = TEXT.get(size)
    if (entry?.weight !== undefined && !size.startsWith('[')) return `text.${size}`
    const weight =
        resolve(where.layers, on, READ.weight) ??
        (where.around ?? []).map((classes) => resolve([classes], [], READ.weight)).find((one) => one !== undefined) ??
        '400'
    const role = wanted.replace(/^text\./, '')
    const target = TEXT.get(role)
    const makes =
        target !== undefined &&
        target.tracking === undefined &&
        target.size === `var(--text-${size})` &&
        target.leading === `var(--text-${size}--line-height)` &&
        (target.weight ?? '400') === weight
    const plain = role === size && target !== undefined && target.weight === undefined && target.tracking === undefined
    return makes || (plain && weight === plainWeight) ? wanted : `text-${size} at ${weight}`
}

// Checks

interface Check {
    key: string
    spec: string
    found: string
    same: boolean
}

const check = (key: string, spec: unknown, found: string | undefined, same?: boolean): Check => {
    const said = typeof spec === 'string' ? spec : JSON.stringify(spec)
    const shown = found ?? 'nothing'
    return { key, spec: said, found: shown, same: same ?? said === shown }
}

/** A color the spec names against the class found: `none` and `inherit` are no class at all, and a parts token's fallback is the theme's. */
function sameColor(spec: string, found: string | undefined): boolean {
    if (spec === 'none') return found === undefined || found === 'none'
    if (spec === 'inherit') return found === undefined || found === 'inherit'
    return spec.split('|')[0] === found
}

const COLOR_KEYS = ['ground', 'edge', 'rule', 'ink', 'placeholder'] as const

/** The color base.css gives every border that names none of its own. */
const BORDER = /\*\s*\{\s*@apply border-([a-z-]+)\s/.exec(STYLES)?.[1]

function colorFound(key: (typeof COLOR_KEYS)[number], where: Where, on: string[]): string | undefined {
    if (key === 'ink') return inkOf(where, on)
    const found =
        key === 'rule'
            ? (resolve(where.layers, on, READ.rule) ?? (resolve(where.layers, on, READ.ruleWidth) === undefined ? undefined : BORDER))
            : key === 'placeholder'
              ? resolve(where.layers, [...on, 'placeholder'], READ.ink)
              : resolve(where.layers, on, READ[key])
    // An edge, ground or rule in currentColor is the piece's own ink where it sets one, else the ink around it.
    const current = found === undefined ? null : /^current(\/\d+)?$/.exec(found)
    if (current === null) return found
    const own = resolve(where.layers, on, READ.ink)
    return own === undefined || own === 'current' ? 'inherit' : `${own}${current[1] ?? ''}`
}

function ringChecks(key: string, ring: Ring, where: Where): Check[] {
    const light = resolve(where.layers, where.on, READ.ringColor)
    const dark = resolve(where.layers, [...where.on, 'dark'], READ.ringColor)
    const checks = [
        {
            ...check(`${key}.color`, ring.color, light),
            same: sameColor(ring.color, light),
        },
        check(`${key}.width`, String(ring.width), resolve(where.layers, where.on, READ.ringWidth)),
    ]
    if (ring.offset !== undefined) {
        checks.push(check(`${key}.offset`, String(ring.offset), resolve(where.layers, where.on, READ.ringOffset)))
        checks.push(check(`${key}.inset`, ring.inset ?? 'outside', resolve(where.layers, where.on, READ.ringInset)))
    }
    if (ring.dark !== undefined || dark !== light) {
        const wanted = ring.dark?.color ?? ring.color
        checks.push({
            ...check(`${key}.color (dark)`, wanted, dark),
            same: sameColor(wanted, dark),
        })
    }
    return checks
}

/** What a paint asks of a piece in one state, against the classes that state picks. */
function paintChecks(key: string, paint: Paint, where: Where): Check[] {
    const checks: Check[] = []
    for (const name of COLOR_KEYS) {
        const wanted = paint[name]
        const light = colorFound(name, where, where.on)
        const dark = colorFound(name, where, [...where.on, 'dark'])
        if (wanted !== undefined)
            checks.push({
                ...check(`${key}.${name}`, wanted, light),
                same: sameColor(wanted, light),
            })
        const wantedDark = paint.dark?.[name] ?? wanted
        if (wantedDark !== undefined && (paint.dark?.[name] !== undefined || dark !== light)) {
            checks.push({
                ...check(`${key}.${name} (dark)`, wantedDark, dark),
                same: sameColor(wantedDark, dark),
            })
        }
    }
    if (paint.mark !== undefined) {
        const found = where.mark === undefined ? undefined : resolve([where.mark], where.on, READ.ink)
        checks.push({
            ...check(`${key}.mark`, paint.mark, found),
            same: sameColor(paint.mark, found),
        })
    }
    if (paint.ring !== undefined) checks.push(...ringChecks(`${key}.ring`, paint.ring, where))
    if (paint.radius !== undefined) checks.push(check(`${key}.radius`, paint.radius, resolve(where.layers, where.on, READ.radius)))
    if (paint.opacity !== undefined)
        checks.push(check(`${key}.opacity`, String(paint.opacity), resolve(where.layers, where.on, READ.opacity)))
    if (paint.underline !== undefined) {
        checks.push(check(`${key}.underline`, String(paint.underline), resolve(where.layers, where.on, READ.underline) ?? 'false'))
    }
    if (paint.weight !== undefined) checks.push(check(`${key}.weight`, String(paint.weight), resolve(where.layers, where.on, READ.weight)))
    if (paint.text !== undefined)
        checks.push(
            check(
                `${key}.text`,
                paint.text,
                roleOf(where, where.on, paint.text, paint.weight === undefined ? undefined : String(paint.weight)),
            ),
        )
    return checks
}

function effectChecks(key: string, effect: Effect, where: Where): Check[] {
    const checks: Check[] = []
    if (effect.opacity !== undefined)
        checks.push(check(`${key}.opacity`, String(effect.opacity), resolve(where.layers, where.on, READ.opacity)))
    if (effect.offsetY !== undefined)
        checks.push(check(`${key}.offsetY`, String(effect.offsetY), resolve(where.layers, where.on, READ.translateY)))
    if (effect.cursor !== undefined) checks.push(check(`${key}.cursor`, effect.cursor, resolve(where.layers, where.on, READ.cursor)))
    if (effect.ring !== undefined) checks.push(...ringChecks(`${key}.ring`, effect.ring, where))
    if (effect.focusable !== undefined && where.focusable !== undefined) {
        checks.push(check(`${key}.focusable`, String(effect.focusable), String(where.focusable)))
    }
    return checks
}

/** Whether a drawn element takes focus. */
const focusable = (element: El | undefined) => element !== undefined && !('disabled' in element.attrs) && element.attrs.tabindex !== '-1'

/** The values a sample fills a word's slots with. */
const FILL: Record<string, string | number> = {
    count: 3,
    past: 1,
    saturation: 70,
    brightness: 85,
    stars: '3.6',
    step: 2,
    steps: 4,
    action: 'Remove',
    from: 1,
    to: 50,
    total: 120,
    done: 2,
    page: 2,
    pages: 5,
    place: 2,
    column: 'Name',
    row: 'nightly-export',
    section: 'General',
    query: 'harbor',
    reason: 'The search timed out',
    property: 'schedule',
    a: 'an',
    expected: 'object',
    values: '"daily", "weekly"',
    value: '"harbor"',
    limit: '1',
    pattern: '^[a-z-]+$',
    format: 'date',
    message: 'Must not be empty',
    language: 'JSON',
    sample: '2026-11-09',
    min: '2026-11-09',
    max: '2026-12-31',
    bound: '2026-11-09',
    lane: 'sync-inventory',
    amount: '+2h',
    label: 'harbor-wide',
    start: '00:00:04:00',
    end: '00:00:09:15',
    at: '00:00:06:00',
    length: '00:00:05:15',
    clip: 'harbor-wide',
    track: 'B-roll',
    item: 'juniper-pan',
    when: 'yesterday',
    distance: '57.7 km',
    bearing: '308°',
    name: 'Patrol 7',
    index: 2,
    across: 50,
    down: 37,
    number: 3,
    title: 'The harbor at dawn',
    panel: 'Runs',
    widget: 'Success rate',
}
const filled = (template: string, values: Record<string, string | number>) =>
    template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? FILL[name]))

// What each part's spec is checked against in sokkel-ui

/**
 * Where a spec word is in sokkel-ui: `OBJECT.key` for a word given as it is, or with what turns a
 * word given as a function into the words; a list where several parts say the same word.
 */
type WordSource = string | [string, (said: never, fill: Record<string, string | number>) => string]

interface Adapter {
    /** The objects that hold the part's English defaults, by name. */
    wordObjects: Record<string, object>
    /** The objects every one of whose words is in the spec. */
    complete: string[]
    words: Record<string, WordSource | WordSource[]>
    /** For each option with `values`, the values the component takes. */
    options: Record<string, readonly string[] | Skip>
    /** Where a size's length is drawn. */
    size: (size: string, key: string) => Where | Skip | undefined
    /** Where a variant or piece is drawn in a state. */
    paint: (group: 'variants' | 'pieces', name: string, state: string) => Where | Skip | undefined
    /** Where a state's effect is drawn. */
    effect: (state: string, piece: string | undefined) => Where | Skip | undefined
    /**
     * For each binding (its keys, then `when`), whether the part handles it: true, or what is found
     * instead. A probe that waits on the page (a menu's parts loading, an effect) answers in a promise.
     */
    keys: Record<string, (() => true | string | Promise<true | string>) | Skip>
    /** Other checks a spec asks of this part, by key. */
    more?: () => Check[] | Promise<Check[]>
}

const keyName = (binding: Spec['keyboard'][number]) => `${binding.keys.join(', ')}${binding.when === undefined ? '' : ` (${binding.when})`}`

/** The keys of a `cva` variant group, read from its source. */
function variantKeys(text: string, group: string): string[] {
    const variants = text.indexOf('variants: {')
    const start = new RegExp(`\\n(\\s+)${group}: \\{`).exec(text.slice(variants))
    if (variants < 0 || start === null) return []
    const indent = start[1]
    const lines = text.slice(variants + start.index + start[0].length).split('\n')
    const keys: string[] = []
    for (const line of lines) {
        if (line.startsWith(`${indent}}`)) break
        const key = new RegExp(`^${indent}    '?([\\w-]+)'?:`).exec(line)
        if (key !== null) keys.push(key[1])
    }
    return keys
}

/** The sources whose named types a prop may take its values from. */
const SOURCES_FOR_TYPES = [
    source('components/shell-context.ts'),
    source('components/Shell.tsx'),
    source('components/PaneTabs.tsx'),
    source('components/TopBar.tsx'),
    source('components/Field.tsx'),
    source('components/Rail.tsx'),
    source('components/StatusLine.tsx'),
    source('components/Section.tsx'),
    source('components/PageState.tsx'),
    source('components/SettingRow.tsx'),
    source('components/CommandPalette.tsx'),
]

/** The string values a prop takes, read from its declaration (or the type it names) in a source: an interface, or a type that adds to another. */
function propValues(text: string, props: string, prop: string): string[] {
    const start = [`export interface ${props}`, `export type ${props} =`].map((head) => text.indexOf(head)).find((at) => at >= 0)
    if (start === undefined) return []
    const body = text.slice(start)
    const declared = new RegExp(`\\n\\s+${prop}\\?: ([^\\n]+)`).exec(body)?.[1] ?? ''
    const named = /^([A-Z]\w*)$/.exec(declared.trim())?.[1]
    const type =
        named === undefined
            ? declared
            : (new RegExp(`export type ${named} = ([^\\n]+)`).exec(
                  SOURCES_FOR_TYPES.find((one) => one.includes(`export type ${named} =`)) ?? '',
              )?.[1] ?? '')
    return [...type.matchAll(/'([^']+)'/g)].map((match) => match[1])
}

// Button

const BUTTON = source('components/ui/button.tsx')
const button = (props: Parameters<typeof Button>[0] = {}) => draw(Button, props, 'Save')
const firstButton = (elements: El[]) => elements.find((element) => element.tag === 'button')

/** The variants a button's state turns on. */
const BUTTON_ON: Record<string, string[]> = {
    rest: [],
    hover: ['hover'],
    focus: ['focus-visible'],
    open: ['aria-expanded'],
    pressed: ['active'],
    invalid: ['aria-invalid'],
    'invalid+focus': ['aria-invalid', 'focus-visible'],
    disabled: ['aria-disabled'],
}

function buttonWhere(elements: El[], state: string): Where | Skip | undefined {
    const element = firstButton(elements)
    if (element === undefined) return undefined
    const on = BUTTON_ON[state]
    if (on === undefined) return skip(`no way to reach ${state} on a button`)
    return {
        layers: [classesOf(element)],
        on,
        around: ancestors(element),
        focusable: focusable(element),
    }
}

const BUTTON_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        variant: variantKeys(BUTTON, 'variant'),
        size: variantKeys(BUTTON, 'size').filter((key) => !key.startsWith('square-')),
    },
    size: (size) => {
        const square = size.startsWith('square-')
        const element = firstButton(button({ size: (square ? size.slice('square-'.length) : size) as never, square }))
        return pieceWhere(element)
    },
    paint: (group, name, state) => {
        if (group === 'pieces') return name === 'container' ? buttonWhere(button(), state) : undefined
        if (name === 'icon-button') {
            const pressed = state === 'pressed'
            return buttonWhere(
                draw(IconButton, {
                    label: 'Edit',
                    pressed: pressed || undefined,
                    children: 'E',
                }),
                pressed ? 'rest' : state,
            )
        }
        if (name === 'destructive-hover') return buttonWhere(button({ destructiveHover: true }), state)
        return buttonWhere(button({ variant: name as never }), state)
    },
    effect: (state) => {
        if (state === 'busy') return buttonWhere(button({ busy: true }), 'disabled')
        if (state === 'disabled') return buttonWhere(button({ reason: 'Nothing to save' }), 'disabled')
        return buttonWhere(button(), state)
    },
    keys: {
        Tab: () => {
            const busy = focusable(firstButton(button({ busy: true })))
            const reasoned = focusable(firstButton(button({ reason: 'Nothing to save' })))
            const disabled = focusable(firstButton(button({ disabled: true })))
            return busy && reasoned && !disabled
                ? true
                : `focusable busy ${String(busy)}, with a reason ${String(reasoned)}, disabled ${String(disabled)}`
        },
        'Enter (enabled and not busy)': () => (firstButton(button()) !== undefined ? true : 'not a native button'),
        'Space (enabled and not busy)': () => (firstButton(button()) !== undefined ? true : 'not a native button'),
        Focus: skip('the tooltip opens on focus in a browser; nothing on the server shows it'),
    },
}

// Text field

const TEXT_FIELD = source('components/TextField.tsx')
const field = (props: Partial<Parameters<typeof TextField>[0]> = {}) => draw(TextField, { id: 'name', label: 'Name', ...props })
const REFUSED = { error: 'Use letters and digits' }
/** What a one-line text field with `onEnter` and `onEscape` hears when the key is pressed in its input. */
const fieldHears = (key: string) => {
    const said: string[] = []
    const props = { id: 'name', label: 'Name', onEnter: () => said.push('enter'), onEscape: () => said.push('escape') }
    live(createElement(TextField, props), (box) => press(box.querySelector('input'), key))
    return said.join(' ')
}
/** Whether a press on a field's label focuses a control a label cannot name natively, such as a picker's face. */
const labelFocuses = () =>
    live(
        createElement(Field, { id: 'when', label: 'When', children: createElement('div', { id: 'when', role: 'combobox', tabIndex: 0 }) }),
        (box) => {
            act(() => box.querySelector('label')?.click())
            return document.activeElement === box.querySelector('#when')
        },
    )
const WARNED = {
    issues: [{ tone: 'warning' as const, text: 'Longer than most' }],
}
const byText = (elements: El[], tag: string, text: string) =>
    elements.find((element) => element.tag === tag && element.text === text && !classesOf(element).includes('sr-only'))

/** The state's drawing and the variants it turns on, for the control and the issue mark. */
const FIELD_STATES: Record<string, { props: Partial<Parameters<typeof TextField>[0]>; on: string[] }> = {
    rest: { props: {}, on: [] },
    hover: { props: {}, on: ['hover'] },
    focus: { props: {}, on: ['focus-visible'] },
    disabled: { props: { disabled: true }, on: ['disabled'] },
    invalid: { props: REFUSED, on: ['aria-invalid'] },
    'invalid+focus': { props: REFUSED, on: ['aria-invalid', 'focus-visible'] },
    warning: { props: WARNED, on: [] },
    'warning+focus': { props: WARNED, on: ['focus-visible'] },
    issueOpen: { props: REFUSED, on: ['data-popup-open'] },
}

function controlWhere(state: string, multiline = false): Where | Skip | undefined {
    const reached = FIELD_STATES[state]
    if (reached === undefined) return skip(`no way to reach ${state} on a text field`)
    const elements = field({ ...reached.props, multiline })
    const control = elements.find((element) => element.attrs['data-slot'] === (multiline ? 'textarea' : 'input'))
    if (control === undefined) return undefined
    return {
        layers: [classesOf(control), classesOf(control.parent)],
        on: reached.on,
        around: ancestors(control),
        focusable: focusable(control),
    }
}

function markWhere(state: string): Where | Skip | undefined {
    const reached = FIELD_STATES[state]
    if (reached === undefined) return skip(`no way to reach ${state} on the issue mark`)
    // The mark is drawn only with an issue: a refusal, unless the state is the warning's.
    const mark = field(state === 'warning' ? WARNED : REFUSED).find((element) => element.attrs['aria-haspopup'] === 'dialog')
    return mark === undefined ? undefined : { layers: [classesOf(mark)], on: reached.on, around: ancestors(mark) }
}

function pieceWhere(element: El | undefined, on: string[] = []): Where | undefined {
    return element === undefined ? undefined : { layers: [classesOf(element)], on, around: ancestors(element) }
}

const TEXT_FIELD_ADAPTER: Adapter = {
    wordObjects: { FIELD_WORDS },
    complete: ['FIELD_WORDS'],
    words: {
        required: 'FIELD_WORDS.required',
        issueCritical: 'FIELD_WORDS.issueCritical',
        issueWarning: 'FIELD_WORDS.issueWarning',
        errors: [
            'IssueCount.errors',
            (_: never, fill) => draw(IssueCount, { critical: Number(fill.count), list: [] })[0]?.attrs['aria-label'] ?? '',
        ],
        warnings: [
            'IssueCount.warnings',
            (_: never, fill) =>
                draw(IssueCount, {
                    critical: 0,
                    warning: Number(fill.count),
                    list: [],
                })[0]?.attrs['aria-label'] ?? '',
        ],
    },
    options: {
        requiredMark: propValues(TEXT_FIELD, 'TextFieldProps', 'requiredMark'),
        issuePlacement: propValues(source('components/Field.tsx'), 'FieldProps', 'issuePlacement'),
    },
    size: (size) => {
        const where = controlWhere('rest', size === 'multiline')
        return isSkip(where) || where === undefined ? where : { ...where, layers: [where.layers[0]] }
    },
    paint: (_, name, state) => {
        if (name === 'control') return controlWhere(state)
        if (name === 'issueMark') return markWhere(state)
        if (name === 'issueLine') {
            // issuePlacement="below": the issue's line under the control, in its tone's ink.
            const tone = state === 'warning' ? 'warning' : 'critical'
            const drawn = field({ issues: [{ tone, text: 'Use letters and digits' }], issuePlacement: 'below' })
            const line = drawn.find((element) => element.tag === 'p' && classesOf(element).includes(`text-${tone}-ink`))
            // Its size comes from the block under the control, which the lines share with help and fallback.
            let block = line?.parent
            while (block !== undefined && !classesOf(block).includes('text-help')) block = block.parent
            return line === undefined ? undefined : { layers: [classesOf(block), classesOf(line)], on: [], around: ancestors(line) }
        }
        if (state !== 'rest') return skip(`no state of its own on ${name}`)
        if (name === 'spinner') return pieceWhere(field({ busy: true }).find((element) => element.attrs['data-slot'] === 'field-busy'))
        if (name === 'label') return pieceWhere(field().find((element) => element.attrs['data-slot'] === 'label'))
        if (name === 'requiredStar') return pieceWhere(byText(field({ required: true }), 'span', '*'))
        if (name === 'requiredWord')
            return pieceWhere(byText(field({ required: true, requiredMark: 'word' }), 'span', FIELD_WORDS.required))
        if (name === 'hint') return pieceWhere(byText(field({ hint: 'ms' }), 'span', 'ms'))
        if (name === 'description')
            return pieceWhere(field({ description: 'What it asks' }).find((element) => element.attrs.id === 'name-description'))
        if (name === 'help') return pieceWhere(field({ help: 'How to answer' }).find((element) => element.attrs.id === 'name-help')?.parent)
        if (name === 'fallback')
            return pieceWhere(field({ fallback: 'Default is 30' }).find((element) => element.attrs.id === 'name-fallback')?.parent)
        if (name === 'issuePopover') {
            // The popover opens in a portal, which a server drawing leaves out: its classes are read from the sources.
            const popup = literalAfter(source('components/ui/popover.tsx'), 'data-slot="popover-content"')
            const own = literalAfter(source('components/IssueMark.tsx'), 'initialFocus={false}')
            return { layers: [POPUP_LOOK, popup, own], on: [] }
        }
        return undefined
    },
    effect: (state) => controlWhere(state),
    keys: {
        Tab: () => {
            const elements = field(REFUSED)
            const control = elements.find((element) => element.tag === 'input')
            const mark = elements.find((element) => element.attrs['aria-haspopup'] === 'dialog')
            return focusable(control) && focusable(mark) ? true : 'the control or the mark is out of the tab order'
        },
        'Enter (a one-line input with onEnter)': () => (fieldHears('Enter') === 'enter' ? true : 'no Enter handled for onEnter'),
        'Escape (a one-line input with onEscape)': () => (fieldHears('Escape') === 'escape' ? true : 'no Escape handled for onEscape'),
        'Enter, Space (the mark has focus)': () =>
            field(REFUSED).find((element) => element.attrs['aria-haspopup'] === 'dialog')?.tag === 'button'
                ? true
                : 'the mark is not a native button',
        'Escape (the popover is open)': skip("Base UI's popover closes on Escape in a browser; the server draws it closed"),
        'Click label': () => (labelFocuses() ? true : 'no press on the label focuses the control'),
    },
}

// Table

interface Job {
    id: string
    name: string
    state: string
}

const JOBS: Job[] = [
    { id: 'nightly-export', name: 'nightly-export', state: 'succeeded' },
    { id: 'sync-inventory', name: 'sync-inventory', state: 'failed' },
    { id: 'rebuild-index', name: 'rebuild-index', state: 'running' },
]
const COLUMNS: DataColumn<Job>[] = [
    {
        id: 'name',
        header: 'Name',
        width: 'minmax(12rem,1fr)',
        cell: (job) => job.name,
        sortValue: (job) => job.name,
    },
    { id: 'state', header: 'State', width: '8rem', cell: (job) => job.state },
]
const DATA_TABLE = source('components/DataTable.tsx')
const table = (props: Partial<DataTableProps<Job>> = {}) =>
    draw(DataTable<Job>, {
        columns: COLUMNS,
        rows: JOBS,
        rowKey: (job) => job.id,
        ...props,
    } as DataTableProps<Job>)
const rowOf = (elements: El[], key = JOBS[0].id) => elements.find((element) => element.attrs['data-row'] === key)
const FIRST = new Set([JOBS[0].id])
/** Rows drawn as cards: a box this wide stacks below the widest a server drawing assumes. */
const STACKED: Partial<DataTableProps<Job>> = {
    stackBelow: 5000,
    minWidth: 'auto',
}

const HOVER = ['hover', 'group-hover/row', 'group-hover/card']
const ACTIVE_FOCUS = ['group-focus-visible/table', 'data-active']

function tableRow(state: string): Where | Skip | undefined {
    const reached: Record<string, [Partial<DataTableProps<Job>>, string[]]> = {
        rest: [{}, []],
        hover: [{}, HOVER],
        selected: [{ selectable: true, defaultSelected: FIRST }, []],
        opened: [{ onOpen: () => undefined, opened: (job) => job.id === JOBS[0].id }, []],
        'selected+hover': [{ selectable: true, defaultSelected: FIRST }, HOVER],
        'active+focus': [{}, ACTIVE_FOCUS],
        toneCritical: [{ rowTone: () => 'critical' }, []],
        toneWarning: [{ rowTone: () => 'warning' }, []],
        muted: [{ rowTone: () => 'muted' }, []],
    }
    const [props, on] = reached[state] ?? []
    if (props === undefined || on === undefined) return skip(`no way to reach ${state} on a row`)
    const row = rowOf(table(props))
    return row === undefined ? undefined : { layers: [classesOf(row)], on, around: ancestors(row) }
}

function tableCard(state: string): Where | Skip | undefined {
    const reached: Record<string, [Partial<DataTableProps<Job>>, string[]]> = {
        rest: [{}, []],
        hover: [{}, HOVER],
        selected: [{ selectable: true, defaultSelected: FIRST }, []],
        opened: [{ onOpen: () => undefined, opened: (job) => job.id === JOBS[0].id }, []],
        'active+focus': [{}, ACTIVE_FOCUS],
        toneCritical: [{ rowTone: () => 'critical' }, []],
        toneWarning: [{ rowTone: () => 'warning' }, []],
    }
    const [props, on] = reached[state] ?? []
    if (props === undefined || on === undefined) return skip(`no way to reach ${state} on a card`)
    const elements = table({ ...STACKED, ...props })
    const card = elements.find((element) => element.attrs.role === 'row' && classesOf(element).includes('group/card'))
    const face = elements.find((element) => element.parent === card)
    if (card === undefined || face === undefined) return undefined
    return {
        layers: [classesOf(card), classesOf(face)],
        on,
        around: ancestors(card),
    }
}

const TABLE_ADAPTER: Adapter = {
    wordObjects: { DATA_TABLE_WORDS, ISSUE_WORDS, PAGE_STATE_WORDS },
    complete: ['DATA_TABLE_WORDS'],
    words: {
        columns: 'DATA_TABLE_WORDS.columns',
        actions: 'DATA_TABLE_WORDS.actions',
        tableView: 'DATA_TABLE_WORDS.tableView',
        gridView: 'DATA_TABLE_WORDS.gridView',
        sort: 'DATA_TABLE_WORDS.sort',
        unsorted: 'DATA_TABLE_WORDS.unsorted',
        ascending: 'DATA_TABLE_WORDS.ascending',
        descending: 'DATA_TABLE_WORDS.descending',
        rows: ['DATA_TABLE_WORDS.rows', (said: (count: number) => string, fill) => said(Number(fill.count))],
        loaded: ['DATA_TABLE_WORDS.loaded', (said: (count: number) => string, fill) => said(Number(fill.count))],
        range: [
            'DATA_TABLE_WORDS.range',
            (said: (from: number, to: number, total: number) => string, fill) =>
                said(Number(fill.from), Number(fill.to), Number(fill.total)),
        ],
        page: [
            'DATA_TABLE_WORDS.page',
            (said: (page: number, pages: number) => string, fill) => said(Number(fill.page), Number(fill.pages)),
        ],
        perPage: 'DATA_TABLE_WORDS.perPage',
        firstPage: 'DATA_TABLE_WORDS.firstPage',
        previousPage: 'DATA_TABLE_WORDS.previousPage',
        nextPage: 'DATA_TABLE_WORDS.nextPage',
        lastPage: 'DATA_TABLE_WORDS.lastPage',
        selected: ['DATA_TABLE_WORDS.selected', (said: (count: number) => string, fill) => said(Number(fill.count))],
        clear: 'DATA_TABLE_WORDS.clear',
        selection: 'DATA_TABLE_WORDS.selection',
        selectAll: 'DATA_TABLE_WORDS.selectAll',
        selectEvery: ['DATA_TABLE_WORDS.selectEvery', (said: (count: number) => string, fill) => said(Number(fill.count))],
        allSelected: ['DATA_TABLE_WORDS.allSelected', (said: (count: number) => string, fill) => said(Number(fill.count))],
        selectRow: 'DATA_TABLE_WORDS.selectRow',
        expand: 'DATA_TABLE_WORDS.expand',
        collapse: 'DATA_TABLE_WORDS.collapse',
        loadMore: ['DATA_TABLE_WORDS.loadMore', (said: (count: number | undefined) => string) => said(undefined)],
        loadMoreCount: ['DATA_TABLE_WORDS.loadMore', (said: (count: number | undefined) => string, fill) => said(Number(fill.count))],
        loadingChildren: 'DATA_TABLE_WORDS.loadingChildren',
        resize: ['DATA_TABLE_WORDS.resize', (said: (column: string) => string, fill) => said(String(fill.column))],
        moveUp: ['DATA_TABLE_WORDS.moveUp', (said: (column: string) => string, fill) => said(String(fill.column))],
        moveDown: ['DATA_TABLE_WORDS.moveDown', (said: (column: string) => string, fill) => said(String(fill.column))],
        empty: 'DATA_TABLE_WORDS.empty',
        selectGroup: 'DATA_TABLE_WORDS.selectGroup',
        showGroup: ['DATA_TABLE_WORDS.foldGroup', (said: (folded: boolean) => string) => said(true)],
        hideGroup: ['DATA_TABLE_WORDS.foldGroup', (said: (folded: boolean) => string) => said(false)],
        groupCount: ['DATA_TABLE_WORDS.groupCount', (said: (count: number) => string, fill) => said(Number(fill.count))],
        saving: 'DATA_TABLE_WORDS.saving',
        saveFailed: 'DATA_TABLE_WORDS.saveFailed',
        notNumber: 'DATA_TABLE_WORDS.notNumber',
        moveRow: ['DATA_TABLE_WORDS.moveRow', (said: (row: string) => string, fill) => said(String(fill.row))],
        rowMoved: [
            'DATA_TABLE_WORDS.rowMoved',
            (said: (row: string, place: number, count: number) => string, fill) =>
                said(String(fill.row), Number(fill.place), Number(fill.count)),
        ],
        issueCritical: 'ISSUE_WORDS.issueCritical',
        issueWarning: 'ISSUE_WORDS.issueWarning',
        refused: 'PAGE_STATE_WORDS.refused',
        missing: 'PAGE_STATE_WORDS.missing',
        unreachable: 'PAGE_STATE_WORDS.unreachable',
        retry: 'PAGE_STATE_WORDS.retry',
    },
    options: {
        variant: propValues(DATA_TABLE, 'DataTableProps', 'variant'),
        paging: propValues(DATA_TABLE, 'DataTableProps', 'paging'),
        loadMore: propValues(DATA_TABLE, 'DataTableProps', 'loadMore'),
        stackLayout: propValues(DATA_TABLE, 'DataTableProps', 'stackLayout'),
        rowHeight: propValues(DATA_TABLE, 'DataTableProps', 'rowHeight'),
        cellFocus: [
            ...(/export type CellFocus = ([^\n]+)/.exec(source('components/table-editing.tsx'))?.[1] ?? '').matchAll(/'([^']+)'/g),
        ].map((match) => match[1]),
    },
    size: (size, key) => {
        const elements = table(size === 'list' ? { variant: 'list' } : {})
        const row = rowOf(elements)
        if (key === 'radius') return pieceWhere(elements[0])
        if (key === 'padX' && size === 'table') return pieceWhere(elements.find((element) => element.parent === row))
        return pieceWhere(row)
    },
    paint: (_, name, state) => {
        if (name === 'row') return tableRow(state)
        if (name === 'card') return tableCard(state)
        if (name === 'frame') return state === 'rest' ? pieceWhere(table()[0]) : skip(`no state of its own on the frame`)
        if (name === 'head') {
            const elements = table(state === 'sorted' ? { defaultSort: { column: 'name', direction: 'asc' } } : {})
            const head = elements.find((element) => element.attrs.role === 'row' && element.attrs['aria-rowindex'] === '1')
            const sorter = elements.find((element) => element.tag === 'button' && element.parent?.attrs.role === 'columnheader')
            if (head === undefined) return undefined
            // The head the keys chose takes the focus on its sorter, which wears the button's focus look.
            const on = state === 'hover' ? ['hover'] : state === 'headActive+focus' ? ['focus-visible'] : []
            return {
                layers: [classesOf(head), ...(state === 'rest' ? [] : [classesOf(sorter)])],
                on,
                around: ancestors(head),
            }
        }
        if (name === 'groupHead') {
            const elements = table({ groupBy: (job: Job) => job.state })
            return pieceWhere(elements.find((element) => element.attrs.role === 'row' && element.attrs['data-group'] !== undefined))
        }
        if (name === 'cardDetail') {
            const elements = table({
                ...STACKED,
                detail: () => 'Ran in 4 minutes',
                defaultExpanded: FIRST,
            })
            return pieceWhere(
                elements.find((element) => element.text === 'Ran in 4 minutes' && classesOf(element).includes('rounded-surface')),
            )
        }
        if (name === 'placeholder')
            return pieceWhere(table({ rows: [], loading: true }).find((element) => element.attrs['data-slot'] === 'skeleton'))
        if (name === 'empty') return pieceWhere(byText(table({ rows: [] }), 'p', DATA_TABLE_WORDS.empty))
        if (name === 'failure') {
            if (state === 'rest') return skip('not drawn at rest')
            const elements = table({
                error: 'The read timed out',
                onRetry: () => undefined,
            })
            const state_ = elements.find((element) => element.attrs['data-slot'] === 'page-state')
            if (state_ === undefined) return undefined
            const mark = elements.find((element) => element.tag === 'svg' && element.parent === state_)
            return {
                layers: [classesOf(state_)],
                on: [],
                around: ancestors(state_),
                mark: classesOf(mark),
            }
        }
        if (name === 'dropLine') {
            // Drawn only while a row is dragged, which a server drawing never is: its classes are read from the source.
            return {
                layers: [literalAfter(DATA_TABLE, 'function RowLine', 'className={cn(')],
                on: [],
            }
        }
        return undefined
    },
    effect: () => skip('the table states no effects'),
    keys: {
        Tab: () =>
            table().find((element) => element.attrs.role === 'grid')?.attrs.tabindex === '0' ? true : 'the grid is not one tab stop',
        'ArrowDown, ArrowUp': () => moves(['ArrowDown', 'ArrowUp']),
        'PageDown, PageUp': () => moves(['PageDown', 'PageUp']),
        'Home, End': () => moves(['Home', 'End']),
        'Space (selectable, or onOpen)': () => moves(["' '"]),
        Enter: () => moves(['Enter']),
        ArrowRight: () => moves(['ArrowRight']),
        ArrowLeft: () => moves(['ArrowLeft']),
        'Alt+ArrowUp, Alt+ArrowDown (onReorder, rows drawn as given)': () =>
            tableReorders() === '0>1 1>0' ? true : 'no Alt with the arrows',
        'Shift+Click (selectable)': () =>
            tableChooses({ metaKey: true }, { shiftKey: true }) === 'nightly-export | nightly-export sync-inventory rebuild-index'
                ? true
                : 'no range on Shift and a press',
        'Mod+Click (selectable)': () =>
            tableChooses({ metaKey: true }, { ctrlKey: true }) === 'nightly-export | nightly-export rebuild-index'
                ? true
                : 'no row on Ctrl or Cmd and a press',
        'ArrowLeft, ArrowRight, Enter (a handle has focus)': () =>
            handleHears('ArrowRight') === '216' && handleHears('ArrowLeft') === '184' && handleHears('Enter') === 'reset'
                ? true
                : 'the handle misses a key',
        'ArrowUp (the table view, a sortable head drawn)': () =>
            headEntered(['name', 'state'], 'state') === 'state' &&
            headEntered(['name', 'state'], undefined) === 'name' &&
            inHeads(undefined, ['ArrowUp']).focus === 'name' &&
            inHeads('state', ['ArrowUp']).focus === 'state'
                ? true
                : 'Up from the first row does not enter the head row on the sorted head, else the first',
        'ArrowLeft, ArrowRight (in the head row)': () => {
            const left = headStep(['name', 'state', 'took'], 'state', 'ArrowLeft')
            const right = headStep(['name', 'state', 'took'], 'took', 'ArrowRight')
            return JSON.stringify([left, right]) === JSON.stringify([{ head: 'name' }, { head: 'took' }])
                ? true
                : `the arrows choose ${JSON.stringify([left, right])}`
        },
        'Enter, Space (in the head row)': () =>
            JSON.stringify(['Enter', ' '].map((key) => headStep(['name', 'state'], 'state', key))) ===
                JSON.stringify([{ sort: 'state' }, { sort: 'state' }]) &&
            inHeads(undefined, ['ArrowUp', 'ArrowRight', 'Enter']).sorted === 'state asc' &&
            inHeads('state', ['ArrowUp', ' ']).sorted === 'state desc'
                ? true
                : "Enter or Space in the head row does not turn the head's order",
        'ArrowDown (in the head row)': () =>
            headStep(['name', 'state'], 'state', 'ArrowDown') === 'rows' &&
            JSON.stringify(inHeads(undefined, ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowDown'])) ===
                JSON.stringify({ focus: 'grid', active: 'nightly-export' })
                ? true
                : 'Down in the head row does not go back to the first row',
        'Enter, F2, a character (editing)': () => {
            const editing = source('components/table-editing.tsx')
            // A typed character opening the editor is a press a browser makes; Enter and F2 are read here.
            return /\bF2: /.test(editing) && /Enter/.test(editing) ? true : 'the editor misses Enter or F2'
        },
    },
}

/**
 * The selections a selectable table hands out when its first row is pressed with `first` held,
 * then its last with `last` held, each as the keys it holds.
 */
function tableChooses(first: MouseEventInit, last: MouseEventInit): string {
    const said: string[] = []
    const props = {
        columns: COLUMNS,
        rows: JOBS,
        rowKey: (job: Job) => job.id,
        selectable: true,
        onSelectedChange: (chosen: ReadonlySet<string>) => said.push([...chosen].join(' ')),
    }
    live(createElement(DataTable<Job>, props), (box) => {
        const pressRow = (key: string, init: MouseEventInit) =>
            act(() => {
                box.querySelector(`[data-row="${key}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }))
            })
        pressRow(JOBS[0].id, first)
        pressRow(JOBS[2].id, last)
    })
    return said.join(' | ')
}

/** Columns that both sort, for the head row's keys. */
const SORTING: DataColumn<Job>[] = [COLUMNS[0], { ...COLUMNS[1], sortValue: (job) => job.state }]

/**
 * Where the keys are after pressing each key in a table whose heads both sort, sorted at first by
 * `by`: the head whose button has the focus, or the grid and its active row; and the last order
 * the table handed out.
 */
function inHeads(by: string | undefined, keys: string[]): { focus?: string; active?: string; sorted?: string } {
    let sorted: string | undefined
    const props = {
        columns: SORTING,
        rows: JOBS,
        rowKey: (job: Job) => job.id,
        defaultSort: by === undefined ? null : { column: by, direction: 'asc' as const },
        onSortChange: (next: { column: string; direction: string } | null) => {
            sorted = next === null ? 'none' : `${next.column} ${next.direction}`
        },
    }
    return live(createElement(DataTable<Job>, props), (box) => {
        const grid = box.querySelector<HTMLElement>('[role="grid"]')
        grid?.focus()
        for (const key of keys) press(document.activeElement, key)
        const focused = document.activeElement
        const head = focused?.closest('[role="columnheader"]')?.getAttribute('data-track') ?? undefined
        const active = box.querySelector('[data-active]')?.getAttribute('data-row') ?? undefined
        const focus = head ?? (focused === grid ? 'grid' : undefined)
        return {
            ...(focus === undefined ? {} : { focus }),
            ...(active === undefined ? {} : { active }),
            ...(sorted === undefined ? {} : { sorted }),
        }
    })
}

/** Whether the table's key map moves on each key. */
/**
 * The moves a table with `onReorder` asks for, each as `from>to`, when Down makes the first row
 * active and Alt and Down are pressed, then Down makes the second active and Alt and Up are pressed.
 */
function tableReorders(): string {
    const said: string[] = []
    const props = {
        columns: COLUMNS,
        rows: JOBS,
        rowKey: (job: Job) => job.id,
        onReorder: (from: number, to: number) => said.push(`${from}>${to}`),
    }
    live(createElement(DataTable<Job>, props), (box) => {
        const grid = box.querySelector('[role="grid"]')
        press(grid, 'ArrowDown')
        press(grid, 'ArrowDown', { altKey: true })
        press(grid, 'ArrowDown')
        press(grid, 'ArrowUp', { altKey: true })
    })
    return said.join(' ')
}

function moves(keys: string[]): true | string {
    const map = DATA_TABLE.slice(
        DATA_TABLE.indexOf('const moves: Record<string, () => void> = {'),
        DATA_TABLE.indexOf('const move = moves[event.key]'),
    )
    const missing = keys.filter((key) => !new RegExp(`\\n\\s+${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}: \\(\\) =>`).test(map))
    return missing.length === 0 ? true : `no ${missing.join(', ')} in the table's key map`
}

// What a part's layout gives, against what its classes or its source show

/** A layout length as the spec gives it, bare or with a note. */
function layoutValue(spec: Spec | undefined, key: string): string {
    const given = spec?.layout?.[key]
    const value = typeof given === 'object' && given !== null && 'value' in given ? given.value : given
    return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

/** One check per layout key the reader knows; a key it does not know fails, so none passes in silence. */
function layoutChecks(id: string, readers: Record<string, () => string | undefined>): Check[] {
    const spec = SPECS.get(id)
    return Object.keys(spec?.layout ?? {}).map((key) => {
        const read = readers[key] as (() => string | undefined) | undefined
        return check(`layout.${key}`, layoutValue(spec, key), read === undefined ? 'a layout length parts.test cannot read' : read())
    })
}

/** The first match's group in a source, as a number of px: a spacing step, a rem or a plain number. */
const numberIn = (text: string, pattern: RegExp, unit: 'px' | 'step' | 'rem' = 'px') => {
    const found = pattern.exec(text)?.[1]
    if (found === undefined) return undefined
    return String(Number(found) * (unit === 'step' ? 4 : unit === 'rem' ? 16 : 1))
}

/** The motion token a `duration-<name>` class in a source names (`duration-fast` is motion-fast), or a plain number of ms. */
const durationIn = (text: string, pattern: RegExp) => {
    const found = pattern.exec(text)?.[1]
    if (found === undefined) return undefined
    return /^\d+$/.test(found) ? found : `motion-${found}`
}

/** A class's length on an element, read with one of the length readers. */
const lengthOn = (element: El | undefined, read: Reader) => (element === undefined ? undefined : resolve([classesOf(element)], [], read))

/** Whether an element stands inside another. */
function within(element: El, root: El): boolean {
    for (let up = element.parent; up !== undefined; up = up.parent) if (up === root) return true
    return false
}

/** The icon an element draws: its first svg. */
const iconOf = (elements: El[], element: El | undefined) =>
    element === undefined ? undefined : elements.find((one) => one.tag === 'svg' && within(one, element))

/** The variants each state of a frame part turns on; a state a drawing reaches turns none on. */
const FRAME_ON: Record<string, string[]> = {
    hover: ['hover', 'group-hover/entry', 'group-hover/handle'],
    focus: ['focus-visible', 'group-focus-visible/handle'],
    dragging: ['group-data-dragging/handle'],
    open: ['data-popup-open', 'group-data-popup-open/entry'],
    phone: ['max-md'],
}
const frameOn = (state: string) => state.split('+').flatMap((one) => FRAME_ON[one] ?? [])

function at(element: El | undefined, state = 'rest'): Where | undefined {
    return element === undefined
        ? undefined
        : {
              layers: [classesOf(element)],
              on: frameOn(state),
              around: ancestors(element),
          }
}

/** A value made the first time it is asked for, and kept. */
function once<T>(make: () => T): () => T {
    let made: { value: T } | undefined
    return () => (made ??= { value: make() }).value
}

// Rail

/** The collapsed rail's tooltip: the library's own box, when the rail draws its tips with `TooltipContent`. */
const railTip = () => (/function Tip\([\s\S]*?<TooltipContent side="right"/.test(RAIL) ? TOOLTIP_BOX : '')

const RAIL = source('components/Rail.tsx')
/**
 * What a resize handle sized 200 between 100 and 400 asks for when a key is pressed on it: the size
 * it sends, `reset`, `expand` for a collapsed panel's edge (`onExpand`), or nothing.
 */
function handleHears(key: string, props: Partial<ResizeHandleProps> = {}): string {
    const said: string[] = []
    const handle: ResizeHandleProps = {
        target: { current: null },
        size: 200,
        min: 100,
        max: 400,
        label: 'Width',
        onSize: (size) => said.push(String(size)),
        onReset: () => said.push('reset'),
        ...props,
    }
    live(createElement(ResizeHandle, handle), (box) => press(box.querySelector('[role="separator"]'), key))
    return said.join(' ')
}
/** The step an arrow moves a resize handle by, in pixels. */
const handleStep = () => String(Number(handleHears('ArrowRight')) - 200)
/** Whether the edge's keys hold: the arrows step it, Home and End send it to its limits, Enter puts it back. */
const handleKeys = () =>
    handleHears('ArrowRight') === '216' &&
    handleHears('ArrowLeft') === '184' &&
    handleHears('Home') === '100' &&
    handleHears('End') === '400' &&
    handleHears('Enter') === 'reset'

const PLACES: RailGroup[] = [
    {
        id: 'operate',
        title: 'Operate',
        entries: [
            {
                id: 'runs',
                label: 'Runs',
                icon: Play,
                href: '#/runs',
                active: true,
                count: 3,
            },
            {
                id: 'schedules',
                label: 'Schedules',
                icon: CalendarClock,
                href: '#/schedules',
            },
        ],
    },
    {
        id: 'build',
        title: 'Build',
        entries: [
            {
                id: 'jobs',
                label: 'Jobs',
                icon: Workflow,
                href: '#/jobs',
                unread: true,
            },
            {
                id: 'services',
                label: 'Services',
                icon: Server,
                href: '#/services',
                entries: [
                    { id: 'api', label: 'api', href: '#/services/api' },
                    { id: 'worker', label: 'worker', href: '#/services/worker' },
                ],
            },
            {
                id: 'projects',
                label: 'Projects',
                icon: Folder,
                entries: [
                    { id: 'harbor', label: 'harbor', href: '#/projects/harbor' },
                    { id: 'juniper', label: 'juniper', href: '#/projects/juniper' },
                ],
            },
        ],
    },
]
/** Places with a line under each label, the active one among them. */
const DESCRIBED: RailGroup[] = [
    {
        id: 'places',
        entries: [
            {
                id: 'runs',
                label: 'Runs',
                description: 'Every run, newest first',
                icon: Play,
                href: '#/runs',
                active: true,
            },
            {
                id: 'schedules',
                label: 'Schedules',
                description: 'When each job starts',
                icon: CalendarClock,
                href: '#/schedules',
            },
        ],
    },
]
/** A parent with a page of its own, unfolded over the active entry. */
/** A rail whose Files press is on beside Runs, the place shown. */
const PRESSED: RailGroup[] = [
    {
        id: 'mixed',
        entries: [
            { id: 'runs', label: 'Runs', icon: Play, href: '#/runs', active: true },
            { id: 'files', label: 'Files', icon: Files, onSelect: () => undefined, active: true },
        ],
    },
]

const HOLDING: RailGroup[] = [
    {
        id: 'build',
        entries: [
            {
                id: 'services',
                label: 'Services',
                icon: Server,
                href: '#/services',
                entries: [
                    { id: 'api', label: 'api', href: '#/services/api', active: true },
                    { id: 'worker', label: 'worker', href: '#/services/worker' },
                ],
            },
        ],
    },
]

/** The places with their titles as written, at the label's size. */
const SENTENCE: RailGroup[] = PLACES.map((group) => ({ ...group, titleStyle: 'sentence' }))

/** A folder with a page of its own, unfolded: its icon the open one, and the button that folds it. */
const FOLDERS: RailGroup[] = [
    {
        id: 'projects',
        entries: [
            {
                id: 'harbor',
                label: 'harbor',
                icon: Folder,
                openIcon: FolderOpen,
                href: '#/harbor',
                entries: [{ id: 'export', label: 'nightly-export', href: '#/harbor/export' }],
            },
        ],
    },
]

/** Every place with a menu of one item. */
const railMenu = () => [{ id: 'delete', label: 'Delete', onSelect: () => undefined }]

const rail = (props: Partial<RailProps> = {}) =>
    draw(Rail, {
        name: 'Tidevann',
        mark: 'T',
        markHref: '#/',
        groups: PLACES,
        onCollapsedChange: () => undefined,
        foot: 'ada',
        ...props,
    })
/** A rail with the places drawn in the page, its box handed to `look`. */
const liveRail = <T>(props: Partial<RailProps>, look: (box: HTMLElement) => T) =>
    live(
        createElement(Rail, { name: 'Tidevann', mark: 'T', markHref: '#/', groups: PLACES, onCollapsedChange: () => undefined, ...props }),
        look,
    )
/** The expanded rail's Projects parent: the button that folds it. */
const railParent = (box: HTMLElement) =>
    [...box.querySelectorAll('button[aria-expanded]')].find((button) => button.textContent?.startsWith('Projects'))
/**
 * The moves a rail group with `onReorder`, inside `RailDrops`, asks for when Alt and Down are pressed
 * on its first entry and Alt and Up on its second, each as `from>to`.
 */
function railReorders(): string {
    const said: string[] = []
    const groups = [{ ...PLACES[0], onReorder: (from: number, to: number) => said.push(`${from}>${to}`) }]
    const entry = (box: HTMLElement, id: string) => box.querySelector(`[data-rail-entry="${id}"] a`)
    live(
        createElement(RailDrops, null, createElement(Rail, { name: 'Tidevann', mark: 'T', groups, onCollapsedChange: () => undefined })),
        (box) => {
            press(entry(box, 'runs'), 'ArrowDown', { altKey: true })
            press(entry(box, 'runs'), 'ArrowDown')
            press(entry(box, 'schedules'), 'ArrowUp', { altKey: true })
        },
    )
    return said.join(' ')
}
/** The drawings most checks read, each made once. */
const RAILS = once(() => ({
    expanded: rail(),
    collapsed: rail({ collapsed: true }),
    strip: rail({ variant: 'strip' }),
}))
/** An expanded entry's row, by its label: the row that draws the start bar. */
const railRow = (elements: El[], label: string) =>
    elements.find((element) => classesOf(element).includes('border-l-2') && element.text.startsWith(label))
/** A collapsed rail's entry, named by its label: a link, or a parent's button. */
const iconEntry = (elements: El[], label: string) =>
    elements.find((element) => (element.tag === 'a' || element.tag === 'button') && element.attrs['aria-label'] === label)
const railHead = (elements: El[]) => elements.find((element) => classesOf(element).split(' ').includes('h-shell-top'))
const railMark = (elements: El[]) =>
    elements.find((element) => element.tag === 'span' && classesOf(element).includes('size-8') && classesOf(element).includes('bg-primary'))
const collapseControl = (elements: El[]) =>
    elements.find((element) => element.tag === 'button' && element.attrs['aria-label'] === RAIL_WORDS.collapse)
/** A collapsed rail's mark, the control that expands it. */
const expandControl = (elements: El[]) =>
    elements.find((element) => element.tag === 'button' && element.attrs['aria-label'] === RAIL_WORDS.expand)
const groupTitle = (elements: El[]) => byText(elements, 'p', 'Operate')
const railEdge = (elements: El[]) => elements.find((element) => element.attrs.role === 'separator')
/** The text of a markup string: its tags taken away until none is left, so a tag a removal joins up goes too. */
const markupText = (markup: string) => {
    let text = markup
    for (let before = ''; before !== text;) {
        before = text
        text = text.replace(/<[^>]*>/g, '')
    }
    return text
}

const stripEntry = (elements: El[], label: string) =>
    elements.find(
        (element) =>
            (element.tag === 'a' || element.tag === 'button') && classesOf(element).includes('group/entry') && element.text.endsWith(label),
    )
const stripTile = (elements: El[], label: string) => {
    const entry = stripEntry(elements, label)
    return elements.find((element) => element.parent === entry && classesOf(element).includes('size-9'))
}
/** The account's compact face in a strip's foot, with or without the strip's labels: its menu's button. */
const stripAccount = (labels: boolean) =>
    rail({ variant: 'strip', labels, foot: createElement(AccountMenu, { name: 'ada' }) }).find(
        (element) => element.tag === 'button' && element.attrs['aria-label'] === 'Account',
    )
/** A parent's icon as the button that folds it, over the room its link keeps. */
const foldButton = (elements: El[]) => elements.find((element) => element.tag === 'button' && classesOf(element).includes('left-1.5'))
/** An entry's more button, named for the entry. */
const actionsButton = (elements: El[], label: string) =>
    elements.find((element) => element.tag === 'button' && element.attrs['aria-label'] === RAIL_WORDS.actions(label))
/** The foot cell the rail draws in its own column; the docked one is drawn into the shell's foot row, a portal no server drawing reaches. */
const footCell = (elements: El[]) =>
    elements.find((element) => element.parent?.tag === 'aside' && classesOf(element).includes('h-shell-foot'))

const RAIL_ADAPTER: Adapter = {
    wordObjects: { RAIL_WORDS },
    complete: ['RAIL_WORDS'],
    words: {
        collapse: 'RAIL_WORDS.collapse',
        expand: 'RAIL_WORDS.expand',
        resize: 'RAIL_WORDS.resize',
        unread: 'RAIL_WORDS.unread',
        places: 'RAIL_WORDS.places',
        actions: ['RAIL_WORDS.actions', (said: (item: string) => string, fill) => said(String(fill.item))],
    },
    options: {
        titleStyle: propValues(RAIL, 'RailGroup', 'titleStyle'),
        activeStyle: propValues(RAIL, 'RailProps', 'activeStyle'),
        variant: propValues(RAIL, 'RailProps', 'variant'),
        view: propValues(RAIL, 'RailProps', 'view'),
        collapseWith: propValues(RAIL, 'RailProps', 'collapseWith'),
    },
    size: (size, key) => {
        const { expanded, collapsed, strip } = RAILS()
        // An expanded row's pad is its start bar and its start pad against its end pad, which `more` reads.
        if (key === 'padX' && (size === 'entry' || size === 'describedEntry')) return skip('read in more: the bar and pl against pr')
        const drawn: Record<string, [El[], El | undefined]> = {
            head: [expanded, railHead(expanded)],
            mark: [expanded, railMark(expanded)],
            collapse: [expanded, collapseControl(expanded)],
            entry: [expanded, railRow(expanded, 'Schedules')],
            describedEntry: (() => {
                const elements = rail({ groups: DESCRIBED })
                return [elements, railRow(elements, 'Schedules')] as [El[], El | undefined]
            })(),
            iconEntry: [collapsed, iconEntry(collapsed, 'Schedules')],
            groupTitle: [expanded, groupTitle(expanded)],
            chevronButton: [expanded, expanded.find((element) => element.tag === 'button' && classesOf(element).includes('right-1'))],
            footCell: [expanded, footCell(expanded)],
            edge: [expanded, railEdge(expanded)],
            strip: [strip, strip.find((element) => element.tag === 'aside')],
            stripTile: [strip, stripTile(strip, 'Schedules')],
            stripAccount: [[], stripAccount(true)],
            iconStripAccount: [[], stripAccount(false)],
            sentenceTitle: (() => {
                const elements = rail({ groups: SENTENCE })
                return [elements, byText(elements, 'p', 'Operate')] as [El[], El | undefined]
            })(),
            foldButton: (() => {
                const elements = rail({ groups: FOLDERS })
                return [elements, foldButton(elements)] as [El[], El | undefined]
            })(),
        }
        // The collapsed rail's tooltip is the library's, in a portal a server drawing leaves out: its box's classes are read from the source.
        if (size === 'tooltip') return { layers: [railTip()], on: [] }
        const [elements, element] = drawn[size] ?? [[], undefined]
        return key === 'icon' ? pieceWhere(iconOf(elements, element)) : pieceWhere(element)
    },
    paint: (_, name, state) => {
        const { expanded, collapsed, strip } = RAILS()
        const active = state.startsWith('active')
        switch (name) {
            case 'frame':
                return at(
                    expanded.find((element) => element.tag === 'aside'),
                    state,
                )
            case 'head':
                return at(railHead(expanded), state)
            case 'mark':
                return at(state === 'focus' ? expandControl(collapsed) : railMark(expanded), state)
            case 'name':
                return at(byText(expanded, 'span', 'Tidevann'), state)
            case 'home':
                return at(
                    expanded.find((element) => element.tag === 'a' && element.parent === railHead(expanded)),
                    state,
                )
            case 'collapse':
                return at(collapseControl(expanded), state)
            case 'groupTitle':
                return at(groupTitle(expanded), state)
            case 'groupRule':
                return at(
                    collapsed.find((element) => classesOf(element).includes('h-px') && classesOf(element).includes('bg-border-strong')),
                    state,
                )
            case 'entry':
                if (state.startsWith('pressed')) return at(railRow(rail({ groups: PRESSED }), 'Files'), state)
                if (state.startsWith('holding')) return at(railRow(rail({ groups: HOLDING }), 'Services'), state)
                return at(railRow(expanded, active ? 'Runs' : 'Schedules'), state)
            case 'entryIcon': {
                const elements = state.startsWith('pressed') ? rail({ groups: PRESSED }) : expanded
                const row = railRow(elements, state.startsWith('pressed') ? 'Files' : 'Schedules')
                return at(
                    elements.find((element) => element.tag === 'svg' && element.parent === row),
                    state,
                )
            }
            case 'description':
                return at(byText(rail({ groups: DESCRIBED }), 'span', active ? 'Every run, newest first' : 'When each job starts'), state)
            case 'count':
                return at(
                    expanded.find((element) => classesOf(element).includes('tabular-nums') && classesOf(element).includes('ml-auto')),
                    state,
                )
            case 'cornerCount':
                return at(
                    collapsed.find((element) => element.attrs['data-tone'] !== undefined),
                    state,
                )
            case 'unreadDot':
                return at(
                    expanded.find((element) => element.attrs.role === 'img' && element.attrs['aria-label'] === RAIL_WORDS.unread),
                    state,
                )
            case 'chevron':
                return at(
                    expanded.find((element) => element.tag === 'svg' && classesOf(element).includes('transition-transform')),
                    state,
                )
            case 'chevronButton':
                return at(
                    expanded.find((element) => element.tag === 'button' && classesOf(element).includes('right-1')),
                    state,
                )
            case 'iconEntry':
                if (state.startsWith('pressed')) return at(iconEntry(rail({ groups: PRESSED, collapsed: true }), 'Files'), state)
                return at(iconEntry(collapsed, active ? 'Runs' : state === 'open' ? 'Projects' : 'Schedules'), state)
            case 'tooltip':
                // Opened in a portal, which a server drawing leaves out: its classes are read from the source.
                return { layers: [railTip()], on: frameOn(state) }
            case 'edge':
                return at(
                    expanded.find((element) => element.parent?.attrs.role === 'separator'),
                    state,
                )
            case 'footCell':
                // Docked, the cell is drawn into the shell's foot row through a portal: its classes are read from the source.
                if (state === 'docked')
                    return {
                        layers: [literalAfter(RAIL, 'createPortal(', 'className=')],
                        on: [],
                    }
                return at(footCell(expanded), state)
            case 'stripEntry':
                if (state.startsWith('pressed')) return at(stripEntry(rail({ groups: PRESSED, variant: 'strip' }), 'Files'), state)
                return at(stripEntry(strip, active ? 'Runs' : 'Schedules'), state)
            case 'stripTile':
                if (state.startsWith('pressed')) return at(stripTile(rail({ groups: PRESSED, variant: 'strip' }), 'Files'), state)
                return at(stripTile(strip, active ? 'Runs' : 'Schedules'), state)
            case 'stripAccount':
                return at(stripAccount(true), state)
            case 'sentenceTitle':
                return at(byText(rail({ groups: SENTENCE }), 'p', 'Operate'), state)
            case 'washEntry':
                if (state.startsWith('pressed')) return at(railRow(rail({ groups: PRESSED, activeStyle: 'wash' }), 'Files'), state)
                if (state.startsWith('holding')) return at(railRow(rail({ groups: HOLDING, activeStyle: 'wash' }), 'Services'), state)
                return at(railRow(rail({ activeStyle: 'wash' }), active ? 'Runs' : 'Schedules'), state)
            case 'foldButton':
                return at(foldButton(rail({ groups: FOLDERS })), state)
            case 'actions':
                return at(actionsButton(rail({ actions: railMenu }), 'Schedules'), state)
            default:
                return undefined
        }
    },
    effect: () => skip('the rail states no effects'),
    keys: {
        Tab: () => {
            const elements = RAILS().expanded
            const home = elements.find((element) => element.tag === 'a' && element.parent === railHead(elements))
            const entry = railRow(elements, 'Schedules')
            const reached = [home, collapseControl(elements), entry, railEdge(elements)].every(focusable)
            return reached && entry?.tag === 'a' && entry.attrs.href !== undefined
                ? true
                : 'the home link, the collapse control, an entry or the edge is out of the tab order'
        },
        Enter: () => {
            const { expanded: elements, collapsed } = RAILS()
            const parent = elements.find((element) => element.tag === 'button' && element.text.startsWith('Projects'))
            const flyout = iconEntry(collapsed, 'Projects')
            return railRow(elements, 'Schedules')?.tag === 'a' && parent?.attrs['aria-expanded'] !== undefined && flyout?.tag === 'button'
                ? true
                : 'an entry is not a link, or a parent not a button'
        },
        'ArrowRight (a folded parent in the expanded rail)': () =>
            liveRail({}, (box) => {
                press(railParent(box), 'ArrowRight')
                return railParent(box)?.getAttribute('aria-expanded') === 'true'
            })
                ? true
                : 'no ArrowRight unfolds a parent',
        'ArrowLeft (an unfolded parent in the expanded rail, or one of its entries)': () =>
            liveRail({ defaultExpanded: ['projects'] }, (box) => {
                press(railParent(box), 'ArrowLeft')
                const folded = railParent(box)?.getAttribute('aria-expanded') === 'false'
                press(railParent(box), 'ArrowRight')
                const entry = [...box.querySelectorAll('[data-rail-children] a')].find((link) => link.textContent === 'harbor')
                press(entry, 'ArrowLeft')
                return folded && railParent(box)?.getAttribute('aria-expanded') === 'false' && document.activeElement === railParent(box)
            })
                ? true
                : 'no ArrowLeft folds a parent and goes back to its row',
        'Enter, Space, ArrowRight (collapsed, with onCollapsedChange)': () => {
            const expands = (key: string) => {
                const said: boolean[] = []
                liveRail({ collapsed: true, onCollapsedChange: (next) => said.push(next) }, (box) =>
                    press(box.querySelector('[role="separator"]'), key),
                )
                return said.join(' ') === 'false'
            }
            return expands('Enter') &&
                expands(' ') &&
                expands('ArrowRight') &&
                handleHears('ArrowLeft', { onExpand: () => undefined }) === ''
                ? true
                : "the collapsed rail's edge does not expand on Enter, Space and the arrow"
        },
        "ArrowLeft, ArrowRight, Home, End, Enter (the expanded rail's edge has focus)": () =>
            liveRail({}, (box) => box.querySelector('[role="separator"]') !== null) && handleKeys()
                ? true
                : "the rail's edge misses an arrow, Home, End or Enter",
        'Alt+ArrowUp, Alt+ArrowDown (a group with onReorder, inside RailDrops)': () =>
            railReorders() === '0>1 1>0' ? true : 'no Alt with the arrows moves an entry',
        "Enter, Space, ArrowDown (an entry's more button has focus)": () =>
            focusable(actionsButton(rail({ actions: railMenu }), 'Schedules')) &&
            actionsButton(rail({ actions: railMenu }), 'Schedules')?.attrs['aria-haspopup'] === 'menu'
                ? true
                : "an entry's more button is not a menu's button in the tab order",
        Escape: skip(
            "a flyout is Base UI's popover, an entry's menu Base UI's menu and the drawer the shell's overlay, each closing on Escape in a browser",
        ),
    },
    more: () => {
        const spec = SPECS.get('rail')
        const { expanded, collapsed, strip } = RAILS()
        const row = railRow(expanded, 'Schedules')
        // The start pad holds the active bar: the bar's width and pl, against pr at the end.
        const inset = (element: El | undefined) => {
            const classes = classesOf(element)
            const start =
                Number(/(?:^|\s)border-l-(\d+)(?:\s|$)/.exec(classes)?.[1] ?? 0) +
                Number(length(/(?:^|\s)pl-([\d.]+)(?:\s|$)/.exec(classes)?.[1] ?? '0'))
            const end = Number(length(/(?:^|\s)pr-([\d.]+)(?:\s|$)/.exec(classes)?.[1] ?? '0'))
            return start === end ? String(start) : `${String(start)} at the start, ${String(end)} at the end`
        }
        const pads = ['entry', 'describedEntry'].map((size) =>
            check(
                `sizes.${size}.padX`,
                String(spec?.sizes?.[size]?.padX),
                inset(size === 'entry' ? row : railRow(rail({ groups: DESCRIBED }), 'Schedules')),
            ),
        )
        const nav = expanded.find((element) => element.tag === 'nav')
        const title = groupTitle(expanded)
        const child = railRow(rail({ groups: HOLDING }), 'api')
        const corner = (side: 'l' | 'r') => {
            const found = new RegExp(`(?:^|\\s)rounded-${side}-(\\w+)(?:\\s|$)`).exec(classesOf(row))?.[1]
            return found === undefined ? undefined : `radius-${found}`
        }
        return [
            ...pads,
            ...layoutChecks('rail', {
                // The widths are RAIL_SIZE's, which the rail's props default to.
                width: () => (/defaultSize = RAIL_SIZE\.default,/.test(RAIL) ? String(RAIL_SIZE.default) : undefined),
                minWidth: () => (/minSize = RAIL_SIZE\.min,/.test(RAIL) ? String(RAIL_SIZE.min) : undefined),
                maxWidth: () => (/maxSize = RAIL_SIZE\.max,/.test(RAIL) ? String(RAIL_SIZE.max) : undefined),
                collapsedWidth: () => {
                    const found = /'w-\[calc\(([\d.]+)rem\+(\d+)px\)\]'/.exec(RAIL)
                    return found === null ? undefined : String(Number(found[1]) * 16 + Number(found[2]))
                },
                groupPadX: () => lengthOn(nav, READ.padX),
                entryGap: () => lengthOn(nav, READ.gap),
                groupTitleTop: () => lengthOn(title, lengthOf('pt-')),
                groupTitleBottom: () => lengthOn(title, lengthOf('pb-')),
                groupTitleLine: () => {
                    // The collapsed rule's line is the title's: text-xs's line height.
                    const line = /h-\(--text-xs--line-height\) w-full items-center/.test(RAIL) ? TEXT.get('xs')?.leading : undefined
                    return line === undefined ? undefined : String(Number(/^([\d.]+)rem$/.exec(line)?.[1]) * 16)
                },
                untitledTop: () =>
                    lengthOn(
                        rail({ groups: DESCRIBED }).find((element) => element.tag === 'nav'),
                        lengthOf('pt-'),
                    ),
                placesBottom: () =>
                    lengthOn(
                        expanded.find((element) => element.attrs['data-rail-places'] !== undefined),
                        lengthOf('pb-'),
                    ),
                entryCornerStart: () => corner('l'),
                entryCornerEnd: () => corner('r'),
                activeBar: () => /(?:^|\s)border-l-(\d+)(?:\s|$)/.exec(classesOf(row))?.[1],
                childInsetIcon: () => lengthOn(child, READ.padStart),
                childInsetText: () => numberIn(RAIL, /inset === 'icon' \? 'pl-[\d.]+' : 'pl-([\d.]+)'/, 'step'),
                cornerCount: () =>
                    lengthOn(
                        collapsed.find((element) => element.attrs['data-tone'] !== undefined),
                        READ.height,
                    ),
                unreadDot: () =>
                    lengthOn(
                        expanded.find((element) => element.attrs.role === 'img'),
                        READ.square,
                    ),
                resizeStep: handleStep,
                edgeLine: () =>
                    lengthOn(
                        expanded.find((element) => element.parent?.attrs.role === 'separator'),
                        READ.width,
                    ),
                flyoutMinWidth: () => numberIn(RAIL, /className="w-auto min-w-(\d+) /, 'step'),
                flyoutGap: () => numberIn(RAIL, /function RailFlyout[\s\S]*?sideOffset=\{(\d+)\}/),
                tooltipGap: () => numberIn(RAIL, /function Tip[\s\S]*?sideOffset=\{(\d+)\}/),
                stripGap: () =>
                    lengthOn(
                        strip.find((element) => element.tag === 'nav'),
                        READ.gap,
                    ),
                stripLabel: () => {
                    const size = /["']max-w-full truncate px-0\.5 text-(2xs)["']/.exec(RAIL)?.[1]
                    const rem = size === undefined ? undefined : /^([\d.]+)rem$/.exec(TEXT.get(size)?.size ?? '')?.[1]
                    return rem === undefined ? undefined : String(Number(rem) * 16)
                },
                trafficLights: () => (/ps-\(--spacing-traffic-lights\)/.test(RAIL) ? 'spacing-traffic-lights' : undefined),
                widthEase: () => durationIn(RAIL, /transition-\[width\] duration-(\w+)/),
                menuWidth: () => numberIn(RAIL, /<DropdownMenuContent align="end" className="w-(\d+)">/, 'step'),
                actionsEnd: () => numberIn(RAIL, /chevron \? 'right-8' : 'right-([\d.]+)'/, 'step'),
                actionsFade: () => numberIn(RAIL, /mask-image:linear-gradient\(to_right,black_calc\(100%-var\(--rail-menu,0\)\*(\d+)px\)/),
                foldButtonStart: () => lengthOn(foldButton(rail({ groups: FOLDERS })), lengthOf('left-')),
            }),
        ]
    },
}

// Top bar

const TOP_BAR = source('components/TopBar.tsx')
const CRUMBS = [{ label: 'harbor', href: '#/harbor' }, { label: 'Runs', href: '#/runs' }, { label: 'Run 1842' }]
const NEW = createElement('button', { type: 'button' }, 'New')
const FIELD_GIVEN = createElement('input', { 'aria-label': 'Find a run' })

const topBar = (props: Partial<TopBarProps> = {}) =>
    draw(TopBar, {
        trail: CRUMBS,
        onSearch: () => undefined,
        shortcut: 'Ctrl K',
        actions: NEW,
        ...props,
    })
/** The top bar in a shell, as an app draws it: in the shell's bar, under the frame's ink. */
const shell = (props: Partial<ShellProps> = {}) => draw(Shell, { rail: null, children: 'Run 1842', ...props })
const framedBar = (props: Partial<TopBarProps> = {}) =>
    shell({
        top: createElement(TopBar, {
            trail: CRUMBS,
            onSearch: () => undefined,
            ...props,
        }),
    })
const BARS = once(() => ({ bar: topBar(), framed: framedBar() }))
const paletteButton = (elements: El[], word: string) =>
    elements.find((element) => element.tag === 'button' && element.attrs['aria-label'] === word)
const menuButton = (elements: El[]) =>
    elements.find((element) => element.tag === 'button' && element.attrs['aria-label'] === SHELL_WORDS.menu)

const TOP_BAR_ADAPTER: Adapter = {
    wordObjects: { TOP_BAR_WORDS },
    complete: ['TOP_BAR_WORDS'],
    words: {
        search: 'TOP_BAR_WORDS.search',
        palette: 'TOP_BAR_WORDS.palette',
        trail: 'TOP_BAR_WORDS.trail',
    },
    options: { trailEnds: propValues(TOP_BAR, 'TopBarProps', 'trailEnds') },
    size: (size, key) => {
        const { bar, framed } = BARS()
        const beside = topBar({ search: FIELD_GIVEN })
        const drawn: Record<string, [El[], El | undefined, string[]?]> = {
            bar: [framed, framed.find((element) => element.tag === 'header')],
            content: [bar, bar[0]],
            menu: [framed, menuButton(framed)],
            mark: [
                topBar({ mark: 'T' }),
                topBar({ mark: 'T' }).find((element) => element.tag === 'span' && classesOf(element).includes('size-7')),
            ],
            search: [beside, beside.find((element) => element.tag === 'div' && classesOf(element).includes('w-56'))],
            trail: [bar, bar.find((element) => element.tag === 'ol')],
            chevron: [bar, bar.find((element) => element.tag === 'li' && element.attrs['aria-hidden'] !== undefined)],
            backChevron: [
                [],
                topBar({ trailEnds: 'ancestor', trail: CRUMBS.slice(0, 2) }).find(
                    (element) => element.tag === 'svg' && classesOf(element).includes('md:hidden'),
                ),
            ],
            // From md the button is 224 wide with no field beside it, and as wide as its keys beside one.
            palette: [bar, paletteButton(bar, TOP_BAR_WORDS.search), key === 'width' ? ['md'] : []],
            paletteBesideField: [beside, paletteButton(beside, TOP_BAR_WORDS.palette), ['md']],
            keys: [bar, bar.find((element) => element.attrs['data-slot'] === 'kbd')],
            actions: [bar, bar.find((element) => element.tag === 'div' && classesOf(element).includes('gap-1.5'))],
        }
        const [elements, element, on = []] = drawn[size] ?? [[], undefined]
        if (key === 'icon') return size === 'backChevron' ? pieceWhere(element) : pieceWhere(iconOf(elements, element))
        return element === undefined ? undefined : { ...pieceWhere(element), layers: [classesOf(element)], on }
    },
    paint: (_, name, state) => {
        const { bar, framed } = BARS()
        switch (name) {
            case 'bar':
                return at(
                    framed.find((element) => element.tag === 'header'),
                    state,
                )
            case 'menu':
                return at(menuButton(framed), state)
            case 'mark':
                return at(
                    topBar({ mark: 'T' }).find((element) => element.tag === 'span' && classesOf(element).includes('size-7')),
                    state,
                )
            case 'crumb':
                if (state === 'current') return at(framed.find((element) => element.attrs['aria-current'] === 'page'))
                return at(byText(framed, 'a', 'harbor'), state)
            case 'chevron':
                return at(
                    framed.find((element) => element.tag === 'svg' && element.parent?.tag === 'li'),
                    state,
                )
            case 'backChevron':
                return at(
                    topBar({ trailEnds: 'ancestor', trail: CRUMBS.slice(0, 2) }).find(
                        (element) => element.tag === 'svg' && classesOf(element).includes('md:hidden'),
                    ),
                    state,
                )
            case 'palette':
                return at(paletteButton(bar, TOP_BAR_WORDS.search), state)
            case 'keys':
                return at(
                    bar.find((element) => element.attrs['data-slot'] === 'kbd'),
                    state,
                )
            default:
                return undefined
        }
    },
    effect: () => skip('the top bar states no effects'),
    keys: {
        Tab: () => {
            const elements = framedBar({ search: FIELD_GIVEN, actions: NEW })
            const order = [
                menuButton(elements),
                elements.find((element) => element.tag === 'input'),
                byText(elements, 'a', 'harbor'),
                paletteButton(elements, TOP_BAR_WORDS.palette),
                byText(elements, 'button', 'New'),
            ].map((element) => (element === undefined ? -1 : elements.indexOf(element)))
            return order.every((place, index) => place >= 0 && (index === 0 || place > order[index - 1]))
                ? true
                : `drawn in another order: ${order.join(', ')}`
        },
        '/ (a search field that binds it, focus outside a field)': () =>
            live(createElement(SearchField, { value: '', onValueChange: noop }), (box) => {
                press(document.body, '/')
                return document.activeElement === box.querySelector('input')
            })
                ? true
                : 'the search field is not focused by /',
        "Enter, Space (the palette's button has focus)": () =>
            paletteButton(topBar(), TOP_BAR_WORDS.search)?.attrs.type === 'button' ? true : "the palette's button is not a native button",
    },
    more: () => {
        const shellSource = source('components/Shell.tsx')
        const beside = topBar({ search: FIELD_GIVEN })
        const field = beside.find((element) => element.tag === 'div' && classesOf(element).includes('w-56'))
        return layoutChecks('top-bar', {
            searchWidthLg: () => (field === undefined ? undefined : resolve([classesOf(field)], ['lg'], READ.width)),
            searchWidthMax: () => lengthOn(field, lengthOf('max-w-')),
            panelToggleRoom: () => numberIn(shellSource, /!stripping && 'pr-(\d+)'/, 'step'),
            trafficLights: () =>
                /lights && 'ps-\(--spacing-traffic-lights\)/.test(source('components/AppBar.tsx')) ? 'spacing-traffic-lights' : undefined,
            centerGap: () => numberIn(TOP_BAR, /data-slot="top-bar-center"[^>]*\bgap-(\d+(?:\.\d+)?)\b/, 'step'),
            centerWrapGap: () => numberIn(TOP_BAR, /gap-y-(\d+)[^"]*max-md:py-\1[^"]*md:grid/, 'step'),
            // The phone query stands one px under the md breakpoint, which tokens.json defines for both the classes and the script.
            phoneBelow: () =>
                /MOBILE_QUERY = `\(max-width: \$\{String\(BREAKPOINTS\.md - 1\)\}px\)`/.test(source('hooks/use-mobile.ts')) &&
                /max-md:hidden/.test(TOP_BAR)
                    ? 'breakpoint-md'
                    : undefined,
        })
    },
}

// Status line

const STATUS_LINE = source('components/StatusLine.tsx')
const FACTS = [
    createElement(StatusItem, {
        key: 'run',
        label: 'run',
        code: true,
        children: 'run_01JCF8Q2',
    }),
    createElement(StatusItem, { key: 'step', children: 'step 3 of 5' }),
]
const statusLine = (props: Partial<StatusLineProps> = {}) =>
    draw(StatusLine, {
        note: 'import-orders is running',
        children: FACTS,
        ...props,
    })
const STATUS_TONES: Record<string, StatusLineProps['tone']> = {
    rest: 'quiet',
    toneLive: 'live',
    toneWarn: 'warn',
    toneError: 'error',
}

/** A status line with a server among its facts, in a state and with its name in the code face or not. */
const serverLine = (state: string, code = false) =>
    draw(StatusLine, { note: 'Ready', children: createElement(StatusServer, { name: 'api.example.org', state, code }) })
const serverIn = (line: El[]) => line.find((element) => element.attrs['data-slot'] === 'status-server')

const STATUS_LINE_ADAPTER: Adapter = {
    wordObjects: { SERVER_MENU_WORDS },
    complete: [],
    words: { up: 'SERVER_MENU_WORDS.up', down: 'SERVER_MENU_WORDS.down', checking: 'SERVER_MENU_WORDS.checking' },
    options: { tone: propValues(STATUS_LINE, 'StatusLineProps', 'tone') },
    size: (size) => {
        const line = statusLine({ live: true })
        const drawn: Record<string, El | undefined> = {
            strip: line[0],
            note: line.find((element) => element.parent === line[0] && element.tag === 'span'),
            liveDot: line.find((element) => classesOf(element).includes('bg-current') && classesOf(element).includes('relative')),
            facts: line.find((element) => classesOf(element).includes('max-w-[70%]')),
            item: line.find((element) => element.tag === 'span' && classesOf(element).includes('gap-1.5')),
        }
        if (size === 'server') return pieceWhere(serverIn(serverLine('down')))
        if (size === 'serverDot') {
            const server = serverLine('up')
            const dot = server.find((element) => element.parent === serverIn(server) && element.attrs['data-slot'] === 'dot')
            return pieceWhere(server.find((element) => element.parent === dot && classesOf(element).includes('rounded-full')))
        }
        return pieceWhere(drawn[size])
    },
    paint: (_, name, state) => {
        const line = statusLine()
        switch (name) {
            case 'strip':
                return at(line[0])
            case 'note': {
                const toned = statusLine({ tone: STATUS_TONES[state] })
                return at(toned.find((element) => element.parent === toned[0] && element.tag === 'span'))
            }
            case 'liveDot':
                return at(
                    statusLine({ live: state === 'live' }).find(
                        (element) => classesOf(element).includes('bg-current') && classesOf(element).includes('relative'),
                    ),
                )
            case 'facts':
                return at(line.find((element) => classesOf(element).includes('max-w-[70%]')))
            case 'item': {
                const value = state === 'code' ? 'run_01JCF8Q2' : 'step 3 of 5'
                return at(line.find((element) => element.text === value && classesOf(element).includes('truncate')))
            }
            case 'itemLabel':
                return at(byText(line, 'span', 'run'))
            case 'server': {
                const server = serverLine('up', state === 'code')
                return at(server.find((element) => element.text === 'api.example.org' && classesOf(element).includes('truncate')))
            }
            default:
                return undefined
        }
    },
    effect: () => skip('the status line states no effects'),
    keys: {},
}

// Page header

const PAGE_HEADER = source('components/PageHeader.tsx')
const RUN = createElement('button', { type: 'button' }, 'Run')
const header = (props: Partial<PageHeaderProps> = {}) =>
    draw(PageHeader, {
        title: 'Nightly export',
        code: 'nightly-export',
        count: '5 jobs',
        description: "Exports the day's orders from harbor to the archive.",
        meta: 'Owned by grace',
        trail: [{ label: 'Jobs', href: '#/jobs' }],
        onBack: () => undefined,
        actions: RUN,
        ...props,
    })
/** The drawings most checks read, each made once: every line of the title block, and the same with an aside. */
const HEADERS = once(() => ({ full: header(), aside: header({ aside: 'L' }) }))
const headerRow = (elements: El[]) => elements.find((element) => classesOf(element).includes('justify-between'))
const titleBlock = (elements: El[]) => {
    const row = headerRow(elements)
    return row === undefined ? undefined : elements.find((element) => element.parent === row)
}
const backButton = (elements: El[]) =>
    elements.find((element) => element.tag === 'button' && element.attrs['aria-label'] === PAGE_HEADER_WORDS.back)
const crumbLink = (elements: El[]) => elements.find((element) => element.tag === 'a' && element.parent?.tag === 'li')
const headerTitle = (elements: El[]) => elements.find((element) => element.tag === 'h1')
const headerCode = (elements: El[]) => elements.find((element) => element.tag === 'p' && element.attrs.title === 'nightly-export')
const headerDescription = (elements: El[]) => elements.find((element) => classesOf(element).includes('max-w-prose'))
const headerMeta = (elements: El[]) => byText(elements, 'div', 'Owned by grace')

const PAGE_HEADER_ADAPTER: Adapter = {
    wordObjects: { PAGE_HEADER_WORDS },
    complete: ['PAGE_HEADER_WORDS'],
    words: {
        back: 'PAGE_HEADER_WORDS.back',
        trail: 'PAGE_HEADER_WORDS.trail',
        more: 'PAGE_HEADER_WORDS.more',
        moreWays: 'PAGE_HEADER_WORDS.moreWays',
    },
    options: {},
    size: (size) => {
        const { full, aside } = HEADERS()
        const drawn: Record<string, El | undefined> = {
            header: headerRow(full),
            titleRow: headerTitle(full)?.parent,
            back: backButton(full),
            aside: titleBlock(aside),
            trail: full.find((element) => element.tag === 'ol'),
            chevron: full.find((element) => element.tag === 'svg' && element.parent?.tag === 'li'),
            meta: headerMeta(full),
            actions: full.find((element) => element.attrs['data-slot'] === 'page-header-actions'),
        }
        // The back button sizes its icon from its own classes, as every button does; the chevron has a size of its own.
        return pieceWhere(drawn[size])
    },
    paint: (_, name, state) => {
        const { full } = HEADERS()
        const drawn: Record<string, El | undefined> = {
            title: headerTitle(full),
            count: full.find((element) => classesOf(element).includes('tabular-nums')),
            code: headerCode(full),
            description: headerDescription(full),
            meta: headerMeta(full),
            crumb: crumbLink(full),
            chevron: full.find((element) => element.tag === 'svg' && element.parent?.tag === 'li'),
            back: backButton(full),
        }
        return name in drawn ? at(drawn[name], state) : undefined
    },
    effect: () => skip('the page header states no effects'),
    keys: {
        Tab: () => {
            const elements = header()
            const order = [backButton(elements), crumbLink(elements), byText(elements, 'button', 'Run')]
            const places = order.map((element) => (element === undefined ? -1 : elements.indexOf(element)))
            const reached =
                order.every(focusable) && places.every((place, index) => place >= 0 && (index === 0 || place > places[index - 1]))
            return reached ? true : `drawn in another order, or out of the tab order: ${places.join(', ')}`
        },
        'Enter, Space (the back button has focus)': () =>
            backButton(header())?.attrs.type === 'button' ? true : 'the back button is not a native button',
    },
    more: () => {
        const { full } = HEADERS()
        // The container sizes the header's queries name are Tailwind's own.
        const containers = readFileSync(join(ROOT, 'node_modules', 'tailwindcss', 'theme.css'), 'utf8')
        const lg = /--container-lg: ([\d.]+)rem;/.exec(containers)?.[1]
        return layoutChecks('page-header', {
            rowGap: () => lengthOn(headerRow(full), lengthOf('gap-y-')),
            descriptionTop: () => lengthOn(headerDescription(full), lengthOf('mt-')),
            metaTop: () => lengthOn(headerMeta(full), lengthOf('mt-')),
            metaRowGap: () => lengthOn(headerMeta(full), lengthOf('gap-y-')),
            fillFrom: () => (/@lg\/page-header:flex-nowrap/.test(PAGE_HEADER) && lg !== undefined ? String(Number(lg) * 16) : undefined),
            actionsMin: () => numberIn(PAGE_HEADER, /flex-\[1_1_(\d+)rem\] items-center justify-end/, 'rem'),
            titleMin: () => numberIn(PAGE_HEADER, /@lg\/page-header:min-w-(\d+)/, 'step'),
            describedTitleBasis: () => numberIn(PAGE_HEADER, /'flex-\[1_1_(\d+)rem\]'/, 'rem'),
        })
    },
}

// Section

const SECTION = source('components/Section.tsx')
const section = (props: Partial<SectionProps> = {}) =>
    draw(Section, {
        title: 'Steps',
        children: 'fetch, transform, validate',
        ...props,
    })
/** The drawings the checks read, each made once. */
const SECTIONS = once(() => ({
    boxed: section({ meta: '5', actions: RUN }),
    described: section({ description: 'What runs, in order' }),
    critical: section({ tone: 'critical' }),
    graph: section({ tone: 'graph' }),
    flat: section({ variant: 'flat', meta: '5' }),
    flatCritical: section({ variant: 'flat', tone: 'critical' }),
}))
const sectionBox = (elements: El[]) => elements.find((element) => element.tag === 'section')
const sectionHead = (elements: El[]) => elements.find((element) => element.tag === 'header')
const sectionTitle = (elements: El[]) => elements.find((element) => element.tag === 'h2')
const sectionBody = (elements: El[]) => elements.find((element) => element.tag === 'div' && element.parent?.tag === 'section')

const SECTION_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        variant: propValues(SECTION, 'SectionProps', 'variant'),
        tone: propValues(SECTION, 'SectionProps', 'tone'),
    },
    size: (size) => {
        const { boxed, described, critical, flat } = SECTIONS()
        const drawn: Record<string, El | undefined> = {
            head: sectionHead(boxed),
            describedHead: sectionHead(described),
            flatHead: sectionHead(flat),
            titleLine: sectionTitle(boxed)?.parent?.parent,
            mark: critical.find((element) => element.tag === 'svg'),
            actions: boxed.find((element) => classesOf(element).includes('ml-auto')),
            body: sectionBody(boxed),
        }
        return pieceWhere(drawn[size])
    },
    paint: (_, name, state) => {
        const { boxed, described, critical, graph, flat, flatCritical } = SECTIONS()
        const toned = state === 'toneCritical'
        switch (name) {
            case 'box':
                return at(sectionBox(toned ? critical : boxed))
            case 'head':
                return at(sectionHead(boxed))
            case 'flatHead':
                return at(sectionHead(toned ? flatCritical : flat))
            case 'mark':
                return at(critical.find((element) => element.tag === 'svg'))
            case 'title':
                return at(sectionTitle(boxed))
            case 'flatTitle':
                return at(sectionTitle(flat))
            case 'meta':
                return at(byText(boxed, 'span', '5'))
            case 'description':
                return at(byText(described, 'p', 'What runs, in order'))
            case 'body': {
                const body = sectionBody(graph)
                if (body === undefined) return undefined
                // The dots are a gradient of a color the classes name with var(): read as the mark's ink.
                const dot = /radial-gradient\(circle,var\(--([a-z0-9-]+)\)/.exec(classesOf(body))?.[1]
                const where = at(body)
                return where === undefined
                    ? undefined
                    : {
                          ...where,
                          mark: dot === undefined ? undefined : `text-(--${dot})`,
                      }
            }
            default:
                return undefined
        }
    },
    effect: () => skip('the section states no effects'),
    keys: {},
    more: () => {
        const { boxed, critical, flat } = SECTIONS()
        const title = sectionTitle(boxed)
        return layoutChecks('section', {
            flatGap: () => lengthOn(sectionBox(flat), READ.gap),
            titleMetaGap: () => lengthOn(title?.parent, READ.gapX),
            titleBasis: () => lengthOn(title?.parent?.parent, lengthOf('basis-')),
            metaBasis: () => lengthOn(title, lengthOf('basis-')),
            criticalRule: () => /(?:^|\s)border-t-(\d+)(?:\s|$)/.exec(classesOf(sectionBox(critical)))?.[1],
            graphGrid: () => numberIn(SECTION, /bg-\[length:(\d+)px_\d+px\]/),
            graphDot: () => numberIn(SECTION, /var\(--panel-dot\)_(\d+)px/),
        })
    },
}

// Page state

const PAGE_STATE = source('components/PageState.tsx')
const pageState = (props: Partial<PageStateProps> = {}) => draw(PageState, { loading: false, children: 'content', ...props })
const REFUSAL: Partial<PageStateProps> = {
    status: 403,
    error: 'The token for `api` may read `orders` but not `invoices`.',
    problems: ['`owner` is not a field of a run'],
    onRetry: () => undefined,
}
/** The drawing a state (or states joined by +) takes: unframed alone is drawn as an unframed empty read. */
function stateDrawn(state: string): El[] {
    const on = new Set(state.split('+'))
    const frame = on.has('unframed') ? { frame: false } : {}
    if (on.has('loading')) return pageState({ loading: true, ...frame })
    if (on.has('failed'))
        return pageState({
            ...REFUSAL,
            ...(on.has('warning') ? { tone: 'warning' as const } : {}),
            ...frame,
        })
    return pageState({
        empty: true,
        emptyMessage: 'No runs in the last 24 hours.',
        ...frame,
    })
}
const stateFrame = (elements: El[]) => elements.find((element) => element.attrs['data-slot'] === 'page-state')
/** The lines under a failed read's heading, announced together. */
const stateLines = (elements: El[]) => elements.find((element) => element.attrs.role === 'alert' || element.attrs.role === 'status')
const retryButton = (elements: El[]) => elements.find((element) => element.tag === 'button' && element.text === PAGE_STATE_WORDS.retry)

const PAGE_STATE_ADAPTER: Adapter = {
    wordObjects: { PAGE_STATE_WORDS },
    complete: ['PAGE_STATE_WORDS'],
    words: {
        loading: 'PAGE_STATE_WORDS.loading',
        refused: 'PAGE_STATE_WORDS.refused',
        missing: 'PAGE_STATE_WORDS.missing',
        unreachable: 'PAGE_STATE_WORDS.unreachable',
        partRefused: 'PAGE_STATE_WORDS.partRefused',
        retry: 'PAGE_STATE_WORDS.retry',
    },
    options: {
        tone: propValues(PAGE_STATE, 'PageStateProps', 'tone'),
        headingLevel: propValues(PAGE_STATE, 'PageStateProps', 'headingLevel'),
    },
    size: (size) => {
        const loading = stateDrawn('loading')
        const failed = stateDrawn('failed')
        const drawn: Record<string, El | undefined> = {
            frame: stateFrame(loading),
            unframed: stateFrame(stateDrawn('failed+unframed')),
            spinner: loading.find((element) => element.tag === 'svg'),
            mark: failed.find((element) => element.tag === 'svg' && element.parent === stateFrame(failed)),
            lines: stateLines(failed),
            column: stateLines(failed)?.parent,
            code: failed.find((element) => element.tag === 'code'),
            retry: retryButton(failed),
        }
        return pieceWhere(drawn[size])
    },
    paint: (_, name, state) => {
        const elements = stateDrawn(state)
        const frame = stateFrame(elements)
        switch (name) {
            case 'frame':
                return at(frame)
            case 'spinner':
                return at(elements.find((element) => element.tag === 'svg'))
            case 'mark':
                return at(elements.find((element) => element.tag === 'svg' && element.parent === frame))
            case 'heading': {
                // The heading takes its size from the frame around it and its weight from its own class.
                const heading = elements.find((element) => element.parent !== undefined && element.parent === stateLines(elements))
                return heading === undefined || frame === undefined
                    ? undefined
                    : {
                          layers: [classesOf(frame), classesOf(heading)],
                          on: [],
                          around: ancestors(heading),
                      }
            }
            case 'diagnostic':
                return at(elements.find((element) => element.tag === 'div' && element.parent === stateLines(elements)))
            case 'code':
                return at(elements.find((element) => element.tag === 'code'))
            case 'problems':
                return at(elements.find((element) => element.attrs['data-slot'] === 'page-state-problems'))
            default:
                return undefined
        }
    },
    effect: () => skip('the page state states no effects'),
    keys: {
        'Tab (failed, with onRetry)': () => (focusable(retryButton(stateDrawn('failed'))) ? true : 'Try again is out of the tab order'),
        'Enter, Space (Try again has focus)': () =>
            retryButton(stateDrawn('failed'))?.attrs.type === 'button' ? true : 'Try again is not a native button',
    },
    more: () => {
        const failed = stateDrawn('failed')
        return layoutChecks('page-state', {
            markTop: () =>
                lengthOn(
                    failed.find((element) => element.tag === 'svg' && element.parent === stateFrame(failed)),
                    lengthOf('mt-'),
                ),
            problemsInset: () =>
                lengthOn(
                    failed.find((element) => element.attrs['data-slot'] === 'page-state-problems'),
                    READ.padStart,
                ),
        })
    },
}

// What the overlays share: Base UI's positions, and what a source says of a prop's default

/** Base UI's sides and alignments, which the popups' side and align take as they are. */
const ANCHORING = readFileSync(
    join(ROOT, 'packages', 'core', 'node_modules', '@base-ui', 'react', 'internals', 'useAnchorPositioning.d.ts'),
    'utf8',
)
const anchorValues = (type: 'Side' | 'Align') =>
    [...(new RegExp(`export type ${type} = ([^\\n]+)`).exec(ANCHORING)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1])
/** The values a popup's props take from Base UI's positioner, when the popup passes that prop on. */
const positionValues = (text: string, props: string, prop: 'side' | 'align') =>
    new RegExp(`export type ${props} =[^\\n]*\\n[^\\n]*Pick<[^>]*'${prop}'`).test(text)
        ? anchorValues(prop === 'side' ? 'Side' : 'Align')
        : []
/** The default a function's destructured prop takes, as its source writes it: the first one after the anchor. */
const defaultIn = (text: string, anchor: string, prop: string) =>
    new RegExp(`\\b${prop} = '?([\\w-]+)'?,`).exec(text.slice(Math.max(0, text.indexOf(anchor))))?.[1]
/** A focus put back on the trigger after a keyboard close, which the popup's source asks of Base UI. */
const focusBack = (text: string) =>
    /finalFocus=\{returnFocusOnKeyboard\}/.test(text) ? true : 'no finalFocus={returnFocusOnKeyboard}: focus is not put back on the trigger'
const BASE_UI = (part: string, does: string) => skip(`Base UI's ${part} ${does} in a browser; the server draws its popup closed`)

// Select

const SELECT = source('components/ui/select.tsx')
const SELECT_FIELD = source('components/SelectField.tsx')
const RUN_STATES = [
    { value: 'succeeded', label: 'succeeded' },
    { value: 'failed', label: 'failed' },
]
/** A bare select as the server draws it: its trigger, and a hidden input; the list is a portal it leaves out. */
const select = (trigger: Partial<SelectTriggerProps> = {}, root: { disabled?: boolean } = {}) =>
    draw(
        Select as ComponentType<object>,
        { items: RUN_STATES, defaultValue: 'failed', ...root },
        createElement(SelectTrigger, { 'aria-label': 'Run state', ...trigger }, createElement(SelectValue, { placeholder: 'Any state' })),
        createElement(SelectContent, null, createElement(SelectItem, { value: 'failed' }, 'failed')),
    )
const selectTrigger = (elements: El[]) => elements.find((element) => element.attrs['data-slot'] === 'select-trigger')
/** A field whose options lead with icons: the trigger draws the chosen one's lead as the list does. */
const selectField = (props: Partial<SelectFieldProps> = {}) =>
    draw(SelectField, {
        id: 'runs-on',
        label: 'Runs on',
        options: [
            { value: 'api', label: 'api', icon: createElement(Server) },
            { value: 'worker', label: 'worker', icon: createElement(Workflow) },
        ],
        defaultValue: 'worker',
        ...props,
    })
const optionLead = (elements: El[]) =>
    elements.find(
        (element) => element.tag === 'span' && 'aria-hidden' in element.attrs && classesOf(element).includes('text-muted-foreground'),
    )
/** A theme picker whose themes wear swatches, one of them none: its theme select draws the chosen one's swatch in the trigger. */
const themePicker = (theme: string) =>
    draw(ThemePicker, {
        value: {
            theme,
            scheme: 'light',
            density: 'regular',
            corners: 'theme',
            typeface: 'theme',
        },
        onValueChange: () => undefined,
        themes: [
            { value: 'tidevann', label: 'Tidevann', swatch: true },
            { value: 'plain', label: 'Plain' },
        ],
    } satisfies ThemePickerProps)
const swatchOf = (elements: El[]) =>
    elements.find((element) => element.tag === 'span' && 'aria-hidden' in element.attrs && classesOf(element).includes('w-7'))
/** The list's parts, which open in a portal no server drawing reaches: their classes are read from the source. */
const SELECT_LIST = {
    list: literalAfter(SELECT, 'data-slot="select-content"', 'className={cn('),
    row: literalAfter(SELECT, 'data-slot="select-item"', 'className={cn('),
    label: literalAfter(SELECT, '<SelectPrimitive.ItemText className={cn('),
    detailEnd: literalAfter(SELECT, '!below && <span className='),
    detailBelow: literalAfter(SELECT, 'data-slot="select-item-lines"', '<div className='),
    check: literalAfter(SELECT, '<SelectPrimitive.ItemIndicator', 'className='),
    group: literalAfter(SELECT, 'data-slot="select-group"', 'cn('),
    groupLabel: literalAfter(SELECT, 'data-slot="select-label"', 'cn('),
    separator: literalAfter(SELECT, 'data-slot="select-separator"', 'cn('),
    scrollArrow: literalAfter(SELECT, 'data-slot="select-scroll-up-button"', 'cn('),
}
/** The variants a trigger's state turns on. */
const SELECT_ON: Record<string, string[]> = {
    rest: [],
    placeholder: ['data-placeholder'],
    hover: ['hover'],
    focus: ['focus-visible'],
    open: ['data-popup-open'],
    invalid: ['aria-invalid'],
    'invalid+focus': ['aria-invalid', 'focus-visible'],
}
/** What a highlighted row turns on for itself and, past its own ink, for every element inside it. */
const HIGHLIGHTED = ['focus', '**', 'not-data-[variant=destructive]']
const rowOn = (state: string) => (state === 'highlighted' ? HIGHLIGHTED : state === 'disabled' ? ['data-disabled'] : [])

const SELECT_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        variant: propValues(SELECT, 'SelectTriggerProps', 'variant'),
        size: propValues(SELECT, 'SelectTriggerProps', 'size'),
        detailPlacement: propValues(SELECT_FIELD, 'SelectFieldProps', 'detailPlacement'),
    },
    size: (size) => {
        if (size === 'md' || size === 'sm') {
            const trigger = selectTrigger(select(size === 'sm' ? { size: 'sm' } : {}))
            return trigger === undefined
                ? undefined
                : {
                      layers: [classesOf(trigger)],
                      on: [`data-[size=${size}]`],
                      around: ancestors(trigger),
                  }
        }
        if (size === 'lead') {
            const lead = optionLead(selectField())
            return lead === undefined ? undefined : { layers: [classesOf(lead)], on: ['[&_svg]'] }
        }
        if (size === 'swatch') return pieceWhere(swatchOf(themePicker('tidevann')))
        const read: Record<string, string> = {
            row: SELECT_LIST.row,
            detail: SELECT_LIST.detailEnd,
            check: SELECT_LIST.check,
            group: SELECT_LIST.group,
            groupLabel: SELECT_LIST.groupLabel,
            scrollArrow: SELECT_LIST.scrollArrow,
        }
        return size in read ? { layers: [read[size]], on: [] } : undefined
    },
    paint: (group, name, state) => {
        if (group === 'variants') {
            const on = SELECT_ON[state]
            if (on === undefined) return skip(`no way to reach ${state} on a trigger`)
            const trigger = selectTrigger(select({ variant: name as SelectTriggerProps['variant'] }))
            return trigger === undefined ? undefined : { layers: [classesOf(trigger)], on, around: ancestors(trigger) }
        }
        switch (name) {
            case 'chevron':
                return at(select().find((element) => element.tag === 'svg'))
            case 'lead': {
                const lead = optionLead(selectField())
                return lead === undefined ? undefined : { layers: [SELECT_LIST.row, classesOf(lead)], on: rowOn(state) }
            }
            case 'swatch':
                return at(swatchOf(themePicker(state === 'noTheme' ? 'plain' : 'tidevann')))
            case 'detail':
                return {
                    layers: [SELECT_LIST.row, SELECT_LIST.detailEnd],
                    on: rowOn(state),
                }
            case 'list':
                return { layers: [POPUP_LOOK, SELECT_LIST.list], on: [] }
            case 'row':
            case 'groupLabel':
            case 'separator':
            case 'scrollArrow':
                return { layers: [SELECT_LIST[name]], on: rowOn(state) }
            default:
                return undefined
        }
    },
    effect: (state) => {
        if (state !== 'disabled') return skip(`no effect of ${state} on a trigger`)
        const trigger = selectTrigger(select({}, { disabled: true }))
        return trigger === undefined
            ? undefined
            : {
                  layers: [classesOf(trigger)],
                  on: ['disabled'],
                  around: ancestors(trigger),
                  focusable: focusable(trigger),
              }
    },
    keys: {
        Tab: () =>
            focusable(selectTrigger(select())) && !focusable(selectTrigger(select({}, { disabled: true })))
                ? true
                : 'the trigger is out of the tab order, or a disabled one in it',
        'Enter, Space, ArrowDown, ArrowUp (the trigger has focus)': () => {
            const trigger = selectTrigger(select())
            return trigger?.tag === 'button' && trigger.attrs.role === 'combobox' && trigger.attrs['aria-haspopup'] === 'listbox'
                ? true
                : "the trigger is not Base UI's combobox button"
        },
        'a character (the trigger has focus and the list is closed)': BASE_UI('select', 'chooses by typing on its closed trigger'),
        'ArrowDown, ArrowUp (the list is open)': BASE_UI('select', 'moves the highlight'),
        'Home, End (the list is open)': BASE_UI('select', 'moves the highlight to the ends'),
        'a character (the list is open)': BASE_UI('select', 'moves the highlight by typing'),
        'Enter, Space (a row is highlighted)': () => focusBack(SELECT),
        'Escape (the list is open)': () => focusBack(SELECT),
    },
    more: () => {
        const trigger = selectTrigger(select())
        const quiet = selectTrigger(select({ variant: 'quiet' }))
        const swatch = swatchOf(themePicker('tidevann'))
        const on = (classes: string, read: Reader) => resolve([classes], [], read)
        // A field's options led by a theme's swatch draw the theme picker's part, in that theme.
        const fieldSwatch = swatchOf(
            selectField({
                options: [
                    { value: 'workspace', label: 'As the workspace' },
                    { value: 'paper', label: 'Paper', swatch: 'paper' },
                ],
                defaultValue: 'paper',
            }),
        )
        return [
            // The list's note: elevation-pop under it, as under every popup.
            check('pieces.list.rest.elevation', 'elevation-pop', elevationOf([POPUP_LOOK, SELECT_LIST.list])),
            check(
                'options.swatch (SelectField)',
                "the theme picker's swatch, in that theme",
                fieldSwatch?.attrs['data-theme-scope'] === 'paper' && classesOf(fieldSwatch) === classesOf(swatch)
                    ? "the theme picker's swatch, in that theme"
                    : undefined,
            ),
            check('options.variant.default', 'field', defaultIn(SELECT, 'function SelectTrigger(', 'variant')),
            check('options.size.default', 'md', defaultIn(SELECT, 'function SelectTrigger(', 'size')),
            check('options.alignItemWithTrigger.default', 'true', defaultIn(SELECT, 'function SelectContent(', 'alignItemWithTrigger')),
            check('options.detailPlacement.default', 'end', defaultIn(SELECT_FIELD, 'export function SelectField(', 'detailPlacement')),
            ...layoutChecks('select', {
                triggerPadStart: () => lengthOn(trigger, READ.padStart),
                triggerPadEnd: () => lengthOn(trigger, READ.padEnd),
                quietPadStart: () => lengthOn(quiet, READ.padStart),
                quietPadEnd: () => lengthOn(quiet, READ.padEnd),
                listGap: () => numberIn(SELECT, /function SelectContent[\s\S]*?sideOffset = (\d+),/),
                listMinWidth: () => numberIn(SELECT_LIST.list, /w-\(--anchor-width\) min-w-(\d+) /, 'step'),
                listInset: () => on(SELECT_LIST.list, READ.pad) ?? on(SELECT_LIST.list, READ.padX) ?? '0',
                rowPadStart: () => on(SELECT_LIST.row, READ.padStart),
                rowPadEnd: () => on(SELECT_LIST.row, READ.padEnd),
                checkEnd: () => on(SELECT_LIST.check, lengthOf('right-')),
                leadGap: () => {
                    // In the list the label's own gap, in the trigger the value's, which the trigger gives it.
                    const list = on(SELECT_LIST.label, READ.gap)
                    const value = resolve([classesOf(trigger)], ['*', 'data-[slot=select-value]'], READ.gap)
                    return list === value ? list : `${String(list)} in the list, ${String(value)} in the trigger`
                },
                detailGap: () => on(SELECT_LIST.detailEnd, READ.padStart),
                separatorGap: () => on(SELECT_LIST.separator, lengthOf('my-')),
                swatchGap: () => lengthOn(swatch?.parent, READ.gap),
                swatchDot: () =>
                    lengthOn(
                        themePicker('tidevann').find(
                            (element) => element.parent !== undefined && classesOf(element.parent).includes('w-7'),
                        ),
                        READ.square,
                    ),
                listEase: () => durationIn(SELECT_LIST.list, /duration-(\w+)/),
            }),
        ]
    },
}

// Toast

const TOAST = source('components/ui/toast.tsx')
type ToastType = 'success' | 'info' | 'warning' | 'error' | 'loading' | undefined
const toastsDrawn = new Map<string, El[]>()
/**
 * A toast of a type with every piece, drawn in the page: Toaster mounted, the toast added to its manager
 * (kept until closed), and the region's markup read back, since the toasts stand in a portal on the body.
 */
function toastDrawn(type: ToastType = 'error'): El[] {
    const known = toastsDrawn.get(String(type))
    if (known !== undefined) return known
    const manager = createToastManager()
    const elements = live(createElement(Toaster, { toastManager: manager }), () => {
        act(() => {
            manager.add({
                type,
                timeout: 0,
                title: 'import-orders failed',
                description: 'validate rejected 37 rows.',
                actionProps: { children: 'View run' },
            })
        })
        return parse(document.querySelector('[data-slot="toast-viewport"]')?.outerHTML ?? '')
    })
    toastsDrawn.set(String(type), elements)
    return elements
}
const slotted = (elements: El[], slot: string) => elements.find((element) => element.attrs['data-slot'] === slot)
/** Each piece of a drawn toast, by its name in the spec. */
const toastPieces = (type: ToastType = 'error'): Record<string, El | undefined> => {
    const elements = toastDrawn(type)
    const icon = slotted(elements, 'toast-icon')
    return {
        region: slotted(elements, 'toast-viewport'),
        toast: slotted(elements, 'toast'),
        content: slotted(elements, 'toast-content'),
        icon,
        mark: icon === undefined ? undefined : elements.find((element) => element.tag === 'svg' && element.parent === icon),
        title: slotted(elements, 'toast-title'),
        description: slotted(elements, 'toast-description'),
        action: slotted(elements, 'toast-action'),
        close: slotted(elements, 'toast-close'),
    }
}
/** A length a class of the region or the toast sets through a custom property (`[--gap:0.75rem]`), in px. */
const toastVar = (element: El | undefined, name: string) => numberIn(classesOf(element), new RegExp(`\\[--${name}:([\\d.]+)rem\\]`), 'rem')

const TOAST_ADAPTER: Adapter = {
    wordObjects: { TOAST_WORDS },
    complete: ['TOAST_WORDS'],
    words: { close: 'TOAST_WORDS.close', region: 'TOAST_WORDS.region' },
    options: {
        type: [...TOAST.matchAll(/type === '([a-z]+)'/g)].map((match) => match[1]),
        priority: skip("Base UI's own option, passed through toast.add"),
    },
    size: (size) => {
        const pieces = toastPieces()
        if (size === 'region') return skip('insets and the widest it takes, read in more')
        if (size === 'toast') return pieceWhere(pieces.content)
        if (size === 'mark') return skip("the icon's 16 is set on its box for any svg without a size, read in more")
        return pieceWhere(pieces[size])
    },
    paint: (group, name, state) => {
        if (group === 'variants') {
            const { mark } = toastPieces(name as ToastType)
            return mark === undefined ? undefined : { layers: [classesOf(mark)], on: [], mark: classesOf(mark) }
        }
        const pieces = toastPieces()
        if (name === 'mark') return skip('each type paints its mark: read under the variants')
        return pieceWhere(pieces[name], state === 'focus' ? ['focus-visible'] : state === 'hover' ? ['hover'] : [])
    },
    effect: () => skip('the toast states no effects'),
    keys: {
        'F6 (a toast is shown)': () =>
            toastPieces().region?.attrs['aria-label'] === TOAST_WORDS.region ? true : "the region is not named by the toast's words",
        'Tab (focus is in the toasts)': () => (focusable(toastPieces().toast) ? true : 'a toast takes no focus'),
        'Escape (focus is in a toast)': skip(
            "Base UI's toast closes on Escape it hears in a browser; happy-dom's focus is not followed here",
        ),
        'Enter, Space (the action or the close has focus)': () =>
            toastPieces().close?.tag === 'button' && toastPieces().action?.tag === 'button'
                ? true
                : 'the action or the close is not a button',
    },
    more: () => {
        const { region, toast, icon } = toastPieces()
        const regionClasses = classesOf(region)
        return [
            check('sizes.region.padX', '16', numberIn(regionClasses, /(?:^|\s)inset-x-(\d+)(?:\s|$)/, 'step')),
            check('sizes.region.padY', '16', numberIn(regionClasses, /(?:^|\s)bottom-(\d+)(?:\s|$)/, 'step')),
            check('sizes.region.width', '384', /(?:^|\s)max-w-sm(?:\s|$)/.test(regionClasses) ? '384' : undefined),
            check('sizes.mark.icon', '16', numberIn(classesOf(icon), /\]:size-(\d+)/, 'step')),
            ...layoutChecks('toast', {
                stackGap: () => toastVar(toast, 'gap'),
                peek: () => toastVar(toast, 'peek'),
                enter: () => numberIn(classesOf(toast), /\[transition:transform_(\d+)ms/),
            }),
        ]
    },
}

// Tooltip

const TOOLTIP = source('components/ui/tooltip.tsx')
/** The box and its arrow open in a portal no server drawing reaches: their classes are read from the source. */
const TOOLTIP_BOX = literalAfter(TOOLTIP, 'data-slot="tooltip-content"', 'className={cn(')
const TOOLTIP_ARROW = literalAfter(TOOLTIP, '<TooltipPrimitive.Arrow className=')
const tooltipTrigger = () =>
    draw(
        TooltipProvider,
        {},
        createElement(
            Tooltip,
            null,
            createElement(TooltipTrigger, null, 'Run'),
            createElement(TooltipContent, null, 'Run import-orders now'),
        ),
    ).find((element) => element.attrs['data-slot'] === 'tooltip-trigger')
const keyCap = () => draw(Kbd, { children: 'P' })[0]
/** A key cap inside the box: the box's slot it takes its look from. */
const IN_TOOLTIP = ['in-data-[slot=tooltip-content]']

const TOOLTIP_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        side: positionValues(TOOLTIP, 'TooltipContentProps', 'side'),
        align: positionValues(TOOLTIP, 'TooltipContentProps', 'align'),
    },
    size: (size) => {
        if (size === 'box') return { layers: [TOOLTIP_BOX], on: [] }
        if (size === 'arrow') return { layers: [TOOLTIP_ARROW], on: [] }
        if (size === 'keys') return pieceWhere(keyCap())
        if (size === 'trigger') return pieceWhere(tooltipTrigger())
        return undefined
    },
    paint: (_, name) => {
        if (name === 'box') return { layers: [TOOLTIP_BOX], on: [] }
        if (name === 'arrow') return { layers: [TOOLTIP_ARROW], on: [] }
        if (name === 'keys') return pieceWhere(keyCap(), IN_TOOLTIP)
        return undefined
    },
    effect: () => skip('the tooltip states no effects'),
    keys: {
        'Tab (focus reaches the trigger)': skip("Base UI's tooltip opens on focus-visible in a browser; nothing on the server shows it"),
        'Escape (the box is shown)': skip("Base UI's tooltip closes on Escape in a browser; the server draws it closed"),
    },
    more: () => {
        const containers = readFileSync(join(ROOT, 'node_modules', 'tailwindcss', 'theme.css'), 'utf8')
        const xs = /--container-xs: ([\d.]+)rem;/.exec(containers)?.[1]
        // The library's own delay, the trigger's default with or without a provider, and the provider's when it gives none.
        const delay = numberIn(TOOLTIP, /export const TOOLTIP_DELAY = (\d+)\b/)
        const ownDefault =
            /function TooltipTrigger\(\{ className, delay, \.\.\.props \}/.test(TOOLTIP) &&
            /delay=\{delay \?\? shared\}/.test(TOOLTIP) &&
            /function TooltipProvider\(\{ delay = TOOLTIP_DELAY,/.test(TOOLTIP)
        return [
            check('options.side.default', 'top', defaultIn(TOOLTIP, 'function TooltipContent(', 'side')),
            check('options.align.default', 'center', defaultIn(TOOLTIP, 'function TooltipContent(', 'align')),
            check(
                'options.sideOffset.default',
                String(SPECS.get('tooltip')?.options?.sideOffset?.default),
                defaultIn(TOOLTIP, 'function TooltipContent(', 'sideOffset'),
            ),
            check('options.delay.default', String(SPECS.get('tooltip')?.options?.delay?.default), ownDefault ? delay : undefined),
            ...layoutChecks('tooltip', {
                maxWidth: () => (/(?:^|\s)max-w-xs(?:\s|$)/.test(TOOLTIP_BOX) && xs !== undefined ? String(Number(xs) * 16) : undefined),
                gap: () => defaultIn(TOOLTIP, 'function TooltipContent(', 'sideOffset'),
                keysPadEnd: () => resolve([TOOLTIP_BOX], ['has-data-[slot=kbd]'], READ.padEnd),
                openDelay: () => (ownDefault ? delay : "Base UI's own delay, or a provider's"),
                // A tap's hold is `tapTip`'s, `TIP_HOLD` unless given, and the tooltip hands it no other.
                tapHold: () =>
                    waitToken(
                        'tip-hold',
                        'TIP_HOLD',
                        /hold: number = TIP_HOLD\)/.test(source('lib/tap-tip.ts')) && /tapTip\(\w+\)/.test(TOOLTIP),
                    ),
            }),
        ]
    },
}

// Dropdown menu

const DROPDOWN = source('components/ui/dropdown-menu.tsx')
/** The menu opens in a portal, and its parts load after the page is drawn: its classes are read from the source. */
const MENU = {
    popup: [POPUP_LOOK, literalAfter(DROPDOWN, 'data-slot="dropdown-menu-content"', 'className={cn(', 'POPUP,')],
    item: [literalAfter(DROPDOWN, 'const ROW_HEIGHT ='), literalAfter(DROPDOWN, 'function DropdownMenuItem(', 'ROW_HEIGHT,')],
    checkItem: [literalAfter(DROPDOWN, 'const ROW_HEIGHT ='), literalAfter(DROPDOWN, 'function DropdownMenuCheckboxItem(', 'ROW_HEIGHT,')],
    subTrigger: [literalAfter(DROPDOWN, 'const ROW_HEIGHT ='), literalAfter(DROPDOWN, 'function DropdownMenuSubTrigger(', 'ROW_HEIGHT,')],
    check: [literalAfter(DROPDOWN, 'function DropdownMenuCheckboxItem(', '<span', 'className=')],
    label: [literalAfter(DROPDOWN, 'data-slot="dropdown-menu-label"', 'cn(')],
    separator: [literalAfter(DROPDOWN, 'data-slot="dropdown-menu-separator"', 'cn(')],
    shortcut: [literalAfter(DROPDOWN, 'data-slot="dropdown-menu-shortcut"', 'cn(')],
    submenu: [literalAfter(DROPDOWN, 'data-slot="dropdown-menu-sub-content"', 'cn(')],
}
const GUTTER = literalAfter(DROPDOWN, 'const GUTTER =')
/** The menu's trigger as the server draws it: the stand-in until Base UI's menu has loaded. */
const menuTrigger = () =>
    draw(
        DropdownMenu,
        {},
        createElement(DropdownMenuTrigger, null, 'Actions'),
        createElement(DropdownMenuContent, null, createElement(DropdownMenuItem, null, 'Run')),
    ).find((element) => element.attrs['data-slot'] === 'dropdown-menu-trigger')
/** The variants a row's state turns on; a row that is not destructive says so. */
const MENU_ON: Record<string, string[]> = {
    rest: ['not-data-[variant=destructive]'],
    highlighted: ['focus', 'not-data-[variant=destructive]', 'group-focus/dropdown-menu-item'],
    destructive: ['data-[variant=destructive]', '*', '[svg]'],
    'destructive+highlighted': ['data-[variant=destructive]', 'focus'],
    disabled: ['data-disabled', 'not-data-[variant=destructive]'],
    subOpen: ['data-popup-open', 'data-open'],
}

const DROPDOWN_MENU_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        align: positionValues(DROPDOWN, 'DropdownMenuContentProps', 'align'),
        side: positionValues(DROPDOWN, 'DropdownMenuContentProps', 'side'),
        variant: propValues(DROPDOWN, 'DropdownMenuItemProps', 'variant'),
    },
    size: (size) => {
        if (size === 'trigger') return pieceWhere(menuTrigger())
        return size in MENU ? { layers: MENU[size as keyof typeof MENU], on: [] } : undefined
    },
    paint: (_, name, state) => {
        const on = MENU_ON[state]
        if (on === undefined) return skip(`no way to reach ${state} on a menu`)
        if (!(name in MENU)) return undefined
        const layers = MENU[name as keyof typeof MENU]
        return { layers, on, mark: name === 'item' ? layers[1] : undefined }
    },
    effect: () => skip('the menu states no effects'),
    keys: {
        Tab: () => (focusable(menuTrigger()) ? true : 'the trigger is out of the tab order'),
        'ArrowDown, ArrowUp, Enter, Space (the trigger has focus)': () =>
            menuTrigger()?.tag === 'button' &&
            standInOpens('ArrowDown', true) &&
            standInOpens('ArrowUp', true) &&
            !standInOpens('Enter', true)
                ? true
                : 'the trigger is not a native button, or the stand-in does not open on the arrows',
        'ArrowDown, ArrowUp (the menu is open)': () =>
            /function DropdownMenu\(\{ loopFocus = false,/.test(DROPDOWN) &&
            /function DropdownMenuSub\(\{ loopFocus = false,/.test(DROPDOWN)
                ? true
                : 'the menu or its submenu wraps at its ends (loopFocus)',
        'Home, End (the menu is open)': BASE_UI('menu', 'moves the highlight to the ends'),
        'a character (the menu is open)': BASE_UI('menu', 'moves the highlight by typing'),
        'Enter, Space (a row is highlighted)': BASE_UI('menu', 'does the highlighted row'),
        'ArrowRight (a submenu row is highlighted)': BASE_UI('menu', 'opens a submenu'),
        'ArrowLeft (in a submenu)': BASE_UI('menu', 'closes a submenu'),
        'Escape (the menu is open)': () => focusBack(DROPDOWN),
    },
    more: () => {
        const on = (classes: string, read: Reader) => resolve([classes], [], read)
        return [
            // The popup's note: elevation-pop under the menu and its submenus alike.
            check('pieces.popup.rest.elevation', 'elevation-pop', elevationOf(MENU.popup)),
            check('options.align.default', 'start', defaultIn(DROPDOWN, 'function DropdownMenuContent(', 'align')),
            check('options.side.default', 'bottom', defaultIn(DROPDOWN, 'function DropdownMenuContent(', 'side')),
            check('options.variant.default', 'default', defaultIn(DROPDOWN, 'function DropdownMenuItem(', 'variant')),
            ...layoutChecks('dropdown-menu', {
                gap: () => defaultIn(DROPDOWN, 'function DropdownMenuContent(', 'sideOffset'),
                minWidth: () => numberIn(MENU.popup[1], /min-w-\[max\(var\(--anchor-width\),--spacing\((\d+)\)\)\]/, 'step'),
                windowRoom: () => numberIn(MENU.popup[1], /max-w-\[calc\(100vw-(\d+)rem\)\]/, 'rem'),
                gutter: () => numberIn(GUTTER, /\*\*:data-menu-row:pl-(\d+)$/, 'step'),
                checkStart: () => on(MENU.check[0], lengthOf('left-')),
                checkItemPadEnd: () => on(MENU.checkItem[1], READ.padEnd),
                separatorGap: () => on(MENU.separator[0], lengthOf('my-')),
                submenuMinWidth: () => on(MENU.submenu[0], lengthOf('min-w-')),
                submenuGap: () => defaultIn(DROPDOWN, 'function DropdownMenuSubContent(', 'sideOffset'),
                openEase: () => durationIn(MENU.popup[1], /duration-(\w+)/),
            }),
        ]
    },
}

// What the dialogs share: Tailwind's sizes the classes name, and the dialog's box

const TAILWIND = readFileSync(join(ROOT, 'node_modules', 'tailwindcss', 'theme.css'), 'utf8')
/** A Tailwind container or breakpoint size, in px. */
const tailwind = (kind: 'container' | 'breakpoint', name: string) => {
    const rem = new RegExp(`--${kind}-${name}: ([\\d.]+)rem;`).exec(TAILWIND)?.[1]
    return rem === undefined ? undefined : String(Number(rem) * 16)
}
/** The width a `md:max-w-<size>` class holds from 768 up, where a dialog is a box, in px. */
const widthFrom = (classes: string | undefined) => {
    const size = /(?:^|\s)md:max-w-(\w+)(?:\s|$)/.exec(classes ?? '')?.[1]
    return size === undefined ? undefined : tailwind('container', size)
}
/** The window width below which a class list's `max-sm` variants hold, in px. */
const belowSm = (classes: string) => (/(?:^|\s)max-sm:/.test(classes) ? tailwind('breakpoint', 'sm') : undefined)
/** The breakpoint below which a class list's `max-md` variants hold: `md`, which tokens.json defines for the classes. */
const belowMd = (classes: string) => (/(?:^|\s)max-md:/.test(classes) ? 'breakpoint-md' : undefined)

const DIALOG = source('components/ui/dialog.tsx')
const DIALOG_SHELL = source('components/DialogShell.tsx')
/** The dialog opens in a portal, which a server drawing leaves out: its classes are read from the sources. */
const DIALOG_PARTS = {
    backdrop: literalAfter(DIALOG, 'data-slot="dialog-overlay"', 'className={cn('),
    box: literalAfter(DIALOG, 'data-slot="dialog-content"', 'className={cn('),
    close: literalAfter(DIALOG, 'render={<Button variant="ghost" className='),
    title: literalAfter(DIALOG, 'data-slot="dialog-title"', 'cn('),
    description: literalAfter(DIALOG, 'data-slot="dialog-description"', 'cn('),
    shellBox: literalAfter(DIALOG_SHELL, '<DialogContent', 'className={cn('),
    sheet: literalAfter(DIALOG_SHELL, 'export const SHEET ='),
    fit: literalAfter(DIALOG_SHELL, 'const FIT_WIDTHS', 'sm:'),
    body: literalAfter(DIALOG_SHELL, '<div ref={body} className='),
    footer: literalAfter(DIALOG_SHELL, '<DialogFooter', 'cn('),
    note: literalAfter(DIALOG_SHELL, '{footer !== undefined && <div className='),
    verbs: literalAfter(DIALOG_SHELL, '{/* As wide as', '<div className='),
    nested: literalAfter(DIALOG_SHELL, 'export const NESTED ='),
}
/** The widths a dialog takes by name, and the classes each is drawn with. */
const DIALOG_WIDTHS = Object.fromEntries(
    [...(/const WIDTHS = \{([\s\S]*?)\} as const/.exec(DIALOG_SHELL)?.[1] ?? '').matchAll(/\n\s+(\w+): '([^']+)'/g)].map((match) => [
        match[1],
        match[2],
    ]),
)
/** The footer band as the primitive draws it, outside any dialog. */
const footerBand = () => classesOf(draw(DialogFooter, {}, 'Done')[0])
/** The corner close: a ghost square button at sm, placed in the box's corner. */
const cornerClose = () => {
    const drawn = button({ variant: 'ghost', size: 'sm', square: true })
    return {
        layers: [classesOf(firstButton(drawn)), DIALOG_PARTS.close],
        on: [] as string[],
    }
}
const SHUT_REASON = 'The name is unchanged.'
/** The confirm a dialog draws with a reason or busy, as the dialog hands them to its button. */
const confirmWhere = (state: 'shut' | 'busy') => {
    const confirm = {
        label: 'Save',
        onConfirm: noop,
        ...(state === 'shut' ? { why: SHUT_REASON } : { busy: true }),
    }
    const handed = live(
        createElement(DialogShell, {
            open: true,
            onOpenChange: noop,
            title: 'Rename',
            confirm,
        }),
        () => {
            const verb = [...document.querySelectorAll('[role="dialog"] button')].find((one) => one.textContent === 'Save')
            if (state === 'busy') return verb?.getAttribute('aria-busy') === 'true'
            const said = verb?.getAttribute('aria-describedby')?.split(' ') ?? []
            return said.some((id) => document.getElementById(id)?.textContent === SHUT_REASON)
        },
    )
    if (!handed) return undefined
    return buttonWhere(button(state === 'shut' ? { reason: SHUT_REASON } : { busy: true }), 'disabled')
}

/** The release a busy dialog is drawn with here, in ms: short, so the wait runs out within a probe. */
// Long enough that the dialog is up and Escape pressed before it passes, on a loaded machine too.
const RELEASE_HERE = 500

/**
 * What Escape does to an open dialog with the props: `closes`, `held`, or for one still held once
 * it has waited past its busy release, `held, then closes`.
 */
async function dialogEscapes(props: Partial<DialogShellProps>): Promise<string> {
    let closed = false
    const all = {
        open: true,
        onOpenChange: (next: boolean) => {
            closed ||= !next
        },
        title: 'Rename',
        busyRelease: RELEASE_HERE,
        ...props,
    }
    return liveWaiting(createElement(DialogShell, all), async () => {
        const escape = () => press(document.activeElement ?? document.body, 'Escape')
        escape()
        if (closed) return 'closes'
        if (props.confirm?.busy !== true) return 'held'
        // Pressed again until the release lets it go, or long past it.
        const released = await until(() => {
            escape()
            return closed
        })
        return released ? 'held, then closes' : 'held'
    })
}

const DIALOG_ADAPTER: Adapter = {
    wordObjects: { DIALOG_SHELL_WORDS },
    complete: ['DIALOG_SHELL_WORDS'],
    words: {
        cancel: 'DIALOG_SHELL_WORDS.cancel',
        back: 'DIALOG_SHELL_WORDS.back',
        close: 'DIALOG_SHELL_WORDS.close',
        stopWaiting: 'DIALOG_SHELL_WORDS.stopWaiting',
    },
    options: {
        width: Object.keys(DIALOG_WIDTHS),
        phone: propValues(DIALOG_SHELL, 'DialogShellProps', 'phone'),
    },
    size: (size, key) => {
        if (['sm', 'md', 'lg', 'xl', 'full'].includes(size)) return skip('read in more: the width a name holds from 640 up')
        const read: Record<string, Where | undefined> = {
            box: { layers: [DIALOG_PARTS.box, DIALOG_PARTS.shellBox], on: [] },
            header: pieceWhere(draw(DialogHeader, {}, 'Rename')[0]),
            title: { layers: [DIALOG_PARTS.title], on: [] },
            description: { layers: [DIALOG_PARTS.description], on: [] },
            close: cornerClose(),
            body: { layers: [DIALOG_PARTS.body], on: [] },
            footer: { layers: [footerBand(), DIALOG_PARTS.footer], on: [] },
            note: { layers: [DIALOG_PARTS.note], on: [] },
            verbs: { layers: [DIALOG_PARTS.verbs], on: [] },
        }
        // The close's icon is the button's own, sized by its classes as every button's is.
        if (size === 'close' && key === 'icon') return { ...cornerClose(), on: [] }
        return read[size]
    },
    paint: (_, name, state) => {
        switch (name) {
            case 'backdrop':
                return { layers: [DIALOG_PARTS.backdrop], on: [] }
            case 'box':
                return {
                    layers: [DIALOG_PARTS.box, DIALOG_PARTS.shellBox, ...(state === 'phone' ? [DIALOG_PARTS.sheet] : [])],
                    on: state === 'phone' ? ['max-md'] : [],
                }
            case 'nestedShade':
                return {
                    layers: [DIALOG_PARTS.nested],
                    on: state === 'nested' ? ['data-nested-dialog-open', 'after'] : [],
                }
            case 'title':
                return { layers: [DIALOG_PARTS.title], on: [] }
            case 'description':
                return { layers: [DIALOG_PARTS.description], on: [] }
            case 'footer':
                return { layers: [footerBand(), DIALOG_PARTS.footer], on: [] }
            case 'note':
                return { layers: [DIALOG_PARTS.note], on: [] }
            default:
                return undefined
        }
    },
    effect: (state) => {
        if (state === 'shut' || state === 'busy') return confirmWhere(state)
        return skip(`no effect of ${state} on the confirm`)
    },
    keys: {
        Tab: BASE_UI('dialog', 'holds focus inside'),
        'Escape (dismissible, and not busy or busy past busy-release)': async () =>
            (await dialogEscapes({})) === 'closes' &&
            (await dialogEscapes({ dismissible: false })) === 'held' &&
            (await dialogEscapes({
                confirm: { label: 'Save', onConfirm: noop, busy: true },
            })) === 'held, then closes'
                ? true
                : 'Escape is not held while the dialog cannot be dismissed, or while busy before the wait',
        'Enter (the confirm has focus (initialFocus confirm opens on it), not shut or busy)': async () =>
            firstButton(button())?.tag === 'button' &&
            (await liveWaiting(
                createElement(DialogShell, {
                    open: true,
                    onOpenChange: noop,
                    title: 'Rename',
                    initialFocus: 'confirm',
                    confirm: { label: 'Save', onConfirm: noop },
                }),
                () => until(() => document.activeElement?.textContent === 'Save'),
            ))
                ? true
                : 'the confirm is not a native button, or initialFocus confirm does not focus it',
    },
    more: () => {
        const close = cornerClose().layers[1]
        const inset = (side: 'top' | 'right') => resolve([close], [], lengthOf(`${side}-`))
        return [
            ...['sm', 'md', 'lg', 'xl'].map((size) =>
                check(`sizes.${size}.width`, String(SPECS.get('dialog')?.sizes?.[size]?.width), widthFrom(DIALOG_WIDTHS[size])),
            ),
            // A boxed dialog stands on elevation-dialog; a full-screen sheet has none.
            check('pieces.box.rest.elevation', 'elevation-dialog', elevationOf([DIALOG_PARTS.box, DIALOG_PARTS.shellBox])),
            check(
                'pieces.box.phone.elevation',
                'none',
                elevationOf([DIALOG_PARTS.box, DIALOG_PARTS.shellBox, DIALOG_PARTS.sheet], ['max-md']),
            ),
            // A fit dialog, as ConfirmDialog is, stays a box below md at its width, inside the window's margins.
            check(
                'options.phone (fit)',
                'sm 384 below md too',
                /^max-md:max-w-\[min\(24rem,calc\(100%-2rem\)\)\]$/.test(DIALOG_PARTS.fit) &&
                    /phone === 'sheet' \? SHEET : FIT_WIDTHS\[width\]/.test(DIALOG_SHELL)
                    ? 'sm 384 below md too'
                    : undefined,
            ),
            check('options.width.default', 'md', defaultIn(DIALOG_SHELL, 'export function DialogShell(', 'width')),
            check('options.busyRelease.default', String(SPECS.get('dialog')?.options?.busyRelease?.default), BUSY_WAIT),
            check('options.phone.default', 'sheet', defaultIn(DIALOG_SHELL, 'export function DialogShell(', 'phone')),
            check('options.dismissible.default', 'true', defaultIn(DIALOG_SHELL, 'export function DialogShell(', 'dismissible')),
            check(
                'options.closeOnOutsidePress.default',
                'true',
                defaultIn(DIALOG_SHELL, 'export function DialogShell(', 'closeOnOutsidePress'),
            ),
            // ConfirmDialog is the dialog at sm, sized to its content on a phone.
            check(
                'options.width (ConfirmDialog)',
                'sm, phone fit',
                /export function ConfirmDialog[\s\S]*?width="sm"\s+phone="fit"/.test(DIALOG_SHELL) ? 'sm, phone fit' : undefined,
            ),
            check(
                'words.close (the corner close)',
                'words.close',
                /closeLabel=\{words\.close\}/.test(DIALOG_SHELL) ? 'words.close' : undefined,
            ),
            ...layoutChecks('dialog', {
                windowRoom: () => numberIn(DIALOG_PARTS.box, /max-w-\[calc\(100%-(\d+)rem\)\]/, 'rem'),
                heightRoom: () => numberIn(DIALOG_PARTS.shellBox, /max-h-\[calc\(100svh-(\d+)rem\)\]/, 'rem'),
                closeInset: () =>
                    inset('top') === inset('right') ? inset('top') : `${String(inset('top'))} down, ${String(inset('right'))} in`,
                closeRoom: () => numberIn(DIALOG_SHELL, /parts\.close \? 'pr-(\d+)'/, 'step'),
                busyRelease: () => busyReleaseIn(DIALOG_SHELL, 'export function DialogShell('),
                phoneBelow: () => belowMd(DIALOG_PARTS.sheet),
                openEase: () => durationIn(DIALOG_PARTS.box, /duration-(\w+)/),
            }),
        ]
    },
}

// Settings dialog

const SETTINGS = source('components/SettingsDialog.tsx')
const SETTINGS_PARTS = source('components/settings-parts.tsx')
const SETTING_ROW = source('components/SettingRow.tsx')
/** The settings dialog opens in a portal, and its navigation is a private module: its classes are read from the sources. */
const SETTINGS_LOOK = {
    box: literalAfter(SETTINGS, '<DialogContent', 'className={cn('),
    sheet: /NESTED,\s*SHEET\b/.test(SETTINGS) ? DIALOG_PARTS.sheet : '',
    head: literalAfter(SETTINGS, '<div className='),
    column: literalAfter(SETTINGS, '<nav', 'cn('),
    pane: literalAfter(SETTINGS, 'ref={pane}', 'cn('),
    heading: literalAfter(SETTINGS, '<h2 className='),
    noMatch: literalAfter(SETTINGS, 'shown === undefined ? (', '<p className='),
    footer: literalAfter(SETTINGS, '<DialogFooter className='),
    saved: literalAfter(SETTINGS, '<div role="status" className='),
    group: literalAfter(SETTINGS_PARTS, '<div key={group.id} className='),
    groupTitle: literalAfter(SETTINGS_PARTS, '{group.title !== undefined && <div className='),
    entry: literalAfter(SETTINGS_PARTS, '<button', 'cn('),
    entryInDialog: literalAfter(SETTINGS_PARTS, '<button', '? ['),
    entryShown: literalAfter(SETTINGS_PARTS, '<button', '? [', 'chosen', '? '),
    entryRest: literalAfter(SETTINGS_PARTS, '<button', '? [', 'chosen', '? ', ': '),
    entryIcon: literalAfter(SETTINGS_PARTS, '<Icon className='),
    chevron: literalAfter(SETTINGS_PARTS, '<ChevronRight className='),
    lead: literalAfter(SETTINGS_PARTS, '{section.lead !== undefined && <div className='),
    rows: literalAfter(SETTINGS_PARTS, 'const rows = (', '<div className='),
}
const SETTINGS_BOX = [DIALOG_PARTS.box, SETTINGS_LOOK.box]
/** An entry in the dialog's column: from 768 (`md`) it is marked and hovered; below it, a finger-tall row of the list. */
const entryWhere = (state: string): Where => {
    const shown = state === 'shown'
    const layers = [SETTINGS_LOOK.entry, SETTINGS_LOOK.entryInDialog, shown ? SETTINGS_LOOK.entryShown : SETTINGS_LOOK.entryRest]
    const on: Record<string, string[]> = {
        hover: ['md', 'hover'],
        focus: ['md', 'focus-visible'],
        phoneList: [],
    }
    return { layers, on: on[state] ?? ['md'] }
}
/** A setting's row, with a note: the row, the grid that places its control, its title, description and note. */
const SETTING = once(() => {
    const elements = draw(SettingRow, {
        title: 'Theme',
        description: 'The colors of surfaces',
        note: 'Applies on this device',
        control: 'x',
    })
    const row = elements.find((element) => element.attrs['data-slot'] === 'setting-row')
    return {
        row,
        grid: elements.find((element) => element.parent === row),
        title: byText(elements, 'div', 'Theme'),
        description: byText(elements, 'div', 'The colors of surfaces'),
        note: byText(elements, 'div', 'Applies on this device'),
    }
})

/**
 * Draws an open settings dialog in the page on a section that resets and one that does not, with
 * `active` shown, and hands `look` what it has said (`active <id>`, `reset <id>`) and a way to find
 * a button in the page by its words.
 */
const liveSettings = <T>(active: string, look: (said: string[], button: (words: string) => HTMLButtonElement | undefined) => T) => {
    const said: string[] = []
    const groups = [
        {
            id: 'workspace',
            sections: [
                {
                    id: 'appearance',
                    label: 'Appearance',
                    settings: [{ id: 'density', title: 'Density', control: 'Compact' }],
                },
                {
                    id: 'notifications',
                    label: 'Notifications',
                    reset: false,
                    settings: [{ id: 'digest', title: 'Digest', control: 'Daily' }],
                },
            ],
        },
    ]
    const props = {
        open: true,
        onOpenChange: noop,
        groups,
        active,
        onActiveChange: (id: string) => said.push(`active ${id}`),
        search: '',
        onSearchChange: noop,
        onReset: (id?: string) => said.push(`reset ${String(id)}`),
    }
    return live(createElement(SettingsDialog, props), () =>
        look(said, (words) => [...document.querySelectorAll('button')].find((one) => one.textContent === words)),
    )
}

const SETTINGS_DIALOG_ADAPTER: Adapter = {
    wordObjects: { SETTINGS_DIALOG_WORDS },
    complete: ['SETTINGS_DIALOG_WORDS'],
    words: {
        title: 'SETTINGS_DIALOG_WORDS.title',
        search: 'SETTINGS_DIALOG_WORDS.search',
        searchLabel: 'SETTINGS_DIALOG_WORDS.searchLabel',
        clear: 'SETTINGS_DIALOG_WORDS.clear',
        noMatch: 'SETTINGS_DIALOG_WORDS.noMatch',
        saved: 'SETTINGS_DIALOG_WORDS.saved',
        done: 'SETTINGS_DIALOG_WORDS.done',
        reset: 'SETTINGS_DIALOG_WORDS.reset',
        resetSection: ['SETTINGS_DIALOG_WORDS.resetSection', (said: (section: string) => string, fill) => said(String(fill.section))],
        resetSectionDetail: [
            'SETTINGS_DIALOG_WORDS.resetSectionDetail',
            (said: (section: string) => string, fill) => said(String(fill.section)),
        ],
        resetAll: 'SETTINGS_DIALOG_WORDS.resetAll',
        resetAllDetail: 'SETTINGS_DIALOG_WORDS.resetAllDetail',
        resetConfirm: 'SETTINGS_DIALOG_WORDS.resetConfirm',
        cancel: 'SETTINGS_DIALOG_WORDS.cancel',
        close: 'SETTINGS_DIALOG_WORDS.close',
        back: 'SETTINGS_DIALOG_WORDS.back',
    },
    options: {
        phoneStart: propValues(SETTINGS, 'SettingsDialogProps', 'phoneStart'),
        resetScope: propValues(SETTINGS, 'SettingsDialogProps', 'resetScope'),
        layout: propValues(SETTING_ROW, 'SettingRowProps', 'layout'),
    },
    size: (size, key) => {
        const setting = SETTING()
        if (size === 'box' && (key === 'width' || key === 'height')) return skip('read in more: its width from 640 up and its height clamp')
        if (size === 'entry' && key === 'icon') return { layers: [SETTINGS_LOOK.entryIcon], on: [] }
        const read: Record<string, Where | undefined> = {
            box: { layers: SETTINGS_BOX, on: [] },
            head: { layers: [SETTINGS_LOOK.head], on: [] },
            title: { layers: [DIALOG_PARTS.title], on: [] },
            close: /<DialogClose render=\{<Button variant="ghost" size="sm" square/.test(SETTINGS) ? cornerClose() : undefined,
            column: { layers: [SETTINGS_LOOK.column], on: ['md'] },
            groupTitle: { layers: [SETTINGS_LOOK.groupTitle], on: [] },
            entry: entryWhere('rest'),
            pane: { layers: [SETTINGS_LOOK.pane], on: ['md'] },
            heading: { layers: [SETTINGS_LOOK.heading], on: [] },
            row: pieceWhere(key === 'gap' ? setting.grid : setting.row),
            rowTitle: pieceWhere(setting.title),
            rowDescription: pieceWhere(setting.description),
            rowNote: pieceWhere(setting.note),
            footer: { layers: [footerBand(), SETTINGS_LOOK.footer], on: [] },
            saved: { layers: [SETTINGS_LOOK.saved], on: [] },
        }
        return read[size]
    },
    paint: (_, name, state) => {
        const setting = SETTING()
        switch (name) {
            case 'box':
                return { layers: SETTINGS_BOX, on: [] }
            case 'head':
                return { layers: [SETTINGS_LOOK.head], on: [] }
            case 'title':
                return { layers: [DIALOG_PARTS.title], on: [] }
            case 'column':
                return { layers: [SETTINGS_LOOK.column], on: ['md'] }
            case 'groupTitle':
                return { layers: [SETTINGS_LOOK.groupTitle], on: [] }
            case 'entry':
                return entryWhere(state)
            case 'chevron':
                return { layers: [SETTINGS_LOOK.chevron], on: [] }
            case 'heading':
                return { layers: [SETTINGS_LOOK.heading], on: [] }
            case 'lead':
                return { layers: [SETTINGS_LOOK.lead], on: [] }
            case 'rowTitle':
                return pieceWhere(setting.title)
            case 'rowDescription':
                return pieceWhere(setting.description)
            case 'rowNote':
                return pieceWhere(setting.note)
            case 'rowRule':
                return { layers: [SETTINGS_LOOK.rows], on: [] }
            case 'noMatch':
                return { layers: [SETTINGS_LOOK.noMatch], on: [] }
            case 'footer':
                return { layers: [footerBand(), SETTINGS_LOOK.footer], on: [] }
            case 'saved':
                return { layers: [SETTINGS_LOOK.saved], on: [] }
            default:
                return undefined
        }
    },
    effect: () => skip('the settings dialog states no effects'),
    keys: {
        Tab: BASE_UI('dialog', 'holds focus inside'),
        'Enter, Space (an entry has focus)': () =>
            liveSettings('appearance', (said, button) => {
                const entry = button('Notifications')
                act(() => entry?.click())
                return entry?.tagName === 'BUTTON' && entry.type === 'button' && said.join(' ') === 'active notifications'
            })
                ? true
                : 'an entry is not a native button that chooses its section',
        'Escape (no layer is open over it)': BASE_UI('dialog', 'closes on Escape'),
    },
    more: () => {
        const setting = SETTING()
        const route = SPECS.get('settings-dialog')?.routes?.settings ?? ''
        return [
            check('sizes.box.width', '896', widthFrom(SETTINGS_LOOK.box)),
            // The settings dialog stands on elevation-dialog as every boxed dialog does; its sheet below md has none.
            check('pieces.box.rest.elevation', 'elevation-dialog', elevationOf(SETTINGS_BOX)),
            // A phone's view is decided at the same line: the search takes focus from md up.
            check(
                'layout.phoneBelow (focus)',
                'breakpoint-md',
                /matchMedia\('\(min-width: 48rem\)'\)/.test(SETTINGS) ? 'breakpoint-md' : undefined,
            ),
            check('sizes.box.height', '704', numberIn(SETTINGS_LOOK.box, /h-\[min\((\d+)rem,/, 'rem')),
            check('options.phoneStart.default', 'list', defaultIn(SETTINGS, 'export function SettingsDialog(', 'phoneStart')),
            check('options.resetScope.default', 'section', defaultIn(SETTINGS, 'export function SettingsDialog(', 'resetScope')),
            check('options.layout.default', 'auto', defaultIn(SETTING_ROW, 'export function SettingRow(', 'layout')),
            check(
                'states.noReset',
                'no Reset to defaults for a section with reset false',
                liveSettings('appearance', (_, button) => button(SETTINGS_DIALOG_WORDS.reset) !== undefined) &&
                    liveSettings('notifications', (_, button) => button(SETTINGS_DIALOG_WORDS.reset) === undefined)
                    ? 'no Reset to defaults for a section with reset false'
                    : undefined,
            ),
            check(
                'states.confirming',
                'a ConfirmDialog with a destructive resetConfirm',
                liveSettings('appearance', (said, button) => {
                    act(() => button(SETTINGS_DIALOG_WORDS.reset)?.click())
                    const asked = said.length === 0 && document.querySelectorAll('[role="dialog"]').length === 2
                    const confirm = button(SETTINGS_DIALOG_WORDS.resetConfirm)
                    const destructive = confirm?.className.includes('text-destructive') === true
                    act(() => confirm?.click())
                    return asked && destructive && said.join(' ') === 'reset appearance'
                })
                    ? 'a ConfirmDialog with a destructive resetConfirm'
                    : undefined,
            ),
            check('routes.settings', route, route.startsWith('#/settings') && typeof useOverlayRoute === 'function' ? route : undefined),
            ...layoutChecks('settings-dialog', {
                windowRoom: () => numberIn(DIALOG_PARTS.box, /max-w-\[calc\(100%-(\d+)rem\)\]/, 'rem'),
                heightRoom: () => numberIn(SETTINGS_LOOK.box, /calc\(100svh-(\d+)rem\)/, 'rem'),
                groupTitleBelow: () => resolve([SETTINGS_LOOK.groupTitle], [], lengthOf('pb-')),
                entryGap: () => resolve([SETTINGS_LOOK.group], [], READ.gap),
                headingBelow: () => resolve([SETTINGS_LOOK.heading], [], lengthOf('pb-')),
                descriptionTop: () => lengthOn(setting.description, lengthOf('mt-')),
                noteTop: () => lengthOn(setting.note, lengthOf('mt-')),
                controlTop: () => numberIn(SETTING_ROW, /layout !== 'trailing' && 'mt-(\d+)'/, 'step'),
                trailingFrom: () => (/@lg:grid-cols-/.test(SETTING_ROW) ? tailwind('container', 'lg') : undefined),
                phoneBelow: () => belowMd(SETTINGS_LOOK.sheet),
                phoneHeadStart: () => resolve([SETTINGS_LOOK.head], ['max-md'], READ.padStart),
                sectionsBetween: () => resolve([SETTINGS_LOOK.column], [], READ.gap),
            }),
        ]
    },
}

// Command palette

const PALETTE = source('components/CommandPalette.tsx')
const COMMAND = source('components/ui/command.tsx')
const onSelect = () => undefined
/** One group of commands, the second a group of one: each piece a row draws, and a disabled row. */
const PALETTE_GROUPS: CommandPaletteProps['groups'] = [
    {
        title: 'Go to',
        commands: [
            {
                id: 'runs',
                label: 'Runs',
                icon: Play,
                hint: 'every run',
                keys: ['G', 'R'],
                onSelect,
            },
            {
                id: 'nightly-export',
                label: 'nightly-export',
                icon: Workflow,
                code: 'job_01',
                meta: '4m 12s',
                onSelect,
            },
            {
                id: 'send-digest',
                label: 'send-digest',
                icon: Workflow,
                disabled: 'Paused by ada',
                onSelect,
            },
        ],
    },
    {
        title: 'Create',
        commands: [{ id: 'new-job', label: 'New job', kind: 'Form', keys: ['N'], onSelect }],
    },
]
const palette = (props: Partial<CommandPaletteProps> = {}) =>
    draw(CommandPalette, {
        open: true,
        onOpenChange: () => undefined,
        groups: PALETTE_GROUPS,
        ...props,
    })
/** The palette open on one command, as the server draws it. */
const paletteWith = (command: Omit<PaletteCommand, 'id' | 'onSelect'>) =>
    palette({
        groups: [{ title: 'Jobs', commands: [{ id: 'job', onSelect, ...command }] }],
    })
/** An open palette drawn in the page, and what the probes do to it. */
interface PalettePage {
    /** What the palette said, in order: `run <command>` and `open false`. */
    said: string[]
    /** Presses a key in the search. */
    key: (key: string, init?: KeyboardEventInit) => void
    /** The label of the active row. */
    active: () => string | null | undefined
    /** A row by its label. */
    row: (label: string) => Element | undefined
    /** Settles the running nightly-export, fulfilled. */
    settle: () => Promise<void>
    /** Lets the page run for `ms`. */
    wait: (ms: number) => Promise<void>
}

/**
 * Draws an open palette in the page on two commands, nightly-export, whose run waits until the
 * probe settles it, and sync-inventory, refused with `refusal` (an Error's words, or none), with a
 * busy release of `RELEASE_HERE`, and hands `look` the page.
 */
function livePalette<T>(look: (page: PalettePage) => T | Promise<T>, refusal?: string): Promise<T> {
    const said: string[] = []
    let settle: () => void = noop
    const groups = [
        {
            title: 'Jobs',
            commands: [
                {
                    id: 'nightly-export',
                    label: 'nightly-export',
                    onSelect: () => {
                        said.push('run nightly-export')
                        return new Promise<void>((done) => (settle = done))
                    },
                },
                {
                    id: 'sync-inventory',
                    label: 'sync-inventory',
                    onSelect: () => {
                        said.push('run sync-inventory')
                        return Promise.reject(refusal === undefined ? undefined : new Error(refusal))
                    },
                },
            ],
        },
    ]
    const props = {
        open: true,
        onOpenChange: (next: boolean) => said.push(`open ${String(next)}`),
        busyRelease: RELEASE_HERE,
        groups,
    }
    const rows = () => [...document.querySelectorAll('[cmdk-item]')]
    const wait = (ms: number) => act(() => new Promise<void>((done) => setTimeout(done, ms)))
    return liveWaiting(createElement(CommandPalette, props), async () =>
        look({
            said,
            key: (key, init) => void press(document.querySelector('[cmdk-input]'), key, init),
            active: () => rows().find((row) => row.getAttribute('data-selected') === 'true')?.textContent,
            row: (name) => rows().find((row) => row.textContent === name),
            settle: () =>
                act(async () => {
                    settle()
                    await Promise.resolve()
                }),
            wait,
        }),
    )
}

/** Whether a component that binds `usePaletteShortcut` opens its palette on `init`'s K pressed in a field. */
const shortcutOpensPalette = (init: KeyboardEventInit) => {
    let opened = false
    const Opener = () => {
        usePaletteShortcut(() => {
            opened = true
        })
        return createElement('input', { 'aria-label': 'Name' })
    }
    return live(createElement(Opener), (box) => {
        press(box.querySelector('input'), 'k', init)
        return opened
    })
}

/** Whether a running command's row is busy with the palette held open until it settles, and whether a refusal is said under the rows. */
async function paletteStates(): Promise<{ busy: boolean; refused: boolean }> {
    const busy = await livePalette(async (page) => {
        page.key('Enter')
        const running = page.row('nightly-export')?.getAttribute('aria-busy') === 'true' && page.said.join(' ') === 'run nightly-export'
        await page.settle()
        return running && page.said.join(' ') === 'run nightly-export open false'
    })
    const refusedAs = (refusal: string | undefined) =>
        livePalette(async (page) => {
            page.key('ArrowDown')
            page.key('Enter')
            await page.wait(0)
            const list = document.querySelector('[cmdk-list]')
            const words = refusal ?? COMMAND_PALETTE_WORDS.refused
            const said = [...document.querySelectorAll('[role="dialog"] *')].find(
                (one) => one.children.length === 0 && one.textContent === words,
            )
            const under =
                list !== null && said !== undefined && (list.compareDocumentPosition(said) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
            return under && page.said.join(' ') === 'run sync-inventory'
        }, refusal)
    const refused = (await refusedAs('The worker is offline.')) && (await refusedAs(undefined))
    return { busy, refused }
}

const PALETTES = once(() => ({
    full: palette({ description: 'Choose a run', foot: { name: 'Tidevann' } }),
    empty: palette({ groups: [] }),
}))
const bySlot = (elements: El[], slot: string) => elements.find((element) => element.attrs['data-slot'] === slot)
const paletteRow = (elements: El[], label: string) =>
    elements.find((element) => element.attrs['data-slot'] === 'command-item' && element.text.startsWith(label))
/** A span by its text: the row's hint, code or meta. */
const spanOf = (elements: El[], text: string) => byText(elements, 'span', text)
/** The palette's box: the dialog's, the palette's dialog, the box the mock draws, and the command root inside it. */
const paletteBox = (elements: El[]) => [
    DIALOG_PARTS.box,
    literalAfter(COMMAND, '<DialogContent', 'className={cn('),
    classesOf(bySlot(elements, 'dialog-content')),
    classesOf(bySlot(elements, 'command')),
]
/** A row is always in the palette's dialog. */
const IN_DIALOG = ['in-data-[slot=dialog-content]']
const PALETTE_ON: Record<string, string[]> = {
    rest: IN_DIALOG,
    active: [...IN_DIALOG, 'data-selected', '*', '[svg]'],
    disabled: [...IN_DIALOG, 'data-[disabled=true]'],
}
/** A row's quiet words, while their row is the active one: the row's group, which they take the highlight's ink from. */
const QUIET_ON = (state: string) => (state === 'active' ? ['group-data-selected/command-item'] : [])
/** A group title takes its look from its group's classes for the heading cmdk draws. */
const GROUP_TITLE = ['**', '[[cmdk-group-heading]]']
const TONE_STATES = new Set(['critical', 'warning', 'good', 'info'])
/** The palette's tones, read through the type it takes them from. */
const paletteTones = () =>
    /export type PaletteTone = SearchDetailTone/.test(PALETTE)
        ? [...(/export type SearchDetailTone = ([^\n]+)/.exec(source('components/Search.tsx'))?.[1] ?? '').matchAll(/'([^']+)'/g)].map(
              (match) => match[1],
          )
        : []
/** What the palette draws while a command runs, and once one is refused: read from the source, as no server drawing runs one. */
const RUNNING = [
    literalAfter(COMMAND, 'data-slot="command-shortcut"', 'cn('),
    literalAfter(PALETTE, '{running ? (', '<CommandShortcut className='),
]
const refusal = once(() =>
    draw(ProblemLine, {
        className: literalAfter(PALETTE, '<ProblemLine className='),
        children: 'Only an owner can rerun',
    }),
)

const COMMAND_PALETTE_ADAPTER: Adapter = {
    wordObjects: { COMMAND_PALETTE_WORDS, PALETTE_SEARCH_WORDS },
    complete: ['COMMAND_PALETTE_WORDS', 'PALETTE_SEARCH_WORDS'],
    words: {
        placeholder: 'COMMAND_PALETTE_WORDS.placeholder',
        empty: 'COMMAND_PALETTE_WORDS.empty',
        title: 'COMMAND_PALETTE_WORDS.title',
        close: 'COMMAND_PALETTE_WORDS.close',
        open: 'COMMAND_PALETTE_WORDS.open',
        palette: 'COMMAND_PALETTE_WORDS.palette',
        sequence: 'COMMAND_PALETTE_WORDS.sequence',
        running: 'COMMAND_PALETTE_WORDS.running',
        refused: 'COMMAND_PALETTE_WORDS.refused',
        stopWaiting: 'COMMAND_PALETTE_WORDS.stopWaiting',
        searching: 'PALETTE_SEARCH_WORDS.searching',
        searchFailed: ['PALETTE_SEARCH_WORDS.failed', (said: (reason: string) => string, fill) => said(String(fill.reason))],
        retry: 'PALETTE_SEARCH_WORDS.retry',
        seeAll: ['PALETTE_SEARCH_WORDS.seeAll', (said: (query: string) => string, fill) => said(String(fill.query))],
    },
    options: {
        metaTone: paletteTones(),
        tone: /\btone\?: PaletteTone/.test(PALETTE) ? paletteTones() : [],
        filter: propValues(PALETTE, 'CommandPaletteProps', 'filter'),
        width: propValues(PALETTE, 'CommandPaletteProps', 'width'),
    },
    size: (size, key) => {
        const { full, empty } = PALETTES()
        if ((size === 'box' || size === 'md' || size === 'lg') && key === 'width')
            return skip('read in more: the width a name holds from 640 up')
        const searchIcon = full.find((element) => element.tag === 'svg' && classesOf(element).includes('lucide-search'))
        const runs = paletteRow(full, 'Runs')
        const read: Record<string, Where | undefined> = {
            box: { layers: paletteBox(full), on: [] },
            search:
                key === 'icon'
                    ? pieceWhere(searchIcon)
                    : {
                          layers: [classesOf(bySlot(full, 'input-group')), classesOf(bySlot(full, 'command-input'))],
                          on: [],
                      },
            group: pieceWhere(bySlot(full, 'command-group')),
            groupTitle: {
                layers: [classesOf(bySlot(full, 'command-group'))],
                on: GROUP_TITLE,
            },
            row: runs === undefined ? undefined : { layers: [classesOf(runs)], on: IN_DIALOG },
            hint: pieceWhere(spanOf(full, 'every run')),
            code: pieceWhere(spanOf(full, 'job_01')),
            meta: pieceWhere(spanOf(full, '4m 12s')),
            keys: pieceWhere(full.find((element) => element.parent?.attrs['data-slot'] === 'command-shortcut' && element.tag === 'span')),
            spinner: /<Spinner aria-label=\{words\.running\} \/>/.test(PALETTE)
                ? {
                      layers: [literalAfter(source('components/ui/spinner.tsx'), 'className={cn(')],
                      on: [],
                  }
                : undefined,
            refusal: key === 'icon' ? pieceWhere(iconOf(refusal(), refusal()[0])) : pieceWhere(refusal()[0]),
            empty: pieceWhere(bySlot(empty, 'command-empty')),
            foot: pieceWhere(byText(full, 'span', 'Tidevann')?.parent),
        }
        return read[size]
    },
    paint: (_, name, state) => {
        const { full, empty } = PALETTES()
        const toned = TONE_STATES.has(state) ? (state as PaletteCommand['tone']) : undefined
        switch (name) {
            case 'box':
                return { layers: paletteBox(full), on: [] }
            case 'description':
                return pieceWhere(byText(full, 'p', 'Choose a run'))
            case 'search':
                return {
                    layers: [classesOf(bySlot(full, 'input-group')), classesOf(bySlot(full, 'command-input'))],
                    on: [],
                }
            case 'searchIcon':
                return pieceWhere(full.find((element) => element.tag === 'svg' && classesOf(element).includes('lucide-search')))
            case 'groupTitle':
                return {
                    layers: [classesOf(bySlot(full, 'command-group'))],
                    on: GROUP_TITLE,
                }
            case 'separator':
                return pieceWhere(bySlot(full, 'command-separator'))
            case 'row': {
                const row = paletteRow(full, state === 'disabled' ? 'send-digest' : 'Runs')
                return row === undefined
                    ? undefined
                    : {
                          layers: [classesOf(row)],
                          on: PALETTE_ON[state] ?? IN_DIALOG,
                          around: ancestors(row),
                      }
            }
            case 'icon': {
                const row = paletteRow(full, 'Runs')
                const icon = iconOf(full, row)
                return row === undefined || icon === undefined
                    ? undefined
                    : {
                          layers: [classesOf(row), classesOf(icon)],
                          on: PALETTE_ON[state] ?? IN_DIALOG,
                          around: ancestors(icon),
                      }
            }
            case 'hint':
                return pieceWhere(spanOf(paletteWith({ label: 'Runs', hint: 'every run', tone: toned }), 'every run'), QUIET_ON(state))
            case 'code':
                return pieceWhere(spanOf(full, 'job_01'), QUIET_ON(state))
            case 'meta':
                if (state === 'twoLine') {
                    // A two-line row's meta is the search result's quiet fact at its end.
                    const two = paletteWith({
                        label: 'import-orders',
                        detail: 'harbor',
                        meta: 'no upload step',
                    })
                    return pieceWhere(spanOf(two, 'no upload step'))
                }
                return pieceWhere(
                    spanOf(
                        paletteWith({
                            label: 'import-orders',
                            meta: 'no upload step',
                            metaTone: toned,
                        }),
                        'no upload step',
                    ),
                    QUIET_ON(state),
                )
            case 'kind':
                return pieceWhere(spanOf(full, 'Form'), QUIET_ON(state))
            case 'keys':
                return pieceWhere(bySlot(full, 'kbd'))
            case 'spinner':
                return { layers: RUNNING, on: [] }
            case 'refusal':
                return pieceWhere(refusal()[0])
            case 'empty':
                return pieceWhere(bySlot(empty, 'command-empty'))
            case 'foot':
                return pieceWhere(byText(full, 'span', 'Tidevann')?.parent)
            default:
                return undefined
        }
    },
    effect: (state) => {
        if (state !== 'disabled') return skip(`no effect of ${state} on a row`)
        const row = paletteRow(PALETTES().full, 'send-digest')
        return row === undefined ? undefined : { layers: [classesOf(row)], on: PALETTE_ON.disabled }
    },
    keys: {
        'Mod+K': async () => {
            const opens =
                shortcutOpensPalette({ ctrlKey: true }) &&
                onApple(() => shortcutOpensPalette({ metaKey: true }) && shortcutOpensPalette({ ctrlKey: true }))
            // An open palette closes itself on the same keys, in a Shell or not, held while a command runs.
            const closes =
                (await livePalette((page) => {
                    page.key('k', { ctrlKey: true })
                    return page.said.join(' ') === 'open false'
                })) &&
                (await livePalette((page) => {
                    page.key('Enter')
                    page.key('k', { ctrlKey: true })
                    return page.said.join(' ') === 'run nightly-export'
                }))
            return opens && closes ? true : `usePaletteShortcut opens ${String(opens)}, the open palette closes ${String(closes)}`
        },
        'a character (the palette is open)': () =>
            bySlot(PALETTES().full, 'command-input')?.tag === 'input' ? true : "the search is not cmdk's input",
        'ArrowDown, ArrowUp (the palette is open)': () =>
            livePalette((page) => {
                const steps = ['ArrowUp', 'ArrowDown', 'ArrowDown'].map((key) => {
                    page.key(key)
                    return page.active()
                })
                if (steps.join(' ') !== 'nightly-export sync-inventory sync-inventory') return 'the palette loops at its ends'
                // cmdk's Ctrl+N, Ctrl+J, Ctrl+P and Ctrl+K are off, so Ctrl+K is the palette's key alone.
                const vim = ['p', 'k', 'n', 'j'].map((key) => {
                    page.key(key, { ctrlKey: true })
                    return page.active()
                })
                return vim.every((one) => one === 'sync-inventory') ? true : "cmdk's own Ctrl keys move the active row"
            }),
        'Home, End (the palette is open)': skip('cmdk moves the active row to the ends in a browser; the server draws none active'),
        'Enter (a row is active and no command is running, or Stop waiting is active)': async () =>
            (await livePalette(async (page) => {
                page.key('Enter')
                page.key('ArrowDown')
                page.key('Enter')
                await page.wait(RELEASE_HERE * 2)
                for (const key of ['ArrowUp', 'ArrowUp', 'Enter']) page.key(key)
                return page.said.join(' ')
            })) === 'run nightly-export open false'
                ? true
                : 'a choice made while a command runs is not ignored, or Stop waiting does not close',
        'Escape (the palette is open, and no command is running or it has run busy-release)': async () =>
            (await livePalette((page) => {
                page.key('Escape')
                return page.said.join(' ')
            })) === 'open false' &&
            (await livePalette(async (page) => {
                page.key('Enter')
                page.key('Escape')
                const held = page.said.join(' ')
                await page.wait(RELEASE_HERE * 2)
                page.key('Escape')
                return `${held} | ${page.said.join(' ')}`
            })) === 'run nightly-export | run nightly-export open false'
                ? true
                : 'a running command does not hold the palette open until the wait',
    },
    more: async () => {
        const { full } = PALETTES()
        const meta = spanOf(full, '4m 12s')
        const states = await paletteStates()
        return [
            check('sizes.box.width', '384', widthFrom(classesOf(bySlot(full, 'dialog-content')))),
            // The palette's box is a boxed dialog's: elevation-dialog under it.
            check('pieces.box.rest.elevation', 'elevation-dialog', elevationOf(paletteBox(full))),
            check('sizes.md.width', '512', widthFrom(classesOf(bySlot(palette({ width: 'md' }), 'dialog-content')))),
            check('sizes.lg.width', '672', widthFrom(classesOf(bySlot(palette({ width: 'lg' }), 'dialog-content')))),
            check('options.filter.default', 'fuzzy', defaultIn(PALETTE, 'export function CommandPalette(', 'filter')),
            check('options.busyRelease.default', String(SPECS.get('command-palette')?.options?.busyRelease?.default), BUSY_WAIT),
            check('options.width.default', 'sm', defaultIn(PALETTE, 'export function CommandPalette(', 'width')),
            check('options.wrap.default', 'false', defaultIn(PALETTE, 'export function CommandPalette(', 'wrap')),
            check(
                'states.busy',
                'the palette open, the row busy, until the promise settles',
                states.busy ? 'the palette open, the row busy, until the promise settles' : undefined,
            ),
            check(
                'states.refused',
                "the rejection's words, else words.refused, under the rows",
                states.refused ? "the rejection's words, else words.refused, under the rows" : undefined,
            ),
            ...layoutChecks('command-palette', {
                listMaxHeight: () => numberIn(classesOf(bySlot(full, 'command-list')), /max-h-\[min\((\d+)rem,/, 'rem'),
                listBottom: () => lengthOn(bySlot(full, 'command-list'), lengthOf('pb-')),
                searchInset: () => lengthOn(bySlot(full, 'command-input-wrapper'), READ.pad),
                labelGap: () => lengthOn(spanOf(full, 'every run')?.parent, READ.gapX),
                metaGap: () => lengthOn(meta?.parent, READ.gapX),
                kindGap: () => lengthOn(spanOf(full, 'Form')?.parent, READ.gap),
                metaFoldBelow: () => belowSm(classesOf(meta?.parent)),
                widthFrom: () => (/(?:^|\s)md:max-w-/.test(classesOf(bySlot(full, 'dialog-content'))) ? 'breakpoint-md' : undefined),
                busyRelease: () => busyReleaseIn(PALETTE, 'export function CommandPalette('),
                // The search's wait shows once `useSearch` says slow, after `WAIT_SHOWN`, and the palette draws it through `searchWait`.
                searchingAfter: () =>
                    waitToken(
                        'wait-shown',
                        'WAIT_SHOWN',
                        /useBusyRelease\(state\.state === 'loading', WAIT_SHOWN\)/.test(source('hooks/use-search.ts')) &&
                            /searchWait\(answer, answer\.slow\)/.test(PALETTE),
                    ),
            }),
        ]
    },
}

// Shell

const SHELL = source('components/Shell.tsx')
const SHELL_SPEC_ROUTE = () => SPECS.get('shell')?.routes?.settings ?? ''
/** A shell with a side panel, and the panel's toggle in it. */
const withPanel = (open: boolean) => {
    const elements = shell({ top: 'Runs', panel: 'Details', panelOpen: open })
    return {
        elements,
        toggle: elements.find((element) => element.tag === 'button' && element.attrs['aria-pressed'] !== undefined),
    }
}

/** What a shell with a palette and shortcuts, both held shut from outside, asks to open when the key is pressed on the page. */
/** What `run` gives on an Apple device, where Mod is ⌘. */
function onApple<T>(run: () => T): T {
    const platform = vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
    try {
        return run()
    } finally {
        platform.mockRestore()
    }
}

const shellHears = (key: string, init: KeyboardEventInit) => {
    const said: string[] = []
    const props = {
        rail: null,
        children: 'Run 1842',
        palette: [],
        paletteOpen: false,
        onPaletteOpenChange: (open: boolean) => said.push(open ? 'palette' : 'palette shut'),
        shortcuts: [],
        shortcutsOpen: false,
        onShortcutsOpenChange: (open: boolean) => said.push(open ? 'shortcuts' : 'shortcuts shut'),
    }
    live(createElement(Shell, props), () => press(document.body, key, init))
    return said.join(' ')
}

const SHELL_ADAPTER: Adapter = {
    wordObjects: { SHELL_WORDS },
    complete: ['SHELL_WORDS'],
    words: {
        menu: 'SHELL_WORDS.menu',
        close: 'SHELL_WORDS.close',
        showPanel: 'SHELL_WORDS.showPanel',
        hidePanel: 'SHELL_WORDS.hidePanel',
        panelTabs: 'SHELL_WORDS.panelTabs',
        openPalette: 'SHELL_WORDS.openPalette',
        openShortcuts: 'SHELL_WORDS.openShortcuts',
        places: 'SHELL_WORDS.places',
    },
    options: {
        railMode: propValues(SHELL, 'ShellProps', 'railMode'),
        paletteWidth: propValues(SHELL, 'ShellProps', 'paletteWidth'),
        phoneNav: propValues(SHELL, 'ShellProps', 'phoneNav'),
    },
    size: (size, key) => {
        if (size !== 'panelToggle')
            return skip(
                "the shell's own regions (the page, the drawer, the scroll bar) get specs of their own as egui needs them; its dialogs, settings and palette have theirs",
            )
        const { elements, toggle } = withPanel(false)
        return key === 'icon' ? pieceWhere(iconOf(elements, toggle)) : pieceWhere(toggle)
    },
    paint: (_, name, state) => {
        if (name !== 'panelToggle')
            return skip(
                "the shell's own regions (the page, the drawer, the scroll bar) get specs of their own as egui needs them; its dialogs, settings and palette have theirs",
            )
        return at(withPanel(state === 'panelOpen').toggle, state)
    },
    effect: () => skip('the shell states no effects'),
    keys: {
        "Mod+K (nothing but the top bar's search results stands over the page)": () =>
            shellHears('k', { ctrlKey: true }) === 'palette' &&
            onApple(() => shellHears('k', { metaKey: true }) === 'palette' && shellHears('k', { ctrlKey: true }) === 'palette')
                ? true
                : 'the palette is not bound to Mod+K and Ctrl+K',
        '?': () => (shellHears('?', { shiftKey: true }) === 'shortcuts' ? true : 'the shortcuts dialog is not bound to ?'),
        Escape: skip("each layer is Base UI's (dialog, popover, menu, drawer), which closes on Escape in a browser"),
        'G then a letter': () => {
            const shortcuts = source('lib/shortcuts.ts')
            return /\bnext\?: string/.test(shortcuts) && /SEQUENCE_TIMEOUT = 1000\b/.test(shortcuts)
                ? true
                : 'no sequence of two keys within a second'
        },
        Back: () => (typeof useOverlayRoute === 'function' ? true : 'no useOverlayRoute'),
    },
    more: () => {
        const route = SHELL_SPEC_ROUTE()
        const drawn = route.startsWith('#/settings') && typeof useOverlayRoute === 'function'
        return [check('routes.settings', route, drawn ? route : 'no useOverlayRoute to draw it over the page')]
    },
}

// Differences the contract states, and those it is to drop

// What a drag carries on the drag engine's card, and how a press becomes a drag: read from DragDrop, which every drag shares.

const DRAG_DROP = source('components/DragDrop.tsx')
/** The card a compact copy is drawn on, which follows the pointer. */
const DRAG_CARD = literalAfter(DRAG_DROP, '<DragOverlay', 'className={cn(')
const CARD_OFFSET = () => numberIn(DRAG_DROP, /const COMPACT_OFFSET = (\d+)\b/)
const DRAG_FROM = () => numberIn(DRAG_DROP, /const DISTANCE = (\d+)\b/)
/** The icon a class sizes through its children (`[&_svg]:size-4`). */
const SVG_ON = ['[&_svg]']
const noop = () => undefined
/** Whether the arrows move the focus along a row of buttons, stopping at its first and last as every list of choices does. */
function stopsAtEnds(buttons: readonly HTMLElement[]): boolean {
    const first = buttons[0]
    const last = buttons.at(-1)
    if (buttons.length < 3 || first === undefined || last === undefined) return false
    act(() => first.focus())
    press(first, 'ArrowLeft')
    const heldFirst = document.activeElement === first
    press(first, 'ArrowRight')
    const stepped = document.activeElement === buttons[1]
    press(buttons[1], 'ArrowLeft')
    const back = document.activeElement === first
    act(() => last.focus())
    press(last, 'ArrowRight')
    return heldFirst && stepped && back && document.activeElement === last
}

// Run timeline

const RUN_TIMELINE = source('components/RunTimeline.tsx')
const TIME_AXIS = source('lib/time-axis.ts')
const TIME_TICKS = source('components/time-axis.tsx')
const RUN_TIMELINE_DRAG = source('components/run-timeline-drag.tsx')
const NOON = Date.UTC(2026, 10, 17, 12)
const HOURS = 3_600_000
const RUN_LANES: RunTimelineLane[] = [
    {
        id: 'nightly-export',
        name: 'nightly-export',
        detail: 'Every day at 02:00',
        runs: [
            {
                id: 'ran',
                at: NOON - 6 * HOURS,
                end: NOON - 5 * HOURS,
                status: 'succeeded',
            },
            { id: 'due', at: NOON + 4 * HOURS },
        ],
    },
    {
        id: 'sync-inventory',
        name: 'sync-inventory',
        detail: 'Every 6 hours',
        runs: [
            { id: 'failed', at: NOON - 3 * HOURS, status: 'failed' },
            { id: 'next', at: NOON + 6 * HOURS },
        ],
    },
    {
        id: 'running',
        name: 'Concurrency',
        detail: 'at most 2 at once',
        total: true,
        runs: [],
    },
]
const runTimeline = (props: Partial<RunTimelineProps> = {}) =>
    draw(RunTimeline, {
        lanes: RUN_LANES,
        from: NOON - 12 * HOURS,
        to: NOON + 12 * HOURS,
        now: NOON,
        timeZone: 'UTC',
        selected: 'sync-inventory',
        onSelect: noop,
        onShift: noop,
        ...props,
    })
const RUN_TIMELINES = once(() => runTimeline())
/**
 * The shifts, in ms, a timeline snapped to `snap` asks for when a key is pressed on its handle, with
 * sync-inventory chosen and its next run 6 hours after now. Drawn in the page, where nothing is laid
 * out, the axis takes the 640 pixels the timeline falls back on.
 */
function runShifts(key: string, snap: number, init: KeyboardEventInit = {}): string {
    const said: number[] = []
    const props: RunTimelineProps = {
        lanes: RUN_LANES,
        from: NOON - 12 * HOURS,
        to: NOON + 12 * HOURS,
        now: NOON,
        timeZone: 'UTC',
        selected: 'sync-inventory',
        snap,
        onShift: (shift) => said.push(shift.by),
    }
    live(createElement(RunTimeline, props), (box) => press(box.querySelector('[data-shift-handle]'), key, init))
    return said.join(' ')
}
const laneOf = (elements: El[], id: string) => elements.find((element) => element.attrs['data-lane'] === id)
const inLane = (elements: El[], id: string, find: (element: El) => boolean) => {
    const lane = laneOf(elements, id)
    return lane === undefined ? undefined : elements.find((element) => within(element, lane) && find(element))
}
const laneButton = (elements: El[], id: string) => inLane(elements, id, (element) => element.tag === 'button')
const shiftHandle = (elements: El[]) => elements.find((element) => element.attrs['data-shift-handle'] !== undefined)
const timelineAxis = (elements: El[]) => elements.find((element) => classesOf(element).startsWith('relative h-8'))
/** A run's ghost and the card's amount are drawn only while a drag carries the runs: read from the source. */
const RUN_GHOST = literalAfter(RUN_TIMELINE, '{faded && (', 'className=')
const SHIFT_AMOUNT = literalAfter(RUN_TIMELINE, 'function ShiftAmount(', 'className=')
const RUN_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
    'selected+hover': ['hover'],
}

const RUN_TIMELINE_ADAPTER: Adapter = {
    wordObjects: { RUN_TIMELINE_WORDS },
    complete: ['RUN_TIMELINE_WORDS'],
    words: {
        now: 'RUN_TIMELINE_WORDS.now',
        scheduled: 'RUN_TIMELINE_WORDS.scheduled',
        hint: 'RUN_TIMELINE_WORDS.hint',
        upcoming: ['RUN_TIMELINE_WORDS.upcoming', (said: (lane: string) => string, fill) => said(String(fill.lane))],
        by: ['RUN_TIMELINE_WORDS.by', (said: (amount: string) => string, fill) => said(String(fill.amount))],
        shifted: [
            'RUN_TIMELINE_WORDS.shifted',
            (said: (lane: string, amount: string) => string, fill) => said(String(fill.lane), String(fill.amount)),
        ],
    },
    options: {},
    size: (size, key) => {
        const drawn = RUN_TIMELINES()
        const legend = drawn.find((element) => classesOf(element).includes('gap-x-4'))
        const entry = drawn.find((element) => element.parent === legend && element.tag === 'span')
        const read: Record<string, Where | undefined> = {
            legend: pieceWhere(legend),
            legendEntry: pieceWhere(entry),
            axis: pieceWhere(timelineAxis(drawn)),
            name: pieceWhere(laneButton(drawn, 'nightly-export')),
            track: pieceWhere(inLane(drawn, 'nightly-export', (element) => element.attrs['data-lane-track'] !== undefined)),
            run: pieceWhere(drawn.find((element) => element.attrs['data-run'] === 'failed')),
            ghost: { layers: [RUN_GHOST], on: [] },
            nowLabel: pieceWhere(drawn.find((element) => classesOf(element).includes('rounded-mini bg-primary'))),
            grip: pieceWhere(iconOf(drawn, shiftHandle(drawn))),
            card: { layers: [DRAG_CARD, SHIFT_AMOUNT], on: [] },
        }
        // The legend entry's icon is its dot.
        if (size === 'legendEntry' && key === 'icon') {
            const dot = drawn.find((element) => entry !== undefined && element.parent === entry)
            return pieceWhere(drawn.find((element) => dot !== undefined && element.parent === dot))
        }
        return read[size]
    },
    paint: (_, name, state) => {
        const drawn = RUN_TIMELINES()
        const on = RUN_ON[state] ?? []
        switch (name) {
            case 'box':
                return pieceWhere(drawn[0])
            case 'legend':
                return pieceWhere(drawn.find((element) => classesOf(element).includes('gap-x-4')))
            case 'axis':
                return pieceWhere(timelineAxis(drawn)?.parent)
            case 'tick':
                return pieceWhere(
                    drawn.find(
                        (element) => classesOf(element).includes('font-mono text-2xs') && !classesOf(element).includes('bg-primary'),
                    ),
                )
            case 'gridLine':
                return pieceWhere(drawn.find((element) => classesOf(element).includes('w-px bg-border')))
            case 'nowLine':
                return pieceWhere(drawn.find((element) => classesOf(element).includes('w-px bg-primary')))
            case 'nowLabel':
                return pieceWhere(drawn.find((element) => classesOf(element).includes('rounded-mini bg-primary')))
            case 'lane':
                return pieceWhere(laneOf(drawn, state === 'selected' ? 'sync-inventory' : state === 'total' ? 'running' : 'nightly-export'))
            case 'name':
                return pieceWhere(laneButton(drawn, state.startsWith('selected') ? 'sync-inventory' : 'nightly-export'), on)
            case 'laneName': {
                const lane = state === 'total' ? 'running' : 'nightly-export'
                return pieceWhere(inLane(drawn, lane, (element) => element.tag === 'span' && classesOf(element).includes('block truncate')))
            }
            case 'laneDetail':
                return pieceWhere(inLane(drawn, 'nightly-export', (element) => classesOf(element).includes('text-muted-foreground')))
            case 'track':
                return pieceWhere(
                    inLane(drawn, 'nightly-export', (element) => element.attrs['data-lane-track'] !== undefined),
                    on,
                )
            case 'run':
                return state === 'upcoming'
                    ? skip('an upcoming run is hollow by its inline style, read in more')
                    : pieceWhere(drawn.find((element) => element.attrs['data-run'] === 'failed'))
            case 'ghost':
                return { layers: [RUN_GHOST], on: [] }
            case 'handle':
                return pieceWhere(shiftHandle(drawn), on)
            case 'grip':
                return pieceWhere(iconOf(drawn, shiftHandle(drawn)))
            case 'card':
                return { layers: [DRAG_CARD, SHIFT_AMOUNT], on: [] }
            default:
                return undefined
        }
    },
    effect: () => skip('the run timeline states no effects'),
    keys: {
        Tab: () => {
            const drawn = RUN_TIMELINES()
            const order = [laneButton(drawn, 'nightly-export'), laneButton(drawn, 'sync-inventory'), shiftHandle(drawn)]
            const places = order.map((element) => (element === undefined ? -1 : drawn.indexOf(element)))
            const reached =
                order.every((element) => focusable(element) && (element?.tag === 'button' || element?.attrs.tabindex === '0')) &&
                places.every((place, index) => place >= 0 && (index === 0 || place > places[index - 1]))
            return reached ? true : `drawn in another order, or out of the tab order: ${places.join(', ')}`
        },
        "Enter, Space (a lane's name has focus)": () =>
            laneButton(RUN_TIMELINES(), 'nightly-export')?.attrs.type === 'button' ? true : 'the name is not a native button',
        'ArrowLeft, ArrowRight (the handle has focus)': () =>
            runShifts('ArrowRight', HOURS) === String(HOURS) &&
            runShifts('ArrowLeft', HOURS) === String(-HOURS) &&
            runShifts('ArrowLeft', 6 * HOURS) === ''
                ? true
                : 'the handle does not shift by the arrows, held to now',
        'Shift+ArrowLeft, Shift+ArrowRight (the handle has focus)': () => {
            const tick = timelineTicks(NOON - 12 * HOURS, NOON + 12 * HOURS, 640, 'UTC').step
            return tick !== HOURS &&
                runShifts('ArrowRight', HOURS, { shiftKey: true }) === String(tick) &&
                runShifts('ArrowLeft', HOURS, { shiftKey: true }) === String(-tick)
                ? true
                : 'Shift does not shift by a tick'
        },
        'Escape (a pointer drags the handle)': () =>
            /onDragCancel=\{onCancel\}/.test(RUN_TIMELINE_DRAG) ? true : "the drag engine's cancel does not put the runs back",
    },
    more: () => {
        const drawn = RUN_TIMELINES()
        const name = laneButton(drawn, 'nightly-export')
        return [
            // An upcoming run is drawn by its style: no ground, an edge in muted-foreground.
            check('pieces.run.upcoming.edge', 'muted-foreground', /const color = upcoming \? 'var\(--([a-z-]+)\)'/.exec(RUN_TIMELINE)?.[1]),
            check(
                'pieces.run.upcoming.ground',
                'none',
                /backgroundColor: upcoming \? undefined : color,\s+borderColor: upcoming \? color : undefined/.test(RUN_TIMELINE) &&
                    /upcoming && 'border'/.test(RUN_TIMELINE)
                    ? 'none'
                    : undefined,
            ),
            ...layoutChecks('run-timeline', {
                nameWidth: () => (name === undefined ? undefined : resolve([classesOf(name)], ['sm'], READ.width)),
                nameWidthNarrow: () => lengthOn(name, READ.width),
                axisHeight: () => lengthOn(timelineAxis(drawn), READ.height),
                laneMinHeight: () =>
                    lengthOn(
                        inLane(drawn, 'nightly-export', (element) => element.attrs['data-lane-track'] !== undefined),
                        READ.minHeight,
                    ),
                tickRoom: () => numberIn(TIME_AXIS, /const TICK_ROOM = (\d+)\b/),
                nowRoom: () => numberIn(TIME_TICKS, /const MARK_ROOM = (\d+)\b/),
                handleInset: () => lengthOn(shiftHandle(drawn), lengthOf('inset-y-')),
                handlePast: () => numberIn(RUN_TIMELINE, /\+ var\(--spacing\) \* (\d+)\)/, 'step'),
                cardOffset: CARD_OFFSET,
                dragFrom: DRAG_FROM,
            }),
        ]
    },
}

// Clip timeline

const CLIP_TIMELINE = source('components/ClipTimeline.tsx')
const CLIP_TIMELINE_DRAG = source('components/clip-timeline-drag.tsx')
const CLIP_TRACKS: TimelineTrack[] = [
    { id: 'titles', name: 'Titles', kind: 'title' },
    { id: 'video', name: 'Video', kind: 'video' },
    { id: 'voice', name: 'Interview', kind: 'audio' },
    { id: 'broll', name: 'B-roll', kind: 'video', locked: true, hidden: true },
]
const CLIPS: TimelineClip[] = [
    { id: 'opening', track: 'titles', start: 0, duration: 3, label: 'Opening' },
    { id: 'wide', track: 'video', start: 0, duration: 6, label: 'harbor-wide' },
    { id: 'pan', track: 'video', start: 6, duration: 4, label: 'juniper-pan' },
    {
        id: 'voice',
        track: 'voice',
        start: 0,
        duration: 8,
        label: 'interview',
        waveform: [0.1, 0.5, 0.9, 0.4, 0.2, 0.6],
    },
    {
        id: 'crane',
        track: 'broll',
        start: 2,
        duration: 3,
        label: 'larkspur-crane',
    },
]
const clipTimeline = (props: Partial<ClipTimelineProps> = {}) =>
    draw(ClipTimeline, {
        tracks: CLIP_TRACKS,
        clips: CLIPS,
        duration: 12,
        playhead: 2,
        onPlayheadChange: noop,
        selected: ['wide'],
        onSelectedChange: noop,
        onClipsChange: noop,
        onTrackChange: noop,
        ...props,
    })
const CLIP_TIMELINES = once(() => clipTimeline())
/**
 * What a clip timeline at 25 frames a second, its playhead at 2 and harbor-wide chosen, says when a
 * key is pressed on the juniper-pan clip, the focus inside the timeline: each callback it calls, as
 * `playhead:<seconds>`, `chosen:<ids>`, `moved:<id>@<start>`, `split:<id>@<at>` or `deleted:<ids>`.
 */
function clipHears(key: string, init: KeyboardEventInit = {}, props: Partial<ClipTimelineProps> = {}): string {
    const said: string[] = []
    const at = (seconds: number) => String(Math.round(seconds * 1000) / 1000)
    const all: ClipTimelineProps = {
        tracks: CLIP_TRACKS,
        clips: CLIPS,
        duration: 12,
        fps: 25,
        playhead: 2,
        selected: ['wide'],
        onPlayheadChange: (seconds) => said.push(`playhead:${at(seconds)}`),
        onSelectedChange: (ids) => said.push(`chosen:${ids.join(',')}`),
        onClipsChange: (changes) => said.push(...changes.map((change) => `moved:${change.id}@${at(change.start ?? NaN)}`)),
        onSplit: (id, seconds) => said.push(`split:${id}@${at(seconds)}`),
        onDelete: (ids, ripple) => said.push(`deleted:${ids.join(',')}${ripple ? ' rippled' : ''}`),
        ...props,
    }
    live(createElement(ClipTimeline, all), (box) => press(box.querySelector('[data-clip="pan"]'), key, init))
    return said.join(' ')
}
/** The changes a trim key on the juniper-pan clip hands onClipsChange, at 25 frames a second, the playhead at 2 and harbor-wide chosen, as JSON. */
function clipTrims(key: string, init: KeyboardEventInit = {}, props: Partial<ClipTimelineProps> = {}): string {
    let heard: unknown = []
    const all: ClipTimelineProps = {
        tracks: CLIP_TRACKS,
        clips: CLIPS,
        duration: 12,
        fps: 25,
        playhead: 2,
        selected: ['wide'],
        onPlayheadChange: noop,
        onClipsChange: (changes) => (heard = changes),
        ...props,
    }
    live(createElement(ClipTimeline, all), (box) => press(box.querySelector('[data-clip="pan"]'), key, init))
    return JSON.stringify(heard)
}
/** A clip in each kind color, on the video track. */
const CLIP_COLORS = once(() =>
    clipTimeline({
        clips: (['blue', 'green', 'jade', 'pink', 'teal', 'violet'] as const).map((color, index) => ({
            id: color,
            track: 'video',
            start: index * 2,
            duration: 2,
            label: color,
            color,
        })),
        selected: [],
    }),
)
const byData = (elements: El[], name: string, value?: string) =>
    elements.find((element) => element.attrs[name] !== undefined && (value === undefined || element.attrs[name] === value))
const clipOf = (elements: El[], id: string) => byData(elements, 'data-clip', id)
const timelineRuler = (elements: El[]) => byData(elements, 'data-ruler')
const clipCorner = (elements: El[]) => elements.find((element) => classesOf(element).startsWith('sticky top-0 z-1 flex h-8'))
const clipHeaders = (elements: El[]) => elements.find((element) => classesOf(element).startsWith('sticky start-0'))
const rulerTick = (elements: El[]) => {
    const ruler = timelineRuler(elements)
    return elements.find((element) => ruler !== undefined && within(element, ruler) && classesOf(element).includes('border-border-strong'))
}
const minorTick = (elements: El[]) => elements.find((element) => classesOf(element).includes('bottom-0 h-1.5'))
const trackHeader = (elements: El[]) => byData(elements, 'data-track-header', 'video')
const trackName = (elements: El[]) => {
    const header = trackHeader(elements)
    return elements.find((element) => header !== undefined && within(element, header) && classesOf(element).startsWith('truncate text-xs'))
}
const clipLabel = (elements: El[]) => {
    const clip = clipOf(elements, 'pan')
    return elements.find((element) => clip !== undefined && within(element, clip) && classesOf(element).includes('px-2 pt-1'))
}
/** The grips, the landing, the snap line and the card are drawn only while a drag is under way, by the drag layer: read from the source. */
const CLIP_GRIP = literalAfter(CLIP_TIMELINE, 'function Grip(', 'className={cn(')
const LANDING = literalAfter(CLIP_TIMELINE, 'data-landing', 'className={cn(')
const LANDS = /proposal\.fits \? '([^']+)' : '([^']+)'/.exec(CLIP_TIMELINE)
const ARRIVES = /landing\.fits \? '([^']+)' : '([^']+)'/.exec(CLIP_TIMELINE)
const SNAP_LINE = literalAfter(CLIP_TIMELINE, '(proposal?.snapped ?? landing?.snapped) !== undefined && (', 'className=')
const CARRY_CARD = literalAfter(CLIP_TIMELINE, 'function CarryCard(', '<span className=')
const kindsIn = (text: string, type: string) =>
    [...(new RegExp(`export type ${type} = ([^\\n]+)`).exec(text)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1])

const CLIP_TIMELINE_ADAPTER: Adapter = {
    wordObjects: { CLIP_TIMELINE_WORDS },
    complete: ['CLIP_TIMELINE_WORDS'],
    words: {
        label: 'CLIP_TIMELINE_WORDS.label',
        playhead: 'CLIP_TIMELINE_WORDS.playhead',
        'kinds.video': ['CLIP_TIMELINE_WORDS.kinds', (said: Record<string, string>) => said.video],
        'kinds.audio': ['CLIP_TIMELINE_WORDS.kinds', (said: Record<string, string>) => said.audio],
        'kinds.title': ['CLIP_TIMELINE_WORDS.kinds', (said: Record<string, string>) => said.title],
        mute: 'CLIP_TIMELINE_WORDS.mute',
        lock: 'CLIP_TIMELINE_WORDS.lock',
        hide: 'CLIP_TIMELINE_WORDS.hide',
        clip: [
            'CLIP_TIMELINE_WORDS.clip',
            (said: (label: string, start: string, end: string) => string, fill) =>
                said(String(fill.label), String(fill.start), String(fill.end)),
        ],
        start: ['CLIP_TIMELINE_WORDS.start', (said: (at: string) => string, fill) => said(String(fill.at))],
        length: ['CLIP_TIMELINE_WORDS.length', (said: (length: string) => string, fill) => said(String(fill.length))],
        moved: [
            'CLIP_TIMELINE_WORDS.moved',
            (said: (clip: string, at: string) => string, fill) => said(String(fill.clip), String(fill.at)),
        ],
        movedTo: [
            'CLIP_TIMELINE_WORDS.moved',
            (said: (clip: string, at: string, track: string) => string, fill) =>
                said(String(fill.clip), String(fill.at), String(fill.track)),
        ],
        trimmed: [
            'CLIP_TIMELINE_WORDS.trimmed',
            (said: (clip: string, length: string) => string, fill) => said(String(fill.clip), String(fill.length)),
        ],
        split: [
            'CLIP_TIMELINE_WORDS.split',
            (said: (clip: string, at: string) => string, fill) => said(String(fill.clip), String(fill.at)),
        ],
        deleted: [
            'CLIP_TIMELINE_WORDS.deleted',
            (said: (count: number, ripple: boolean) => string, fill) => said(Number(fill.count), false),
        ],
        deletedRipple: [
            'CLIP_TIMELINE_WORDS.deleted',
            (said: (count: number, ripple: boolean) => string, fill) => said(Number(fill.count), true),
        ],
        blocked: ['CLIP_TIMELINE_WORDS.blocked', (said: (clip: string) => string, fill) => said(String(fill.clip))],
        dropped: [
            'CLIP_TIMELINE_WORDS.dropped',
            (said: (item: string, track: string, at: string) => string, fill) =>
                said(String(fill.item), String(fill.track), String(fill.at)),
        ],
        at: ['CLIP_TIMELINE_WORDS.at', (said: (at: string) => string, fill) => said(String(fill.at))],
        zoomIn: 'CLIP_TIMELINE_WORDS.zoomIn',
        zoomOut: 'CLIP_TIMELINE_WORDS.zoomOut',
        zoomFit: 'CLIP_TIMELINE_WORDS.zoomFit',
    },
    options: {
        kind: kindsIn(CLIP_TIMELINE, 'ClipTrackKind'),
        color: /color\?: KindColor/.test(CLIP_TIMELINE) ? kindsIn(source('lib/kind.ts'), 'KindColor') : [],
    },
    size: (size) => {
        const drawn = CLIP_TIMELINES()
        const read: Record<string, Where | undefined> = {
            corner: pieceWhere(clipCorner(drawn)),
            trackHeader: pieceWhere(trackHeader(drawn)),
            kindIcon: pieceWhere(iconOf(drawn, trackHeader(drawn))),
            trackName: pieceWhere(trackName(drawn)),
            ruler: pieceWhere(timelineRuler(drawn)),
            tick: pieceWhere(rulerTick(drawn)),
            minorTick: pieceWhere(minorTick(drawn)),
            playhead: pieceWhere(byData(drawn, 'data-playhead')),
            lane: pieceWhere(byData(drawn, 'data-track-lane', 'video')),
            clipLabel: pieceWhere(clipLabel(drawn)),
            grip: { layers: [CLIP_GRIP], on: [] },
            card: { layers: [DRAG_CARD, CARRY_CARD], on: [] },
        }
        return read[size]
    },
    paint: (group, name, state) => {
        if (group === 'variants') {
            const drawn = CLIP_COLORS()
            return pieceWhere(clipOf(drawn, name))
        }
        const drawn = CLIP_TIMELINES()
        switch (name) {
            case 'box':
                return pieceWhere(drawn[0])
            case 'corner':
                return pieceWhere(clipCorner(drawn))
            case 'headers':
                return pieceWhere(clipHeaders(drawn))
            case 'trackHeader':
                return pieceWhere(trackHeader(drawn))
            case 'kindIcon':
                return pieceWhere(iconOf(drawn, trackHeader(drawn)))
            case 'trackName':
                return pieceWhere(trackName(drawn))
            case 'ruler':
                return pieceWhere(timelineRuler(drawn))
            case 'tick':
                return pieceWhere(rulerTick(drawn))
            case 'minorTick':
                return pieceWhere(minorTick(drawn))
            case 'playhead':
                return pieceWhere(byData(drawn, 'data-playhead'), state === 'focus' ? ['focus-visible'] : [])
            case 'lane':
                return pieceWhere(byData(drawn, 'data-track-lane', state === 'locked' ? 'broll' : 'video'))
            case 'clip': {
                const id = state === 'chosen' ? 'wide' : state === 'faded' ? 'crane' : state === 'title' ? 'opening' : 'pan'
                return pieceWhere(clipOf(drawn, id), state === 'focus' ? ['focus-visible'] : [])
            }
            case 'clipLabel':
                return pieceWhere(clipLabel(drawn))
            case 'waveform': {
                const clip = clipOf(drawn, 'voice')
                const where = pieceWhere(drawn.find((element) => clip !== undefined && element.tag === 'svg' && within(element, clip)))
                // The waveform fills in the clip's ink (`inherit`): only its own classes are read.
                return where === undefined ? undefined : { ...where, around: [] }
            }
            case 'landing':
                if (state === 'arriving') return { layers: [LANDING, ARRIVES?.[1] ?? ''], on: [] }
                return {
                    layers: [LANDING, (state === 'blocked' ? LANDS?.[2] : LANDS?.[1]) ?? ''],
                    on: [],
                }
            case 'snapLine':
                return { layers: [SNAP_LINE], on: [] }
            case 'card':
                return { layers: [DRAG_CARD, CARRY_CARD], on: [] }
            default:
                return undefined
        }
    },
    effect: (state) => (state === 'faded' ? pieceWhere(clipOf(CLIP_TIMELINES(), 'crane')) : undefined),
    keys: {
        Tab: () => {
            const drawn = CLIP_TIMELINES()
            const order = [
                drawn.find((element) => element.tag === 'button' && element.attrs['aria-label'] === CLIP_TIMELINE_WORDS.hide),
                byData(drawn, 'data-playhead'),
                clipOf(drawn, 'opening'),
                clipOf(drawn, 'wide'),
            ]
            const places = order.map((element) => (element === undefined ? -1 : drawn.indexOf(element)))
            const reached =
                order.every((element) => focusable(element) && (element?.tag === 'button' || element?.attrs.tabindex === '0')) &&
                places.every((place, index) => place >= 0 && (index === 0 || place > places[index - 1]))
            return reached ? true : `drawn in another order, or out of the tab order: ${places.join(', ')}`
        },
        'Enter, Space (a clip has focus)': () =>
            clipHears('Enter') === 'chosen:pan' && clipHears(' ', { shiftKey: true }) === 'chosen:wide,pan'
                ? true
                : 'Enter and Space do not choose a clip',
        'ArrowLeft, ArrowRight (focus is inside the timeline)': () =>
            clipHears('ArrowRight') === 'playhead:2.04' &&
            clipHears('ArrowLeft') === 'playhead:1.96' &&
            clipHears('ArrowRight', { shiftKey: true }) === 'playhead:3'
                ? true
                : 'the arrows do not move the playhead a frame, a second with Shift',
        'Home, End (focus is inside the timeline)': () =>
            clipHears('Home') === 'playhead:0' && clipHears('End') === 'playhead:12' ? true : 'Home and End do not reach the ends',
        'Alt+ArrowLeft, Alt+ArrowRight (focus is inside the timeline and onClipsChange is given)': () =>
            clipHears('ArrowRight', { altKey: true }, { selected: ['pan'] }) === 'moved:pan@6.04' &&
            clipHears('ArrowRight', { altKey: true }, { selected: ['pan'], onClipsChange: undefined }) === ''
                ? true
                : 'Alt and the arrows do not move the chosen clips a frame',
        'S (focus is inside the timeline and onSplit is given)': () =>
            clipHears('s') === 'split:wide@2' &&
            clipHears('S') === 'split:wide@2' &&
            clipHears('s', { ctrlKey: true }) === '' &&
            clipHears('s', { altKey: true }) === '' &&
            clipHears('s', {}, { onSplit: undefined }) === ''
                ? true
                : 'S does not split',
        'I (focus is inside the timeline and onClipsChange is given)': () =>
            clipTrims('i') === JSON.stringify([{ id: 'wide', start: 2, duration: 4, inPoint: 2 }]) &&
            clipTrims('I') === JSON.stringify([{ id: 'wide', start: 2, duration: 4, inPoint: 2 }]) &&
            clipTrims('i', {}, { playhead: 4, selected: ['crane'] }) === '[]' &&
            clipTrims('i', { ctrlKey: true }) === '[]' &&
            clipTrims('i', { altKey: true }) === '[]'
                ? true
                : "I does not trim the chosen clips' start to the playhead",
        'O (focus is inside the timeline and onClipsChange is given)': () =>
            clipTrims('o') === JSON.stringify([{ id: 'wide', duration: 2 }]) &&
            clipTrims('O', {}, { playhead: 11 }) === '[]' &&
            clipTrims('o', {}, { playhead: 11, selected: ['pan'] }) === JSON.stringify([{ id: 'pan', duration: 5 }]) &&
            clipTrims('o', {}, { playhead: 4, selected: ['crane'] }) === '[]'
                ? true
                : "O does not trim the chosen clips' end to the playhead",
        'Delete, Backspace (focus is inside the timeline, onDelete is given and a clip is chosen)': () =>
            clipHears('Delete') === 'deleted:wide' &&
            clipHears('Backspace') === 'deleted:wide' &&
            clipHears('Delete', { shiftKey: true }) === 'deleted:wide rippled' &&
            clipHears('Delete', {}, { selected: [] }) === ''
                ? true
                : 'Delete and Backspace do not delete, Shift rippling',
        'Escape (a pointer drags a clip or a grip)': () =>
            /onDragCancel=\{\(\) => \{\s+onCancel\(\)/.test(CLIP_TIMELINE_DRAG)
                ? true
                : "the drag engine's cancel does not put the clip back",
    },
    more: () => {
        const drawn = CLIP_TIMELINES()
        return layoutChecks('clip-timeline', {
            headerWidth: () => resolve([classesOf(clipHeaders(drawn))], ['sm'], READ.width),
            headerWidthNarrow: () => lengthOn(clipHeaders(drawn), READ.width),
            rowHeight: () => lengthOn(byData(drawn, 'data-track-lane', 'video'), READ.height),
            rulerHeight: () => lengthOn(timelineRuler(drawn), READ.height),
            clipInset: () => lengthOn(clipOf(drawn, 'pan'), lengthOf('inset-y-')),
            clipMinWidth: () => numberIn(CLIP_TIMELINE, /Math\.max\(clip\.duration \* pps, (\d+)\)/),
            gripWidth: () => resolve([CLIP_GRIP], [], READ.width),
            snapReach: () => numberIn(CLIP_TIMELINE, /const SNAP_REACH = (\d+)\b/),
            tickRoom: () => numberIn(CLIP_TIMELINE, /const TICK_ROOM = (\d+)\b/),
            minorTickMin: () => numberIn(CLIP_TIMELINE, /if \(minor \* pps < (\d+)\) return/),
            fitPixelsPerSecond: () => String(CLIP_TIMELINE_FIT.pixelsPerSecond),
            fitRoom: () => String(CLIP_TIMELINE_FIT.room),
            defaultRoom: () => numberIn(CLIP_TIMELINE, /const room = viewport \|\| (\d+)/),
            zoomMin: () => String(CLIP_TIMELINE_ZOOM.min),
            zoomMax: () => String(CLIP_TIMELINE_ZOOM.max),
            cardOffset: CARD_OFFSET,
            dragFrom: DRAG_FROM,
        })
    },
}

// Emoji picker

const EMOJI_PICKER = source('components/EmojiPicker.tsx')
/** Drawn on the server the list has not loaded: the grid's cells, headings and messages are read from the source. */
const emojiPicker = once(() => draw(EmojiPicker, { onSelect: noop, recent: ['\u{1F44D}'], autoFocus: false }))
/** An emoji picker drawn in the page once its emoji have loaded and its whole grid is drawn, handed to `look`. */
const livePicker = <T>(props: Partial<EmojiPickerProps>, look: (box: HTMLElement) => T | Promise<T>) =>
    liveWaiting(createElement(EmojiPicker, { onSelect: noop, recent: [], autoFocus: false, ...props }), async (box) => {
        await until(() => box.querySelector('[data-index]') !== null)
        // The rest of the grid is drawn a frame after the first.
        await act(() => new Promise((done) => setTimeout(done, 50)))
        return look(box)
    })
const emojiCell = (box: HTMLElement, index: number) => box.querySelector(`[data-index="${String(index)}"]`)
/** Presses Escape on an element; whether the press went on past the part to the page, as it would to a popover or dialog around it. */
function escapesPast(target: Element | null): boolean {
    let past = false
    const hear = () => {
        past = true
    }
    document.addEventListener('keydown', hear)
    press(target, 'Escape')
    document.removeEventListener('keydown', hear)
    return past
}
const TONE_CHOICE = literalAfter(EMOJI_PICKER, 'role="radiogroup"', 'className=')
const TONE_HAND = literalAfter(EMOJI_PICKER, 'role="radio"', 'className={cn(')
const TONE_CHOSEN = /tone === index && '([^']+)'/.exec(EMOJI_PICKER)?.[1] ?? ''
const EMOJI_HEADING = literalAfter(EMOJI_PICKER, '<h3 className=')
const EMOJI_CELL = literalAfter(EMOJI_PICKER, 'data-index={cell.index}', 'className=')
const EMOJI_FAILED = literalAfter(EMOJI_PICKER, 'role="alert"', 'className=')
const EMOJI_EMPTY = literalAfter(EMOJI_PICKER, '<p role="status" className=')
const emojiTabs = (elements: El[]) => elements.find((element) => element.attrs.role === 'toolbar')
/** A tab: the current one (Recent, the first while nothing is in view), or another. */
const emojiTab = (elements: El[], current: boolean) => {
    const tabs = emojiTabs(elements)
    return elements.find(
        (element) =>
            tabs !== undefined &&
            element.tag === 'button' &&
            element.parent === tabs &&
            (element.attrs['aria-current'] === 'true') === current,
    )
}
const toneButton = (elements: El[]) => elements.find((element) => element.attrs['aria-label'] === EMOJI_PICKER_WORDS.skinTone)
const EMOJI_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
    disabled: ['disabled'],
}

const EMOJI_PICKER_ADAPTER: Adapter = {
    wordObjects: { EMOJI_PICKER_WORDS },
    complete: ['EMOJI_PICKER_WORDS'],
    words: {
        search: 'EMOJI_PICKER_WORDS.search',
        searchLabel: 'EMOJI_PICKER_WORDS.searchLabel',
        ...Object.fromEntries(
            ['recent', 'smileys', 'people', 'animals', 'food', 'activities', 'travel', 'objects', 'symbols', 'flags'].map((group) => [
                `groups.${group}`,
                ['EMOJI_PICKER_WORDS.groups', (said: Record<string, string>) => said[group]] as WordSource,
            ]),
        ),
        results: 'EMOJI_PICKER_WORDS.results',
        empty: 'EMOJI_PICKER_WORDS.empty',
        loading: 'EMOJI_PICKER_WORDS.loading',
        failed: 'EMOJI_PICKER_WORDS.failed',
        retry: 'EMOJI_PICKER_WORDS.retry',
        skinTone: 'EMOJI_PICKER_WORDS.skinTone',
        ...Object.fromEntries(
            ['default', 'light', 'mediumLight', 'medium', 'mediumDark', 'dark'].map((tone, index) => [
                `tones.${tone}`,
                ['EMOJI_PICKER_WORDS.tones', (said: readonly string[]) => said[index]] as WordSource,
            ]),
        ),
        tabs: 'EMOJI_PICKER_WORDS.tabs',
        label: 'EMOJI_PICKER_WORDS.label',
    },
    options: {
        skinTone: [...(/export type SkinTone = ([^\n]+)/.exec(source('components/emoji-data.ts'))?.[1] ?? '').matchAll(/\d+/g)].map(
            (match) => match[0],
        ),
    },
    size: (size, key) => {
        const drawn = emojiPicker()
        const tab = emojiTab(drawn, false)
        const read: Record<string, Where | undefined> = {
            box: pieceWhere(byData(drawn, 'data-slot', 'emoji-picker')),
            head: pieceWhere(toneButton(drawn)?.parent),
            toneButton: pieceWhere(toneButton(drawn)),
            toneChoice: { layers: [TONE_CHOICE], on: [] },
            grid: pieceWhere(drawn.find((element) => classesOf(element).includes('overscroll-contain'))),
            heading: { layers: [EMOJI_HEADING], on: [] },
            cell: { layers: [EMOJI_CELL], on: [] },
            tabs: pieceWhere(emojiTabs(drawn)),
            tab: pieceWhere(tab, key === 'icon' ? SVG_ON : []),
            tabMark: pieceWhere(emojiTab(drawn, true), ['after']),
        }
        return read[size]
    },
    paint: (_, name, state) => {
        const drawn = emojiPicker()
        const on = EMOJI_ON[state] ?? []
        switch (name) {
            case 'box':
                return pieceWhere(byData(drawn, 'data-slot', 'emoji-picker'))
            case 'toneButton':
                return pieceWhere(toneButton(drawn), on)
            case 'toneChoice':
                return {
                    layers: [TONE_HAND, state === 'chosen' ? TONE_CHOSEN : ''],
                    on,
                }
            case 'heading':
                return { layers: [EMOJI_HEADING], on: [] }
            case 'cell':
                return { layers: [EMOJI_CELL], on }
            case 'tabs':
                return pieceWhere(emojiTabs(drawn))
            case 'tab':
                return pieceWhere(emojiTab(drawn, state === 'current'), on)
            case 'tabMark':
                return pieceWhere(emojiTab(drawn, state === 'current'), ['after'])
            case 'loading':
                return pieceWhere(drawn.find((element) => element.tag === 'svg' && classesOf(element).includes('size-6')))
            case 'failed':
                return { layers: [EMOJI_FAILED], on: [] }
            case 'empty':
                return { layers: [EMOJI_EMPTY], on: [] }
            default:
                return undefined
        }
    },
    effect: (state) => (state === 'disabled' ? pieceWhere(emojiTab(emojiPicker(), false), ['disabled']) : skip(`no effect of ${state}`)),
    keys: {
        'ArrowDown (the search has focus and the grid holds emoji)': () =>
            livePicker({}, (box) => {
                press(box.querySelector('input'), 'ArrowDown')
                return document.activeElement === emojiCell(box, 0)
            }).then((entered) => (entered ? true : 'Down from the search does not enter the grid')),
        'Enter (the search has focus and holds a query that found any)': () => {
            const picked: string[] = []
            return livePicker({ defaultQuery: 'thumbs', onSelect: (_, name) => picked.push(name) }, (box) => {
                press(box.querySelector('input'), 'Enter')
                return picked.join() === 'thumbs up'
            }).then((picks) => (picks ? true : 'Enter in the search does not pick the first found'))
        },
        'ArrowLeft, ArrowRight (a cell has focus)': () =>
            livePicker({}, (box) => {
                press(emojiCell(box, 0), 'ArrowRight')
                const right = document.activeElement === emojiCell(box, 1)
                press(emojiCell(box, 1), 'ArrowLeft')
                press(emojiCell(box, 0), 'ArrowLeft')
                return right && document.activeElement === emojiCell(box, 0)
            }).then((moves) => (moves ? true : 'the arrows do not move across the cells, stopping at the ends')),
        'ArrowUp, ArrowDown (a cell has focus)': () =>
            livePicker({}, (box) => {
                press(emojiCell(box, 0), 'ArrowDown')
                const down = document.activeElement === emojiCell(box, 8)
                press(emojiCell(box, 8), 'ArrowUp')
                const up = document.activeElement === emojiCell(box, 0)
                press(emojiCell(box, 0), 'ArrowUp')
                return down && up && document.activeElement === box.querySelector('input')
            }).then((moves) => (moves ? true : 'Up and Down do not move by rows, Up from the first back to the search')),
        'Home, End (a cell has focus)': () =>
            livePicker({}, (box) => {
                const cells = box.querySelectorAll('[data-index]')
                press(emojiCell(box, 0), 'End')
                const end = document.activeElement === cells[cells.length - 1]
                press(cells[cells.length - 1], 'Home')
                return end && document.activeElement === emojiCell(box, 0)
            }).then((moves) => (moves ? true : 'Home and End do not reach the ends')),
        'Enter, Space (a cell has focus)': () => {
            const picked: string[] = []
            return livePicker({ onSelect: (emoji, name) => picked.push(`${emoji} ${name}`) }, (box) => {
                const cell = emojiCell(box, 3)
                act(() => (cell as HTMLButtonElement | null)?.click())
                return (
                    cell instanceof HTMLButtonElement &&
                    cell.type === 'button' &&
                    picked.length === 1 &&
                    picked[0].startsWith(cell.textContent)
                )
            }).then((picks) => (picks ? true : 'a cell is not a native button that picks'))
        },
        'ArrowLeft, ArrowRight (a tab has focus)': () =>
            livePicker({}, (box) => stopsAtEnds([...box.querySelectorAll<HTMLElement>('[role="toolbar"] button')])).then((stops) =>
                stops ? true : 'the arrows do not move between the tabs, stopping at the ends',
            ),
        'Enter, Space (a tab has focus)': () =>
            livePicker({ defaultQuery: 'cat' }, (box) => {
                const tab = box.querySelectorAll<HTMLButtonElement>('[role="toolbar"] button')[2]
                const searched = box.querySelector('input')?.value === 'cat'
                act(() => tab.click())
                return emojiTab(emojiPicker(), false)?.attrs.type === 'button' && searched && box.querySelector('input')?.value === ''
            }).then((clears) => (clears ? true : 'a tab is not a native button that clears the search')),
        'Escape (focus is in the picker and the tone choice is not open)': () => {
            let closed = 0
            return livePicker({ defaultQuery: 'cat', onOpenChange: () => closed++ }, (box) => {
                const input = box.querySelector('input')
                const first = escapesPast(input)
                const cleared = closed === 0 && input?.value === ''
                press(input, 'Escape')
                return !first && cleared && closed === 1
            }).then((holds) => (holds ? true : 'Escape does not clear the search, then call onClose'))
        },
        'Escape (the tone choice is open)': () => {
            let closed = 0
            return livePicker({ onOpenChange: () => closed++ }, async (box) => {
                const toneButton = () => box.querySelector(`button[aria-label="${EMOJI_PICKER_WORDS.skinTone}"][aria-expanded]`)
                act(() => (toneButton() as HTMLButtonElement | null)?.click())
                const opened = box.querySelector('[role="radiogroup"]') !== null
                const past = escapesPast(box.querySelector('[role="radio"]'))
                const shut = box.querySelector('[role="radiogroup"]') === null
                return opened && !past && shut && closed === 0 && (await until(() => document.activeElement === toneButton()))
            }).then((holds) => (holds ? true : 'Escape does not close the tone choice, focus back on its button'))
        },
    },
    more: () => {
        const box = byData(emojiPicker(), 'data-slot', 'emoji-picker')
        return layoutChecks('emoji-picker', {
            columns: () => (/grid grid-cols-8/.test(EMOJI_PICKER) ? numberIn(EMOJI_PICKER, /const COLUMNS = (\d+)\b/) : undefined),
            boxWidth: () => lengthOn(box, READ.width),
            boxHeight: () => lengthOn(box, READ.height),
            firstPaint: () => numberIn(EMOJI_PICKER, /const FIRST_PAINT = (\d+)\b/),
            inView: () => numberIn(EMOJI_PICKER, /section\.offsetTop <= box\.scrollTop \+ (\d+)\)/),
            popoverEdge: () => numberIn(EMOJI_PICKER, /collisionPadding=\{(\d+)\}/),
        })
    },
}

// Reaction bar and reaction chips

const REACTION_BAR = source('components/ReactionBar.tsx')
/** The bar's own words: its full list's are the emoji picker's, passed through `picker`. */
const { picker: _pickerWords, ...REACTION_BAR_OWN } = REACTION_BAR_WORDS
const reactionBar = (props: Partial<ReactionBarProps> = {}) => draw(ReactionBar, { onReact: noop, selected: ['❤️'], ...props })
const REACTION_BARS = once(() => ({
    md: reactionBar(),
    sm: reactionBar({ size: 'sm' }),
}))
const REACTIONS: ChatReaction[] = [
    { id: 'thumbs', icon: '\u{1F44D}', label: 'thumbs up', count: 3, mine: true },
    { id: 'party', icon: '\u{1F389}', label: 'party popper', count: 1 },
]
const reactionChips = once(() =>
    draw(
        TooltipProvider,
        {},
        createElement(ReactionChips, {
            reactions: REACTIONS,
            onReact: noop,
            onReaction: noop,
        }),
    ),
)
const byLabel = (elements: El[], label: string) =>
    elements.find((element) => element.tag === 'button' && element.attrs['aria-label'] === label)
const chipOf = (elements: El[], title: string) => elements.find((element) => element.tag === 'button' && element.attrs.title === title)
const REACTION_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
    pressed: ['aria-pressed'],
    open: ['data-popup-open'],
}

const REACTION_BAR_ADAPTER: Adapter = {
    wordObjects: { REACTION_BAR_OWN, REACTION_CHIPS_WORDS },
    complete: ['REACTION_BAR_OWN', 'REACTION_CHIPS_WORDS'],
    words: {
        label: 'REACTION_BAR_OWN.label',
        more: 'REACTION_BAR_OWN.more',
        react: 'REACTION_CHIPS_WORDS.react',
        count: [
            'REACTION_CHIPS_WORDS.count',
            (said: (label: string, count: number) => string, fill) => said(String(fill.label), Number(fill.count)),
        ],
    },
    options: { size: propValues(REACTION_BAR, 'ReactionBarProps', 'size') },
    size: (size, key) => {
        const { md, sm } = REACTION_BARS()
        const chips = reactionChips()
        const add = byLabel(chips, REACTION_CHIPS_WORDS.react)
        const read: Record<string, Where | undefined> = {
            bar: pieceWhere(byData(md, 'data-slot', 'reaction-bar')),
            reaction: pieceWhere(byLabel(md, 'thumbs up')),
            reactionSm: pieceWhere(byLabel(sm, 'thumbs up')),
            more: pieceWhere(byLabel(md, REACTION_BAR_WORDS.more), SVG_ON),
            chips: pieceWhere(byData(chips, 'data-slot', 'reaction-chips')),
            chip: pieceWhere(chipOf(chips, 'party popper'), key === 'icon' ? SVG_ON : []),
            chipCount: pieceWhere(chips.find((element) => classesOf(element).includes('tabular-nums'))),
            add: key === 'icon' ? pieceWhere(iconOf(chips, add)) : pieceWhere(add),
        }
        return read[size]
    },
    paint: (_, name, state) => {
        const { md, sm } = REACTION_BARS()
        const chips = reactionChips()
        const on = REACTION_ON[state] ?? []
        switch (name) {
            case 'bar':
                return pieceWhere(byData(md, 'data-slot', 'reaction-bar'))
            case 'reaction':
                return pieceWhere(byLabel(state === 'sm' ? sm : md, state === 'pressed' ? 'red heart' : 'thumbs up'), on)
            case 'more':
                return pieceWhere(byLabel(md, REACTION_BAR_WORDS.more), on)
            case 'chip':
                return pieceWhere(chipOf(chips, state === 'mine' ? 'thumbs up' : 'party popper'), on)
            case 'chipCount':
                return pieceWhere(chips.find((element) => classesOf(element).includes('tabular-nums')))
            case 'add':
                return pieceWhere(byLabel(chips, REACTION_CHIPS_WORDS.react), on)
            default:
                return undefined
        }
    },
    effect: () => skip('the reaction bar states no effects'),
    keys: {
        'ArrowLeft, ArrowRight (a button of the bar has focus)': () =>
            live(createElement(ReactionBar, { onReact: noop, selected: ['❤️'] }), (box) =>
                stopsAtEnds([...box.querySelectorAll<HTMLElement>('button')]),
            ) && byLabel(REACTION_BARS().md, REACTION_BAR_WORDS.more)?.attrs['data-reaction'] !== undefined
                ? true
                : "the arrows do not move between the bar's buttons, the more button included, stopping at the ends",
        'Enter, Space (a button of the bar has focus)': () =>
            byLabel(REACTION_BARS().md, 'thumbs up')?.attrs.type === 'button' ? true : 'a reaction is not a native button',
        'Enter, Space (a chip or the add button has focus)': () =>
            chipOf(reactionChips(), 'party popper')?.attrs.type === 'button' ? true : 'a chip is not a native button',
        'Escape (a popover of the bar is open)': BASE_UI('Popover', 'closes on Escape and puts focus back on its trigger'),
    },
    more: () =>
        layoutChecks('reaction-bar', {
            popoverEdge: () => numberIn(REACTION_BAR, /collisionPadding=\{(\d+)\}/),
        }),
}

// The suggestions both composers share: their keys, read from the hook and the key map.

const MENTIONS = source('components/Mentions.tsx')
/** The suggestions' English defaults, read from their private module, which both composers spread under their own `mentions`. */
const MENTION_WORDS = Object.fromEntries(
    [...(/export const MENTION_WORDS: MentionWords = \{([^}]+)\}/.exec(MENTIONS)?.[1] ?? '').matchAll(/(\w+): '([^']*)'/g)].map((match) => [
        match[1],
        match[2],
    ]),
)
const TOUCH_READ_ONCE = /const \[touch\] = useState\(touchTyping\)/
/** The text both composers share, where a touch screen is read once. */
const COMPOSER_CORE = source('components/composer-core.tsx')
/** Whether a composer's source draws its text through the shared one, which reads a touch screen once. */
const readsTouchOnce = (composer: string) => TOUCH_READ_ONCE.test(COMPOSER_CORE) && /useComposerText\(/.test(composer)
const touchScreen = () => /'\(pointer: coarse\) and \(hover: none\)'/.test(source('lib/keys.ts'))
/** The people the suggestions list for a bare `@`. */
const MENTION_PEOPLE = [
    { id: 'ada', name: 'ada' },
    { id: 'grace', name: 'grace' },
    { id: 'linus', name: 'linus' },
]
/**
 * What a composer whose text ends with a bare `@`, its suggestions open on `people`, does with each
 * key pressed in turn in its text: `change:<text>` when it puts a person in, `kept` when it keeps the
 * key from the text, `line` when it leaves the key to the text; then `open` or `shut` for the list.
 */
function mentionsHear(keys: string[], people: ComposerMentions['people'] = MENTION_PEOPLE): string {
    const said: string[] = []
    const props = {
        value: 'Ask @',
        onValueChange: (text: string) => said.push(`change:${text}`),
        onSend: () => said.push('send'),
        mentions: { people, defaultOpen: true },
    }
    return live(createElement(Composer, props), (box) => {
        for (const key of keys) {
            const before = said.length
            const event = press(box.querySelector('textarea'), key)
            if (said.length === before) said.push(event?.defaultPrevented === true ? 'kept' : 'line')
        }
        said.push(box.querySelector('[role="listbox"]') === null ? 'shut' : 'open')
        return said.join(' ')
    })
}
const MENTION_PROBES: Adapter['keys'] = {
    'ArrowDown, ArrowUp (the suggestion list is open)': () =>
        mentionsHear(['ArrowUp', 'Enter']) === 'kept change:Ask @ada  shut' &&
        mentionsHear(['ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter']) === 'kept kept kept change:Ask @linus  shut' &&
        mentionsHear(['ArrowDown', 'ArrowDown', 'ArrowUp', 'Enter']) === 'kept kept kept change:Ask @grace  shut'
            ? true
            : 'the arrows do not move through the people, stopping at the ends',
    'Home, End (the suggestion list is open)': () =>
        mentionsHear(['End', 'Enter']) === 'kept change:Ask @linus  shut' &&
        mentionsHear(['End', 'Home', 'Enter']) === 'kept kept change:Ask @ada  shut'
            ? true
            : 'Home and End do not reach the first and the last person',
    'Enter, Tab (the suggestion list is open)': () =>
        mentionsHear(['Enter']) === 'change:Ask @ada  shut' &&
        mentionsHear(['ArrowDown', 'Tab']) === 'kept change:Ask @grace  shut' &&
        mentionsHear(['Enter', 'Tab'], () => new Promise(() => undefined)) === 'kept kept open'
            ? true
            : 'Enter and Tab do not put the person in, waiting on a search',
    'Escape (the suggestion list is open)': () =>
        mentionsHear(['Escape']) === 'kept shut' ? true : 'Escape does not close the suggestions',
}
/** A composer that takes the text, the send and the change of text, and the props each draws with. */
type TextComposer = ComponentType<{
    value: string
    onValueChange: (value: string) => void
    onSend: () => void
    mentions?: ComposerMentions
}>
/**
 * What a composer drawn in the page (a desktop screen) does when a key is pressed in its text:
 * `send`, `change:<text>` when it puts a suggestion in, `kept` when it keeps the key from the text
 * without sending, or `line` when it leaves the key to the text.
 */
function composerHears(composer: TextComposer, props: object, key: string, init: KeyboardEventInit = {}): string {
    const said: string[] = []
    const all = {
        value: 'Did nightly-export finish?',
        onValueChange: (text: string) => said.push(`change:${text}`),
        onSend: () => said.push('send'),
        ...props,
    }
    live(createElement(composer, all), (box) => {
        const event = press(box.querySelector('textarea'), key, init)
        if (said.length === 0) said.push(event?.defaultPrevented === true ? 'kept' : 'line')
    })
    return said.join(' ')
}
/**
 * Whether Enter sends a text that is ready, keeps an unready one (`unready`) without sending, puts
 * the chosen suggestion in when the list is open, and leaves the key alone while an input method composes.
 */
const entersAsSend = (composer: TextComposer, props: object, unready: object) =>
    composerHears(composer, props, 'Enter') === 'send' &&
    composerHears(composer, { ...props, ...unready }, 'Enter') === 'kept' &&
    composerHears(composer, { ...props, value: 'Ask @ad', mentions: MENTIONING }, 'Enter') === 'change:Ask @ada ' &&
    composerHears(composer, props, 'Enter', { isComposing: true }) === 'line'
/** People to mention, the list open on the mention the text ends with. */
const MENTIONING: ComposerMentions = { people: [{ id: 'ada', name: 'ada' }], defaultOpen: true }
const MENTION_WORD_SOURCES: Record<string, WordSource> = {
    'mentions.label': 'MENTION_WORDS.label',
    'mentions.empty': 'MENTION_WORDS.empty',
    'mentions.searching': 'MENTION_WORDS.searching',
}

// Composer

const COMPOSER = source('components/Composer.tsx')
/** The composer's own words: its players', dictation's and mentions' are other objects, checked on their own. */
const { player: _composerPlayer, dictation: _composerDictation, mentions: _composerMentions, ...COMPOSER_OWN } = COMPOSER_WORDS
const COMPOSER_FILES: ComposerAttachment[] = [{ id: 'log', name: 'validate.log', kind: 'file', detail: '14 KB' }]
const composer = (props: Partial<ComposerProps> = {}) =>
    draw(Composer, {
        value: 'Why did nightly-export fail?',
        onValueChange: noop,
        onSend: noop,
        onAttach: noop,
        onRemove: noop,
        attachments: COMPOSER_FILES,
        ...props,
    })
const COMPOSERS = once(() => ({
    full: composer(),
    empty: composer({ value: '', attachments: [] }),
    busy: composer({ busy: true, onStop: noop }),
    inline: composer({ value: '', attachments: [], layout: 'inline' }),
    disabled: composer({ disabled: true }),
}))
const COMPOSER_OVER = /over && '([^']+)'/.exec(COMPOSER)?.[1] ?? ''
const COMPOSER_FAILURE = literalAfter(COMPOSER, 'role="alert"', 'className={cn(')
const COMPOSER_STRIP = literalAfter(COMPOSER, 'aria-label={words.recording} className=')
const COMPOSER_DROP = literalAfter(COMPOSER, '{over && (', 'className=')
const textArea = (elements: El[]) => elements.find((element) => element.tag === 'textarea')
const fileChip = (elements: El[]) => elements.find((element) => classesOf(element).startsWith('flex h-14'))
const removeButton = (elements: El[]) =>
    elements.find((element) => element.tag === 'button' && element.attrs['aria-label']?.startsWith(COMPOSER_WORDS.remove) === true)
const COMPOSER_ON: Record<string, string[]> = {
    hover: ['hover'],
    within: ['focus-within'],
}

const COMPOSER_ADAPTER: Adapter = {
    wordObjects: { COMPOSER_OWN, COMPOSER_DICTATION_WORDS, MENTION_WORDS, VIDEO_PLAYER_WORDS },
    complete: ['COMPOSER_OWN', 'COMPOSER_DICTATION_WORDS', 'MENTION_WORDS'],
    words: {
        ...Object.fromEntries(Object.keys(COMPOSER_OWN).map((key) => [key, `COMPOSER_OWN.${key}`])),
        ...Object.fromEntries(Object.keys(COMPOSER_DICTATION_WORDS).map((key) => [`dictation.${key}`, `COMPOSER_DICTATION_WORDS.${key}`])),
        ...MENTION_WORD_SOURCES,
        // A video's play button says the video player's own word, unless the app gives the composer one.
        'player.play': 'VIDEO_PLAYER_WORDS.play',
    },
    options: {
        kind: [...(/\n\s+kind: ([^\n]+)/.exec(COMPOSER)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
        layout: kindsIn(COMPOSER, 'ComposerLayout'),
    },
    size: (size, key) => {
        const { full, inline } = COMPOSERS()
        const read: Record<string, Where | undefined> = {
            text: pieceWhere(textArea(full)),
            textInline: pieceWhere(textArea(inline)),
            inline: pieceWhere(inline[0]),
            row: pieceWhere(full.find((element) => classesOf(element) === 'flex items-center gap-1 px-2 pb-2')),
            button: pieceWhere(byLabel(full, COMPOSER_WORDS.send)),
            buttonInline: pieceWhere(byLabel(inline, COMPOSER_WORDS.send)),
            attachments: pieceWhere(full.find((element) => element.tag === 'ul')),
            fileChip: pieceWhere(fileChip(full)),
            remove: pieceWhere(removeButton(full)),
            failure: { layers: [COMPOSER_FAILURE], on: [] },
            dictationStrip: { layers: [COMPOSER_STRIP], on: [] },
            dropOverlay: { layers: [COMPOSER_DROP], on: [] },
        }
        // The remove button's X has a size of its own.
        if (size === 'remove' && key === 'icon') return pieceWhere(iconOf(full, removeButton(full)))
        return read[size]
    },
    paint: (_, name, state) => {
        const { full, empty, busy } = COMPOSERS()
        const on = COMPOSER_ON[state] ?? []
        switch (name) {
            case 'box':
                return state === 'over' ? { layers: [classesOf(full[0]), COMPOSER_OVER], on: [] } : pieceWhere(full[0], on)
            case 'text':
                return pieceWhere(textArea(full))
            case 'attach':
                return pieceWhere(byLabel(full, COMPOSER_WORDS.attach), on)
            case 'send':
                return pieceWhere(byLabel(state === 'notReady' ? empty : full, COMPOSER_WORDS.send), on)
            case 'stop':
                return pieceWhere(byLabel(busy, COMPOSER_WORDS.stop))
            case 'fileChip':
                return pieceWhere(fileChip(full))
            case 'remove':
                return pieceWhere(removeButton(full), on)
            case 'dropOverlay':
                return { layers: [COMPOSER_DROP], on: [] }
            case 'failure':
                return { layers: [COMPOSER_FAILURE], on: [] }
            default:
                return undefined
        }
    },
    effect: (state) => {
        const { empty, disabled } = COMPOSERS()
        if (state === 'notReady') return pieceWhere(byLabel(empty, COMPOSER_WORDS.send))
        if (state === 'disabled') return pieceWhere(disabled[0])
        return skip(`no effect of ${state}`)
    },
    keys: {
        'Enter (the text has focus, no suggestion list is open, and the screen is not a touch screen)': () =>
            entersAsSend(Composer, { onAttach: noop }, { value: '', attachments: [] })
                ? true
                : 'Enter does not send when ready, past the suggestions, a touch screen and an input method',
        'Shift+Enter (the text has focus)': () =>
            composerHears(Composer, {}, 'Enter', { shiftKey: true }) === 'line'
                ? true
                : 'Shift+Enter does not leave the line break to the text',
        'Enter (the text has focus on a touch screen)': () =>
            readsTouchOnce(COMPOSER) && touchScreen() ? true : 'a touch screen is not read once from a coarse pointer with no hover',
        ...MENTION_PROBES,
        'Escape (a dictation hears, transcribes or has failed)': () => {
            const cancels = (state: 'idle' | 'recording' | 'transcribing' | 'error') => {
                const props = {
                    value: '',
                    onValueChange: noop,
                    onSend: noop,
                    dictation: { transcribe: async () => '', defaultState: state },
                }
                return live(createElement(Composer, props), (box) => {
                    const strip = () => box.querySelector(`[aria-label="${COMPOSER_DICTATION_WORDS.recording}"], [role="alert"]`)
                    const shown = strip() !== null || box.textContent?.includes(COMPOSER_DICTATION_WORDS.transcribing) === true
                    const past = escapesPast(box.querySelector('textarea'))
                    return shown && !past && strip() === null && !box.textContent?.includes(COMPOSER_DICTATION_WORDS.transcribing)
                })
            }
            const idlePasses = live(createElement(Composer, { value: '', onValueChange: noop, onSend: noop }), (box) =>
                escapesPast(box.querySelector('textarea')),
            )
            return cancels('recording') && cancels('transcribing') && cancels('error') && idlePasses
                ? true
                : 'Escape does not cancel the dictation'
        },
    },
    more: () => {
        const { full } = COMPOSERS()
        return layoutChecks('composer', {
            textMaxHeight: () => lengthOn(textArea(full), lengthOf('max-h-')),
            inlineSpare: () => numberIn(COMPOSER, /const INLINE_SPARE = (\d+)\b/),
            cornerEase: () => (/ease-motion/.test(classesOf(full[0])) ? durationIn(classesOf(full[0]), /duration-([a-z0-9]+)/) : undefined),
            mentionListWidth: () => numberIn(MENTIONS, /const LIST_WIDTH = (\d+)\b/),
            mentionListMaxHeight: () => numberIn(MENTIONS, /const LIST_HEIGHT = (\d+)\b/),
            mentionOffset: () => numberIn(MENTIONS, /const OFFSET = (\d+)\b/),
        })
    },
}

// Message composer

const MESSAGE_COMPOSER = source('components/MessageComposer.tsx')
const { markdown: _messageMarkdown, mentions: _messageMentions, format: _messageFormats, ...MESSAGE_COMPOSER_OWN } = MESSAGE_COMPOSER_WORDS
const messageComposer = (props: Partial<MessageComposerProps> = {}) =>
    draw(MessageComposer, {
        value: 'Ship **it**',
        onValueChange: noop,
        onSend: noop,
        onAttach: noop,
        onMention: noop,
        alsoSendTo: 'harbor',
        ...props,
    })
const MESSAGE_COMPOSERS = once(() => ({
    full: messageComposer(),
    empty: messageComposer({ value: '' }),
    scheduled: messageComposer({
        schedule: [{ id: 'tomorrow', label: 'Tomorrow', detail: '09:00' }],
        onSendLater: noop,
    }),
    emptyScheduled: messageComposer({
        value: '',
        schedule: [{ id: 'tomorrow', label: 'Tomorrow' }],
        onSendLater: noop,
    }),
    previewing: messageComposer({ value: '', mode: 'preview' }),
}))
const toolbarRow = (elements: El[]) => elements.find((element) => classesOf(element).startsWith('relative flex items-center gap-2'))
const groupRule = (elements: El[]) => elements.find((element) => classesOf(element) === 'mx-1 h-4 w-px bg-border')
const actionsRow = (elements: El[]) => elements.find((element) => classesOf(element) === 'flex items-center gap-0.5 px-2 pb-1.5')
const previewBox = (elements: El[]) => elements.find((element) => classesOf(element).includes('max-h-96'))
const MESSAGE_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
    pressed: ['aria-pressed'],
    open: ['data-popup-open'],
    disabled: ['disabled'],
    within: ['focus-within'],
    over: ['data-drop-over'],
}

const MESSAGE_COMPOSER_ADAPTER: Adapter = {
    wordObjects: { MESSAGE_COMPOSER_OWN, MESSAGE_COMPOSER_WORDS, MENTION_WORDS },
    complete: ['MESSAGE_COMPOSER_OWN'],
    words: {
        ...Object.fromEntries(Object.keys(MESSAGE_COMPOSER_OWN).map((key) => [key, `MESSAGE_COMPOSER_OWN.${key}`])),
        ...Object.fromEntries(
            Object.keys(MESSAGE_COMPOSER_WORDS.format).map((format) => [
                `format.${format}`,
                ['MESSAGE_COMPOSER_WORDS.format', (said: Record<string, string>) => said[format]] as WordSource,
            ]),
        ),
        ...MENTION_WORD_SOURCES,
    },
    options: {
        mode: kindsIn(MESSAGE_COMPOSER, 'MessageComposerMode'),
        format: kindsIn(MESSAGE_COMPOSER, 'MessageFormat'),
    },
    size: (size, key) => {
        const { full, previewing, scheduled } = MESSAGE_COMPOSERS()
        const read: Record<string, Where | undefined> = {
            toolbarRow: pieceWhere(toolbarRow(full)),
            toolbar: pieceWhere(full.find((element) => element.attrs.role === 'toolbar')),
            groupRule: pieceWhere(groupRule(full)),
            action: pieceWhere(byLabel(full, MESSAGE_COMPOSER_WORDS.format.bold), key === 'icon' ? SVG_ON : []),
            text: pieceWhere(textArea(full)),
            preview: pieceWhere(previewBox(previewing)),
            alsoSend: pieceWhere(full.find((element) => element.tag === 'label')),
            row: pieceWhere(actionsRow(full)),
            add: pieceWhere(byLabel(full, MESSAGE_COMPOSER_WORDS.attach)),
            send: pieceWhere(byLabel(full, MESSAGE_COMPOSER_WORDS.send)),
            chevron: pieceWhere(byLabel(scheduled, MESSAGE_COMPOSER_WORDS.sendLater)),
        }
        return read[size]
    },
    paint: (_, name, state) => {
        const { full, empty, previewing, scheduled, emptyScheduled } = MESSAGE_COMPOSERS()
        const on = MESSAGE_ON[state] ?? []
        switch (name) {
            case 'box':
                return pieceWhere(full[0], on)
            case 'groupRule':
                return pieceWhere(groupRule(full))
            case 'action':
                return pieceWhere(byLabel(full, MESSAGE_COMPOSER_WORDS.format.bold), on)
            case 'text':
                return pieceWhere(textArea(full))
            case 'preview':
                return pieceWhere(previewBox(previewing))
            case 'alsoSend':
                return pieceWhere(full.find((element) => element.tag === 'label'))
            case 'add':
                return pieceWhere(byLabel(full, MESSAGE_COMPOSER_WORDS.attach), on)
            case 'send':
                return pieceWhere(byLabel(state === 'empty' ? empty : full, MESSAGE_COMPOSER_WORDS.send), on)
            case 'chevron':
                return pieceWhere(byLabel(state === 'empty' ? emptyScheduled : scheduled, MESSAGE_COMPOSER_WORDS.sendLater), on)
            default:
                return undefined
        }
    },
    effect: (state) =>
        state === 'disabled'
            ? pieceWhere(byLabel(MESSAGE_COMPOSERS().full, MESSAGE_COMPOSER_WORDS.format.bold), ['disabled'])
            : skip(`no effect of ${state}`),
    keys: {
        'Enter (the text has focus, no suggestion list is open, and the screen is not a touch screen)': () =>
            entersAsSend(MessageComposer, {}, { value: '  ' })
                ? true
                : 'Enter does not send a text that holds something, past the suggestions, a touch screen and an input method',
        'Shift+Enter (the text has focus)': () =>
            composerHears(MessageComposer, {}, 'Enter', { shiftKey: true }) === 'line'
                ? true
                : 'Shift+Enter does not leave the line break to the text',
        'Enter (the text has focus on a touch screen)': () =>
            readsTouchOnce(MESSAGE_COMPOSER) && touchScreen()
                ? true
                : 'a touch screen is not read once from a coarse pointer with no hover',
        ...MENTION_PROBES,
        'Enter, Space (an action has focus)': () =>
            byLabel(MESSAGE_COMPOSERS().full, MESSAGE_COMPOSER_WORDS.format.bold)?.attrs.type === 'button'
                ? true
                : 'an action is not a native button',
    },
    more: () => {
        const { full, previewing } = MESSAGE_COMPOSERS()
        const containers = readFileSync(join(ROOT, 'node_modules', 'tailwindcss', 'theme.css'), 'utf8')
        const md = /--container-md: ([\d.]+)rem;/.exec(containers)?.[1]
        return layoutChecks('message-composer', {
            groupGap: () =>
                lengthOn(
                    full.find((element) => element.attrs.role === 'toolbar'),
                    READ.gap,
                ) === numberIn(MESSAGE_COMPOSER, /const GROUP_GAP = (\d+)\b/)
                    ? numberIn(MESSAGE_COMPOSER, /const GROUP_GAP = (\d+)\b/)
                    : undefined,
            textMaxHeight: () => lengthOn(textArea(full), lengthOf('max-h-')),
            previewMaxHeight: () => lengthOn(previewBox(previewing), lengthOf('max-h-')),
            previewFrom: () =>
                /@md\/composer:inline-flex/.test(MESSAGE_COMPOSER) && md !== undefined ? String(Number(md) * 16) : undefined,
        })
    },
}

// Call bar

const CALL_BAR = source('components/CallBar.tsx')
const DEVICES = [
    {
        id: 'microphones',
        label: 'Microphone',
        devices: [
            { id: 'built-in', label: 'Built-in microphone' },
            { id: 'headset', label: 'Headset' },
        ],
        selected: 'built-in',
        onSelect: noop,
    },
]
const callBar = (props: Partial<CallBarProps> = {}) => draw(TooltipProvider, {}, callBarOf(props))
/** A call bar drawn in the page, handed to `look`. */
const liveCallBar = <T>(look: (box: HTMLElement) => T) => live(createElement(TooltipProvider, {}, callBarOf({})), look)
/** A call bar with every control, its devices' menus and its more menu. */
const callBarOf = (props: Partial<CallBarProps>) =>
    createElement(CallBar, {
        onMutedChange: noop,
        microphones: DEVICES,
        onCameraOffChange: noop,
        cameras: DEVICES,
        onSharingChange: noop,
        onReact: noop,
        onHandRaisedChange: noop,
        more: [{ id: 'captions', label: 'Captions', onSelect: noop, checked: false }],
        onLeave: noop,
        ...props,
    })
const CALL_BARS = once(() => ({
    plain: callBar(),
    off: callBar({ muted: true, sharing: true }),
    docked: callBar({ placement: 'docked' }),
}))
const CALL_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
    pressed: ['aria-pressed'],
    open: ['aria-expanded'],
}
const callOn = (state: string) => state.split('+').flatMap((one) => CALL_ON[one] ?? [])
/** The quoted members of a union a type alias names, read from its source. */
const unionOf = (text: string, name: string) =>
    [...(new RegExp(`export type ${name} = ([^\\n]+)`).exec(text)?.[1] ?? '').matchAll(/'([\w-]+)'/g)].map((match) => match[1])
/** The bar's own words: the reaction bar's are parts/reaction-bar's, passed through `reactionBar`. */
const { reactionBar: _callReactionWords, ...CALL_BAR_OWN } = CALL_BAR_WORDS
const toolbarOf = (elements: El[]) => elements.find((element) => element.attrs.role === 'toolbar')
/** The bar's surface, holding its tray over its toolbar. */
const callPanelOf = (elements: El[]) => byData(elements, 'data-slot', 'call-bar-panel')

const CALL_BAR_ADAPTER: Adapter = {
    wordObjects: { CALL_BAR_OWN },
    complete: ['CALL_BAR_OWN'],
    words: Object.fromEntries(Object.keys(CALL_BAR_OWN).map((key) => [key, `CALL_BAR_OWN.${key}`])),
    options: {
        openMenu: unionOf(CALL_BAR, 'CallBarMenu'),
        placement: propValues(CALL_BAR, 'CallBarProps', 'placement'),
    },
    size: (size, key) => {
        const { plain, docked } = CALL_BARS()
        const read: Record<string, Where | undefined> = {
            frame: pieceWhere(byData(docked, 'data-slot', 'call-bar')),
            // The pad is the surface's; the gap is the toolbar's, between its controls.
            bar: pieceWhere(key === 'gap' ? toolbarOf(plain) : callPanelOf(plain)),
            tray: pieceWhere(callPanelOf(plain)),
            control: pieceWhere(byLabel(plain, CALL_BAR_WORDS.share), key === 'icon' ? SIZE_ON.icon : []),
            devices: pieceWhere(byLabel(plain, CALL_BAR_WORDS.microphoneDevices), key === 'icon' ? SVG_ON : []),
            leave: pieceWhere(byLabel(plain, CALL_BAR_WORDS.leave), key === 'icon' ? SIZE_ON.icon : []),
        }
        return read[size]
    },
    paint: (_, name, state) => {
        const { plain, off, docked } = CALL_BARS()
        const on = callOn(state)
        const turnedOff = state.split('+').includes('off')
        switch (name) {
            case 'frame':
                return pieceWhere(byData(docked, 'data-slot', 'call-bar'))
            case 'bar':
                return pieceWhere(callPanelOf(plain))
            case 'control':
                if (turnedOff) return pieceWhere(byLabel(off, CALL_BAR_WORDS.unmute), on)
                return pieceWhere(byLabel(state === 'pressed' ? off : plain, CALL_BAR_WORDS.share), on)
            case 'devices':
                return pieceWhere(byLabel(turnedOff ? off : plain, CALL_BAR_WORDS.microphoneDevices), on)
            case 'leave':
                return pieceWhere(byLabel(plain, CALL_BAR_WORDS.leave), on)
            default:
                return undefined
        }
    },
    effect: (state) => (state === 'focus' ? pieceWhere(byLabel(CALL_BARS().plain, CALL_BAR_WORDS.share), ['focus-visible']) : undefined),
    keys: {
        'ArrowLeft, ArrowRight (a control of the bar has focus)': () =>
            liveCallBar((box) => stopsAtEnds([...box.querySelectorAll<HTMLElement>('[data-call-control]')]))
                ? true
                : "the arrows do not move between the bar's controls, stopping at the ends",
        'Enter, Space (a control of the bar has focus)': () =>
            byLabel(CALL_BARS().plain, CALL_BAR_WORDS.share)?.attrs.type === 'button' ? true : 'a control is not a native button',
        'Mod+D (shortcuts, with onMutedChange)': () =>
            CALL_BAR_SHORTCUTS.microphone !== false &&
            CALL_BAR_SHORTCUTS.microphone.key === 'd' &&
            CALL_BAR_SHORTCUTS.microphone.mod === true
                ? true
                : `the microphone's key is ${JSON.stringify(CALL_BAR_SHORTCUTS.microphone)}`,
        'Mod+E (shortcuts, with onCameraOffChange)': () =>
            CALL_BAR_SHORTCUTS.camera !== false && CALL_BAR_SHORTCUTS.camera.key === 'e' && CALL_BAR_SHORTCUTS.camera.mod === true
                ? true
                : `the camera's key is ${JSON.stringify(CALL_BAR_SHORTCUTS.camera)}`,
        'Escape (a menu or the tray of the bar is open)': () =>
            live(createElement(TooltipProvider, {}, callBarOf({ defaultOpenMenu: 'reactions' })), (box) => {
                const tray = box.querySelector<HTMLElement>('[data-slot="call-bar-tray"]')
                if (tray === null) return 'the reactions do not open in the bar'
                if (document.activeElement?.hasAttribute('data-reaction') !== true) return 'focus does not go to the first reaction'
                press(tray.querySelector('[data-reaction]'), 'Escape')
                const toggle = box.querySelector<HTMLElement>(`[aria-label="${CALL_BAR_WORDS.reactions}"]`)
                return box.querySelector('[data-slot="call-bar-tray"]') === null && toggle !== null && document.activeElement === toggle
                    ? true
                    : 'Escape does not close the tray with focus back on the reactions toggle'
            }),
    },
    more: () =>
        layoutChecks('call-bar', {
            midRoom: () => numberIn(CALL_BAR, /const MID = (\d+)\b/, 'rem'),
            narrowRoom: () => numberIn(CALL_BAR, /const NARROW = (\d+)\b/, 'rem'),
            menuOffset: () => numberIn(CALL_BAR, /const MENU_OFFSET = (\d+)\b/),
        }),
}

// Call tile

const CALL_TILES = once(() => ({
    plain: draw(CallTile, { name: 'Grace Holm' }),
    ...Object.fromEntries(
        (['blue', 'green', 'jade', 'pink', 'teal', 'violet'] as const).map((color) => [
            color,
            draw(CallTile, { name: 'Grace Holm', color }),
        ]),
    ),
    marked: draw(CallTile, { name: 'Grace Holm', muted: true, handRaised: true }),
    speaking: draw(CallTile, { name: 'Grace Holm', speaking: true }),
}))
const callTilePieces = (elements: El[]) => ({
    container: byData(elements, 'data-slot', 'call-tile'),
    speaking: byData(elements, 'data-slot', 'call-tile-speaking'),
    picture: byData(elements, 'data-slot', 'avatar'),
    name: byData(elements, 'data-slot', 'call-tile-name'),
    icon: elements.find((element) => element.tag === 'svg'),
})
/** The picture's size, a clamp of a least, a share of the tile's width and a most, as drawn: in px and percent. */
const tilePicture = () => {
    const sized = /\bsize-\[clamp\(([\d.]+)rem,([\d.]+)cqw,([\d.]+)rem\)\]/.exec(classesOf(callTilePieces(CALL_TILES().plain).picture))
    return sized === null ? undefined : { least: Number(sized[1]) * 16, share: Number(sized[2]), most: Number(sized[3]) * 16 }
}

const CALL_TILE_ADAPTER: Adapter = {
    wordObjects: { CALL_TILE_WORDS },
    complete: ['CALL_TILE_WORDS'],
    words: { muted: 'CALL_TILE_WORDS.muted', handRaised: 'CALL_TILE_WORDS.handRaised', speaking: 'CALL_TILE_WORDS.speaking' },
    options: { color: kindsIn(source('lib/kind.ts'), 'KindColor') },
    size: (size, key) => {
        const pieces = callTilePieces(CALL_TILES().marked)
        if (size === 'picture') return skip('a clamp the size reader cannot resolve: its least, share and most are read in more')
        return pieceWhere(key === 'icon' ? pieces.icon : pieces.name)
    },
    paint: (group, name) => {
        const tiles: Record<string, El[]> = CALL_TILES()
        if (group === 'variants') return pieceWhere(callTilePieces(tiles[name] ?? []).container)
        return name === 'speaking'
            ? pieceWhere(callTilePieces(CALL_TILES().speaking).speaking)
            : pieceWhere(callTilePieces(CALL_TILES().plain)[name as 'container' | 'name'])
    },
    effect: () => skip('a tile states no effects'),
    keys: {},
    more: () => {
        const picture = tilePicture()
        const name = classesOf(callTilePieces(CALL_TILES().plain).name)
        return [
            check(
                'layout.unselectable (anatomy.container: nothing in it is selectable)',
                'select-none',
                /\bselect-none\b/.test(classesOf(callTilePieces(CALL_TILES().plain).container)) ? 'select-none' : 'selectable',
            ),
            check('sizes.picture.width', '64', picture === undefined ? undefined : String(picture.least)),
            check('sizes.picture.height', '64', picture === undefined ? undefined : String(picture.least)),
            ...layoutChecks('call-tile', {
                pictureShare: () => (picture === undefined ? undefined : String(picture.share)),
                pictureMax: () => (picture === undefined ? undefined : String(picture.most)),
                nameInset: () => {
                    const start = resolve([name], [], lengthOf('left-'))
                    return start === resolve([name], [], lengthOf('bottom-')) ? start : undefined
                },
            }),
        ]
    },
}

// Letter

const LETTER = source('components/Letter.tsx')
const letter = (open: boolean) =>
    draw(
        Letter,
        {
            from: { name: 'grace', address: 'grace@example.org' },
            to: ['me', 'linus'],
            time: '09:12',
            attached: true,
            snippet: 'The plan for harbor',
            defaultOpen: open,
        },
        createElement('p', {}, 'The plan for harbor.'),
    )
const LETTERS = once(() => ({ folded: letter(false), open: letter(true) }))
const letterHead = (elements: El[]) => elements.find((element) => element.tag === 'button' && element.attrs['aria-expanded'] !== undefined)
const startingWith = (elements: El[], start: string) => elements.find((element) => classesOf(element).startsWith(start))
/** Each piece of an open letter, by its name in the spec. */
const letterPieces = (open: El[]): Record<string, El | undefined> => ({
    letter: open.find((element) => element.tag === 'article'),
    head: letterHead(open),
    row: startingWith(open, 'flex min-w-0 items-start'),
    name: startingWith(open, 'truncate text-sm font-medium'),
    nameLine: startingWith(open, 'flex min-w-0 items-baseline'),
    address: startingWith(open, 'truncate text-xs'),
    time: startingWith(open, 'ml-auto'),
    line: startingWith(open, 'truncate text-sm text-muted-foreground'),
    body: startingWith(open, 'mt-3'),
})

const LETTER_ADAPTER: Adapter = {
    wordObjects: { LETTER_WORDS },
    complete: ['LETTER_WORDS'],
    words: {
        attached: 'LETTER_WORDS.attached',
        to: ['LETTER_WORDS.to', (said: (names: string) => string, fill) => said(String(fill.names))],
    },
    options: {},
    size: (size, key) => {
        const { open } = LETTERS()
        const pieces = letterPieces(open)
        const read: Record<string, Where | undefined> = {
            letter: pieceWhere(pieces.letter),
            head: pieceWhere(key === 'radius' ? pieces.head : pieces.row),
            avatar: pieceWhere(pieces.row === undefined ? undefined : open.find((element) => element.parent === pieces.row)),
            name: pieceWhere(pieces.name),
            nameLine: pieceWhere(pieces.nameLine),
            address: pieceWhere(pieces.address),
            time: pieceWhere(key === 'icon' ? iconOf(open, pieces.time) : pieces.time),
            line: pieceWhere(pieces.line),
            body: pieceWhere(pieces.body),
        }
        return read[size]
    },
    paint: (_, name, state) => pieceWhere(letterPieces(LETTERS().open)[name], state === 'focus' ? ['focus-visible'] : []),
    effect: () => skip('the letter states no effects'),
    keys: {
        'Enter, Space (a foldable head has focus)': () =>
            letterHead(LETTERS().folded)?.attrs.type === 'button' ? true : "a foldable letter's head is not a native button",
    },
    more: () => {
        const { letter: article, body } = letterPieces(LETTERS().open)
        return layoutChecks('letter', {
            padXFromMd: () => (article === undefined ? undefined : resolve([classesOf(article)], ['md'], READ.padX)),
            openFoot: () => numberIn(LETTER, /open && 'pb-(\d+(?:\.\d+)?)'/, 'step'),
            bodyTop: () => numberIn(classesOf(body), /\bmt-(\d+(?:\.\d+)?)\b/, 'step'),
            bodyIndent: () => numberIn(classesOf(body), /\bsm:pl-(\d+(?:\.\d+)?)\b/, 'step'),
            addressFrom: () => (/max-sm:hidden/.test(LETTER) ? '640' : undefined),
        })
    },
}

// Banner

const BANNER = source('components/Banner.tsx')
/** Tailwind's container widths, which a `basis-<size>` class reads. */
const TAILWIND_THEME = readFileSync(join(ROOT, 'node_modules', 'tailwindcss', 'theme.css'), 'utf8')
/** The px a `basis-<size>` class gives an element, from the container width it names. */
const basisOf = (element: El | undefined) => {
    const size = /\bbasis-([a-z0-9]+)\b/.exec(classesOf(element))?.[1]
    return size === undefined ? undefined : numberIn(TAILWIND_THEME, new RegExp(`--container-${size}: ([\\d.]+)rem`), 'rem')
}
/** A banner in a tone, with an action and a dismiss. */
const banner = (tone: BannerTone = 'critical') =>
    draw(Banner, {
        tone,
        actions: createElement('button', { type: 'button' }, 'Retry'),
        onOpenChange: () => undefined,
        children: 'api.example.org is not answering.',
    })
/** Each piece of a banner, by its name in the spec. */
const bannerPieces = (elements: El[]): Record<string, El | undefined> => {
    const strip = elements[0]
    return {
        container: strip,
        mark: elements.find((element) => element.tag === 'svg' && element.parent === strip),
        message: elements.find((element) => element.tag === 'p' && element.parent === strip),
        actions: elements.find((element) => element.tag === 'div' && element.parent === strip),
        dismiss: elements.find((element) => element.tag === 'button' && element.attrs['aria-label'] === BANNER_WORDS.dismiss),
    }
}

const BANNER_ADAPTER: Adapter = {
    wordObjects: { BANNER_WORDS },
    complete: ['BANNER_WORDS'],
    words: { dismiss: 'BANNER_WORDS.dismiss' },
    options: {
        tone: [...(/export type BannerTone = ([^\n]+)/.exec(BANNER)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
    },
    size: (size) => pieceWhere(bannerPieces(banner())[size]),
    paint: (group, name) =>
        group === 'variants' ? pieceWhere(bannerPieces(banner(name as BannerTone)).container) : pieceWhere(bannerPieces(banner())[name]),
    effect: () => skip('the banner states no effects'),
    keys: {
        'Tab (with actions or onOpenChange)': () =>
            focusable(bannerPieces(banner()).dismiss) ? true : 'the dismiss is out of the tab order',
        'Enter, Space (the dismiss has focus)': () =>
            bannerPieces(banner()).dismiss?.attrs.type === 'button' ? true : 'the dismiss is not a native button',
    },
    more: () => {
        const { container, message } = bannerPieces(banner())
        return layoutChecks('banner', {
            rowGap: () => lengthOn(container, lengthOf('gap-y-')),
            messageBasis: () => basisOf(message),
        })
    },
}

// Board

const BOARD = source('components/board/Board.tsx')
const BOARD_NOW = new Date(2026, 10, 5, 9, 30)
/** A card with every piece: a code, labels, a due date, both counts, an assignee, a menu and a control. */
const fullCard = (props: { selected?: boolean } = {}) =>
    createElement(BoardCard, {
        key: 'card',
        id: 'HRB-142',
        code: 'HRB-142',
        title: 'nightly-export fails when the orders feed is empty',
        labels: [{ name: 'bug' }, { name: 'export' }],
        due: new Date(2026, 10, 8),
        now: BOARD_NOW,
        comments: 3,
        checklist: { done: 1, total: 4 },
        assignee: { name: 'grace' },
        onSelect: () => undefined,
        menu: createElement('span', null, 'Move to'),
        ...props,
    })
/** A board moving its columns: one past its limit holding the card, one empty with a foot, and a lane. */
const boardDrawn = once(() =>
    draw(
        Board,
        { onMove: () => undefined, onColumnMove: () => undefined, children: null },
        createElement(BoardColumn, { key: 'progress', id: 'progress', title: 'In progress', count: 3, limit: 2 }, fullCard()),
        createElement(BoardColumn, {
            key: 'ready',
            id: 'ready',
            title: 'Ready',
            count: 0,
            empty: 'No items',
            foot: createElement('button', { type: 'button' }, 'Add item'),
        }),
        createElement(BoardLane, { key: 'lane', title: 'harbor', count: 1, columns: 2, children: createElement('div') }),
    ),
)
/** A board in lanes: the heads row, then one lane. */
const lanesDrawn = once(() =>
    draw(
        Board,
        { lanes: true, children: null },
        createElement(BoardHeads, { key: 'heads', children: [createElement(BoardColumnHead, { key: 'h', title: 'Ready', count: 1 })] }),
        createElement(BoardLane, { key: 'lane', title: 'harbor', count: 1, columns: 1, children: createElement('div') }),
    ),
)
const selectedCardDrawn = once(() =>
    draw(
        Board,
        { onMove: () => undefined, children: null },
        createElement(BoardColumn, { id: 'c', title: 'Ready', count: 1 }, fullCard({ selected: true })),
    ),
)
const plainColumnDrawn = once(() =>
    draw(Board, { children: null }, createElement(BoardColumn, { id: 'c', title: 'Ready', count: 1, limit: 4 })),
)
const withClass = (elements: El[], pattern: RegExp, root?: El) =>
    elements.find((element) => pattern.test(classesOf(element)) && (root === undefined || element === root || within(element, root)))
/** Each piece of a drawn board, by its name in the spec. */
const boardPartPieces = (elements: El[] = boardDrawn()): Record<string, El | undefined> => {
    const column = byData(elements, 'data-board-column')
    const head = column === undefined ? undefined : withClass(elements, /(?:^|\s)h-9(?:\s|$)/, column)
    const card = elements.find((element) => element.tag === 'article' && element.attrs['data-board-card'] !== undefined)
    const laneHead = withClass(elements, /(?:^|\s)sticky(?:\s|$)/)
    return {
        column,
        head,
        headTitle: head === undefined ? undefined : elements.find((element) => element.tag === 'h3' && within(element, head)),
        count: head === undefined ? undefined : withClass(elements, /rounded-chip/, head),
        zone: byData(elements, 'data-board-drop'),
        empty: withClass(elements, /border-dashed/),
        columnFoot: withClass(elements, /(?:^|\s)shrink-0 px-2 pb-2(?:\s|$)/),
        card,
        control:
            card === undefined
                ? undefined
                : elements.find(
                      (element) => element.tag === 'button' && element.attrs['aria-pressed'] !== undefined && within(element, card),
                  ),
        code: withClass(elements, /font-mono/),
        cardTitle: elements.find((element) => element.tag === 'h4'),
        labels: withClass(elements, /flex-wrap gap-1/),
        label: elements.find((element) => element.tag === 'span' && /text-badge/.test(classesOf(element))),
        cardFoot: withClass(elements, /gap-3 text-xs/),
        menu: byLabel(elements, BOARD_CARD_WORDS.menu),
        grip: elements.find((element) => element.tag === 'button' && element.attrs['aria-label'] === BOARD_CARD_WORDS.move('HRB-142')),
        columnGrip: elements.find(
            (element) => element.tag === 'button' && element.attrs['aria-label'] === BOARD_COLUMN_WORDS.move('In progress'),
        ),
        laneHead,
        laneToggle: elements.find((element) => element.tag === 'button' && element.attrs['aria-expanded'] !== undefined),
        lane: withClass(elements, /(?:^|\s)grid gap-3(?:\s|$)/),
        layout: byData(elements, 'data-board-layout'),
        heads: byData(elements, 'data-board-heads'),
        headsCell: elements.find((element) => /w-\(--board-column\) shrink-0 border-b/.test(classesOf(element))),
    }
}
/** The zone's wash while a card is over it, and the drop line, are drawn only during a drag: read from the source. */
const BOARD_OVER = /over && '([^']+)'/.exec(BOARD)?.[1] ?? ''
const DROP_LINE = literalAfter(BOARD, 'export function DropLine', 'className=')

const BOARD_ADAPTER: Adapter = {
    wordObjects: { BOARD_CARD_WORDS, BOARD_COLUMN_WORDS, BOARD_GRIP_WORDS, BOARD_LANE_WORDS },
    complete: ['BOARD_CARD_WORDS', 'BOARD_COLUMN_WORDS', 'BOARD_GRIP_WORDS', 'BOARD_LANE_WORDS'],
    words: {
        move: [
            ['BOARD_CARD_WORDS.move', (said: (card: string) => string, fill) => said(String(fill.card))],
            ['BOARD_GRIP_WORDS.move', (said: (card: string) => string, fill) => said(String(fill.card))],
        ],
        columnMove: ['BOARD_COLUMN_WORDS.move', (said: (column: string) => string, fill) => said(String(fill.column))],
        limit: [
            'BOARD_COLUMN_WORDS.limit',
            (said: (count: number, limit: number) => string, fill) => said(Number(fill.count), Number(fill.limit)),
        ],
        over: [
            'BOARD_COLUMN_WORDS.over',
            (said: (past: number, limit: number) => string, fill) => said(Number(fill.past), Number(fill.limit)),
        ],
        menu: 'BOARD_CARD_WORDS.menu',
        due: ['BOARD_CARD_WORDS.due', (said: (date: Date) => string, fill) => said(sampleDay(fill))],
        dueTitle: [
            'BOARD_CARD_WORDS.dueTitle',
            (said: (date: Date, overdue: boolean) => string, fill) => said(sampleDay(fill), fill.overdue === 'true'),
        ],
        comments: ['BOARD_CARD_WORDS.comments', (said: (count: number) => string, fill) => said(Number(fill.count))],
        checklist: [
            'BOARD_CARD_WORDS.checklist',
            (said: (done: number, total: number) => string, fill) => said(Number(fill.done), Number(fill.total)),
        ],
        assignee: ['BOARD_CARD_WORDS.assignee', (said: (name: string) => string, fill) => said(String(fill.name))],
        collapse: 'BOARD_LANE_WORDS.collapse',
        expand: 'BOARD_LANE_WORDS.expand',
    },
    options: {
        titleLines: skip('a number from 1 to 4, read by its TITLE_LINES map'),
        align: Object.keys(BOARD_ALIGN),
    },
    size: (size) => {
        if (size === 'column') return skip("its width is columnWidth's, and its corner the column paint's: read in more and the paints")
        if (size === 'heads') return pieceWhere(boardPartPieces(lanesDrawn()).heads)
        return pieceWhere(boardPartPieces()[size])
    },
    paint: (_, name, state) => {
        if (name === 'zone' && state === 'dragging') return drawnAs(BOARD_OVER)
        if (name === 'dropLine') return drawnAs(DROP_LINE)
        if (name === 'heads') {
            const lanes = boardPartPieces(lanesDrawn())
            return drawnAs(classesOf(lanes.heads), classesOf(lanes.headsCell))
        }
        if (name === 'count' && state === 'over') return pieceWhere(boardPartPieces().count)
        if (name === 'count') return pieceWhere(boardPartPieces(plainColumnDrawn()).count)
        if (name === 'card' && state === 'selected') return pieceWhere(boardPartPieces(selectedCardDrawn()).card)
        if (name === 'card' && state === 'focus') return pieceWhere(boardPartPieces().control, ['focus-visible'])
        const piece = boardPartPieces()[name]
        return pieceWhere(piece, state === 'focus' ? ['focus-visible'] : state === 'hover' ? ['hover'] : [])
    },
    effect: () => skip('the board states no effects'),
    keys: {
        Tab: () =>
            focusable(boardPartPieces().control) && focusable(boardPartPieces().grip)
                ? true
                : "a card's control or grip is out of the tab order",
        "Enter, Space (a card's control has focus)": () =>
            boardPartPieces().control?.tag === 'button' ? true : "the card's control is not a button",
        "Space, Enter (a card's grip has focus)": () => (boardPartPieces().grip?.tag === 'button' ? true : "the card's grip is not drawn"),
        'ArrowUp, ArrowDown, ArrowLeft, ArrowRight (a card is picked up)': skip("dnd-kit's keyboard sensor carries the card in a browser"),
        'Escape (a card or a column is carried)': skip("dnd-kit's keyboard sensor cancels in a browser"),
        "Space, Enter (a column's grip has focus, on a board with onColumnMove)": () =>
            boardPartPieces().columnGrip?.tag === 'button' ? true : "the column's grip is not drawn",
        "Enter, Space (a lane's fold button has focus)": () =>
            boardPartPieces().laneToggle?.tag === 'button' ? true : "the lane's fold is not a button",
    },
    more: () => [
        check('sizes.column.width', '288', /columnWidth = '([\d.]+)rem'/.exec(BOARD)?.[1] === '18' ? '288' : undefined),
        ...layoutChecks('board', {
            columnGap: () => {
                const board = lengthOn(boardPartPieces().layout, lengthOf('gap-'))
                return board === lengthOn(boardPartPieces().lane, lengthOf('gap-')) ? board : undefined
            },
            laneGap: () => lengthOn(boardPartPieces(lanesDrawn()).layout, lengthOf('gap-')),
            dropLine: () => (/(?:^|\s)h-0\.5(?:\s|$)/.test(DROP_LINE) ? '2' : undefined),
            dragFade: () => /dragged && 'opacity-(\d+)'/.exec(BOARD)?.[1],
        }),
    ],
}

// Problem

const PROBLEM = source('components/Problem.tsx')
/** A problem with every piece: a detail with code in it, the raw message and an action. */
const problem = (tone: 'error' | 'warning' = 'error') =>
    draw(Problem, {
        tone,
        title: '37 rows have an amount that is not a number',
        detail: 'The first is row 112, where `amount` is `n/a`.',
        technical: "at $.amount: 'n/a' does not match '^[0-9]+[.][0-9]{2}$'",
        actions: createElement('button', { type: 'button' }, 'Try now'),
    })
/** Each piece of a problem, by its name in the spec. */
const problemPieces = (elements: El[]): Record<string, El | undefined> => {
    const box = elements[0]
    const head = elements.find((element) => element.tag === 'div' && element.parent === box)
    const unfoldable = elements.find((element) => element.attrs['data-slot'] === 'unfoldable')
    return {
        box,
        head,
        mark: elements.find((element) => element.tag === 'svg' && element.parent === head),
        title: elements.find((element) => element.tag === 'p' && element.parent === head),
        detail: elements.find((element) => element.tag === 'p' && element.parent === box),
        code: elements.find((element) => element.tag === 'code'),
        unfoldable,
        row: unfoldable === undefined ? undefined : elements.find((element) => element.tag === 'button' && within(element, unfoldable)),
        technical: elements.find((element) => element.tag === 'span' && /\btext-xs\b/.test(classesOf(element))),
        actions: elements.filter((element) => element.tag === 'div' && element.parent === box).at(-1),
    }
}
/** The box's classes, its end corners (`rounded-e-control`) read as the corner role that rounds them, its logical sides as the sides they are left to right. */
const problemBox = (elements: El[]) =>
    classesOf(problemPieces(elements).box)
        .replace(/\brounded-e-/, 'rounded-')
        .replace(/\bborder-s-/, 'border-l-')
        .replace(/\bps-/, 'pl-')
        .replace(/\bpe-/, 'pr-')
/** The raw message's classes: it opens only on a press, which no server drawing makes, so they are read from the source. */
const PROBLEM_RAW = literalAfter(PROBLEM, '<pre className=')

const PROBLEM_ADAPTER: Adapter = {
    wordObjects: { PROBLEM_WORDS },
    complete: ['PROBLEM_WORDS'],
    words: { technical: 'PROBLEM_WORDS.technical' },
    options: { tone: propValues(PROBLEM, 'ProblemProps', 'tone') },
    size: (size) => {
        const elements = problem()
        if (size === 'box') return { layers: [problemBox(elements)], on: [] }
        return pieceWhere(problemPieces(elements)[size])
    },
    paint: (_, name, state) => {
        const elements = problem(state === 'warning' ? 'warning' : 'error')
        const pieces = problemPieces(elements)
        switch (name) {
            case 'box':
                return { layers: [problemBox(elements)], on: [] }
            case 'title':
            case 'detail':
                // Each takes its size from the box and its weight and ink from its own classes.
                return inside(pieces.box, pieces[name])
            case 'technicalText':
                return { layers: [PROBLEM_RAW], on: [] }
            default:
                return pieceWhere(pieces[name])
        }
    },
    effect: () => skip('the problem states no effects'),
    keys: {
        'Tab (with technical or actions)': () =>
            focusable(problemPieces(problem()).row) ? true : "the technical details' row is out of the tab order",
        "Enter, Space (the technical details' row has focus)": () => {
            const row = problemPieces(problem()).row
            return row?.attrs.type === 'button' && 'aria-expanded' in row.attrs
                ? true
                : "the technical details' row is not a native button with aria-expanded"
        },
    },
    more: () => {
        const { box, mark, detail, unfoldable, actions } = problemPieces(problem())
        const indent = lengthOn(detail, READ.padStart)
        return layoutChecks('problem', {
            ruleWidth: () => numberIn(classesOf(box), /\bborder-s-(\d+)\b/),
            markTop: () => lengthOn(mark, lengthOf('mt-')),
            indent: () => (indent === lengthOn(actions, READ.padStart) ? indent : `${indent} for the detail, another for the actions`),
            technicalIndent: () => lengthOn(unfoldable, READ.padStart),
            actionsTop: () => lengthOn(actions, lengthOf('pt-')),
        })
    },
}

// Detail pane

const DESCRIPTION_LIST = source('components/DescriptionList.tsx')
const DETAIL_PANES = once(() =>
    draw(DetailPane, {
        sections: [
            {
                id: 'run',
                title: 'Run',
                summary: 'ada started it',
                facts: [
                    { term: 'Job', value: 'nightly-export' },
                    { term: 'State', value: 'failed' },
                ],
                actions: createElement('button', { type: 'button' }, 'Copy'),
            },
            { id: 'steps', title: 'Steps', content: createElement('p', {}, 'fetch') },
        ],
        actions: createElement('button', { type: 'button' }, 'Run again'),
    }),
)
/** A piece that takes its text from an element around it: that element's classes, then its own. */
const inside = (around: El | undefined, element: El | undefined, on: string[] = []): Where | undefined =>
    element === undefined
        ? undefined
        : {
              layers: [classesOf(around), classesOf(element)],
              on,
              around: ancestors(element),
          }
const byTag = (elements: El[], tag: string) => elements.find((element) => element.tag === tag)
/** Each piece of a detail pane, by its name in the spec. */
const detailPieces = (pane: El[]): Record<string, El | undefined> => {
    const row = byTag(pane, 'h3')?.parent
    return {
        section: byTag(pane, 'section'),
        heading: byTag(pane, 'h3'),
        headingRow: row,
        sectionActions: row === undefined ? undefined : pane.find((element) => element.parent === row && element.tag === 'div'),
        summary: pane.find((element) => element.tag === 'p' && element.text === 'ada started it'),
        facts: byTag(pane, 'dl'),
        term: byTag(pane, 'dt'),
        value: byTag(pane, 'dd'),
        list: byTag(pane, 'dl'),
        actions: pane.find((element) => element.parent === undefined && element.tag === 'div'),
    }
}

const DETAIL_PANE_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {},
    size: (size) => pieceWhere(detailPieces(DETAIL_PANES())[size]),
    paint: (_, name) => {
        const pieces = detailPieces(DETAIL_PANES())
        // A value takes its text from the list around it.
        return name === 'value' ? inside(pieces.list, pieces.value) : pieceWhere(pieces[name])
    },
    effect: () => skip('the detail pane states no effects'),
    keys: {},
    more: () =>
        layoutChecks('detail-pane', {
            factsRowGap: () => numberIn(DESCRIPTION_LIST, /'grid gap-y-(\d+(?:\.\d+)?)'\)/, 'step'),
            termMax: () => {
                const share = /(\d+)%/.exec(DESCRIPTION_LIST)?.[1]
                return share === undefined ? undefined : String(Number(share) / 100)
            },
        }),
}

// Board item panel

const BOARD_ITEM_PANEL = source('components/board/BoardItemPanel.tsx')
const CHECKBOX_FIELD = source('components/CheckboxField.tsx')
const STEPS = [
    { text: 'Reproduce with the 1 November feed', done: true },
    { text: 'Add a validate rule for zero rows', done: false },
]
const BOARD_ITEMS = once(() => ({
    panel: draw(BoardItemPanel, {
        code: 'HRB-142',
        title: 'Empty export after a feed change',
        state: { label: 'In progress', icon: createElement(Play) },
        description: 'nightly-export wrote no rows.',
        fields: [{ term: 'Project', value: 'harbor' }],
        checklist: STEPS,
        onChecklistChange: noop,
    }),
    readOnly: draw(BoardChecklist, { steps: STEPS }),
}))
const stepRow = (elements: El[], done: boolean) =>
    elements.find((element) => element.tag === 'label' && element.text.includes(STEPS[done ? 0 : 1].text))
const inStep = (elements: El[], done: boolean, found: (element: El) => boolean) => {
    const row = stepRow(elements, done)
    return row === undefined ? undefined : elements.find((element) => within(element, row) && found(element))
}
const boxOf = (elements: El[], done: boolean) => inStep(elements, done, (element) => element.attrs.role === 'checkbox')
const BOARD_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
    checked: ['data-checked'],
    readOnly: ['disabled'],
}
/** Each piece of a work item's panel, by its name in the spec. */
const boardPieces = (panel: El[], done: boolean): Record<string, El | undefined> => {
    const chip = panel.find((element) => classesOf(element).startsWith('group/badge'))
    return {
        head: panel[0],
        code: panel.find((element) => element.text === 'HRB-142'),
        title: byTag(panel, 'h2'),
        chips: chip?.parent,
        stateChip: chip,
        section: byTag(panel, 'section'),
        heading: byTag(panel, 'h3'),
        description: panel.find((element) => element.text === 'nightly-export wrote no rows.'),
        progress: byData(panel, 'data-slot', 'progress-indicator')?.parent,
        fill: byData(panel, 'data-slot', 'progress-indicator'),
        step: stepRow(panel, done),
        box: boxOf(panel, done),
        indicator: inStep(panel, done, (element) => element.attrs['data-slot'] === 'checkbox-indicator'),
        stepLabel: inStep(panel, done, (element) => classesOf(element).startsWith('leading-5')),
    }
}

const BOARD_ITEM_PANEL_ADAPTER: Adapter = {
    wordObjects: { BOARD_ITEM_PANEL_WORDS, BOARD_CHECKLIST_WORDS },
    complete: ['BOARD_ITEM_PANEL_WORDS', 'BOARD_CHECKLIST_WORDS'],
    words: {
        description: 'BOARD_ITEM_PANEL_WORDS.description',
        fields: 'BOARD_ITEM_PANEL_WORDS.fields',
        activity: 'BOARD_ITEM_PANEL_WORDS.activity',
        'checklist.title': [
            'BOARD_CHECKLIST_WORDS.title',
            (said: (done: number, total: number) => string, fill) => said(Number(fill.done), Number(fill.total)),
        ],
        'checklist.progress': 'BOARD_CHECKLIST_WORDS.progress',
    },
    options: {},
    size: (size, key) => {
        const pieces = boardPieces(BOARD_ITEMS().panel, false)
        // The icons: the chip's own svg, and the check inside a ticked box's indicator.
        if (key === 'icon' && size === 'box') return pieceWhere(boardPieces(BOARD_ITEMS().panel, true).indicator, ['[&>svg]'])
        return pieceWhere(pieces[size], key === 'icon' ? ['[&>svg]'] : [])
    },
    paint: (_, name, state) => {
        const pieces = boardPieces(state === 'readOnly' ? BOARD_ITEMS().readOnly : BOARD_ITEMS().panel, state === 'checked')
        const on = BOARD_ON[state] ?? []
        if (name === 'stepLabel') return inside(pieces.step, pieces.stepLabel, on)
        return pieceWhere(pieces[name], on)
    },
    effect: (state) => (state === 'readOnly' ? pieceWhere(stepRow(BOARD_ITEMS().readOnly, false), ['has-disabled']) : undefined),
    keys: {
        'Tab (the checklist is not read only)': () => (focusable(boxOf(BOARD_ITEMS().panel, false)) ? true : "a step's box takes no focus"),
        "Space, Enter (a step's box has focus)": () =>
            boxOf(BOARD_ITEMS().panel, false)?.attrs.role === 'checkbox' ? true : "a step's box is not a checkbox",
    },
    more: () =>
        layoutChecks('board-item-panel', {
            stepsInset: () => (/<ul className="-mx-1\b/.test(BOARD_ITEM_PANEL) ? '-4' : undefined),
            boxTop: () => numberIn(CHECKBOX_FIELD, /className="mt-(\d+(?:\.\d+)?)\b/, 'step'),
        }),
}

// The chart family: the look every chart shares, the dashboard panel's frame, the stat tile and the time series panel

const DASHBOARD_GRID = source('components/dashboard/DashboardGrid.tsx')
const STAT_PANEL = source('components/dashboard/StatPanel.tsx')
const THRESHOLD_LEGEND = source('components/dashboard/ThresholdLegend.tsx')
const LOADERS = source('components/Loading.tsx')
const CHARTS = join(ROOT, 'packages', 'charts', 'src')
const chartSource = (path: string) => withShared(join(CHARTS, path))
const CHART_LOOK = chartSource('look.ts')
const CHART_THEME = chartSource('theme.ts')
const CHART_AXES = chartSource('kinds/axes.ts')
const CHART_CATEGORIES = chartSource('kinds/categories.ts')
const TIME_SERIES_PANEL = chartSource('dashboard/TimeSeriesPanel.tsx')
const CANDLESTICK = chartSource('kinds/candlestick.ts')
const WATERFALL_TONES = chartSource('kinds/legend-waterfall.ts')
const CHART_KIND_SPEC = chartSource('kinds/spec.ts')

/** The classes a panel's content takes while it loads long enough to dim (`LoadingOverlay`, after its delay). */
const DIMMED = literalAfter(LOADERS, 'long &&')

/**
 * The color each field of the chart look stands for, read from `readLook`: `token('name')` is the
 * token, `mix('var(--a)', n)` a mix in oklab over the card. Written as the class a utility would
 * take for it, so the paint readers read ECharts' colors as they read a class.
 */
const LOOK_COLORS: Record<string, string> = Object.fromEntries([
    ...[...CHART_LOOK.matchAll(/^\s+(\w+): token\('([a-z0-9-]+)'\),$/gm)].map((match) => [match[1], match[2]]),
    ...[...CHART_LOOK.matchAll(/^\s+(\w+): mix\('var\(--([a-z0-9-]+)\)', (\d+)\),$/gm)].map((match) => [
        match[1],
        `[color-mix(in_oklab,var(--${match[2]})_${match[3]}%,var(--card))]`,
    ]),
])
/** A color the chart theme or a kind draws from the look, as the class that would draw it: `prefix` is bg-, border- or text-. */
const lookClass = (text: string, pattern: RegExp, prefix: string) => {
    const field = pattern.exec(text)?.[1]
    const color = field === undefined ? undefined : LOOK_COLORS[field]
    return color === undefined ? '' : `${prefix}${color}`
}
/** A piece ECharts draws, as the classes its colors would take. */
const drawnAs = (...classes: string[]): Where => ({
    layers: [classes.filter((one) => one !== '').join(' ')],
    on: [],
})

const STEP_COLOR = /const color = step\.color === undefined \? look\.(\w+) :/
const MARK_COLOR = /const color = mark\.color === undefined \? look\.(\w+) :/
/** A tooltip's markup (`tooltipMarkup`): its box, a row, a row's swatch, its label and its value, by their literal classes. */
const TOOLTIP_MARKUP = /export function tooltipMarkup[\s\S]*?\n}/.exec(CHART_LOOK)?.[0] ?? ''
const tooltipClasses = (pattern: RegExp) => ({
    layers: [pattern.exec(TOOLTIP_MARKUP)?.[1] ?? ''],
    on: [],
})
const TOOLTIP_PIECES: Record<string, () => Where> = {
    tooltip: () => tooltipClasses(/<div class="(grid [^"]+)">/),
    tooltipRow: () => tooltipClasses(/<div class="(flex items-center[^"]+)">/),
    tooltipSwatch: () => tooltipClasses(/<span class="(size-[^"]+)" style=/),
    tooltipLabel: () => tooltipClasses(/<span class="(text-muted-foreground)">/),
    tooltipValue: () => tooltipClasses(/<span class="(ml-auto [^"]+)">/),
}

const LEGEND_ITEMS = [
    { key: 'runs', label: 'Runs', color: 'var(--chart-2)', value: '3,526' },
    { key: 'failed', label: 'Failed', color: 'var(--chart-3)' },
]
const legendOf = (hidden: readonly string[] = []) =>
    draw(ChartLegend, {
        items: LEGEND_ITEMS,
        hidden: new Set(hidden),
        onToggle: noop,
    })
const LEGENDS = once(() => ({
    shown: legendOf(),
    hidden: legendOf(['failed']),
}))
const legendButton = (elements: El[], label: string) => elements.find((element) => element.tag === 'button' && element.text.includes(label))
const legendSwatchOf = (elements: El[], label: string) => {
    const button = legendButton(elements, label)
    return button === undefined
        ? undefined
        : elements.find((element) => element.parent === button && element.attrs['aria-hidden'] !== undefined)
}
const CHART_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
}

/** A literal number after a pattern in a source, as a string. */
const literalIn = (text: string, pattern: RegExp) => pattern.exec(text)?.[1]
/** A percent literal in a source as a share: `'88%'` is 0.88. */
const shareIn = (text: string, pattern: RegExp, group = 1) => {
    const found = pattern.exec(text)?.[group]
    return found === undefined ? undefined : String(Number(found) / 100)
}

/** The token a candlestick's rises or falls take: the waterfall's tone for the word, where the candlestick reads those tones. */
const candleTone = (word: 'rise' | 'fall') =>
    /const tone = tones\(spec\)/.test(CANDLESTICK)
        ? new RegExp(`${word}: spec\\.colors\\?\\.\\[words\\.${word}\\] \\?\\? '([a-z0-9-]+)'`).exec(WATERFALL_TONES)?.[1]
        : undefined
/** A candle drawn in its tone, its body and its edge. */
const candleDrawn = (word: 'rise' | 'fall') => {
    const tone = candleTone(word)
    return drawnAs(tone === undefined ? '' : `bg-${tone} border-${tone}`)
}
/** A volume bar in its candle's tone mixed into the card at the share the builder gives. */
const volumeDrawn = (word: 'rise' | 'fall') => {
    const tone = candleTone(word)
    const share = literalIn(CANDLESTICK, /color: look\.mix\(toneOf\(candle\), (\d+)\)/)
    return drawnAs(tone === undefined || share === undefined ? '' : `bg-[color-mix(in_oklab,var(--${tone})_${share}%,var(--card))]`)
}

const CHART_ADAPTER: Adapter = {
    wordObjects: { CHART_WORDS, CHART_LEGEND_WORDS },
    complete: ['CHART_WORDS', 'CHART_LEGEND_WORDS'],
    words: Object.fromEntries([
        ...Object.keys(CHART_WORDS).map((key) => [key, `CHART_WORDS.${key}`]),
        ...Object.keys(CHART_LEGEND_WORDS).map((key) => [`legend.${key}`, `CHART_LEGEND_WORDS.${key}`]),
    ]),
    options: {
        kind: Object.keys(KINDS),
        stack: propValues(CHART_KIND_SPEC, 'ChartSpec', 'stack'),
        gap: propValues(CHART_KIND_SPEC, 'ChartSpec', 'gap'),
        fill: propValues(CHART_KIND_SPEC, 'ChartSpec', 'fill'),
    },
    size: (size) => {
        const { shown } = LEGENDS()
        if (size in TOOLTIP_PIECES) return TOOLTIP_PIECES[size]()
        const read: Record<string, Where | undefined> = {
            legend: pieceWhere(byTag(shown, 'ul')),
            legendItem: pieceWhere(legendButton(shown, 'Runs')),
            legendSwatch: pieceWhere(legendSwatchOf(shown, 'Runs')),
        }
        return read[size]
    },
    paint: (_, name, state) => {
        const { shown, hidden } = LEGENDS()
        const on = CHART_ON[state] ?? []
        if (name in TOOLTIP_PIECES) return TOOLTIP_PIECES[name]()
        switch (name) {
            case 'axisLine':
                return drawnAs(lookClass(CHART_THEME, /axisLine: \{ show: true, lineStyle: \{ color: look\.(\w+) \} \}/, 'border-'))
            case 'axisLabel':
                return drawnAs(lookClass(CHART_THEME, /axisLabel: \{ color: look\.(\w+),/, 'text-'))
            case 'gridLine':
                return drawnAs(
                    lookClass(CHART_THEME, /splitLine: \{ show: true, lineStyle: \{ color: look\.(\w+), width: 1 \} \}/, 'border-'),
                )
            case 'series': {
                const first = /export const SERIES_ORDER = \['([a-z0-9-]+)'/.exec(CHART_LOOK)?.[1]
                return drawnAs(/series: SERIES_ORDER\.map\(token\)/.test(CHART_LOOK) && first !== undefined ? `bg-${first}` : '')
            }
            case 'stepLine':
                return drawnAs(lookClass(CHART_AXES, STEP_COLOR, 'border-'), lookClass(CHART_AXES, STEP_COLOR, 'text-'))
            case 'markLine':
                return drawnAs(lookClass(CHART_AXES, MARK_COLOR, 'border-'), lookClass(CHART_AXES, MARK_COLOR, 'text-'))
            case 'axisPointer':
                return drawnAs(lookClass(CHART_THEME, /axisPointer: \{\s*lineStyle: \{ color: look\.(\w+),/, 'border-'))
            case 'legendItem':
                return pieceWhere(legendButton(state === 'hidden' ? hidden : shown, state === 'hidden' ? 'Failed' : 'Runs'), on)
            case 'legendSwatch':
                return pieceWhere(legendSwatchOf(state === 'hidden' ? hidden : shown, state === 'hidden' ? 'Failed' : 'Runs'))
            case 'legendFigure':
                return pieceWhere(shown.find((element) => element.text === '3,526' && element.tag === 'span'))
            case 'candleRise':
                return candleDrawn('rise')
            case 'candleFall':
                return candleDrawn('fall')
            case 'volumeRise':
                return volumeDrawn('rise')
            case 'volumeFall':
                return volumeDrawn('fall')
            default:
                return undefined
        }
    },
    effect: (state) => {
        if (state === 'hidden') return pieceWhere(legendButton(LEGENDS().hidden, 'Failed'))
        if (state !== 'blurred') return undefined
        const opacity = /blur: \{.*itemStyle: \{ opacity: (0\.\d+) \} \}/.exec(CHART_THEME)?.[1]
        return drawnAs(opacity === undefined ? '' : `opacity-${String(Math.round(Number(opacity) * 100))}`)
    },
    keys: {
        'Tab (a legend is drawn)': () => (focusable(legendButton(LEGENDS().shown, 'Runs')) ? true : 'a legend entry takes no focus'),
        'Enter, Space (a legend entry has focus)': () =>
            legendButton(LEGENDS().shown, 'Runs')?.attrs['aria-pressed'] !== undefined ? true : 'a legend entry is not a toggle button',
    },
    more: () =>
        layoutChecks('chart', {
            axisText: () => (/label: pixels\('chart-text-size', \d+\)/.test(CHART_LOOK) ? 'chart-text-size' : undefined),
            axisNameText: () => (/small: pixels\('chart-text-size-small', \d+\)/.test(CHART_LOOK) ? 'chart-text-size-small' : undefined),
            statText: () => (/stat: pixels\('chart-stat-size', \d+\)/.test(CHART_LOOK) ? 'chart-stat-size' : undefined),
            statTextSmall: () =>
                /statSmall: pixels\('chart-stat-size-small', \d+\)/.test(CHART_LOOK) ? 'chart-stat-size-small' : undefined,
            gridStart: () => literalIn(CHART_THEME, /grid: \{ left: (\d+),/),
            gridEnd: () => literalIn(CHART_THEME, /grid: \{[^}]*right: (\d+),/),
            gridTop: () => literalIn(CHART_THEME, /grid: \{[^}]*top: (\d+),/),
            gridFoot: () => literalIn(CHART_THEME, /grid: \{[^}]*bottom: (\d+),/),
            lineWidth: () => literalIn(CHART_THEME, /line: \{[^\n]*lineStyle: \{ width: ([\d.]+) \}/),
            referenceWidth: () => literalIn(CHART_CATEGORIES, /dashed \? \{ color, width: ([\d.]+), type: 'dashed' \}/),
            pointSize: () => literalIn(CHART_THEME, /line: \{ symbol: 'circle', symbolSize: (\d+),/),
            scatterSize: () => literalIn(CHART_THEME, /scatter: \{ symbolSize: (\d+),/),
            barMaxWidth: () => literalIn(CHART_THEME, /bar: \{ barMaxWidth: (\d+),/),
            markCorner: () => literalIn(CHART_LOOK, /corner: Math\.max\(0, pixels\('radius', [\d.]+\) \* ([\d.]+)\)/),
            chartLegendIcon: () => literalIn(CHART_THEME, /itemWidth: (\d+),/),
            sliceEdge: () => literalIn(CHART_THEME, /pie: \{\s*itemStyle: \{ borderColor: look\.card, borderWidth: (\d+) \}/),
            candleWidth: () => literalIn(CANDLESTICK, /const WIDEST = (\d+)/),
            averageWidth: () => literalIn(CANDLESTICK, /lineStyle: \{ color: averageColor\[index\], width: ([\d.]+) \}/),
            stackEdge: () =>
                literalIn(CHART_CATEGORIES, /groups\[index\] === undefined \? \{\} : \{ borderColor: look\.card, borderWidth: (\d+) \}/),
            tightGap: () => shareIn(CHART_CATEGORIES, /gap === 'tight' \? \{ barCategoryGap: '(\d+)%', barMaxWidth: \d+ \}/),
            stackedGap: () => shareIn(CHART_CATEGORIES, /: stacked \? \{ barCategoryGap: '(\d+)%' \}/),
            baselineHeight: () => literalIn(CHART_CATEGORIES, /barMinHeight: (\d+)/),
        }),
}

const PANEL_MENU = createElement(DropdownMenuItem, {}, 'Download')
const dashboardPanel = (props: Partial<DashboardPanelProps> = {}) =>
    draw(
        DashboardPanel,
        {
            title: 'Runs',
            subtitle: 'Last 24 hours',
            figure: { value: 81, unit: 'runs', change: '+40%', good: true, compared: 'vs. yesterday' },
            expandable: true,
            menu: PANEL_MENU,
            footer: 'harbor',
            ...props,
        },
        createElement('p', {}, 'nightly-export'),
    )
const DASHBOARD_PANELS = once(() => ({
    plain: dashboardPanel(),
    empty: dashboardPanel({ empty: true }),
    stale: dashboardPanel({ stale: true }),
}))
/** Each piece of a dashboard panel, by its name in the spec. */
const panelPieces = (panel: El[]): Record<string, El | undefined> => {
    const expand = byLabel(panel, DASHBOARD_PANEL_WORDS.expand)
    const section = byTag(panel, 'section')
    return {
        panel: section,
        head: byTag(panel, 'header'),
        title: byTag(panel, 'h3'),
        subtitle: panel.find((element) => element.tag === 'span' && element.text === 'Last 24 hours'),
        figure: startingWith(panel, 'flex min-w-0 items-center gap-1.5 text-xs'),
        figureValue: startingWith(panel, 'shrink-0 text-sm font-semibold'),
        figureUnit: panel.find((element) => element.tag === 'span' && element.text === 'runs'),
        figureChange: startingWith(panel, 'flex shrink-0 items-center gap-0.5 text-xs font-medium'),
        figureCompared: panel.find((element) => element.tag === 'span' && element.text === 'vs. yesterday'),
        stale: startingWith(panel, 'flex min-w-0 shrink items-center gap-1 text-xs'),
        tools: expand?.parent,
        tool: expand,
        body: panel.find((element) => element.tag === 'div' && classesOf(element).includes(' p-4')),
        empty: panel.find((element) => element.tag === 'p' && element.text === DASHBOARD_PANEL_WORDS.empty),
        foot: byTag(panel, 'footer'),
    }
}

const DASHBOARD_ARRANGE = source('components/dashboard/DashboardArrange.tsx')

/**
 * What an arranged grid of two panels, Runs then Failures, says when each key is pressed on the
 * first one's grip: the order of the layout it hears after each, `kept` where it hears none, and
 * whether the grip still holds focus.
 */
function arrangedGripHears(keys: string[]): string {
    const heard: string[] = []
    const layout = [{ id: 'runs' }, { id: 'failures' }]
    const titles: Record<string, string> = { runs: 'Runs', failures: 'Failures' }
    return live(
        createElement(DashboardArrange<{ id: string }>, {
            layout,
            onLayoutChange: (next) => heard.push(next.map((item) => item.id).join(',')),
            label: (item) => titles[item.id],
            renderPanel: (item) => createElement(DashboardPanel, { title: titles[item.id] }, 'harbor'),
        }),
        (box) => {
            const grip = box.querySelector<HTMLElement>(`[aria-label="${DASHBOARD_ARRANGE_WORDS.move('Runs')}"]`)
            if (grip === null) return 'no grip'
            act(() => grip.focus())
            const said = keys.map((key) => {
                const before = heard.length
                press(grip, key)
                return heard.length === before ? 'kept' : heard.at(-1)
            })
            return `${said.join(' ')}${document.activeElement === grip ? '' : ' (focus left the grip)'}`
        },
    )
}

const DASHBOARD_PANEL_ADAPTER: Adapter = {
    wordObjects: { DASHBOARD_PANEL_WORDS },
    complete: ['DASHBOARD_PANEL_WORDS'],
    words: Object.fromEntries(Object.keys(DASHBOARD_PANEL_WORDS).map((key) => [key, `DASHBOARD_PANEL_WORDS.${key}`])),
    options: { span: Object.keys(SPAN) },
    size: (size, key) => {
        const { plain, empty, stale } = DASHBOARD_PANELS()
        const panel = size === 'empty' ? empty : size === 'stale' ? stale : plain
        const piece = panelPieces(panel)[size]
        return pieceWhere(key === 'icon' ? iconOf(panel, piece) : piece)
    },
    paint: (_, name, state) => {
        const { plain, empty, stale } = DASHBOARD_PANELS()
        const panel = state === 'empty' ? empty : name === 'stale' ? stale : plain
        return pieceWhere(panelPieces(panel)[name], CHART_ON[state] ?? [])
    },
    effect: (state) => (state === 'loading' ? { layers: [DIMMED], on: [] } : undefined),
    keys: {
        Tab: () => (focusable(panelPieces(DASHBOARD_PANELS().plain).tool) ? true : "the panel's tools take no focus"),
        'Enter, Space (expand has focus)': () =>
            panelPieces(DASHBOARD_PANELS().plain).tool?.attrs.type === 'button' ? true : 'expand is not a native button',
        "Enter, Space, ArrowDown (the menu's button has focus)": BASE_UI('Menu', 'opens from its trigger on these keys'),
        'Escape (the menu or the expanded content is open)': BASE_UI(
            'Menu and Dialog',
            'close on Escape and put focus back on their trigger',
        ),
        "ArrowLeft, ArrowUp, ArrowRight, ArrowDown (an arranged grid's grip has focus)": () => {
            // The first panel moves later on Right and Down; Left and Up from the first place keep it.
            const heard = arrangedGripHears(['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'])
            return heard === 'failures,runs failures,runs kept kept' ? true : `the arrows on the grip did ${heard}`
        },
        "Enter, Space (an arranged grid's grip has focus)": () =>
            /useSensor\(KeyboardSensor/.test(DRAG_DROP) && /<DragGrip\b/.test(DASHBOARD_ARRANGE)
                ? true
                : 'no keyboard sensor picks a panel up by its grip',
        "Enter, Space, ArrowDown (an arranged grid's size tool has focus)": BASE_UI('Menu', 'opens from its trigger on these keys'),
    },
    more: () =>
        layoutChecks('dashboard-panel', {
            menuWidth: () => numberIn(DASHBOARD_GRID, /<DropdownMenuContent align="end" className="w-(\d+)">/, 'step'),
            loadingDelay: () => numberIn(LOADERS, /export function LoadingOverlay\(\{ loading, delay = (\d+)/),
            denseGap: () => numberIn(DASHBOARD_GRID, /dense \? 'gap-(\d+(?:\.\d+)?)'/, 'step'),
        }),
}

const statPanel = (props: Partial<StatPanelProps> = {}) =>
    draw(
        TooltipProvider,
        {},
        createElement(StatPanel, {
            title: 'Success rate',
            value: 97.4,
            unit: '%',
            decimals: 1,
            delta: '+2%',
            note: 'harbor',
            target: 99,
            menu: PANEL_MENU,
            onSelect: noop,
            ...props,
        }),
    )
const STAT_PANELS = once(() => ({
    plain: statPanel(),
    untargeted: statPanel({ target: undefined }),
    good: statPanel({ good: true }),
    bad: statPanel({ good: false }),
    filled: statPanel({ color: 'chart-2', colorMode: 'background' }),
    noData: statPanel({ value: null }),
    failed: statPanel({ error: true }),
    filledFailed: statPanel({
        error: true,
        color: 'chart-2',
        colorMode: 'background',
    }),
}))
/** Each piece of a stat tile, by its name in the spec. */
const statPieces = (tile: El[]): Record<string, El | undefined> => {
    const value = startingWith(tile, 'flex items-baseline gap-1')
    const meter = startingWith(tile, 'mt-2 mb-3')
    const failure = tile.find((element) => element.tag === 'p' && element.text === STAT_PANEL_WORDS.failed)
    return {
        tile: byTag(tile, 'section'),
        cover: byTag(tile, 'button'),
        head: byTag(tile, 'header'),
        title: byTag(tile, 'h3'),
        delta: startingWith(tile, 'flex max-w-full min-w-0 items-center gap-0.5'),
        tool: byLabel(tile, STAT_PANEL_WORDS.menu),
        value,
        valueRoom: value?.parent,
        unit: tile.find((element) => element.parent === value && element.text === '%'),
        note: startingWith(tile, 'truncate text-xs'),
        meter,
        track: startingWith(tile, 'relative h-1.5'),
        tick: tile.find((element) => classesOf(element).includes('-inset-y-1')),
        targetLabel: startingWith(tile, 'flex justify-center gap-1'),
        failure,
        failureRoom: failure?.parent,
    }
}
const STAT_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
}

/**
 * A filled tile's ground is a gradient set at run time: read as its first stop, with the tile's tone
 * (its `--tone`) put in, which is what the spec declares for its sample tone.
 */
const filledTile = (tile: El | undefined): Where | undefined => {
    if (tile === undefined) return undefined
    const tone = /--tone:var\(--([a-z0-9-]+)\)/.exec(tile.attrs.style ?? '')?.[1]
    const layers = classesOf(tile)
        .split(/\s+/)
        .map((layer) => {
            const stop =
                /^(dark:)?bg-\[linear-gradient\(135deg,(var\(--tone-ink\)|color-mix\(in_oklab,var\(--tone\)_\d+%,var\(--background\)\)),/.exec(
                    layer,
                )
            if (stop === null || tone === undefined) return layer
            const first = stop[2] === 'var(--tone-ink)' ? `${tone}-ink` : `[${stop[2].replace('var(--tone)', `var(--${tone})`)}]`
            return `${stop[1] ?? ''}bg-${first}`
        })
    return drawnAs(...layers)
}

const STAT_PANEL_ADAPTER: Adapter = {
    wordObjects: { STAT_PANEL_WORDS },
    complete: ['STAT_PANEL_WORDS'],
    words: Object.fromEntries(Object.keys(STAT_PANEL_WORDS).map((key) => [key, `STAT_PANEL_WORDS.${key}`])),
    options: {
        colorMode: propValues(STAT_PANEL, 'StatPanelProps', 'colorMode'),
        direction: propValues(STAT_PANEL, 'StatPanelProps', 'direction'),
        span: Object.keys(SPAN),
    },
    size: (size, key) => {
        const { plain, untargeted, failed } = STAT_PANELS()
        // A tile is taller with a target meter: its least height is read from one without.
        const tile = size === 'failure' ? failed : size === 'tile' ? untargeted : plain
        const pieces = statPieces(tile)
        // The value's and the failure's room across is their column's; their text is their own.
        if (size === 'value' && key === 'padX') return pieceWhere(pieces.valueRoom)
        if (size === 'failure' && key !== 'text') return pieceWhere(pieces.failureRoom)
        return pieceWhere(key === 'icon' ? iconOf(tile, pieces[size]) : pieces[size])
    },
    paint: (_, name, state) => {
        const tiles = STAT_PANELS()
        const tile =
            state === 'filled'
                ? name === 'failure'
                    ? tiles.filledFailed
                    : tiles.filled
                : state === 'good'
                  ? tiles.good
                  : state === 'bad'
                    ? tiles.bad
                    : state === 'noData'
                      ? tiles.noData
                      : name === 'failure'
                        ? tiles.failed
                        : tiles.plain
        const piece = statPieces(tile)[name]
        if (name === 'tile' && state === 'filled') return filledTile(piece)
        return pieceWhere(piece, STAT_ON[state] ?? [])
    },
    effect: (state) => (state === 'loading' ? { layers: [DIMMED], on: [] } : undefined),
    keys: {
        Tab: () => (focusable(statPieces(STAT_PANELS().plain).cover) ? true : 'the tile takes no focus'),
        'Enter (the cover has focus)': () =>
            statPieces(STAT_PANELS().plain).cover?.attrs.type === 'button' ? true : "the tile's cover is not a native button",
        "Enter, Space, ArrowDown (the menu's button has focus)": BASE_UI('Menu', 'opens from its trigger on these keys'),
        'Escape (the menu is open)': BASE_UI('Menu', 'closes on Escape and puts focus back on its trigger'),
    },
    more: () =>
        layoutChecks('stat-panel', {
            meterMaxWidth: () => numberIn(STAT_PANEL, /flex w-full max-w-(\d+) flex-col/, 'step'),
            valueFoot: () => numberIn(STAT_PANEL, /value !== null \? 'pb-0' : 'pb-(\d+)'/, 'step'),
            meterTop: () => numberIn(STAT_PANEL, /className="mt-(\d+) mb-\d+ flex/, 'step'),
            meterFoot: () => numberIn(STAT_PANEL, /className="mt-\d+ mb-(\d+) flex/, 'step'),
            tickOverhang: () => numberIn(STAT_PANEL, /'absolute -inset-y-(\d+(?:\.\d+)?) /, 'step'),
            sparkHeight: () => {
                const share = /bottom-0 h-\[(\d+)%\]/.exec(STAT_PANEL)?.[1]
                return share === undefined ? undefined : String(Number(share) / 100)
            },
        }),
}

const THRESHOLDS = [{ color: 'good' }, { value: 90, color: 'warning' }, { value: 95, color: 'critical' }]
const thresholdLegend = (layout: 'list' | 'bar') =>
    draw(ThresholdLegend, {
        thresholds: THRESHOLDS,
        title: 'Success rate',
        layout,
        noData: true,
    })
const THRESHOLD_LEGENDS = once(() => ({
    list: thresholdLegend('list'),
    bar: thresholdLegend('bar'),
}))
/** Each piece of a time series panel's threshold legend, by its name in the spec. */
const thresholdPieces = (list: El[], bar: El[]): Record<string, El | undefined> => {
    const band = byTag(list, 'li')
    return {
        thresholdLegend: byTag(list, 'figure'),
        thresholdList: byTag(list, 'ul'),
        thresholdBand: band,
        thresholdSwatch: list.find((element) => element.parent === band && element.attrs['aria-hidden'] !== undefined),
        noDataBand: list.findLast((element) => element.tag === 'li'),
        noDataSwatch: list.findLast((element) => element.tag === 'span' && element.attrs['aria-hidden'] !== undefined),
        thresholdBar: startingWith(bar, 'flex h-2'),
    }
}
/** A threshold word, a template, filled as `thresholdBands` fills it. */
const thresholdWord = (said: string, fill: Record<string, string | number>) =>
    said.replace(/\{(\w+)\}/g, (whole, key: string) => (fill[key] === undefined ? whole : String(fill[key])))
/** The panel's field names, the defaults `usePanelFields` gives its words. */
const PANEL_FIELD_WORDS = PANEL_WORDS

const TIME_SERIES_PANEL_ADAPTER: Adapter = {
    wordObjects: { PANEL_FIELD_WORDS, THRESHOLD_LEGEND_WORDS },
    complete: ['PANEL_FIELD_WORDS', 'THRESHOLD_LEGEND_WORDS'],
    words: {
        category: 'PANEL_FIELD_WORDS.category',
        series: 'PANEL_FIELD_WORDS.series',
        value: 'PANEL_FIELD_WORDS.value',
        'threshold.below': ['THRESHOLD_LEGEND_WORDS.below', thresholdWord],
        'threshold.range': ['THRESHOLD_LEGEND_WORDS.range', thresholdWord],
        'threshold.atLeast': ['THRESHOLD_LEGEND_WORDS.atLeast', thresholdWord],
        'threshold.noData': 'THRESHOLD_LEGEND_WORDS.noData',
    },
    options: {
        fill: unionOf(TIME_SERIES_PANEL, 'SeriesFill'),
        legend: propValues(TIME_SERIES_PANEL, 'TimeSeriesPanelProps', 'legend'),
        span: Object.keys(SPAN),
        thresholdLayout: propValues(THRESHOLD_LEGEND, 'ThresholdLegendProps', 'layout'),
    },
    size: (size) => {
        if (size === 'chart')
            return {
                layers: [/bodyClassName = '([^']+)'/.exec(TIME_SERIES_PANEL)?.[1] ?? ''],
                on: [],
            }
        const { list, bar } = THRESHOLD_LEGENDS()
        return pieceWhere(thresholdPieces(list, bar)[size])
    },
    paint: (_, name, state) => {
        const { list, bar } = THRESHOLD_LEGENDS()
        const pieces = thresholdPieces(list, bar)
        if (name === 'thresholdLine')
            return drawnAs(lookClass(CHART_AXES, STEP_COLOR, 'border-'), lookClass(CHART_AXES, STEP_COLOR, 'text-'))
        if (state === 'noData') return pieceWhere(name === 'thresholdSwatch' ? pieces.noDataSwatch : pieces.noDataBand)
        return pieceWhere(pieces[name])
    },
    effect: () => skip('the time series panel states no effects'),
    keys: {
        'Enter, Space (a legend entry has focus)': () =>
            legendButton(LEGENDS().shown, 'Runs')?.attrs['aria-pressed'] !== undefined ? true : 'a legend entry is not a toggle button',
    },
    more: () =>
        layoutChecks('time-series-panel', {
            thresholdLineWidth: () => literalIn(CHART_AXES, /lineStyle: \{ color, type: 'dashed', width: ([\d.]+) \}/),
            referenceWidth: () => literalIn(CHART_CATEGORIES, /dashed \? \{ color, width: ([\d.]+), type: 'dashed' \}/),
            solidFill: () => literalIn(CHART_CATEGORIES, /opacity: stack === undefined \? ([\d.]+) :/),
        }),
}

// The dashboard around the panels: its grid, rows, arranging and editing, variables, range and refresh

/** The width a Tailwind breakpoint or container size starts at, in px. */
const TAILWIND_WIDTHS: Record<string, number> = { sm: 640, md: 768, lg: 1024, '2xl': 672, '4xl': 896 }

const dashboardGrid = (dense: boolean) => draw(DashboardGrid, { dense, children: createElement('p', {}, 'nightly-export') })
const DASHBOARD_GRID_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {},
    size: (size) => pieceWhere(dashboardGrid(size === 'dense')[0]),
    paint: () => skip('the grid paints nothing of its own'),
    effect: () => skip('the grid states no effects'),
    keys: {
        Tab: () => (dashboardGrid(false)[0]?.attrs.tabindex === undefined ? true : 'the grid takes focus of its own'),
    },
    more: () =>
        layoutChecks('dashboard-grid', {
            columns: () => numberIn(DASHBOARD_GRID, /grid-cols-(\d+)/),
            wide: () => {
                const size = /sixth: 'col-span-6 @2xl\/dashboard:col-span-4 @(\w+)\/dashboard:col-span-2'/.exec(DASHBOARD_GRID)?.[1]
                return size === undefined ? undefined : String(TAILWIND_WIDTHS[size])
            },
            tabletWide: () => {
                const size = /sixth: 'col-span-6 @(\w+)\/dashboard:col-span-4/.exec(DASHBOARD_GRID)?.[1]
                return size === undefined ? undefined : String(TAILWIND_WIDTHS[size])
            },
        }),
}

const DASHBOARD_ROW = source('components/dashboard/DashboardRow.tsx')
const dashboardRow = () =>
    draw(DashboardRow, { title: 'Overview', count: 3, children: createElement(DashboardPanel, { title: 'Runs' }, 'harbor') })
/** Each piece of a dashboard row, by its name in the spec. */
const rowPieces = (row: El[]): Record<string, El | undefined> => {
    const toggle = byTag(row, 'button')
    return {
        row: row[0],
        head: toggle?.parent,
        toggle,
        chevron: row.find((element) => element.tag === 'svg' && element.parent === toggle),
        count: row.find((element) => element.tag === 'span' && element.text === DASHBOARD_ROW_WORDS.panels(3)),
        rule: startingWith(row, 'h-px flex-1'),
    }
}
const DASHBOARD_ROW_ON: Record<string, string[]> = { hover: ['hover'], focus: ['focus-visible'], collapsed: ['group-data-closed/row'] }
const DASHBOARD_ROW_ADAPTER: Adapter = {
    wordObjects: { DASHBOARD_ROW_WORDS },
    complete: ['DASHBOARD_ROW_WORDS'],
    words: { panels: ['DASHBOARD_ROW_WORDS.panels', (panels: DashboardRowWords['panels'], fill) => panels(Number(fill.count))] },
    options: {},
    size: (size) => pieceWhere(rowPieces(dashboardRow())[size]),
    paint: (_, name, state) => pieceWhere(rowPieces(dashboardRow())[name], DASHBOARD_ROW_ON[state] ?? []),
    effect: () => skip('the row states no effects'),
    keys: {
        Tab: () => (focusable(rowPieces(dashboardRow()).toggle) ? true : 'the toggle takes no focus'),
        'Enter, Space (the toggle has focus)': () =>
            rowPieces(dashboardRow()).toggle?.attrs['aria-expanded'] === 'true' ? true : 'the toggle is no expanding button',
    },
    more: () =>
        layoutChecks('dashboard-row', {
            headGap: () => numberIn(DASHBOARD_ROW, /group\/row flex flex-col gap-(\d+(?:\.\d+)?)/, 'step'),
            toggleEnd: () => numberIn(DASHBOARD_ROW, /rounded-md pr-(\d+(?:\.\d+)?)/, 'step'),
            countGap: () => numberIn(DASHBOARD_ROW, /className="ml-(\d+(?:\.\d+)?) hidden text-xs/, 'step'),
            ruleHeight: () => (/className="h-px flex-1 bg-border"/.test(DASHBOARD_ROW) ? '1' : undefined),
        }),
}

const DASHBOARD_EDIT = source('components/dashboard/DashboardEdit.tsx')
const ARRANGE_TITLES: Record<string, string> = { runs: 'Runs', failures: 'Failures' }
const ARRANGED = once(() =>
    draw(
        TooltipProvider,
        {},
        createElement(DashboardArrange<{ id: string; span?: PanelSpan }>, {
            layout: [{ id: 'runs', span: 'third' }, { id: 'failures' }],
            onLayoutChange: noop,
            label: (item) => ARRANGE_TITLES[item.id],
            renderPanel: (item) => createElement(DashboardPanel, { title: ARRANGE_TITLES[item.id] }, 'harbor'),
            palette: [{ id: 'success', label: 'Success rate', icon: createElement(Gauge, { 'aria-hidden': true }) }],
            onAdd: noop,
            onConfigure: noop,
        }),
    ),
)
/** The classes the source gives a piece drawn only while a drag is under way. */
const ARRANGE_AIMED = {
    aim: literalAfter(DASHBOARD_ARRANGE, '{aim !== undefined && (', 'className={cn('),
    end: literalAfter(DASHBOARD_ARRANGE, 'aim?.id === null && '),
    dragged: literalAfter(DASHBOARD_ARRANGE, 'drag.dragging && '),
    preview: literalAfter(DASHBOARD_ARRANGE, 'function PanelPreview', 'className='),
    overlay: literalAfter(DRAG_DROP, '<DragOverlay', 'className={cn('),
}
/** Each piece of an arranged dashboard of two panels and a palette of one widget, by its name in the spec. */
const arrangePieces = (arranged: El[]): Record<string, El | undefined> => {
    const grip = byLabel(arranged, DASHBOARD_ARRANGE_WORDS.move('Runs'))
    const widget = arranged.find(
        (element) => element.tag === 'button' && element.attrs.title === DASHBOARD_ARRANGE_WORDS.add('Success rate'),
    )
    const end = startingWith(arranged, 'col-span-full flex min-h-14')
    return {
        arrange: startingWith(arranged, 'flex min-w-0 flex-col gap-3'),
        palette: arranged.find((element) => element.tag === 'ul' && element.attrs['aria-label'] === DASHBOARD_ARRANGE_WORDS.palette),
        widget,
        place: startingWith(arranged, 'relative flex min-w-0 flex-col'),
        tools: byData(arranged, 'data-panel-tools'),
        tool: grip,
        grip,
        end,
        endIcon: arranged.find((element) => element.tag === 'svg' && element.parent === end),
    }
}
const ARRANGE_ON: Record<string, string[]> = { hover: ['hover'], focus: ['focus-visible'], arranging: [] }

/** Whether a widget pressed with Enter adds a panel at the end, as the arranged grid hears it. */
function widgetEnterAdds(): true | string {
    const added: string[] = []
    return live(
        createElement(
            TooltipProvider,
            {},
            createElement(DashboardArrange<{ id: string }>, {
                layout: [{ id: 'runs' }, { id: 'failures' }],
                onLayoutChange: noop,
                label: (item) => ARRANGE_TITLES[item.id],
                renderPanel: (item) => createElement(DashboardPanel, { title: ARRANGE_TITLES[item.id] }, 'harbor'),
                palette: [{ id: 'success', label: 'Success rate' }],
                onAdd: (widget, index) => added.push(`${widget.id} at ${String(index)}`),
            }),
        ),
        (box) => {
            const widget = box.querySelector<HTMLElement>(`[title="${DASHBOARD_ARRANGE_WORDS.add('Success rate')}"]`)
            if (widget === null) return 'no widget'
            act(() => widget.focus())
            press(widget, 'Enter')
            return added.join(', ') === 'success at 2' ? true : `Enter on a widget did ${added.join(', ') || 'nothing'}`
        },
    )
}

const DASHBOARD_ARRANGE_ADAPTER: Adapter = {
    wordObjects: { DASHBOARD_ARRANGE_WORDS, DASHBOARD_EDIT_WORDS },
    complete: ['DASHBOARD_ARRANGE_WORDS', 'DASHBOARD_EDIT_WORDS'],
    words: {
        move: ['DASHBOARD_ARRANGE_WORDS.move', (said: (panel: string) => string, fill) => said(String(fill.panel))],
        size: ['DASHBOARD_ARRANGE_WORDS.size', (said: (panel: string) => string, fill) => said(String(fill.panel))],
        remove: ['DASHBOARD_ARRANGE_WORDS.remove', (said: (panel: string) => string, fill) => said(String(fill.panel))],
        configure: ['DASHBOARD_ARRANGE_WORDS.configure', (said: (panel: string) => string, fill) => said(String(fill.panel))],
        ...Object.fromEntries(
            Object.keys(DASHBOARD_ARRANGE_WORDS.spans).map((span) => [
                `spans.${span}`,
                ['DASHBOARD_ARRANGE_WORDS.spans', (spans: Record<string, string>) => spans[span]] as WordSource,
            ]),
        ),
        palette: 'DASHBOARD_ARRANGE_WORDS.palette',
        add: ['DASHBOARD_ARRANGE_WORDS.add', (said: (widget: string) => string, fill) => said(String(fill.widget))],
        end: 'DASHBOARD_ARRANGE_WORDS.end',
        moved: [
            'DASHBOARD_ARRANGE_WORDS.moved',
            (said: DashboardArrangeWords['moved'], fill) => said(String(fill.panel), Number(fill.place), Number(fill.count)),
        ],
        ...Object.fromEntries(Object.keys(DASHBOARD_EDIT_WORDS).map((key) => [key, `DASHBOARD_EDIT_WORDS.${key}`])),
    },
    options: {
        spans: [
            ...(/const ALL_SPANS: readonly PanelSpan\[\] = \[([^\]]+)\]/.exec(DASHBOARD_ARRANGE)?.[1] ?? '').matchAll(/'([^']+)'/g),
        ].map((match) => match[1]),
        editSize: propValues(DASHBOARD_EDIT, 'DashboardEditActionsProps', 'size'),
    },
    size: (size, key) => {
        const pieces = arrangePieces(ARRANGED())
        if (size === 'preview') return drawnAs(ARRANGE_AIMED.overlay, ARRANGE_AIMED.preview)
        if (size === 'widget' && key === 'icon') return { layers: [classesOf(pieces.widget)], on: ['[&_svg]'] }
        if (size === 'end' && key === 'icon') return pieceWhere(pieces.endIcon)
        return pieceWhere(pieces[size])
    },
    paint: (_, name, state) => {
        const pieces = arrangePieces(ARRANGED())
        if (name === 'aim') return drawnAs(ARRANGE_AIMED.aim)
        if (name === 'preview') return drawnAs(ARRANGE_AIMED.overlay, ARRANGE_AIMED.preview)
        if (name === 'end' && state === 'aimed') return drawnAs(classesOf(pieces.end), ARRANGE_AIMED.end)
        return pieceWhere(pieces[name], ARRANGE_ON[state] ?? [])
    },
    effect: (state) => (state === 'dragging' ? drawnAs(classesOf(arrangePieces(ARRANGED()).place), ARRANGE_AIMED.dragged) : undefined),
    keys: {
        Tab: () => {
            const pieces = arrangePieces(ARRANGED())
            return focusable(pieces.widget) && focusable(pieces.grip) ? true : 'a widget or a grip takes no focus'
        },
        'ArrowLeft, ArrowUp, ArrowRight, ArrowDown (a grip has focus)': () => {
            const heard = arrangedGripHears(['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'])
            return heard === 'failures,runs failures,runs kept kept' ? true : `the arrows on the grip did ${heard}`
        },
        'Enter, Space (a grip has focus)': () =>
            /useSensor\(KeyboardSensor/.test(DRAG_DROP) && /<DragGrip\b/.test(DASHBOARD_ARRANGE)
                ? true
                : 'no keyboard sensor picks a panel up by its grip',
        'Escape (a panel or a widget is carried)': () =>
            /useSensor\(KeyboardSensor/.test(DRAG_DROP) && /onDragCancel=\{done\}/.test(DASHBOARD_ARRANGE)
                ? true
                : 'nothing puts a carried panel back',
        'Enter (a widget has focus)': widgetEnterAdds,
        'Space (a widget has focus)': () =>
            /if \(event\.key !== 'Enter'\) return/.test(DASHBOARD_ARRANGE) && /useSensor\(KeyboardSensor/.test(DRAG_DROP)
                ? true
                : 'Space on a widget does not reach the keyboard sensor',
        'Enter, Space, ArrowDown (the size tool has focus)': BASE_UI('Menu', 'opens from its trigger on these keys'),
    },
    more: () =>
        layoutChecks('dashboard-arrange', {
            aimWidth: () => numberIn(ARRANGE_AIMED.aim, /\bw-(\d+(?:\.\d+)?)/, 'step'),
            aimOffset: () => numberIn(DASHBOARD_ARRANGE, /aim === 'before' \? '-left-(\d+(?:\.\d+)?)'/, 'step'),
            endHeight: () => numberIn(classesOf(arrangePieces(ARRANGED()).end), /\bmin-h-(\d+)/, 'step'),
            previewHeight: () => numberIn(ARRANGE_AIMED.preview, /\bmin-h-(\d+)/, 'step'),
            hold: () => numberIn(DRAG_DROP, /const HOLD = (\d+)/),
        }),
}

const variablesBar = () =>
    draw(VariablesBar, {
        variables: [
            {
                kind: 'select',
                id: 'project',
                label: 'project',
                value: 'harbor',
                options: [{ value: 'harbor', label: 'harbor' }],
                onValueChange: noop,
            },
            { kind: 'toggle', id: 'live', label: 'live', checked: true, onCheckedChange: noop },
        ],
        end: createElement('span', {}, 'Last 24 hours'),
    })
const VARIABLES_BAR = source('components/dashboard/VariablesBar.tsx')
/** Each piece of a variables bar, by its name in the spec. */
const variablePieces = (bar: El[]): Record<string, El | undefined> => {
    const variable = startingWith(bar, 'flex h-(--density-control-sm)')
    return {
        bar: bar[0],
        variable,
        label: bar.find((element) => element.tag === 'label' && element.parent === variable),
        select: byData(bar, 'data-slot', 'select-trigger'),
        toggle: startingWith(bar, 'flex items-center px-'),
        end: startingWith(bar, 'ml-auto flex'),
    }
}
const VARIABLES_BAR_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {},
    size: (size) => pieceWhere(variablePieces(variablesBar())[size]),
    paint: (_, name, state) => {
        const pieces = variablePieces(variablesBar())
        // The label's text is the chip's, laid under its own classes.
        if (name === 'label') return { ...drawnAs(classesOf(pieces.variable), classesOf(pieces.label)), on: [] }
        return pieceWhere(pieces[name], state === 'focus' ? ['focus-visible'] : [])
    },
    effect: () => skip('the bar states no effects'),
    keys: {
        Tab: () => {
            const pieces = variablePieces(variablesBar())
            const toggle = variablesBar().find((element) => element.attrs.role === 'switch')
            return focusable(pieces.select) && focusable(toggle) ? true : 'a select or a switch takes no focus'
        },
        'Enter, Space, ArrowDown (a select has focus)': BASE_UI('Select', 'opens from its trigger on these keys'),
        'Space (a switch has focus)': BASE_UI('Switch', 'turns on Space'),
    },
    more: () =>
        layoutChecks('variables-bar', {
            selectStart: () =>
                numberIn(VARIABLES_BAR, /min-w-24 rounded-none border-0 bg-transparent py-0 pr-[\d.]+ pl-(\d+(?:\.\d+)?)/, 'step'),
            selectEnd: () => numberIn(VARIABLES_BAR, /min-w-24 rounded-none border-0 bg-transparent py-0 pr-(\d+(?:\.\d+)?)/, 'step'),
        }),
}

const TIME_RANGE = source('components/dashboard/TimeRange.tsx')
const RANGE_TIMES = source('components/dashboard/range-times.tsx')
/** A range picker drawn open in the page, as two weeks back from Oct 20: the calendar loading in its place. */
const TIME_RANGES = once(() =>
    live(
        createElement(TimeRangePicker, {
            value: { preset: '24h' },
            onValueChange: noop,
            today: new Date(2026, 9, 20),
            max: new Date(2026, 9, 20),
            maxDays: 14,
            defaultOpen: true,
        }),
        () => parse(document.body.innerHTML),
    ),
)
/** Each piece of an open range picker, by its name in the spec. */
const rangePieces = (picker: El[]): Record<string, El | undefined> => {
    const presets = startingWith(picker, 'flex w-40 flex-col')
    const preset = (name: string) =>
        picker.find((element) => element.tag === 'button' && element.parent?.parent === presets && element.text === name)
    const apply = picker.find((element) => element.tag === 'button' && element.text === TIME_RANGE_WORDS.apply)
    const spinner = startingWith(picker, 'flex h-72')
    return {
        trigger: picker.find((element) => element.tag === 'button' && element.attrs['aria-haspopup'] === 'dialog'),
        popover: byData(picker, 'data-slot', 'popover-content'),
        presets,
        preset: preset(TIME_RANGE_WORDS.lastDays(7)),
        chosen: preset(TIME_RANGE_WORDS.lastHours(24)),
        off: preset(TIME_RANGE_WORDS.lastDays(30)),
        heading: picker.find((element) => element.tag === 'p' && element.text.startsWith(TIME_RANGE_WORDS.custom)),
        foot: apply?.parent,
        apply,
        spinner,
        spinnerMark: picker.find((element) => element.parent === spinner),
    }
}
const TIME_RANGE_ON: Record<string, string[]> = { hover: ['hover'], focus: ['focus-visible'] }
const TIME_RANGE_PICKER_ADAPTER: Adapter = {
    wordObjects: { TIME_RANGE_WORDS },
    complete: ['TIME_RANGE_WORDS'],
    words: {
        custom: 'TIME_RANGE_WORDS.custom',
        apply: 'TIME_RANGE_WORDS.apply',
        start: 'TIME_RANGE_WORDS.start',
        end: 'TIME_RANGE_WORDS.end',
        between: ['TIME_RANGE_WORDS.between', (said: TimeRangeWords['between'], fill) => said(String(fill.from), String(fill.to))],
        lastHours: ['TIME_RANGE_WORDS.lastHours', (said: TimeRangeWords['lastHours'], fill) => said(Number(fill.count))],
        lastDays: ['TIME_RANGE_WORDS.lastDays', (said: TimeRangeWords['lastDays'], fill) => said(Number(fill.count))],
        longest: ['TIME_RANGE_WORDS.longest', (said: TimeRangeWords['longest'], fill) => said(Number(fill.count))],
    },
    options: {},
    size: (size) => {
        const pieces = rangePieces(TIME_RANGES())
        if (size === 'times') return drawnAs(literalAfter(RANGE_TIMES, '<div className='))
        return pieceWhere(pieces[size])
    },
    paint: (_, name, state) => {
        const pieces = rangePieces(TIME_RANGES())
        if (name === 'times') return drawnAs(literalAfter(RANGE_TIMES, '<div className='))
        if (name === 'calendar')
            return {
                layers: [literalAfter(CALENDAR, 'data-range-middle={modifiers.range_middle}', 'className={cn(')],
                on: ['data-[range-start=true]'],
            }
        if (name === 'spinner') return pieceWhere(pieces.spinnerMark)
        if (name === 'preset')
            return pieceWhere(state === 'chosen' ? pieces.chosen : state === 'off' ? pieces.off : pieces.preset, TIME_RANGE_ON[state] ?? [])
        return pieceWhere(pieces[name], TIME_RANGE_ON[state] ?? [])
    },
    effect: (state) => {
        const pieces = rangePieces(TIME_RANGES())
        if (state === 'off') return pieceWhere(pieces.off)
        if (state === 'waiting') return pieceWhere(pieces.apply)
        return undefined
    },
    keys: {
        'Enter, Space (the trigger has focus)': BASE_UI('Popover', 'opens from its trigger on Enter and Space'),
        Tab: () => {
            const pieces = rangePieces(TIME_RANGES())
            return focusable(pieces.preset) && focusable(pieces.off) && focusable(pieces.apply)
                ? true
                : 'a preset, one turned off, or Apply takes no focus'
        },
        'Enter, Space (a preset has focus)': () =>
            rangePieces(TIME_RANGES()).preset?.attrs.type === 'button' &&
            /if \(off\) return\s+onValueChange\(\{ preset: preset\.id \}\)\s+setOpen\(false\)/.test(TIME_RANGE)
                ? true
                : 'a preset is no button that applies and closes',
        'ArrowLeft, ArrowRight, ArrowUp, ArrowDown (a day has focus)': skip(
            'react-day-picker moves its focused day in a browser, and the calendar loads only there',
        ),
        'Enter, Space (Apply has focus)': () =>
            rangePieces(TIME_RANGES()).apply?.attrs.type === 'button' && /if \(picked === null \|\| !ready\) return/.test(TIME_RANGE)
                ? true
                : 'Apply is no button that waits for a ready span',
        'Escape (the popover is open)': BASE_UI('Popover', 'closes on Escape and puts focus back on its trigger'),
    },
    more: () =>
        layoutChecks('time-range-picker', {
            headingTop: () => numberIn(classesOf(rangePieces(TIME_RANGES()).heading), /\bpt-(\d+(?:\.\d+)?)/, 'step'),
            customFrom: () => {
                const at = /<div className="flex flex-col max-(\w+):hidden">/.exec(TIME_RANGE)?.[1]
                return at === undefined ? undefined : String(TAILWIND_WIDTHS[at])
            },
            monthsSideBySide: () => {
                const at = /months: cn\('relative flex flex-col gap-4 (\w+):flex-row'/.exec(CALENDAR)?.[1]
                return at === undefined ? undefined : String(TAILWIND_WIDTHS[at])
            },
        }),
}

const refreshControl = (props: Partial<RefreshControlProps> = {}) =>
    draw(RefreshControl, {
        onRefresh: noop,
        interval: 30,
        onIntervalChange: noop,
        onPausedChange: noop,
        updated: 'updated 2 min ago',
        ...props,
    })
const REFRESH_CONTROLS = once(() => ({ running: refreshControl(), paused: refreshControl({ paused: true }) }))
/** Each piece of a refresh control, by its name in the spec. */
const refreshPieces = (control: El[]): Record<string, El | undefined> => {
    const refresh = byLabel(control, REFRESH_WORDS.refresh)
    const interval = byLabel(control, REFRESH_WORDS.every)
    return {
        control: control[0],
        updated: control.find((element) => element.tag === 'span' && element.text === 'updated 2 min ago'),
        group: refresh?.parent,
        button: refresh,
        pause: byLabel(control, REFRESH_WORDS.pause) ?? byLabel(control, REFRESH_WORDS.resume),
        interval,
        chevron: control.find((element) => element.tag === 'svg' && element.parent === interval && classesOf(element).includes('text-')),
    }
}
const REFRESH_ADAPTER: Adapter = {
    wordObjects: { REFRESH_WORDS },
    complete: ['REFRESH_WORDS'],
    words: {
        refresh: 'REFRESH_WORDS.refresh',
        every: 'REFRESH_WORDS.every',
        off: 'REFRESH_WORDS.off',
        pause: 'REFRESH_WORDS.pause',
        resume: 'REFRESH_WORDS.resume',
        seconds: ['REFRESH_WORDS.seconds', (said: RefreshWords['seconds'], fill) => said(fill.value as number, 'second')],
        minutes: ['REFRESH_WORDS.seconds', (said: RefreshWords['seconds'], fill) => said(fill.value as number, 'minute')],
    },
    options: {},
    size: (size) => pieceWhere(refreshPieces(REFRESH_CONTROLS().running)[size]),
    paint: (_, name, state) => {
        const { running, paused } = REFRESH_CONTROLS()
        return pieceWhere(refreshPieces(state === 'paused' ? paused : running)[name])
    },
    effect: () => skip('the refresh control states no effects'),
    keys: {
        Tab: () => {
            const pieces = refreshPieces(REFRESH_CONTROLS().running)
            return focusable(pieces.button) && focusable(pieces.pause) && focusable(pieces.interval) ? true : 'a button takes no focus'
        },
        'Enter, Space (refresh has focus)': () =>
            refreshPieces(REFRESH_CONTROLS().running).button?.tag === 'button' ? true : 'refresh is not a native button',
        'Enter, Space (the pause has focus)': () =>
            refreshPieces(REFRESH_CONTROLS().paused).pause?.attrs['aria-pressed'] === 'true' ? true : 'the pause is no toggle button',
        'Enter, Space, ArrowDown (the interval has focus)': BASE_UI('Menu', 'opens from its trigger on these keys'),
    },
    more: () =>
        layoutChecks('refresh-control', {
            menuWidth: () => numberIn(TIME_RANGE, /<DropdownMenuContent align="end" className="w-(\d+)">/, 'step'),
            updatedFrom: () => {
                const at = /text-xs text-muted-foreground max-(\w+):hidden/.exec(TIME_RANGE)?.[1]
                return at === undefined ? undefined : String(TAILWIND_WIDTHS[at])
            },
        }),
}

// The chart family's second stage: the gauge panel, the bar gauge and the heatmap panel

const GAUGE_PANEL = chartSource('dashboard/GaugePanel.tsx')
const GAUGE = chartSource('kinds/gauge.ts')
const BAR_GAUGE = chartSource('dashboard/BarGauge.tsx')
const HEATMAP_PANEL = chartSource('dashboard/HeatmapPanel.tsx')

/** One dial shape's line of GEOMETRY in kinds/gauge.ts: its start and end angles, its center down, its band's and its arc's radius. */
const DIAL_GEOMETRY = /\n\s+arc: \{ startAngle: (-?\d+), endAngle: (-?\d+), center: \['50%', '(\d+)%'\], band: '(\d+)%', arc: '(\d+)%' \}/
/** The arc dial's places in PLACES: the figure's alone, the figure's over a label, and the label's. */
const DIAL_PLACES = /\n\s+arc: \{ figure: '(-?\d+)%', labeled: '(-?\d+)%', title: '(-?\d+)%' \}/
/** The color a panel's dial or bars take where no threshold gives one: the `color` prop's default. */
const defaultColorIn = (text: string) => /\n\s+color = '([a-z0-9-]+)',/.exec(text)?.[1]

const GAUGE_PANEL_ADAPTER: Adapter = {
    wordObjects: { PANEL_CHART_WORDS },
    complete: [],
    words: { chart: 'PANEL_CHART_WORDS.gauge' },
    options: { dial: unionOf(CHART_KIND_SPEC, 'GaugeDial'), span: Object.keys(SPAN) },
    size: (size) =>
        size === 'dial' ? { layers: [/bodyClassName=\{cn\('([^']+)', bodyClassName\)\}/.exec(GAUGE_PANEL)?.[1] ?? ''], on: [] } : undefined,
    paint: (_, name) => {
        const color = defaultColorIn(GAUGE_PANEL)
        switch (name) {
            case 'track':
                return drawnAs(
                    lookClass(GAUGE, /axisLine: \{ lineStyle: \{ width: half \? \d+ : \d+, color: \[\[1, look\.(\w+)\]\] \} \}/, 'border-'),
                )
            case 'progress':
                return drawnAs(
                    /progress: \{ show: true, [^\n]*itemStyle: \{ color: tone \} \}/.test(GAUGE) && color !== undefined
                        ? `border-${color}`
                        : '',
                )
            case 'figure':
                return drawnAs(/color: tone,\s+formatter:/.test(GAUGE) && color !== undefined ? `text-${color}` : '')
            case 'label':
                return drawnAs(lookClass(GAUGE, /const title = \{[^}\n]*color: look\.(\w+) \}/, 'text-'))
            case 'band':
                return drawnAs(/steps\.length === 0 \? \[\{ color: tone \}\]/.test(GAUGE) && color !== undefined ? `border-${color}` : '')
            default:
                return undefined
        }
    },
    effect: () => skip('the gauge panel states no effects'),
    keys: {},
    more: () =>
        layoutChecks('gauge-panel', {
            phoneHeight: () => numberIn(GAUGE_PANEL, /max-md:h-(\d+)/, 'step'),
            startAngle: () => DIAL_GEOMETRY.exec(GAUGE)?.[1],
            endAngle: () => DIAL_GEOMETRY.exec(GAUGE)?.[2],
            centerY: () => shareIn(GAUGE, DIAL_GEOMETRY, 3),
            bandRadius: () => shareIn(GAUGE, DIAL_GEOMETRY, 4),
            arcRadius: () => shareIn(GAUGE, DIAL_GEOMETRY, 5),
            bandWidth: () => literalIn(GAUGE, /name: 'thresholds',[\s\S]*?axisLine: \{ lineStyle: \{ width: (\d+), color: band \} \}/),
            arcWidth: () => literalIn(GAUGE, /lineStyle: \{ width: half \? \d+ : (\d+), color: \[\[1, look\.grid\]\] \}/),
            halfWidth: () => literalIn(GAUGE, /lineStyle: \{ width: half \? (\d+) : \d+, color: \[\[1, look\.grid\]\] \}/),
            figureOffset: () => shareIn(GAUGE, DIAL_PLACES, 1),
            labelOffset: () => shareIn(GAUGE, DIAL_PLACES, 3),
            statText: () =>
                /fontSize: small \? look\.size\.statSmall : look\.size\.stat,/.test(GAUGE) &&
                /stat: pixels\('chart-stat-size', \d+\)/.test(CHART_LOOK)
                    ? 'chart-stat-size'
                    : undefined,
            labelText: () =>
                /const title = \{ show: label !== undefined, fontSize: look\.size\.label,/.test(GAUGE) &&
                /label: pixels\('chart-text-size', \d+\)/.test(CHART_LOOK)
                    ? 'chart-text-size'
                    : undefined,
            pointerLength: () => shareIn(GAUGE, /icon: 'triangle', length: '(\d+)%'/),
            needleLength: () => shareIn(GAUGE, /pointer: \{ show: true, length: '(\d+)%', width: \d+,/),
            majorTick: () => literalIn(GAUGE, /splitLine: \{ show: true, distance: \d+, length: (\d+),/),
            minorTick: () => literalIn(GAUGE, /axisTick: \{ show: true, distance: \d+, length: (\d+),/),
            tickLabelInset: () => literalIn(GAUGE, /axisLabel: \{\s*show: true,\s*distance: (\d+),/),
        }),
}

/** A class that paints with the row's run-time tone, `bg-(--tone)`, as the class its tone's token would take. */
const toned = (classes: string, tone: string | undefined) => (tone === undefined ? classes : classes.replaceAll('(--tone)', tone))
const barGauge = (mode: 'gradient' | 'basic') =>
    draw(BarGauge, {
        title: 'Worker load',
        unit: '%',
        mode,
        bars: [
            { name: 'worker-1', value: 34 },
            { name: 'worker-2', value: null },
        ],
    })
const BAR_GAUGES = once(() => ({ basic: barGauge('basic') }))
/** Each piece of a bar gauge's first row, by its name in the spec, its tone put in for `--tone`. */
const barGaugePieces = (gauge: El[]): Record<string, Where | undefined> => {
    const row = byTag(gauge, 'li')
    const tone = /--tone:var\(--([a-z0-9-]+)\)/.exec(row?.attrs.style ?? '')?.[1]
    const inRow = gauge.filter((element) => element.parent === row)
    const track = inRow.find((element) => element.attrs.role === 'meter')
    const bar = gauge.find((element) => element.parent === track)
    const at = (element: El | undefined) => (element === undefined ? undefined : drawnAs(toned(classesOf(element), tone)))
    return {
        list: pieceWhere(startingWith(gauge, 'flex flex-col gap-1.5')),
        row: pieceWhere(row),
        name: at(inRow[0]),
        track: pieceWhere(track),
        bar: at(bar),
        figure: at(inRow[2]),
    }
}

const BAR_GAUGE_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: { mode: propValues(BAR_GAUGE, 'BarGaugeProps', 'mode'), span: Object.keys(SPAN) },
    size: (size) => barGaugePieces(BAR_GAUGES().basic)[size],
    paint: (_, name) => barGaugePieces(BAR_GAUGES().basic)[name],
    effect: () => skip('the bar gauge states no effects'),
    keys: {},
    more: () =>
        layoutChecks('bar-gauge', {
            nameWidth: () => numberIn(BAR_GAUGE, /grid-cols-\[minmax\(0,([\d.]+)rem\)_/, 'rem'),
            figureMinWidth: () => numberIn(BAR_GAUGE, /"min-w-(\d+) text-right/, 'step'),
            trackCorner: () => literalIn(BAR_GAUGE, /rounded-\[calc\(var\(--radius\)\*([\d.]+)\)\]/),
            gradientFrom: () => shareIn(BAR_GAUGE, /color-mix\(in_oklab,var\(--tone\)_(\d+)%,transparent\)/),
        }),
}

/** A one-token scale's colors (look.ramp): its first share into the card, how many it steps through, and the panel's own token. */
const RAMP = /Math\.round\((\d+) \+ \((\d+) \* index\) \/ Math\.max\(1, steps - 1\)\)/
const rampMix = (share: number) => {
    const token = /\n\s+scale = '([a-z0-9-]+)',/.exec(HEATMAP_PANEL)?.[1]
    if (token === undefined || !/look\.ramp\(scale, \d+\)/.test(CHART_CATEGORIES)) return ''
    return share >= 100 ? `bg-${token}` : `bg-[color-mix(in_oklab,var(--${token})_${String(share)}%,var(--card))]`
}
const HEATMAP_SERIES =
    /type: 'heatmap',\s+data: cells,\s+itemStyle: \{ borderColor: look\.(\w+), borderWidth: (\d+), borderRadius: look\.corner \},\s+emphasis: \{ itemStyle: \{ borderColor: look\.(\w+) \} \}/
const HEATMAP_MAP = /visualMap: \{[\s\S]*?\n\s+\},\n\s+series:/

const HEATMAP_PANEL_ADAPTER: Adapter = {
    wordObjects: { PANEL_CHART_WORDS, PANEL_FIELD_WORDS },
    complete: ['PANEL_FIELD_WORDS'],
    words: {
        chart: 'PANEL_CHART_WORDS.heatmap',
        category: 'PANEL_FIELD_WORDS.category',
        series: 'PANEL_FIELD_WORDS.series',
        value: 'PANEL_FIELD_WORDS.value',
    },
    options: { firstRow: propValues(HEATMAP_PANEL, 'HeatmapPanelProps', 'firstRow'), span: Object.keys(SPAN) },
    size: (size) => (size === 'chart' ? { layers: [/bodyClassName = '([^']+)'/.exec(HEATMAP_PANEL)?.[1] ?? ''], on: [] } : undefined),
    paint: (_, name, state) => {
        const ramp = RAMP.exec(CHART_LOOK)
        const first = ramp === null ? undefined : Number(ramp[1])
        const last = ramp === null ? undefined : Number(ramp[1]) + Number(ramp[2])
        const series = HEATMAP_SERIES.exec(CHART_CATEGORIES)
        const edge = (field: string | undefined) =>
            field === undefined || LOOK_COLORS[field] === undefined ? '' : `border-${LOOK_COLORS[field]}`
        if (name === 'cell') {
            if (state === 'hover') return drawnAs(edge(series?.[3]))
            if (state === 'highest') return drawnAs(last === undefined ? '' : rampMix(last))
            return drawnAs(first === undefined ? '' : rampMix(first), edge(series?.[1]))
        }
        if (name === 'scale')
            return drawnAs(
                /visualMap: \{ textStyle: text,/.test(CHART_THEME)
                    ? lookClass(CHART_THEME, /const text = \{[^}]*color: look\.(\w+),/, 'text-')
                    : '',
            )
        return undefined
    },
    effect: () => skip('the heatmap panel states no effects'),
    keys: {},
    more: () =>
        layoutChecks('heatmap-panel', {
            cellEdge: () => HEATMAP_SERIES.exec(CHART_CATEGORIES)?.[2],
            scaleWidth: () => literalIn(HEATMAP_MAP.exec(CHART_CATEGORIES)?.[0] ?? '', /itemWidth: (\d+),/),
            scaleHeight: () => literalIn(HEATMAP_MAP.exec(CHART_CATEGORIES)?.[0] ?? '', /itemHeight: (\d+),/),
            scaleTop: () => literalIn(HEATMAP_MAP.exec(CHART_CATEGORIES)?.[0] ?? '', /\n\s+top: (\d+),/),
            scaleGap: () => literalIn(HEATMAP_MAP.exec(CHART_CATEGORIES)?.[0] ?? '', /textGap: (\d+),/),
            gridEnd: () => literalIn(CHART_CATEGORIES, /right: spec\.showScale === true \? (\d+) :/),
            rampSteps: () => literalIn(CHART_CATEGORIES, /look\.ramp\(scale, (\d+)\)/),
            rampFrom: () => RAMP.exec(CHART_LOOK)?.[1],
        }),
}

// Code editor

const CODE_EDITOR = source('components/CodeEditor.tsx')
const codeEditor = (props: Partial<CodeEditorProps> = {}) =>
    draw(CodeEditor, {
        label: 'Definition',
        value: 'job: nightly-export',
        ...props,
    })
const CODE_EDITORS = once(() => ({
    field: codeEditor(),
    line: codeEditor({ variant: 'line' }),
    invalid: codeEditor({ invalid: true }),
    readOnly: codeEditor({ readOnly: true }),
}))
const editorBox = (elements: El[]) => byData(elements, 'data-slot', 'code-editor')

/** A rem length as the spacing step a utility class names it by: 0.75rem is 3. */
const remStep = (value: string) => {
    const rem = /^(-?\d*\.?\d+)rem$/.exec(value)?.[1]
    if (rem !== undefined) return String(Number(rem) * 4)
    return value === '0' ? '0' : undefined
}

/** A CSS color in the editor's theme as the class that draws it: `var(--x)` is x, a mix with transparent is x at its share. */
function cssColor(value: string): string | undefined {
    const plain = value.replace(/\s*!important$/, '').trim()
    if (plain === 'transparent') return 'transparent'
    const token = /^var\(--([a-z0-9-]+)\)$/.exec(plain)?.[1]
    if (token !== undefined) return token
    const mix = /^color-mix\(in oklab, var\(--([a-z0-9-]+)\) (\d+)%, transparent\)$/.exec(plain)
    return mix === null ? undefined : `${mix[1]}/${mix[2]}`
}

/** The tone colors the theme's `underline(tone)` and `dot(tone)` draw in, read from `TONES`. */
const TONE_COLORS = Object.fromEntries(
    [...(/const TONES = \{([^}]+)\}/.exec(CODE_EDITOR)?.[1] ?? '').matchAll(/(\w+): 'var\(--([a-z0-9-]+)\)'/g)].map((match) => [
        match[1],
        match[2],
    ]),
)

/** Padding as classes: one, two or four rem lengths, a pair of sides as one class where they are equal. */
function paddingClasses(value: string): string[] {
    const parts = value.split(/\s+/).map(remStep)
    if (parts.some((part) => part === undefined)) return []
    const [top, right = top, bottom = top, left = right] = parts as string[]
    const classes: string[] = []
    if (top === bottom) classes.push(`py-${top}`)
    else classes.push(`pt-${top}`, `pb-${bottom}`)
    if (left === right) classes.push(`px-${left}`)
    else classes.push(`pl-${left}`, `pr-${right}`)
    // A side at 0 says nothing a class need hold, and would stand over a piece's other padding.
    return classes.filter((one) => !one.endsWith('-0'))
}

/**
 * A style object of the editor's theme (`THEME`, `SIZES`) as the utility classes that draw the same:
 * read from the source object under its selector, each property turned into the class it equals.
 */
function themeClasses(selector: string, text = CODE_EDITOR): string {
    // The selector alone, or one of a list of selectors that share their style.
    const key = [...text.matchAll(/\n\s+'([^'\n]+)': /g)].find((match) => match[1] === selector || match[1].split(', ').includes(selector))
    if (key === undefined) return ''
    const rest = text.slice(key.index + key[0].length)
    const helper = /^(underline|dot)\('(\w+)'\)/.exec(rest)
    if (helper !== null) {
        const tone = TONE_COLORS[helper[2]]
        return helper[1] === 'underline' ? `underline mark-${tone}` : `bg-${tone} size-2`
    }
    const body = /^\{([^{}]*)\}/.exec(rest)?.[1] ?? ''
    const classes: string[] = []
    for (const [, key, value] of body.matchAll(/(\w+):\s*\n?\s*'([^']*)'/g)) {
        const shade = cssColor(value)
        if (key === 'color' && shade !== undefined) classes.push(`text-${shade}`)
        else if (key === 'backgroundColor' && shade !== undefined) classes.push(`bg-${shade}`)
        else if (key === 'background') {
            // A stack of washes: the top one is the color the piece shows over the rest.
            const top = /linear-gradient\(var\(--([a-z0-9-]+)\)/.exec(value)?.[1]
            if (top !== undefined) classes.push(`bg-${top}`)
        } else if (key === 'border' && value !== 'none') {
            const edge = /^1px solid (.+)$/.exec(value)
            const shown = edge === null ? undefined : cssColor(edge[1])
            if (shown !== undefined) classes.push('border', `border-${shown}`)
        } else if (key === 'borderTop' || key === 'borderBottom') {
            const edge = /^1px solid (.+)$/.exec(value)
            const shown = edge === null ? undefined : cssColor(edge[1])
            if (shown !== undefined)
                classes.push(`border-${key === 'borderTop' ? 't' : 'b'}`, `border-${key === 'borderTop' ? 't' : 'b'}-${shown}`)
        } else if (key === 'borderColor' && shade !== undefined) classes.push(`border-${shade}`)
        else if (key === 'borderLeftColor' && shade !== undefined) classes.push(`border-l-${shade}`)
        else if (key === 'borderRadius' && value === 'var(--control-radius)') classes.push('rounded-control')
        else if (key === 'fontSize') {
            const size = /^var\(--text-([a-z0-9-]+)\)$/.exec(value)?.[1]
            if (size !== undefined) classes.push(`text-${size}`)
        } else if (key === 'fontWeight') classes.push(weightClass(value))
        else if (key === 'padding') classes.push(...paddingClasses(value))
        else if (key === 'width' && remStep(value) !== undefined) classes.push(`w-${remStep(value)}`)
        else if (key === 'minWidth' && remStep(value) !== undefined) classes.push(`min-w-${remStep(value)}`)
        else if (key === 'gap') {
            const [down, across = down] = value.split(/\s+/).map(remStep)
            if (down !== undefined && across !== undefined) classes.push(`gap-y-${down}`, `gap-x-${across}`)
        } else if (key === 'outline') {
            const ring = /^(\d+)px solid (.+)$/.exec(value)
            const shown = ring === null ? undefined : cssColor(ring[2])
            if (ring !== null && shown !== undefined) classes.push(`outline-${ring[1]}`, `outline-${shown}`)
        } else if (key === 'textDecoration' && value === 'underline') classes.push('underline')
        else if (key === 'backgroundImage') {
            // The indent guide: a 1px line drawn as a gradient in a color.
            const line = /^linear-gradient\(to right, var\(--([a-z0-9-]+)\) 1px/.exec(value)?.[1]
            if (line !== undefined) classes.push('border-l', `border-l-${line}`)
        }
    }
    return classes.filter(Boolean).join(' ')
}

/** The highlight style's entry that draws a token in its `code-*` color, as classes. */
const highlightClasses = (token: string) => {
    const entry = new RegExp(`\\{ tag: [^\\n]*color: 'var\\(--${token}\\)'([^\\n]*)\\}`).exec(CODE_EDITOR)
    if (entry === null) return ''
    const weight = /fontWeight: '([^']+)'/.exec(entry[1])?.[1]
    return [`text-${token}`, weight === undefined ? '' : weightClass(weight)].filter(Boolean).join(' ')
}

/** A piece of the editor drawn by its theme, its states laid in order over its rest. */
const themed = (...selectors: string[]): Where => ({
    layers: selectors.map((one) => themeClasses(one)),
    on: [],
})

const FOCUSED_LINE = '&.cm-focused .cm-activeLine, &.cm-activeLine-always .cm-activeLine'
const FOCUSED_GUTTER = '&.cm-focused .cm-activeLineGutter, &.cm-activeLine-always .cm-activeLineGutter'
const SELECTION = '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection'
const COMPLETION_ROW = '.cm-tooltip.cm-tooltip-autocomplete > ul > li'

/** Where each piece of the editor is drawn, by piece and state. */
function editorPiece(name: string, state: string): Where | Skip | undefined {
    const { field, invalid, readOnly } = CODE_EDITORS()
    const box = (elements: El[], on: string[] = []) => pieceWhere(editorBox(elements), on)
    if (name === 'box') {
        if (state === 'rest') return box(field)
        if (state === 'focus') return box(field, ['focus-within'])
        if (state === 'invalid') return box(invalid)
        if (state === 'invalid+focus') return box(invalid, ['focus-within'])
        if (state === 'readOnly') {
            // The read-only ground is the editor's paper, a variable the class sets: its value read from that class.
            const paper = /\[--editor-paper:(color-mix\(in_oklab,var\(--[a-z0-9-]+\)_\d+%,var\(--[a-z0-9-]+\)\))\]/.exec(
                classesOf(editorBox(readOnly)),
            )?.[1]
            const where = box(readOnly)
            return where === undefined || paper === undefined ? where : { ...where, layers: [...where.layers, `bg-[${paper}]`] }
        }
        return undefined
    }
    if (name.startsWith('syntax-'))
        return {
            layers: [highlightClasses(`code-${name.slice('syntax-'.length)}`)],
            on: [],
        }
    const lineOf = (tone: string) => `.cm-mark-${tone}`
    switch (name) {
        case 'text':
            return themed('&')
        case 'gutter':
            return state === 'rest' ? themed('.cm-gutters') : themed('.cm-gutters', FOCUSED_GUTTER)
        case 'activeLine':
            return state === 'rest' ? themed('.cm-activeLine') : themed('.cm-activeLine', FOCUSED_LINE)
        case 'selection':
            return themed(SELECTION)
        case 'matchingBracket':
            return state === 'focus' ? themed('&.cm-focused .cm-matchingBracket') : undefined
        case 'searchField': {
            // The placeholder's ink is its own rule's, read as the placeholder variant.
            const placeholder = themeClasses('.cm-textfield::placeholder')
                .split(' ')
                .filter((one) => one.startsWith('text-'))
                .map((one) => `placeholder:${one}`)
                .join(' ')
            const field = themed('.cm-textfield')
            const layers = [...field.layers, placeholder]
            return state === 'rest' ? { ...field, layers } : { ...field, layers: [...layers, themeClasses('.cm-textfield:focus')] }
        }
        case 'searchButton':
            return state === 'rest' ? themed('.cm-button') : themed('.cm-button', '.cm-button:hover')
        case 'searchMatch':
            return state === 'rest' ? themed('.cm-searchMatch') : themed('.cm-searchMatch', '.cm-searchMatch.cm-searchMatch-selected')
        case 'lineMark':
            return themed(lineOf(state))
        case 'rangeMark': {
            if (state === 'selected') return themed('.cm-lintRange-active')
            const classes = themeClasses(`.cm-lintRange-${state}`)
            return {
                layers: [classes],
                on: [],
                mark: classes
                    .split(' ')
                    .find((one) => one.startsWith('mark-'))
                    ?.replace('mark-', 'text-'),
            }
        }
        case 'lintDot':
            return themed(`.cm-lint-marker-${state}`)
        case 'tooltip':
            return state === 'rest' ? themed('.cm-tooltip') : themed('.cm-tooltip', `.cm-diagnostic-${state}`)
        case 'completion':
            return state === 'selected'
                ? themed('.cm-tooltip', COMPLETION_ROW, `${COMPLETION_ROW}[aria-selected]`)
                : themed('.cm-tooltip', COMPLETION_ROW)
        case 'foldGutter':
            return state === 'hover' ? themed('.cm-gutters', '.cm-foldGutter .cm-gutterElement:hover') : themed('.cm-gutters')
        case 'foldPlaceholder':
            return themed('.cm-foldPlaceholder')
        case 'searchPanel':
            return themed('.cm-panels', '.cm-panels-top')
        case 'bracket':
            return themed('.cm-bracket-0')
        case 'indentGuide':
            return themed('.cm-indent-guides')
        case 'placeholder':
            return themed('.cm-placeholder')
        case 'wikiLink':
            return themed('&.cm-follow-held .cm-wikiLink')
        default:
            return undefined
    }
}

/**
 * A code editor drawn in the page with the props, its document `job: nightly-export` unless given, and
 * the keys pressed in turn in its text (each a key and what is held with it), handed to `look` with
 * what it said (`change:<document>`, `run:<document>`) and the editor's box.
 */
function editorHears<T>(
    props: Partial<CodeEditorProps>,
    keys: [string, KeyboardEventInit?][],
    look: (said: string[], box: HTMLElement, events: (KeyboardEvent | undefined)[]) => T,
): T {
    const said: string[] = []
    const all = {
        label: 'Definition',
        value: EDITED,
        onValueChange: (value: string) => said.push(`change:${value}`),
        ...props,
    }
    return live(createElement(CodeEditor, all), (box) => {
        const events = keys.map(([key, init]) => press(box.querySelector('.cm-content'), key, init))
        return look(said, box, events)
    })
}

/**
 * What an empty editor offering three jobs, which it lists in alphabetical order, says as Ctrl+Space
 * opens its completion list and each key is pressed in turn after: the list `open` on its chosen
 * row, then that row or `shut` after each press, then what it changed.
 */
function completes(keys: [string, KeyboardEventInit?][]): Promise<string> {
    const said: string[] = []
    const props = {
        label: 'Definition',
        value: '',
        onValueChange: (value: string) => said.push(`change:${value}`),
        completions: [{ label: 'nightly-export' }, { label: 'sync-inventory' }, { label: 'send-digest' }],
    }
    return liveWaiting(createElement(CodeEditor, props), async (box) => {
        const content = box.querySelector('.cm-content')
        const chosen = () => document.querySelector('.cm-tooltip-autocomplete [aria-selected="true"]')?.textContent ?? undefined
        const seen: string[] = []
        press(content, ' ', { ctrlKey: true })
        if (!(await until(() => chosen() !== undefined))) return 'never opened'
        seen.push(`open ${String(chosen())}`)
        // CodeMirror takes no key that moves or puts in until the list has been open its interaction delay.
        await act(() => new Promise((done) => setTimeout(done, 100)))
        for (const [key, init] of keys) {
            press(content, key, init)
            // The list is drawn again on the next frame.
            await act(() => new Promise((done) => setTimeout(done, 20)))
            const now = chosen()
            seen.push(now === undefined ? 'shut' : now)
        }
        return [...seen, ...said].join(' ')
    })
}

/** The selection of the editor drawn in a box, as `anchor-head`. */
const selectionIn = (box: HTMLElement) => {
    const editor = box.querySelector<HTMLElement>('.cm-editor')
    const main = editor === null ? undefined : EditorView.findFromDOM(editor)?.state.selection.main
    return main === undefined ? 'none' : `${String(main.anchor)}-${String(main.head)}`
}

/** Whether CodeMirror's standard keymap, which the editor installs whole, extends the selection on Shift with each key. */
const shiftSelects = (keys: string[]) =>
    /\.\.\.defaultKeymap\b/.test(CODE_EDITOR) &&
    keys.every((key) => defaultKeymap.some((binding) => binding.key === key && binding.shift !== undefined))

/**
 * What the editor's find bar does, opened on Mod+F over `job: nightly-export, sync-inventory` with
 * the query `-` typed in: the selection after each key pressed in the field it names (the query's,
 * `search`, or `replace`), and what the editor said.
 */
function findBarHears(keys: ['search' | 'replace', string, KeyboardEventInit?][], replace = ''): string {
    return editorHears({ search: true, value: 'job: nightly-export, sync-inventory' }, [['f', { ctrlKey: true }]], (said, box) => {
        const query = box.querySelector<HTMLInputElement>('.cm-search input[name="search"]')
        const replacement = box.querySelector<HTMLInputElement>('.cm-search input[name="replace"]')
        if (query === null || replacement === null) return 'no find bar'
        // The bar reads its fields on change.
        for (const [input, text] of [
            [query, '-'],
            [replacement, replace],
        ] as const) {
            type(input, text)
            act(() => {
                input.dispatchEvent(new Event('change', { bubbles: true }))
            })
        }
        const seen = keys.map(([field, key, init]) => {
            // The bar reads Enter by its key code.
            press(field === 'search' ? query : replacement, key, key === 'Enter' ? { keyCode: 13, ...init } : init)
            return selectionIn(box)
        })
        return [...seen, ...said].join(' ')
    })
}

/** The document `editorHears` draws unless given one. */
const EDITED = 'job: nightly-export'

/** A key the editor binds through a CodeMirror keymap it installs: the keymap's name in its source. */
const installs = (keymapName: string, when: RegExp) => () =>
    new RegExp(`keymap\\.of\\(\\[?[^\\n]*\\b${keymapName}\\b`).test(CODE_EDITOR) && when.test(CODE_EDITOR)
        ? true
        : `${keymapName} is not installed as the spec says`

/**
 * Whether folding binds each pair of keys, a key that folds and one that unfolds: in a JSON editor
 * with folding, the first folds its object at the caret and the second opens it again.
 */
const foldsOn =
    (...pairs: [string, KeyboardEventInit][][]) =>
    (): true | string => {
        const missing = pairs.flatMap(([fold, unfold]) =>
            editorHears({ language: 'json', folding: true, value: '{\n  "job": "nightly-export"\n}' }, [], (_, box) => {
                const folds = () => box.querySelectorAll('.cm-foldPlaceholder').length
                const content = box.querySelector('.cm-content')
                press(content, ...fold)
                const shut = folds()
                press(content, ...unfold)
                return shut === 1 && folds() === 0 ? [] : [`${fold[0]} ${unfold[0]}`]
            }),
        )
        return missing.length === 0 ? true : `folding does not bind ${missing.join(', ')}`
    }

/** Says a schema issue of a kind as the words do, from a sample's values. */
const sayKind = (kind: string) => (_: never, fill: Record<string, string | number>) => {
    // A counted rule (a length, a number of items) says its count; a bound says its limit.
    const limit = Number(/^(min|max)(Length|Items)$/.test(kind) ? fill.count : fill.limit)
    const issues: Record<string, object> = {
        required: { kind: 'required', path: ['job', String(fill.property)] },
        additional: { kind: 'additional', property: String(fill.property) },
        type: { kind: 'type', expected: String(fill.expected) },
        enum: {
            kind: 'enum',
            values: String(fill.values)
                .split(', ')
                .map((one) => JSON.parse(one) as unknown),
        },
        const: {
            kind: 'const',
            value: JSON.parse(String(fill.value)) as unknown,
        },
        minimum: { kind: 'minimum', limit, exclusive: false },
        exclusiveMinimum: { kind: 'minimum', limit, exclusive: true },
        maximum: { kind: 'maximum', limit, exclusive: false },
        exclusiveMaximum: { kind: 'maximum', limit, exclusive: true },
        minLength: { kind: 'minLength', limit },
        maxLength: { kind: 'maxLength', limit },
        pattern: { kind: 'pattern', pattern: String(fill.pattern) },
        format: { kind: 'format', format: String(fill.format) },
        minItems: { kind: 'minItems', limit },
        maxItems: { kind: 'maxItems', limit },
        uniqueItems: { kind: 'uniqueItems' },
        deprecated: { kind: 'deprecated' },
        unchecked: { kind: 'unchecked', reason: String(fill.reason) },
        other: {
            kind: 'other',
            keyword: 'minLength',
            message: String(fill.message),
        },
    }
    return sayIssue(SCHEMA_WORDS, {
        path: [],
        tone: 'critical',
        ...issues[kind],
    } as unknown as Parameters<typeof sayIssue>[1])
}
const ISSUE_KINDS = [
    'required',
    'additional',
    'type',
    'enum',
    'const',
    'minimum',
    'exclusiveMinimum',
    'maximum',
    'exclusiveMaximum',
    'minLength',
    'maxLength',
    'pattern',
    'format',
    'minItems',
    'maxItems',
    'uniqueItems',
    'deprecated',
    'unchecked',
    'other',
]

/** A prop's values where its type is a union of strings and maybe boolean: the strings, and true and false. */
const withBoolean = (text: string, props: string, prop: string) => {
    const declared = new RegExp(`\\n\\s+${prop}\\?: ([^\\n]+)`).exec(text.slice(text.indexOf(`export interface ${props}`)))?.[1] ?? ''
    return [...(/\bboolean\b/.test(declared) ? ['true', 'false'] : []), ...propValues(text, props, prop)]
}

const CODE_EDITOR_ADAPTER: Adapter = {
    wordObjects: { SCHEMA_WORDS, CODE_EDITOR_WORDS },
    complete: ['SCHEMA_WORDS', 'CODE_EDITOR_WORDS'],
    words: {
        leave: 'CODE_EDITOR_WORDS.leave',
        ...Object.fromEntries(
            ISSUE_KINDS.map((kind) => [
                `issue.${kind}`,
                [`SCHEMA_WORDS.${kind === 'deprecated' ? 'deprecatedKey' : kind}`, sayKind(kind)] as WordSource,
            ]),
        ),
        // The slot is the language's name as said (JSON); the function takes the language (json).
        syntax: [
            'SCHEMA_WORDS.syntax',
            (said: (language: 'json' | 'yaml') => string, fill) => said(String(fill.language).toLowerCase() as 'json'),
        ],
        deprecated: 'SCHEMA_WORDS.deprecated',
    },
    options: {
        language: (() => {
            const named = /type BuiltInLanguage = ([^\n]+)/.exec(CODE_EDITOR)?.[1] ?? ''
            return [...named.matchAll(/'([^']+)'/g)].map((match) => match[1])
        })(),
        variant: propValues(CODE_EDITOR, 'CodeEditorProps', 'variant'),
        size: propValues(CODE_EDITOR, 'CodeEditorProps', 'size'),
        activeLine: withBoolean(CODE_EDITOR, 'CodeEditorProps', 'activeLine'),
        yamlVersion: propValues(CODE_EDITOR, 'CodeEditorProps', 'yamlVersion'),
    },
    size: (size, key) => {
        const { field, line } = CODE_EDITORS()
        if (size === 'field') return pieceWhere(editorBox(field))
        if (size === 'line') return pieceWhere(editorBox(line))
        if (size === 'sm' || size === 'md' || size === 'lg') {
            const sized = /const SIZES = \{([\s\S]*?)\n\}/.exec(CODE_EDITOR)?.[1] ?? ''
            const font = new RegExp(`${size}: EditorView\\.theme\\(\\{ '&': \\{ fontSize: 'var\\(--text-([a-z0-9-]+)\\)' \\}`).exec(
                sized,
            )?.[1]
            return font === undefined ? undefined : { layers: [`text-${font}`], on: [] }
        }
        const read: Record<string, Where> = {
            text: themed('.cm-content', '.cm-line'),
            gutter: themed('.cm-lineNumbers .cm-gutterElement'),
            lintDot: key === 'icon' ? { ...themed('.cm-lint-marker-error'), on: SIZE_ON.icon } : themed('.cm-gutter-lint'),
            tooltip: themed('.cm-tooltip', '.cm-tooltip-hover .cm-hover'),
            completion: themed(COMPLETION_ROW),
            foldPlaceholder: themed('.cm-foldPlaceholder'),
            searchPanel: themed('.cm-panels', '.cm-panel.cm-search'),
        }
        return read[size]
    },
    paint: (_, name, state) => editorPiece(name, state),
    effect: () => skip('the code editor states no effects'),
    keys: {
        'Mod+Enter (onRun)': () => {
            const ran: string[] = []
            const onRun = (value: string) => void ran.push(`run:${value}`)
            // CodeMirror reads Mod (Ctrl here, not a Mac) when it loads; without onRun the key is its own, a new line.
            const kept = editorHears({ onRun }, [['Enter', { ctrlKey: true }]], (said) => said.length === 0)
            const free = editorHears({}, [['Enter', { ctrlKey: true }]], (said) => said.length === 1)
            return kept && free && ran.join(' ') === 'run:job: nightly-export' ? true : 'Mod-Enter is not bound with onRun'
        },
        'Enter (variant line, with onRun)': () => {
            const ran: string[] = []
            const onRun = (value: string) => void ran.push(`run:${value}`)
            // A line runs on Enter and never breaks; a field breaks its line and runs nothing.
            const line = editorHears({ variant: 'line', onRun }, [['Enter']], (said) => said.join(' '))
            const held = editorHears(
                { variant: 'line' },
                [['Enter']],
                (said, _, [event]) => event?.defaultPrevented === true && said.length === 0,
            )
            const field = editorHears({ onRun }, [['Enter']], (said) => said.length)
            return line === '' && held && field === 1 && ran.join(' ') === 'run:job: nightly-export'
                ? true
                : 'Enter does not run in the line variant'
        },
        'Tab, Shift+Tab (variant line)': () => {
            const line = editorHears(
                { variant: 'line' },
                [['Tab'], ['Tab', { shiftKey: true }]],
                (said, box, events) =>
                    said.length === 0 &&
                    events.every((event) => event?.defaultPrevented !== true) &&
                    box.querySelector('.cm-content')?.getAttribute('aria-describedby') === null,
            )
            return line ? true : 'Tab is held, or a leave hint said, in the line variant'
        },
        'Tab, Shift+Tab (the editor has focus, is not read only, and is not variant line)': () => {
            const indents = editorHears({}, [['Tab'], ['Tab', { shiftKey: true }]], (said) => said)
            const readOnly = editorHears(
                { readOnly: true },
                [['Tab']],
                (said, _, [event]) => said.length === 0 && event?.defaultPrevented !== true,
            )
            return indents.length === 2 && indents[0] !== `change:${EDITED}` && indents[1] === `change:${EDITED}` && readOnly
                ? true
                : 'indentWithTab is not installed as the spec says'
        },
        'Mod+Z, Mod+Y, Mod+Shift+Z (the editor has focus)': () => {
            const undo: [string, KeyboardEventInit] = ['z', { ctrlKey: true }]
            // CodeMirror binds Mod+Shift+Z on a Mac and on Linux only, by the platform it reads when it loads, which here is neither.
            const steps = editorHears({}, [['Tab'], undo, ['y', { ctrlKey: true }], undo], (said) =>
                said.map((one) => (one === `change:${EDITED}` ? 'back' : 'on')).join(' '),
            )
            return steps === 'on back on back' ? true : 'historyKeymap is not installed as the spec says'
        },
        'Ctrl+Space (the editor has focus)': async () =>
            (await completes([])) === 'open nightly-export' ? true : 'completionKeymap is not installed as the spec says',
        'ArrowDown, ArrowUp, PageDown, PageUp (the completion list is open)': async () =>
            // A page is as many rows as the list's height holds, which happy-dom does not lay out: the arrows are pressed.
            (await completes([['ArrowDown'], ['ArrowDown'], ['ArrowUp']])) === 'open nightly-export send-digest sync-inventory send-digest'
                ? true
                : 'completionKeymap is not installed as the spec says',
        'Enter (the completion list is open)': async () =>
            (await completes([['ArrowDown'], ['Enter']])) === 'open nightly-export send-digest shut change:send-digest'
                ? true
                : 'completionKeymap is not installed as the spec says',
        'Escape (the completion list is open)': async () =>
            (await completes([['Escape']])) === 'open nightly-export shut' ? true : 'completionKeymap is not installed as the spec says',
        "Tab, Shift+Tab (a snippet's fields are active)": () =>
            /import \{[^}]*\bsnippet\b[^}]*\} from '@codemirror\/autocomplete'/.test(source('components/code/schema.ts'))
                ? true
                : 'no snippet put in by the schema completion',
        'Shift+ArrowLeft, Shift+ArrowRight, Shift+ArrowUp, Shift+ArrowDown, Shift+Home, Shift+End, Shift+PageUp, Shift+PageDown, Mod+Shift+Home, Mod+Shift+End (the editor has focus)':
            () => {
                const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Mod-Home', 'Mod-End']
                // Two characters taken on Shift and the right arrow, then to the end on Mod+Shift+End and one back.
                const steps = editorHears(
                    {},
                    [
                        ['ArrowRight', { shiftKey: true }],
                        ['ArrowRight', { shiftKey: true }],
                    ],
                    (_, box) => {
                        const two = selectionIn(box)
                        press(box.querySelector('.cm-content'), 'End', { ctrlKey: true, shiftKey: true })
                        const end = selectionIn(box)
                        press(box.querySelector('.cm-content'), 'ArrowLeft', { shiftKey: true })
                        return `${two} ${end} ${selectionIn(box)}`
                    },
                )
                return shiftSelects(keys) && steps === '0-2 0-19 0-18' ? true : `Shift with the keys selected ${steps}`
            },
        'Mod+A (the editor has focus)': () => {
            const selected = editorHears({}, [['a', { ctrlKey: true }]], (_, box) => selectionIn(box))
            return selected === '0-19' ? true : `Mod+A selected ${selected}`
        },
        'Alt+L (the editor has focus)': () => {
            const selected = editorHears({ value: 'job: nightly-export\nstep: fetch' }, [['l', { altKey: true }]], (_, box) =>
                selectionIn(box),
            )
            // selectLine takes the line and its break; CodeMirror binds Ctrl+L in its place on a Mac.
            return selected === '0-20' && defaultKeymap.some((binding) => binding.key === 'Alt-l' && binding.mac === 'Ctrl-l')
                ? true
                : `Alt+L selected ${selected}`
        },
        'Mod+C, Mod+X, Mod+V (the editor has focus (cut and paste: not read only))': () =>
            // The browser's own copy, cut and paste events, which CodeMirror's view takes; a read-only document takes no cut or paste.
            /EditorState\.readOnly\.of\(readOnly\)/.test(CODE_EDITOR) ? true : 'a read-only editor still takes cut and paste',
        "Enter, Shift+Enter (the find bar's query field has focus)": () => {
            const steps = findBarHears([
                ['search', 'Enter'],
                ['search', 'Enter'],
                ['search', 'Enter', { shiftKey: true }],
            ])
            return steps === '12-13 25-26 12-13' ? true : `Enter and Shift+Enter in the query went to ${steps}`
        },
        "Enter (the find bar's replace field has focus)": () => {
            // The first match found from the query, then replaced from the replace field, which goes on to the next.
            const steps = findBarHears(
                [
                    ['search', 'Enter'],
                    ['replace', 'Enter'],
                ],
                '_',
            )
            return steps === '12-13 25-26 change:job: nightly_export, sync-inventory' ? true : `Enter in the replace field did ${steps}`
        },
        'Tab, Shift+Tab (the find bar has focus)': () =>
            editorHears({ search: true }, [['f', { ctrlKey: true }]], (_, box) => {
                const bar = box.querySelector('.cm-search')
                const scroller = box.querySelector('.cm-scroller')
                const controls = [...(bar?.querySelectorAll<HTMLElement>('input, button') ?? [])]
                // The bar's controls are the browser's own stops in their order, and the bar stands before the text.
                const before =
                    bar !== null && scroller !== null && (bar.compareDocumentPosition(scroller) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
                return controls.length > 0 && controls.every((control) => control.tabIndex >= 0) && before
                    ? true
                    : 'the find bar is out of the tab order, or follows the text'
            }),
        'Mod+F (search)': installs('searchKeymap', /searchPanel\(/),
        'F3, Mod+G, Shift+F3, Mod+Shift+G (search)': installs('searchKeymap', /searchPanel\(/),
        'Escape (the find bar has focus)': installs('searchKeymap', /searchPanel\(/),
        'Mod+D, Mod+Shift+L, Mod+Alt+G (search)': installs('searchKeymap', /searchPanel\(/),
        'Ctrl+Shift+[, Ctrl+Shift+] (folding)': foldsOn([
            ['{', { ctrlKey: true, shiftKey: true, keyCode: 219 }],
            ['}', { ctrlKey: true, shiftKey: true, keyCode: 221 }],
        ]),
        'Ctrl+Alt+[, Ctrl+Alt+] (folding)': foldsOn([
            ['[', { ctrlKey: true, altKey: true, keyCode: 219 }],
            [']', { ctrlKey: true, altKey: true, keyCode: 221 }],
        ]),
        'Mod+., Mod+Shift+. (folding)': foldsOn([
            ['.', { ctrlKey: true }],
            ['>', { ctrlKey: true, shiftKey: true, keyCode: 190 }],
        ]),
        'Mod+Alt+., Mod+Alt+Shift+. (folding)': foldsOn([
            ['.', { ctrlKey: true, altKey: true, keyCode: 190 }],
            ['>', { ctrlKey: true, altKey: true, shiftKey: true, keyCode: 190 }],
        ]),
        'Mod+Click (markdown with onFollowLink)': () =>
            editorHears({ language: 'markdown', value: 'See [[harbor]]', onFollowLink: noop }, [], (_, box) => {
                const editor = box.querySelector('.cm-editor')
                const held = () => editor?.classList.contains('cm-follow-held') === true
                press(box.querySelector('.cm-content'), 'Control', { ctrlKey: true })
                const down = held()
                act(() => {
                    box.querySelector('.cm-content')?.dispatchEvent(new KeyboardEvent('keyup', { key: 'Control', bubbles: true }))
                })
                return down && !held()
            })
                ? true
                : 'no link followed on Mod and a click',
    },
    more: () =>
        layoutChecks('code-editor', {
            large: () => /export const LARGE_DOCUMENT = ([\d_]+)\b/.exec(CODE_EDITOR)?.[1].replace(/_/g, ''),
            hoverWait: () => numberIn(CODE_EDITOR, /hoverTooltip\(describe, \{ hoverTime: (\d+) \}\)/),
            lintWait: () => numberIn(CODE_EDITOR, /linter\([^\n]*\{ delay: (\d+) \}\)/),
            resolveWait: () => numberIn(CODE_EDITOR, /const RESOLVE_PAUSE = (\d+)\b/),
        }),
}

// Date field

const DATE_FIELD = source('components/DateField.tsx')
const PICKERS = source('components/pickers.tsx')
const CALENDAR = source('components/ui/calendar.tsx')
const DAY_PICK = source('components/day-pick.tsx')
/**
 * Whether a date or time field drawn in the page, held closed, asks to open its picker on Alt and
 * Down in its input, and not on Down alone.
 */
function opensOnAltDown<P extends object>(field: ComponentType<P>, props: P): boolean {
    const asked: boolean[] = []
    const held = { ...props, open: false, onOpenChange: (open: boolean) => asked.push(open) }
    live(createElement(field, held), (box) => {
        press(box.querySelector('input'), 'ArrowDown')
        press(box.querySelector('input'), 'ArrowDown', { altKey: true })
    })
    return asked.join() === 'true'
}
/**
 * What a field held open from outside says when the button `option` finds in its popup is pressed,
 * once the popup has drawn it: `value <value>` and `open <open>`, in order.
 */
function pickedFrom<P extends object>(
    field: ComponentType<P>,
    props: Partial<P>,
    option: () => HTMLElement | null | undefined,
): Promise<string> {
    const said: string[] = []
    const held = {
        ...props,
        open: true,
        onOpenChange: (open: boolean) => said.push(`open ${String(open)}`),
        onValueChange: (value: string | null) => said.push(`value ${String(value)}`),
    } as unknown as P
    return liveWaiting(createElement(field, held), async () => {
        if (!(await until(() => option() != null))) return 'nothing to pick'
        act(() => option()?.click())
        return said.join(' ')
    })
}
const dateField = (props: Partial<Parameters<typeof DateField>[0]> = {}) =>
    draw(DateField, {
        id: 'first-run',
        label: 'First run',
        value: '2026-11-09',
        onValueChange: noop,
        ...props,
    })
const DATE_FIELDS = once(() => ({
    plain: dateField(),
    disabled: dateField({ disabled: true }),
    invalid: dateField({ error: 'Pick a later day' }),
    warning: dateField({ issues: [{ tone: 'warning', text: 'A Sunday' }] }),
}))
const dateFrame = (elements: El[]) => elements.find((element) => classesOf(element).includes('h-(--density-control)'))
const DATE_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-within'],
    keyFocus: ['focus-visible'],
    open: ['data-popup-open'],
    'invalid+focus': ['focus-within'],
    'warning+focus': ['focus-within'],
}
/** The calendar's day button, chosen (`selected-single`) or focused. */
const DAY_BUTTON = literalAfter(CALENDAR, 'function CalendarDayButton(', 'className={cn(')
/** The calendar's own classes for a kind of day (`today`, `disabled`), from its class names. */
const dayClasses = (kind: string) => literalAfter(CALENDAR, `${kind}: cn(`)
/** A day's size: the cell size the calendar sets, as a class of that many spacing steps. */
const CELL = /\[--cell-size:--spacing\((\d+)\)\]/.exec(literalAfter(CALENDAR, 'className={cn('))?.[1]
/** The calendar in its popover, which a server drawing leaves closed: its classes from the sources. */
const CALENDAR_BOX = [
    POPUP_LOOK,
    literalAfter(source('components/ui/popover.tsx'), 'data-slot="popover-content"'),
    literalAfter(PICKERS, '<PopoverContent', 'className={cn('),
]

const DATE_FIELD_ADAPTER: Adapter = {
    wordObjects: { DATE_FIELD_WORDS },
    complete: ['DATE_FIELD_WORDS'],
    words: {
        required: 'DATE_FIELD_WORDS.required',
        issueCritical: 'DATE_FIELD_WORDS.issueCritical',
        issueWarning: 'DATE_FIELD_WORDS.issueWarning',
        errors: [
            'IssueCount.errors',
            (_: never, fill) => draw(IssueCount, { critical: Number(fill.count), list: [] })[0]?.attrs['aria-label'] ?? '',
        ],
        warnings: [
            'IssueCount.warnings',
            (_: never, fill) =>
                draw(IssueCount, {
                    critical: 0,
                    warning: Number(fill.count),
                    list: [],
                })[0]?.attrs['aria-label'] ?? '',
        ],
        unreadable: 'DATE_FIELD_WORDS.unreadable',
        example: ['DATE_FIELD_WORDS.example', (said: (sample: string) => string, fill) => said(String(fill.sample))],
        under: ['DATE_FIELD_WORDS.under', (said: (min: string) => string, fill) => said(String(fill.min))],
        over: ['DATE_FIELD_WORDS.over', (said: (max: string) => string, fill) => said(String(fill.max))],
        use: ['DATE_FIELD_WORDS.use', (said: (bound: string) => string, fill) => said(String(fill.bound))],
        pick: 'DATE_FIELD_WORDS.pick',
        clear: 'DATE_FIELD_WORDS.clear',
    },
    options: {
        weekStartsOn: [...(/\n\s+weekStartsOn\?: ([^\n]+)/.exec(DATE_FIELD)?.[1] ?? '').matchAll(/\b(\d)\b/g)].map((match) => match[1]),
        valueAs: propValues(DATE_FIELD, 'DateFieldProps', 'valueAs'),
        issuePlacement: propValues(source('components/Field.tsx'), 'FieldProps', 'issuePlacement'),
    },
    size: (size, key) => {
        const { plain } = DATE_FIELDS()
        if (size === 'control') return pieceWhere(dateFrame(plain))
        if (size === 'frameButton') {
            const clear = byLabel(plain, DATE_FIELD_WORDS.clear)
            return key === 'icon' ? pieceWhere(iconOf(plain, clear)) : pieceWhere(clear)
        }
        if (size === 'calendar') return { layers: [literalAfter(CALENDAR, 'className={cn(')], on: [] }
        if (size === 'day') return CELL === undefined ? undefined : { layers: [`size-${CELL}`], on: [] }
        return undefined
    },
    paint: (_, name, state) => {
        const { plain, disabled, invalid, warning } = DATE_FIELDS()
        const on = state.split('+').flatMap((one) => DATE_ON[one] ?? [])
        if (name === 'control') {
            const drawn = state.startsWith('invalid')
                ? invalid
                : state.startsWith('warning')
                  ? warning
                  : state === 'disabled'
                    ? disabled
                    : plain
            return pieceWhere(dateFrame(drawn), state.endsWith('focus') ? ['focus-within'] : on)
        }
        if (name === 'clear') return pieceWhere(byLabel(plain, DATE_FIELD_WORDS.clear), on)
        if (name === 'pick') return pieceWhere(byLabel(plain, DATE_FIELD_WORDS.pick), on)
        if (name === 'calendar') return { layers: CALENDAR_BOX, on: [] }
        if (name === 'day') {
            if (state === 'chosen') return { layers: [DAY_BUTTON], on: ['data-[selected-single=true]'] }
            if (state === 'dayFocus') return { layers: [DAY_BUTTON], on: ['group-data-[focused=true]/day'] }
            if (state === 'today') return { layers: [dayClasses('today')], on: [] }
            if (state === 'shut') return { layers: [dayClasses('disabled')], on: [] }
        }
        return undefined
    },
    effect: (state) => {
        const { plain, disabled, invalid, warning } = DATE_FIELDS()
        if (state === 'focus') return pieceWhere(dateFrame(plain), ['focus-within'])
        if (state === 'invalid+focus') return pieceWhere(dateFrame(invalid), ['focus-within'])
        if (state === 'warning+focus') return pieceWhere(dateFrame(warning), ['focus-within'])
        if (state === 'disabled') return pieceWhere(dateFrame(disabled))
        return undefined
    },
    keys: {
        Tab: () => {
            const { plain } = DATE_FIELDS()
            const input = plain.find((element) => element.tag === 'input')
            const clear = byLabel(plain, DATE_FIELD_WORDS.clear)
            const pick = byLabel(plain, DATE_FIELD_WORDS.pick)
            return focusable(input) && focusable(clear) && focusable(pick)
                ? true
                : 'the input, the clear or the pick button is out of the tab order'
        },
        'Alt+ArrowDown (the input has focus and the field can be changed)': () =>
            opensOnAltDown(DateField, { id: 'first-run', label: 'First run', value: '2026-11-09', onValueChange: noop })
                ? true
                : 'Alt+ArrowDown does not open the calendar',
        'Enter, Space (the pick or the clear button has focus)': () => {
            const { plain } = DATE_FIELDS()
            return byLabel(plain, DATE_FIELD_WORDS.clear)?.tag === 'button' && byLabel(plain, DATE_FIELD_WORDS.pick)?.tag === 'button'
                ? true
                : 'the clear or the pick button is not a native button'
        },
        'ArrowLeft, ArrowRight, ArrowUp, ArrowDown (the calendar is open)': skip(
            "react-day-picker's grid moves by these keys in a browser; the server draws the calendar closed",
        ),
        'PageUp, PageDown (the calendar is open)': skip("react-day-picker's grid moves by these keys in a browser"),
        'Home, End (the calendar is open)': skip("react-day-picker's grid moves by these keys in a browser"),
        'Enter, Space (the calendar is open)': async () =>
            (await pickedFrom(DateField, { id: 'first-run', label: 'First run', value: '2026-11-09', today: '2026-11-09' }, () =>
                document.querySelector<HTMLElement>('button[data-day][aria-label*="November 12th"]'),
            )) === 'value 2026-11-12 open false'
                ? true
                : 'picking a day does not close the calendar',
        'Escape (the calendar is open)': BASE_UI('Popover', 'closes on Escape and puts focus back on its trigger'),
    },
    more: () =>
        layoutChecks('date-field', {
            calendarLoading: () => numberIn(DAY_PICK, /flex h-72 w-(\d+) items-center/, 'step'),
        }),
}

// Side panel

const SIDE_PANEL = source('components/SidePanel.tsx')
const PANEL_TABS = [
    {
        id: 'details',
        label: 'Details',
        content: createElement('p', {}, 'run-4821'),
    },
    {
        id: 'log',
        label: 'Log',
        content: createElement('p', {}, 'fetched 1,204 records'),
    },
    {
        id: 'outputs',
        label: 'Outputs',
        content: createElement('p', {}, 'exports/harbor'),
    },
]
const SIDE_PANELS = once(() => ({
    tabbed: draw(SidePanel, { tabs: PANEL_TABS, defaultActive: 'log' }),
    titled: draw(SidePanel, { tabs: PANEL_TABS.slice(0, 1) }),
    section: draw(PanelSection, {
        title: 'Run',
        actions: createElement('button', { type: 'button' }, 'Clear'),
        children: 'nightly-export',
    }),
}))
/** The ink the shell's frame sets around its panel, which sets none of its own. */
const SHELL_INK = /className="group\/shell relative flex [^"]*\b(text-foreground)\b/.exec(SHELL)?.[1] ?? ''
/**
 * The tab that has the focus after each key is pressed in turn on the focused tab of a side panel
 * showing its first tab, and the tab shown after them all.
 */
const tabsReached = (keys: string[]) =>
    liveWaiting(createElement(SidePanel, { tabs: PANEL_TABS, defaultActive: 'details' }), async (box) => {
        const tabs = () => [...box.querySelectorAll<HTMLElement>('[role="tab"]')]
        act(() => tabs()[0]?.focus())
        const reached: string[] = []
        for (const key of keys) {
            // Base UI moves the focus a microtask after the key.
            await pressWaiting(document.activeElement, key)
            reached.push(document.activeElement?.getAttribute('role') === 'tab' ? String(document.activeElement.textContent) : 'away')
        }
        const shown = tabs().find((tab) => tab.getAttribute('aria-selected') === 'true')?.textContent
        return `${reached.join(' ')}, ${String(shown)} shown`
    })
const panelTab = (elements: El[], label: string) => elements.find((element) => element.attrs.role === 'tab' && element.text === label)
/** Each piece of a side panel, by its name in the spec. */
const sidePanelPieces = (): Record<string, El | undefined> => {
    const { tabbed, titled, section } = SIDE_PANELS()
    const edge = tabbed.find((element) => element.attrs.role === 'separator')
    const heading = byTag(section, 'h3')
    const row = heading?.parent
    return {
        panel: byTag(tabbed, 'aside'),
        edge,
        line: edge === undefined ? undefined : tabbed.find((element) => element.parent === edge),
        head: tabbed.find((element) => classesOf(element).split(' ').includes('h-shell-top')),
        title: byTag(titled, 'h2'),
        tabs: tabbed.find((element) => element.attrs.role === 'tablist'),
        tab: panelTab(tabbed, 'Details'),
        shown: panelTab(tabbed, 'Log'),
        section: byTag(section, 'section'),
        heading,
        headingRow: row,
        sectionActions: row === undefined ? undefined : section.find((element) => element.parent === row && element.tag === 'div'),
    }
}

const SIDE_PANEL_ADAPTER: Adapter = {
    wordObjects: { SIDE_PANEL_WORDS },
    complete: ['SIDE_PANEL_WORDS'],
    words: { resize: 'SIDE_PANEL_WORDS.resize' },
    options: { soleTab: propValues(SIDE_PANEL, 'SidePanelProps', 'soleTab'), side: propValues(SIDE_PANEL, 'SidePanelProps', 'side') },
    size: (size) => pieceWhere(sidePanelPieces()[size]),
    paint: (_, name, state) => {
        const pieces = sidePanelPieces()
        if (name === 'title') {
            const where = pieceWhere(pieces.title)
            return where === undefined ? undefined : { ...where, around: [...(where.around ?? []), SHELL_INK] }
        }
        if (name === 'tab') return at(state === 'selected' ? pieces.shown : pieces.tab, state)
        if (name === 'edge') return at(pieces.line, state)
        return pieceWhere(pieces[name])
    },
    effect: () => skip('the side panel states no effects'),
    keys: {
        'ArrowLeft, ArrowRight, Home, End (a tab has focus)': async () =>
            (await tabsReached(['ArrowRight', 'End', 'ArrowRight', 'ArrowLeft', 'Home', 'ArrowRight'])) ===
            'Log Outputs Details Outputs Details Log, Details shown'
                ? true
                : "the tabs are not Base UI's tablist, which moves focus without showing a tab and wraps",
        'Enter, Space (a tab has focus)': () => (sidePanelPieces().tab?.tag === 'button' ? true : 'a tab is not a native button'),
        'Delete, Backspace (a closable tab has focus)': () =>
            /<PaneTabs[\s\S]*?onRemove=\{onRemove\}/.test(SIDE_PANEL) && /closable/.test(SIDE_PANEL)
                ? true
                : "the panel's tabs do not hand their closable tabs and onRemove to PaneTabs, which closes on Delete and Backspace",
        'ArrowLeft, ArrowRight, Home, End, Enter (the edge has focus)': () =>
            /<ResizeHandle[\s\S]*?onReset=\{held\.reset\}[\s\S]*?grows=\{left \? 1 : -1\}/.test(SIDE_PANEL) &&
            handleKeys() &&
            handleHears('ArrowLeft', { grows: -1 }) === '216'
                ? true
                : "the panel's edge misses an arrow, Home, End or Enter, or does not grow toward the start",
    },
    more: () => {
        const pieces = sidePanelPieces()
        return layoutChecks('side-panel', {
            defaultSize: () => numberIn(SIDE_PANEL, /rest: defaultSize \?\? width \?\? (\d+)/),
            minSize: () => numberIn(SIDE_PANEL, /minSize = (\d+)/),
            maxSize: () => numberIn(SIDE_PANEL, /maxSize = (\d+)/),
            resizeStep: handleStep,
            edgeLine: () => lengthOn(pieces.line, READ.width),
            headStart: () => lengthOn(pieces.head, READ.padStart),
            headEnd: () => numberIn(SIDE_PANEL, /sheet \|\| !toggled \? 'pr-\d+' : 'pr-(\d+)'/, 'step'),
            headEndSheet: () => numberIn(SIDE_PANEL, /sheet \|\| !toggled \? 'pr-(\d+)'/, 'step'),
            roomy: () => numberIn(SHELL, /const ROOMY = '\(min-width: (\d+)rem\)'/, 'rem'),
            columnEase: () => durationIn(SHELL, /transition-\[grid-template-columns\] duration-(\w+)/),
        })
    },
}

// Pane tabs

const PANE_TABS = source('components/PaneTabs.tsx')
const PANE_TAB_LIST = [
    { id: 'chat', label: 'Chat' },
    { id: 'hierarchy', label: 'Hierarchy' },
    { id: 'tweaks', label: 'Tweaks', closable: true },
]
/**
 * The tab that has the focus after each key is pressed in turn on a pane's first tab, the tab
 * shown after them all, and each tab closed.
 */
const paneTabsReached = (keys: string[]) => {
    const removed: string[] = []
    return liveWaiting(createElement(PaneTabs, { tabs: PANE_TAB_LIST, onRemove: (id: string) => removed.push(id) }), async (box) => {
        const tabs = () => [...box.querySelectorAll<HTMLElement>('[role="tab"]')]
        act(() => tabs()[0]?.focus())
        const reached: string[] = []
        for (const key of keys) {
            await pressWaiting(document.activeElement, key)
            reached.push(document.activeElement?.getAttribute('role') === 'tab' ? String(document.activeElement.textContent) : 'away')
        }
        const shown = tabs().find((tab) => tab.getAttribute('aria-selected') === 'true')?.textContent
        return `${reached.join(' ')}, ${String(shown)} shown${removed.length > 0 ? `, ${removed.join()} closed` : ''}`
    })
}

const PANE_TABS_SIZES = ['xs', 'sm', 'md'] as const

/** A strip of three tabs, the first shown, the last closable, a disabled one, with the add and more buttons: its pieces. */
function paneTabsPieces(props: Partial<Parameters<typeof PaneTabs>[0]> = {}) {
    const drawn = draw(PaneTabs, {
        tabs: [...PANE_TAB_LIST, { id: 'output', label: 'Output', disabled: true }],
        onRemove: () => {},
        onAdd: () => {},
        menu: 'menu',
        ...props,
    })
    const tabs = drawn.filter((element) => element.attrs.role === 'tab')
    const buttons = drawn.filter((element) => element.tag === 'button' && element.attrs.role !== 'tab')
    return {
        strip: bySlot(drawn, 'pane-tabs'),
        shown: tabs.find((element) => element.attrs['aria-selected'] === 'true'),
        tab: tabs.find((element) => element.attrs['aria-selected'] !== 'true' && element.attrs['aria-disabled'] !== 'true'),
        disabled: tabs.find((element) => element.attrs['aria-disabled'] === 'true'),
        close: buttons.find((element) => element.attrs['aria-label'] === PANE_TABS_WORDS.close('Tweaks')),
        add: buttons.find((element) => element.attrs['aria-label'] === PANE_TABS_WORDS.add),
        more: buttons.find((element) => element.attrs['aria-label'] === PANE_TABS_WORDS.menu),
    }
}

const PANE_TABS_ADAPTER: Adapter = {
    wordObjects: { PANE_TABS_WORDS },
    complete: ['PANE_TABS_WORDS'],
    words: {
        add: 'PANE_TABS_WORDS.add',
        menu: 'PANE_TABS_WORDS.menu',
        close: ['PANE_TABS_WORDS.close', (said: (label: string) => string, fill) => said(String(fill.label))],
    },
    options: {
        side: propValues(PANE_TABS, 'PaneTabsProps', 'side'),
        size: propValues(PANE_TABS, 'PaneTabsProps', 'size'),
    },
    size: (size, key) => {
        if (!(PANE_TABS_SIZES as readonly string[]).includes(size)) return undefined
        const pieces = paneTabsPieces({ size: size as (typeof PANE_TABS_SIZES)[number] })
        if (key === 'height') return pieceWhere(pieces.strip)
        if (key === 'text') return skip("the tab's size at 450, a plain size at a weight of its own: checked under more")
        // An icon-only tab's icon, drawn only once the labels are measured not to fit.
        if (key === 'icon') return { layers: [literalAfter(PANE_TABS, 'function IconFace', '<Icon aria-hidden className=')], on: [] }
        return pieceWhere(pieces.tab)
    },
    paint: (_, name, state) => {
        const pieces = paneTabsPieces()
        if (name === 'strip') return pieceWhere(pieces.strip)
        if (name === 'line') return pieceWhere(pieces.shown, ['after'])
        if (name === 'tab') {
            if (state === 'selected') return pieceWhere(pieces.shown)
            if (state === 'disabled') return pieceWhere(pieces.disabled)
            return pieceWhere(pieces.tab, state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : [])
        }
        const element = name === 'close' ? pieces.close : name === 'add' ? pieces.add : name === 'more' ? pieces.more : undefined
        return pieceWhere(element, state === 'hover' ? ['hover'] : [])
    },
    effect: (state) => (state === 'focus' ? pieceWhere(paneTabsPieces().tab, ['focus-visible']) : undefined),
    more: () => {
        const pieces = paneTabsPieces()
        const tablist = pieces.shown?.parent?.parent
        return [
            ...PANE_TABS_SIZES.map((size) =>
                check(
                    `sizes.${size}.text (at 450)`,
                    String(SPECS.get('pane-tabs')?.sizes?.[size]?.text),
                    ((found) => (found === undefined ? undefined : `text.${found}`))(
                        resolve([classesOf(paneTabsPieces({ size }).tab)], [], READ.size),
                    ),
                ),
            ),
            ...layoutChecks('pane-tabs', {
                stripInset: () => {
                    const start = lengthOn(pieces.strip, lengthOf('ps-'))
                    return start === lengthOn(pieces.strip, lengthOf('pe-')) ? start : undefined
                },
                tabGap: () => (tablist?.attrs.role === 'tablist' ? lengthOn(tablist, READ.gap) : undefined),
                lineHeight: () => resolve([classesOf(pieces.shown)], ['after'], READ.height),
                lineInset: () => resolve([classesOf(pieces.shown)], ['after'], lengthOf('inset-x-')),
                closeSize: () => lengthOn(pieces.close, READ.square),
            }),
        ]
    },
    keys: {
        'ArrowLeft, ArrowRight, Home, End (a tab has focus)': async () =>
            (await paneTabsReached(['ArrowRight', 'End', 'ArrowRight', 'ArrowLeft', 'Home', 'ArrowRight'])) ===
            'Hierarchy Tweaks Chat Tweaks Chat Hierarchy, Chat shown'
                ? true
                : "the tabs are not Base UI's tablist, which moves focus without showing a tab and wraps",
        'Enter, Space (a tab has focus)': () =>
            draw(PaneTabs, { tabs: PANE_TAB_LIST }).find((element) => element.attrs.role === 'tab')?.tag === 'button'
                ? true
                : 'a tab is not a native button',
        'Delete, Backspace (a closable tab has focus)': async () => {
            const said = await paneTabsReached(['End', 'Delete', 'Home', 'Delete'])
            return said === 'Tweaks Tweaks Chat Chat, Chat shown, tweaks closed' ? true : `Delete on the tabs gave ${said}`
        },
    },
}

// Dock layout

const DOCK_LAYOUT = source('components/DockLayout.tsx')
const DOCK_PANELS = [
    { id: 'hierarchy', title: 'Hierarchy', content: 'Pier scene' },
    { id: 'console', title: 'Console', content: 'Loaded' },
]
/** Whether a dock layout drawn with its bottom pane maximized gives the room back on Escape pressed on the page. */
const dockRestores = () =>
    liveWaiting(
        createElement(DockLayout, {
            panels: DOCK_PANELS,
            defaultValue: { left: { panels: ['hierarchy'] }, bottom: { panels: ['console'] }, maximized: 'bottom' },
        }),
        async (box) => {
            const root = () => box.querySelector('[data-slot="dock-layout"]')
            const before = root()?.getAttribute('data-maximized')
            await pressWaiting(document.body, 'Escape')
            return `${String(before)} then ${String(root()?.getAttribute('data-maximized') ?? 'none')}`
        },
    )

/** The classes a pane, a strip and an empty pane's edge take while a dragged tab is over them. */
const DOCK_OVER = literalAfter(DOCK_LAYOUT, 'function FoldedStrip', 'target.over && ')
/** An empty pane's edge at a side, drawn only while a tab is dragged: its classes, the left one's rule with them. */
const DOCK_EDGE = `${literalAfter(DOCK_LAYOUT, 'function DropEdge', 'className={cn(')} ${literalAfter(DOCK_LAYOUT, 'function DropEdge', "side === 'left' && ")}`
/** The line where a dragged tab lands, drawn only while one is over a tab. */
const DOCK_INSERT = literalAfter(DOCK_LAYOUT, 'data-slot="dock-layout-insert" className=')

/** A layout with its left pane open and its right pane folded to a strip: the workspace, the pane, the strip and a strip button. */
function dockPieces() {
    const drawn = draw(DockLayout, {
        panels: DOCK_PANELS,
        defaultValue: { left: { panels: ['hierarchy'] }, right: { panels: ['console'], folded: true } },
    })
    const strip = bySlot(drawn, 'dock-layout-strip')
    return {
        root: bySlot(drawn, 'dock-layout'),
        pane: bySlot(drawn, 'dock-layout-pane'),
        strip,
        stripButton: drawn.find((element) => element.tag === 'button' && strip !== undefined && within(element, strip)),
    }
}

const DOCK_LAYOUT_ADAPTER: Adapter = {
    wordObjects: { DOCK_LAYOUT_WORDS },
    complete: ['DOCK_LAYOUT_WORDS'],
    words: {
        left: 'DOCK_LAYOUT_WORDS.left',
        right: 'DOCK_LAYOUT_WORDS.right',
        bottom: 'DOCK_LAYOUT_WORDS.bottom',
        openLeft: 'DOCK_LAYOUT_WORDS.openLeft',
        openRight: 'DOCK_LAYOUT_WORDS.openRight',
        openBottom: 'DOCK_LAYOUT_WORDS.openBottom',
        fold: 'DOCK_LAYOUT_WORDS.fold',
        maximize: 'DOCK_LAYOUT_WORDS.maximize',
        restore: 'DOCK_LAYOUT_WORDS.restore',
        moveLeft: ['DOCK_LAYOUT_WORDS.moveLeft', (said: (panel: string) => string, fill) => said(String(fill.panel))],
        moveRight: ['DOCK_LAYOUT_WORDS.moveRight', (said: (panel: string) => string, fill) => said(String(fill.panel))],
        moveBottom: ['DOCK_LAYOUT_WORDS.moveBottom', (said: (panel: string) => string, fill) => said(String(fill.panel))],
        close: ['DOCK_LAYOUT_WORDS.close', (said: (panel: string) => string, fill) => said(String(fill.panel))],
        reopen: 'DOCK_LAYOUT_WORDS.reopen',
        noneClosed: 'DOCK_LAYOUT_WORDS.noneClosed',
        drop: 'DOCK_LAYOUT_WORDS.drop',
        resize: 'DOCK_LAYOUT_WORDS.resize',
    },
    options: {
        bottomSpan: [...(/export type DockBottomSpan = ([^\n]+)/.exec(DOCK_LAYOUT)?.[1].matchAll(/'(\w+)'/g) ?? [])].map(
            (match) => match[1],
        ),
    },
    more: () => {
        const pieces = dockPieces()
        return [
            check('options.bottomSpan.default', 'documents', /bottomSpan = '(\w+)'/.exec(DOCK_LAYOUT)?.[1]),
            ...layoutChecks('dock-layout', {
                paneLeft: () => String(DOCK_PANE_SIZE.left),
                paneRight: () => String(DOCK_PANE_SIZE.right),
                paneBottom: () => String(DOCK_PANE_SIZE.bottom),
                sideMin: () => (DOCK_PANE_MIN.left === DOCK_PANE_MIN.right ? String(DOCK_PANE_MIN.left) : undefined),
                bottomMin: () => String(DOCK_PANE_MIN.bottom),
                documentsMin: () => numberIn(DOCK_LAYOUT, /const DOCUMENTS_MIN = (\d+)/),
                stripInset: () => lengthOn(pieces.strip, READ.pad),
                dropEdge: () => {
                    // A side's edge is as wide as the bottom's is tall.
                    const sized = /function DropEdge[\s\S]*?across \? 'h-(\d+) [^']*' : 'w-(\d+)'/.exec(DOCK_LAYOUT)
                    return sized !== null && sized[1] === sized[2] ? String(Number(sized[1]) * 4) : undefined
                },
                insertWidth: () => resolve([DOCK_INSERT], [], READ.width),
                overlayGap: () => numberIn(DOCK_LAYOUT, /Math\.min\(layout\[side\]\.size, room\.width - (\d+)\)/),
            }),
        ]
    },
    size: () => skip('it has no sizes'),
    paint: (_, name, state) => {
        const pieces = dockPieces()
        const over = state === 'dropOver' ? [DOCK_OVER] : []
        const where = (classes: string | undefined, around: El | undefined) =>
            classes === undefined
                ? undefined
                : { layers: [classes, ...over], on: [], around: around === undefined ? [] : ancestors(around) }
        switch (name) {
            case 'workspace':
                return pieceWhere(pieces.root)
            case 'pane':
                return where(classesOf(pieces.pane), pieces.pane)
            case 'strip':
                return where(classesOf(pieces.strip), pieces.strip)
            case 'stripButton':
                return pieceWhere(pieces.stripButton)
            case 'dropEdge':
                return where(DOCK_EDGE, pieces.root)
            case 'insert':
                return where(DOCK_INSERT, pieces.root)
            case 'overlay':
                return where(`${classesOf(pieces.pane)} ${literalAfter(DOCK_LAYOUT, 'overlay && cn(')}`, pieces.pane)
            default:
                return undefined
        }
    },
    effect: () => skip('it states no effects'),
    keys: {
        'Escape (a pane is maximized)': async () => {
            const said = await dockRestores()
            return said === 'bottom then none' ? true : `Escape on a maximized layout gave ${said}`
        },
        'Escape (a side pane is open over the documents)': () =>
            /escape\.current = \(\) => \{\s*if \(overlaid !== null\) setOver\(null\)/.test(DOCK_LAYOUT)
                ? true
                : 'Escape does not fold a side pane open over the documents first',
        'Space, Enter (the shown tab has focus)': () =>
            /onKeyDownCapture=\{\(event\) => \{\s*if \(!shown && \(event\.key === 'Enter' \|\| event\.key === ' '\)\) return\s*onKeyDown\?\.\(event\)/.test(
                DOCK_LAYOUT,
            )
                ? true
                : "the shown tab does not hand Space and Enter to the drag engine's keyboard sensor before its tablist",
        'ArrowLeft, ArrowRight, ArrowUp, ArrowDown (a tab is picked up)': () =>
            /if \(fromKeyboard\(event\)\) root\.current\?\.focus\(/.test(DOCK_LAYOUT) && /useDragItem\(/.test(DOCK_LAYOUT)
                ? true
                : 'a tab carried from the keyboard leaves the focus in its tablist, which takes the arrows',
        'Space, Enter (a tab is picked up)': () =>
            /dispatch\(\{ type: 'move', panel, to: to\.side, at: to\.at \}\)/.test(DOCK_LAYOUT) && /refocus\(event\)/.test(DOCK_LAYOUT)
                ? true
                : 'a dropped tab does not move to the place it is over, or does not take the focus back',
        'Escape (a tab is picked up)': () =>
            /onDragCancel=\{\(event\) => \{\s*setDragging\(false\)/.test(DOCK_LAYOUT) ? true : 'a cancelled drag is not heard',
        "ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End, Enter (a pane's edge has focus)": () =>
            /<ResizeHandle[\s\S]*?reset=\{DOCK_PANE_SIZE\[side\]\}[\s\S]*?axis=\{side === 'bottom' \? 'y' : 'x'\}/.test(DOCK_LAYOUT) &&
            handleKeys()
                ? true
                : "a pane's edge is not a ResizeHandle that returns to the side's default",
    },
}

// Scene

const SCENE_SOURCE = (path: string) => withShared(join(ROOT, 'packages', 'scene', 'src', path))
const SCENE_CANVAS = SCENE_SOURCE('SceneCanvas.tsx')
const SCENE_ENGINE = SCENE_SOURCE('engine.ts')
/** three.js's TransformControls, which the scene add-on installs: the handles' own materials. */
const TRANSFORM_CONTROLS = readFileSync(
    join(ROOT, 'packages', 'scene', 'node_modules', 'three', 'examples', 'jsm', 'controls', 'TransformControls.js'),
    'utf8',
)
/** Whether the canvas picks a tool by its key while it has the focus itself. */
const sceneToolKey = (key: string, tool: string) =>
    toolOfKey(key) === tool &&
    toolOfKey(key.toLowerCase()) === tool &&
    /const picked = toolOfKey\(event\.key\)\s*if \(picked !== undefined\) setTool\(picked\)/.test(SCENE_CANVAS)
        ? true
        : `${key} does not pick ${tool} in the focused viewport`

const SCENE_PICKS = [
    { id: 'lighthouse', name: 'Lighthouse', kind: 'cylinder' as const },
    { id: 'pier', name: 'Pier', kind: 'box' as const },
    { id: 'buoy', name: 'Buoy', kind: 'sphere' as const },
]
/** What a canvas of three objects says when a key is pressed on its focused viewport: each object picked, inspected and said, in order. */
function sceneHears(key: string, init: KeyboardEventInit = {}, props: Partial<SceneCanvasProps> = {}): string {
    const said: string[] = []
    const all: SceneCanvasProps = {
        objects: SCENE_PICKS,
        selected: null,
        onSelectedChange: (id) => said.push(`picked:${String(id)}`),
        onInspect: (id) => said.push(`inspect:${id}`),
        ...props,
    }
    live(createElement(SceneCanvas, all), (box) => {
        press(box.querySelector('[role="application"]'), key, init)
        const told = box.querySelector('[aria-live="polite"]')?.textContent
        if (told !== undefined && told !== '') said.push(`said:${told}`)
    })
    return said.join(' ')
}

const SCENE_CANVAS_ADAPTER: Adapter = {
    wordObjects: { SCENE_CANVAS_WORDS },
    complete: ['SCENE_CANVAS_WORDS'],
    words: {
        label: 'SCENE_CANVAS_WORDS.label',
        loading: 'SCENE_CANVAS_WORDS.loading',
        unavailable: 'SCENE_CANVAS_WORDS.unavailable',
        failed: 'SCENE_CANVAS_WORDS.failed',
        retry: 'SCENE_CANVAS_WORDS.retry',
    },
    options: {
        tool: SCENE_TOOLS,
        defaultTool: SCENE_TOOLS,
        space: ['world', 'local'],
        defaultSpace: ['world', 'local'],
        view: SCENE_VIEWS,
        defaultView: SCENE_VIEWS,
    },
    size: () => skip('it has no sizes'),
    paint: (_, name, state) => {
        // What three.js draws takes its colors from the tokens the engine names, as a class would.
        const painted = (key: string, as: string): Where | undefined => {
            const token = new RegExp(`\\b${key}: 'var\\(--([a-z0-9-]+)\\)'`).exec(SCENE_ENGINE)?.[1]
            return token === undefined ? undefined : { layers: [`${as}${token}`], on: [] }
        }
        switch (name) {
            case 'viewport':
                // The focus ring is drawn on the layer over the canvas (after).
                return pieceWhere(
                    draw(SceneCanvas, { objects: SCENE_PICKS }).find((element) => element.attrs.role === 'application'),
                    state === 'focus' ? ['focus-visible', 'after'] : [],
                )
            case 'grid':
                return painted('grid', 'border-')
            case 'outline':
                return painted('selection', 'border-')
            case 'handles':
                return painted('axisX', 'text-')
            case 'viewRing': {
                // three.js's activeTransparent, which setColors paints in the active color, at the opacity three.js gives it.
                const active = painted('active', 'text-')
                const opacity = /matYellowTransparent\.opacity = ([\d.]+);/.exec(TRANSFORM_CONTROLS)?.[1]
                return active === undefined ||
                    opacity === undefined ||
                    !/handles\.setColors\(x, colors\.read\(PAINTS\.axisY\), z, colors\.read\(PAINTS\.active\)\)/.test(SCENE_ENGINE) ||
                    !/activeTransparent: matYellowTransparent/.test(TRANSFORM_CONTROLS)
                    ? undefined
                    : { layers: [`${active.layers[0]}/${String(Math.round(Number(opacity) * 100))}`], on: [] }
            }
            case 'freeRing':
                return skip("three.js's own gray, which setColors does not reach: said in rendererSpecific (f89)")
            case 'message':
                return { layers: [literalAfter(SCENE_CANVAS, '{failed && (', '<div className=')], on: [] }
            default:
                return undefined
        }
    },
    effect: () => skip('it states no effects'),
    more: () =>
        layoutChecks('scene-canvas', {
            gridLines: () => {
                const lines = /new GridHelper\((\d+), (\d+),/.exec(SCENE_ENGINE)
                return lines !== null && lines[1] === lines[2] ? lines[1] : undefined
            },
            clickSlop: () => numberIn(SCENE_SOURCE('SceneCanvas.shared.ts'), /export const CLICK_SLOP = (\d+)/),
            flyDuration: () => numberIn(SCENE_ENGINE, /prefers-reduced-motion: reduce\)'\)\.matches \? 0 : (\d+)/),
        }),
    keys: {
        'Q (the viewport has focus)': () => sceneToolKey('Q', 'select'),
        'W (the viewport has focus)': () => sceneToolKey('W', 'move'),
        'E (the viewport has focus)': () => sceneToolKey('E', 'rotate'),
        'R (the viewport has focus)': () => sceneToolKey('R', 'scale'),
        'F (the viewport has focus)': () =>
            /event\.key === 'f' \|\| event\.key === 'F'\) scene\?\.frame\(\)/.test(SCENE_CANVAS) ? true : 'F does not frame the selection',
        'Escape (the viewport has focus)': () =>
            /event\.key === 'Escape'\) setSelected\(null\)/.test(SCENE_CANVAS) ? true : 'Escape does not drop the selection',
        Tab: () =>
            draw(SceneCanvas, { objects: SCENE_PICKS }).some(
                (element) => element.attrs.role === 'application' && element.attrs.tabindex === '0',
            )
                ? true
                : 'the viewport is not one stop in the tab order',
        'ArrowRight, ArrowDown (the viewport has focus)': () =>
            sceneHears('ArrowRight') === 'picked:lighthouse said:Lighthouse' &&
            sceneHears('ArrowDown', {}, { selected: 'pier' }) === 'picked:buoy said:Buoy' &&
            sceneHears('ArrowRight', {}, { selected: 'buoy' }) === 'picked:lighthouse said:Lighthouse' &&
            sceneHears('ArrowRight', { altKey: true }) === ''
                ? true
                : 'the arrows do not pick the next object, wrapping, and say it',
        'ArrowLeft, ArrowUp (the viewport has focus)': () =>
            sceneHears('ArrowLeft') === 'picked:buoy said:Buoy' &&
            sceneHears('ArrowUp', {}, { selected: 'pier' }) === 'picked:lighthouse said:Lighthouse' &&
            sceneHears('ArrowLeft', {}, { selected: 'lighthouse' }) === 'picked:buoy said:Buoy'
                ? true
                : 'the arrows do not pick the object before, wrapping, and say it',
        'Enter (the viewport has focus and an object is selected)': () =>
            sceneHears('Enter', {}, { selected: 'pier' }) === 'inspect:pier' && sceneHears('Enter') === ''
                ? true
                : 'Enter does not hand the selected object to onInspect',
        Click: () =>
            /events\.select\(hit === null \? null : idOf\(hit\)\)/.test(SCENE_ENGINE)
                ? true
                : 'a click does not pick the object under it, or clear on nothing',
        Drag: () =>
            /new TransformControls\(/.test(SCENE_ENGINE) && /new OrbitControls\(/.test(SCENE_ENGINE)
                ? true
                : "a drag does not move the handles or orbit the camera on three.js's controls",
    },
}

/** A viewport overlay's box, with a bar or bare. */
const viewportOverlay = (bar: boolean) =>
    draw(ViewportOverlay, { label: 'Tools', bar, children: createElement('button', { type: 'button' }, 'Frame') }).find(
        (element) => element.attrs['data-placement'] !== undefined,
    )

const VIEWPORT_OVERLAY_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        placement: VIEWPORT_PLACEMENTS,
        orientation: ['horizontal', 'vertical'],
    },
    size: () => skip('it has no sizes'),
    paint: (_, name) => (name === 'bar' ? pieceWhere(viewportOverlay(true)) : undefined),
    effect: () => skip('it states no effects'),
    more: () => {
        const bar = viewportOverlay(true)
        return layoutChecks('viewport-overlay', {
            inset: () =>
                OVERLAY_INSET === 'calc(var(--spacing) * 2)' && placeViewportOverlay('top-left').top === OVERLAY_INSET
                    ? '8'
                    : OVERLAY_INSET,
            barPad: () => {
                const pad = lengthOn(bar, READ.pad)
                return pad === lengthOn(bar, READ.gap) ? pad : undefined
            },
            bareGap: () => lengthOn(viewportOverlay(false), READ.gap),
        })
    },
    keys: {
        Tab: () =>
            draw(ViewportOverlay, { label: 'Tools', children: createElement('button', { type: 'button' }, 'Frame') }).some(
                (element) => element.tag === 'button' && focusable(element),
            )
                ? true
                : 'the pieces in the bar are out of the tab order',
    },
}

/** The view a gizmo is set to after Enter is pressed on its end for `end`. */
const gizmoPressed = (end: SceneView, key: string) => {
    let heard: string = 'nothing'
    return liveWaiting(createElement(AxisGizmo, { onViewChange: (view: SceneView) => (heard = view) }), async (box) => {
        await pressWaiting(box.querySelector(`[data-view="${end}"]`), key)
        return heard
    })
}

/** An SVG piece's classes read as a box's: its fill as a ground, its stroke as an edge. */
const svgPaint = (classes: string) => classes.replace(/(^|\s|:)fill-/g, '$1bg-').replace(/(^|\s|:)stroke-/g, '$1border-')
const svgWhere = (element: El | undefined, on: string[] = []): Where | undefined =>
    element === undefined ? undefined : { layers: [svgPaint(classesOf(element))], on, around: ancestors(element) }

/** An axis gizmo looking from the default view: its face, disc, the X end's button, circle and letter, an opposite end and the label. */
function gizmoPieces(size: 'sm' | 'md' = 'md') {
    const drawn = draw(AxisGizmo, { size })
    const face = drawn.find((element) => element.tag === 'svg')
    const endButton = drawn.find((element) => element.attrs['data-view'] === 'right')
    return {
        face,
        disc: drawn.find((element) => element.tag === 'circle' && element.parent === face),
        endButton,
        end: drawn.find((element) => element.tag === 'circle' && element.parent === endButton),
        letter: drawn.find((element) => element.tag === 'text' && element.parent === endButton),
        opposite: drawn.find((element) => element.tag === 'circle' && element.parent?.attrs['data-view'] === 'left'),
        label: drawn.find((element) => element.tag === 'span' && element.attrs['aria-live'] === 'polite'),
    }
}

const AXIS_GIZMO_ADAPTER: Adapter = {
    wordObjects: { AXIS_GIZMO_WORDS },
    complete: ['AXIS_GIZMO_WORDS'],
    words: Object.fromEntries(['label', ...SCENE_VIEWS].map((key) => [key, `AXIS_GIZMO_WORDS.${key}`])),
    options: {
        view: SCENE_VIEWS,
        defaultView: SCENE_VIEWS,
        size: ['sm', 'md'],
    },
    size: (size) => (size === 'sm' || size === 'md' ? pieceWhere(gizmoPieces(size).face) : undefined),
    paint: (_, name, state) => {
        const pieces = gizmoPieces()
        const on = state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : []
        switch (name) {
            case 'face':
                return svgWhere(pieces.disc)
            case 'end': {
                if (state === 'focus') return pieceWhere(pieces.endButton, on)
                const where = svgWhere(pieces.end)
                return where === undefined || pieces.letter === undefined
                    ? undefined
                    : // The letter's fill is its ink.
                      { ...where, layers: [...where.layers, classesOf(pieces.letter).replace(/(^|\s)fill-/g, '$1text-')] }
            }
            case 'opposite':
                return svgWhere(pieces.opposite, on)
            case 'label':
                return pieceWhere(pieces.label)
            default:
                return undefined
        }
    },
    effect: () => skip('it states no effects'),
    more: () => {
        const pieces = gizmoPieces()
        return layoutChecks('axis-gizmo', {
            reach: () => numberIn(SCENE_SOURCE('AxisGizmo.tsx'), /const REACH = (\d+)/),
            labelGap: () => lengthOn(pieces.face?.parent, READ.gap),
        })
    },
    keys: {
        Tab: () =>
            draw(AxisGizmo, {}).filter((element) => element.attrs['data-view'] !== undefined && element.attrs.tabindex === '0').length === 6
                ? true
                : 'the six ends are not each in the tab order',
        'Enter, Space (an end has focus)': async () => {
            const said = `${await gizmoPressed('top', 'Enter')} ${await gizmoPressed('front', ' ')}`
            return said === 'top front' ? true : `Enter and Space on the ends gave ${said}`
        },
        Click: () =>
            /onClick: \(\) => look\(end\.view\)/.test(SCENE_SOURCE('AxisGizmo.tsx')) ? true : 'a press on an end does not look down it',
    },
}

/** A transform tool at a size: the picked one (select) or another. */
const transformTool = (size: 'sm' | 'md', picked: boolean) =>
    draw(TransformTools, { size, defaultValue: 'select' }).find(
        (element) => element.tag === 'button' && element.attrs['aria-pressed'] === String(picked),
    )

const TRANSFORM_TOOLS_ADAPTER: Adapter = {
    wordObjects: { TRANSFORM_TOOLS_WORDS },
    complete: ['TRANSFORM_TOOLS_WORDS'],
    words: Object.fromEntries(['label', ...SCENE_TOOLS].map((key) => [key, `TRANSFORM_TOOLS_WORDS.${key}`])),
    options: {
        value: SCENE_TOOLS,
        defaultValue: SCENE_TOOLS,
        orientation: ['horizontal', 'vertical'],
        size: ['sm', 'md'],
    },
    size: (size) => (size === 'sm' || size === 'md' ? pieceWhere(transformTool(size, false)) : undefined),
    paint: (_, name, state) => {
        if (name !== 'tool') return undefined
        const on = state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : state === 'pressed' ? ['aria-pressed'] : []
        return pieceWhere(transformTool('sm', state === 'pressed'), on)
    },
    effect: () => skip('it states no effects'),
    more: () =>
        layoutChecks('transform-tools', {
            gap: () =>
                /'group\/toggle-group [^']*gap-\[--spacing\(var\(--gap\)\)\]/.test(source('components/ui/toggle-group.tsx'))
                    ? numberIn(SCENE_SOURCE('TransformTools.tsx'), /spacing=\{([\d.]+)\}/, 'step')
                    : undefined,
        }),
    keys: {
        Tab: BASE_UI('toggle group', 'keeps one tool in the tab order'),
        'ArrowDown, ArrowRight (a tool has focus)': BASE_UI('toggle group', 'moves the focus to the next tool'),
        'ArrowUp, ArrowLeft (a tool has focus)': BASE_UI('toggle group', 'moves the focus to the tool before'),
        'Enter, Space (a tool has focus)': () =>
            draw(TransformTools, {}).filter((element) => element.tag === 'button' && element.attrs['aria-pressed'] !== undefined).length ===
            5
                ? true
                : 'the tools are not native toggle buttons',
        Click: () =>
            /if \(tool !== undefined\) pick\(tool\)/.test(SCENE_SOURCE('TransformTools.tsx')) ? true : 'a press does not pick the tool',
    },
}

const TRANSFORM_SPACE_ADAPTER: Adapter = {
    wordObjects: { TRANSFORM_SPACE_WORDS },
    complete: ['TRANSFORM_SPACE_WORDS'],
    words: {
        label: 'TRANSFORM_SPACE_WORDS.label',
        world: 'TRANSFORM_SPACE_WORDS.world',
        local: 'TRANSFORM_SPACE_WORDS.local',
    },
    options: {
        value: ['world', 'local'],
        defaultValue: ['world', 'local'],
        size: ['sm', 'md'],
    },
    size: (size, key) => {
        if (size !== 'sm' && size !== 'md') return undefined
        if (key === 'text') return skip("the word's size at 450, a plain size at a weight of its own: checked under more")
        return pieceWhere(draw(TransformSpace, { size }).find((element) => element.tag === 'button'))
    },
    more: () =>
        (['sm', 'md'] as const).map((size) =>
            check(
                `sizes.${size}.text (at 450)`,
                String(SPECS.get('transform-space')?.sizes?.[size]?.text),
                ((found) => (found === undefined ? undefined : `text.${found}`))(
                    resolve([classesOf(draw(TransformSpace, { size }).find((element) => element.tag === 'button'))], [], READ.size),
                ),
            ),
        ),
    paint: (_, name, state) => {
        if (name !== 'button') return undefined
        const on = state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : state === 'pressed' ? ['aria-pressed'] : []
        return pieceWhere(
            draw(TransformSpace, { defaultValue: state === 'pressed' ? 'local' : 'world' }).find((element) => element.tag === 'button'),
            on,
        )
    },
    effect: () => skip('it states no effects'),
    keys: {
        'Enter, Space (it has focus)': () =>
            draw(TransformSpace, {}).find((element) => element.tag === 'button')?.attrs['aria-pressed'] === 'false'
                ? true
                : 'the switch is not a native toggle button',
        Click: () => (/onPressedChange=\{toggle\}/.test(SCENE_SOURCE('TransformSpace.tsx')) ? true : 'a press does not switch the space'),
    },
}

// Segmented

const SEGMENTED = source('components/Segmented.tsx')

const SEGMENTED_OPTIONS = [
    { value: 'list', label: 'List' },
    { value: 'grid', label: 'Grid', hint: 'Not for this folder', disabled: true },
    { value: 'board', label: 'Board' },
] as const

/** What a press on each option of a segmented control tells, in order. */
function segmentedTold(): string {
    const told: string[] = []
    return live(
        createElement(
            TooltipProvider,
            null,
            createElement(Segmented, {
                label: 'View',
                value: 'list',
                options: SEGMENTED_OPTIONS,
                onValueChange: (value: string) => told.push(value),
            }),
        ),
        (box) => {
            for (const button of box.querySelectorAll<HTMLButtonElement>('button')) act(() => button.click())
            return told.join(' ')
        },
    )
}

type SegmentedLook = 'track' | 'tint' | 'outline' | 'solid'
/** A segmented control in a look and a size, List chosen, Grid off (with its hint), Board free, Board counted and Files an icon. */
const segmented = (props: { variant?: SegmentedLook; size?: 'sm' | 'md'; disabled?: boolean; icons?: boolean } = {}) =>
    draw(
        TooltipProvider,
        {},
        createElement(Segmented, {
            label: 'View',
            value: 'list',
            variant: props.variant,
            size: props.size,
            disabled: props.disabled,
            options: [
                ...SEGMENTED_OPTIONS,
                { value: 'files', label: 'Files', icon: Files, count: 3 },
                ...(props.icons === true ? [{ value: 'folder', label: 'Folder', icon: Folder, iconOnly: true }] : []),
            ],
            onValueChange: () => {},
        }),
    )
const segmentedFrame = (elements: El[]) => elements.find((element) => element.attrs.role === 'group')
/** An option by its place: List, Grid, Board, Files, then Folder (at sm each option holds every label, the others unseen). */
const SEGMENTED_PLACES = ['List', 'Grid', 'Board', 'Files', 'Folder']
const segmentedOption = (elements: El[], text: string) =>
    elements.filter((element) => element.tag === 'button')[SEGMENTED_PLACES.indexOf(text)]
const SEGMENTED_LOOKS = ['track', 'tint', 'outline', 'solid'] as const
const isLook = (name: string): name is SegmentedLook => (SEGMENTED_LOOKS as readonly string[]).includes(name)
/** The classes each look lays on its options, read from the source: its least height by size. */
const segmentedLine = (look: SegmentedLook) =>
    new RegExp(`\\n\\s+${look}: '([^']*)'`).exec(SEGMENTED.slice(SEGMENTED.indexOf('const LINE')))?.[1] ?? ''

const SEGMENTED_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        size: propValues(SEGMENTED, 'SegmentedProps', 'size'),
        variant: [...(/export type SegmentedVariant = ([^\n]+)/.exec(SEGMENTED)?.[1].matchAll(/'(\w+)'/g) ?? [])].map((match) => match[1]),
        optionWidth: [...(/export type SegmentedOptionWidth = ([^\n]+)/.exec(SEGMENTED)?.[1].matchAll(/'(\w+)'/g) ?? [])].map(
            (match) => match[1],
        ),
    },
    more: () => [
        check('options.size.default', 'sm', /size = '(\w+)'/.exec(SEGMENTED)?.[1]),
        check('options.variant.default', 'track', /variant = '(\w+)'/.exec(SEGMENTED)?.[1]),
        check('options.optionWidth.default', 'equal', /optionWidth = '(\w+)'/.exec(SEGMENTED)?.[1]),
        check('anatomy.iconOnly (a finger wide below md)', 'true', String(/bare \? '[^']*max-md:min-w-finger/.test(SEGMENTED))),
        // At sm the frame has no height of its own: its options' least height from md, control-sm less the track's edge and inset.
        check(
            'sizes.sm.height (the track look: its options control-sm less its 1 edge and 1 inset, from md)',
            'density.control-sm',
            /md:min-h-\[calc\(var\(--density-control-sm\)-4px\)\]/.test(segmentedLine('track')) &&
                /\bp-px\b/.test(classesOf(segmentedFrame(segmented()))) &&
                /(?:^|\s)border(?:\s|$)/.test(classesOf(segmentedFrame(segmented())))
                ? 'density.control-sm'
                : segmentedLine('track'),
        ),
        // Below md an option's least height is its plain min-h, which md: overrides.
        ...(['sm', 'md'] as const).map((size) =>
            check(
                `sizes.${size}.phoneMinHeight (an option's, below md)`,
                String(SPECS.get('segmented')?.sizes?.[size]?.phoneMinHeight),
                lengthOn(segmentedOption(segmented({ size }), 'Board'), READ.minHeight),
            ),
        ),
        ...layoutChecks('segmented', {
            tintGap: () => lengthOn(segmentedFrame(segmented({ variant: 'tint' })), READ.gap),
            frameInset: () => lengthOn(segmentedFrame(segmented()), READ.pad),
            dot: () => numberIn(source('components/Dot.tsx'), /sm: 'size-(\d+(?:\.\d+)?)'/, 'step'),
            iconOnlyPadX: () => lengthOn(segmentedOption(segmented({ icons: true }), 'Folder'), READ.padX),
            iconOnlyPhoneWidth: () =>
                resolve(under([classesOf(segmentedOption(segmented({ icons: true }), 'Folder'))], 'max-md'), ['max-md'], READ.minWidth),
        }),
    ],
    size: (size, key) => {
        if (size !== 'sm' && size !== 'md') return undefined
        const drawn = segmented({ size })
        const board = segmentedOption(drawn, 'Board')
        if (key === 'height')
            return size === 'md' ? pieceWhere(segmentedFrame(drawn), ['md']) : skip('the options give it: checked under more')
        if (key === 'phoneMinHeight') return skip("an option's plain min-h below md: checked under more")
        if (key === 'icon') return pieceWhere(iconOf(drawn, segmentedOption(drawn, 'Files')))
        if (key === 'gap') {
            const files = segmentedOption(drawn, 'Files')
            return pieceWhere(drawn.find((element) => files !== undefined && within(element, files) && classesOf(element).includes('gap-')))
        }
        return pieceWhere(board)
    },
    paint: (group, name, state) => {
        if (group === 'variants') {
            if (!isLook(name)) return undefined
            const drawn = segmented({ variant: name })
            const option = segmentedOption(drawn, state === 'chosen' ? 'List' : state === 'off' ? 'Grid' : 'Board')
            return pieceWhere(option, state === 'hover' ? ['hover'] : [])
        }
        if (name === 'frame') return pieceWhere(segmentedFrame(segmented({ disabled: state === 'disabled' })))
        if (name === 'count' && state === 'rest') {
            const drawn = segmented({ size: 'md' })
            const count = drawn.find((element) => element.tag === 'span' && element.text === '3')
            // Its own classes alone: it sets no ink, so it wears the option's, whichever state that is in.
            return count === undefined ? undefined : { layers: [classesOf(count)], on: [] }
        }
        return undefined
    },
    effect: (state) => {
        if (state === 'disabled') {
            const drawn = segmented({ disabled: true })
            const where = pieceWhere(segmentedFrame(drawn))
            return where === undefined ? undefined : { ...where, focusable: focusable(segmentedOption(drawn, 'Board')) }
        }
        if (state === 'keyFocus') return pieceWhere(segmentedOption(segmented(), 'Board'), ['focus-visible'])
        return undefined
    },
    keys: {
        Tab: () => {
            const buttons = draw(
                TooltipProvider,
                {},
                createElement(Segmented, { label: 'View', value: 'list', options: SEGMENTED_OPTIONS, onValueChange: () => {} }),
            ).filter((element) => element.tag === 'button')
            return buttons.length === 3 &&
                buttons.every((button) => button.attrs.tabindex === undefined && button.attrs.disabled === undefined)
                ? true
                : 'not every option, an off one included, is a tab stop'
        },
        'Enter, Space (an option has focus)': () => {
            const told = segmentedTold()
            return told === 'list board' ? true : `pressing each option told ${told}`
        },
    },
}

// JSON tree

const JSON_TREES = once(() => ({
    folded: draw(JsonTree, {
        value: {
            job: 'nightly-export',
            records: 1204,
            retried: false,
            error: null,
            steps: ['fetch', 'upload'],
            labels: { project: 'harbor' },
        },
        open: 1,
    }),
    long: draw(JsonTree, {
        value: { steps: ['fetch', 'transform', 'validate'] },
        open: 2,
        limit: 1,
    }),
}))
const spanWith = (elements: El[], ink: string) =>
    elements.find((element) => element.tag === 'span' && classesOf(element).split(' ').includes(ink))
/** Each piece of a JSON tree, by its name in the spec. */
const jsonTreePieces = (): Record<string, El | undefined> => {
    const { folded, long } = JSON_TREES()
    const node = folded.find((element) => element.tag === 'button' && element.text.startsWith('labels'))
    return {
        tree: folded[0],
        node,
        disclosure: node === undefined ? undefined : folded.find((element) => element.tag === 'svg' && within(element, node)),
        key: folded.find((element) => element.tag === 'span' && element.text === 'job: '),
        bracket:
            node === undefined
                ? undefined
                : folded.find((element) => element.parent === node && classesOf(element) === 'text-muted-foreground'),
        count: folded.find(
            (element) =>
                element.tag === 'span' && ['px-1', 'text-muted-foreground'].every((name) => classesOf(element).split(' ').includes(name)),
        ),
        guide: folded.find((element) => element.tag === 'div' && classesOf(element).includes('border-l')),
        leaf: folded.find((element) => element.tag === 'div' && classesOf(element) === 'pl-4'),
        string: spanWith(folded, 'text-kind-green-ink'),
        number: spanWith(folded, 'text-kind-blue-ink'),
        boolean: spanWith(folded, 'text-kind-violet-ink'),
        null: folded.find((element) => element.tag === 'span' && element.text === 'null'),
        close: folded.find((element) => element.tag === 'div' && classesOf(element) === 'pl-4 text-muted-foreground'),
        step: long.find((element) => element.tag === 'button' && element.text.startsWith('Show')),
    }
}
const JSON_TREE_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
}

const JSON_TREE_ADAPTER: Adapter = {
    wordObjects: { JSON_TREE_WORDS },
    complete: ['JSON_TREE_WORDS'],
    words: {
        keys: ['JSON_TREE_WORDS.keys', (said: (count: number) => string, fill) => said(Number(fill.count))],
        items: ['JSON_TREE_WORDS.items', (said: (count: number) => string, fill) => said(Number(fill.count))],
        more: ['JSON_TREE_WORDS.more', (said: (count: number) => string, fill) => said(Number(fill.count))],
    },
    options: {},
    size: (size) => pieceWhere(jsonTreePieces()[size]),
    paint: (_, name, state) => pieceWhere(jsonTreePieces()[name], JSON_TREE_ON[state] ?? []),
    effect: () => skip('the JSON tree states no effects'),
    keys: {
        Tab: () => {
            const { node, step } = jsonTreePieces()
            return focusable(node) && focusable(step) ? true : 'a node or a step is out of the tab order'
        },
        'Enter, Space (a node has focus)': () => {
            const { node } = jsonTreePieces()
            return node?.tag === 'button' && node.attrs['aria-expanded'] !== undefined
                ? true
                : 'a node is not a native button with aria-expanded'
        },
        'Enter, Space (a step has focus)': () => (jsonTreePieces().step?.tag === 'button' ? true : 'the step is not a native button'),
    },
    more: () => {
        const { tree, guide, leaf } = jsonTreePieces()
        return layoutChecks('json-tree', {
            guideInset: () => numberIn(classesOf(guide), /\bml-(\d+(?:\.\d+)?)\b/, 'step'),
            entriesInset: () => numberIn(classesOf(guide), /\bpl-(\d+(?:\.\d+)?)\b/, 'step'),
            leafInset: () => lengthOn(leaf, READ.padStart),
            line: () => numberIn(classesOf(tree), /\bleading-(\d+)\b/, 'step'),
        })
    },
}

// Secret field

const SECRET_FIELD = source('components/SecretField.tsx')
const secretField = (props: Partial<SecretFieldProps> = {}) => draw(SecretField, { id: 'token', label: 'API token', ...props })
const SECRET_FIELDS = once(() => ({
    open: secretField({ value: 'harbor-key' }),
    sealed: secretField({
        sealed: true,
        setAt: '2026-11-07T09:00:00Z',
        now: new Date('2026-11-09T09:00:00Z'),
    }),
    replacing: secretField({ sealed: true, defaultReplacing: true }),
    disabled: secretField({ disabled: true }),
    invalid: secretField({ error: 'The token was refused' }),
    warning: secretField({
        issues: [{ tone: 'warning', text: 'Expires in a day' }],
    }),
}))
const secretFrame = (elements: El[]) => elements.find((element) => element.attrs['data-slot'] === 'secret-field')
const SECRET_REPLACE = SECRET_FIELD_WORDS.replaceLabel('API token')
const SECRET_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-within'],
    keyFocus: ['focus-visible'],
}

/** The secret field's frame in a state: its classes, then those of the field's box around it, which puts the issue's edge on it. */
function secretControl(state: string): Where | undefined {
    const { open, sealed, disabled, invalid, warning } = SECRET_FIELDS()
    const drawn = state.startsWith('invalid')
        ? invalid
        : state.startsWith('warning')
          ? warning
          : state === 'disabled'
            ? disabled
            : state === 'sealed'
              ? sealed
              : open
    const frame = secretFrame(drawn)
    if (frame === undefined) return undefined
    return {
        layers: [classesOf(frame), classesOf(frame.parent)],
        on: state.endsWith('focus') ? ['focus-within'] : [],
        around: ancestors(frame),
    }
}

const SECRET_FIELD_ADAPTER: Adapter = {
    wordObjects: { SECRET_FIELD_WORDS },
    complete: ['SECRET_FIELD_WORDS'],
    words: {
        required: 'SECRET_FIELD_WORDS.required',
        issueCritical: 'SECRET_FIELD_WORDS.issueCritical',
        issueWarning: 'SECRET_FIELD_WORDS.issueWarning',
        errors: [
            'IssueCount.errors',
            (_: never, fill) => draw(IssueCount, { critical: Number(fill.count), list: [] })[0]?.attrs['aria-label'] ?? '',
        ],
        warnings: [
            'IssueCount.warnings',
            (_: never, fill) =>
                draw(IssueCount, {
                    critical: 0,
                    warning: Number(fill.count),
                    list: [],
                })[0]?.attrs['aria-label'] ?? '',
        ],
        set: 'SECRET_FIELD_WORDS.set',
        setWhen: [
            'SECRET_FIELD_WORDS.setWhen',
            (said: (when: ReactNode) => ReactNode, fill) =>
                markupText(renderToStaticMarkup(createElement('span', null, said(String(fill.when))))),
        ],
        replace: 'SECRET_FIELD_WORDS.replace',
        replaceLabel: ['SECRET_FIELD_WORDS.replaceLabel', (said: (label: string) => string, fill) => said(String(fill.label))],
        cancel: 'SECRET_FIELD_WORDS.cancel',
        show: 'SECRET_FIELD_WORDS.show',
        hide: 'SECRET_FIELD_WORDS.hide',
    },
    options: {
        requiredMark: propValues(SECRET_FIELD, 'SecretFieldProps', 'requiredMark'),
        issuePlacement: propValues(source('components/Field.tsx'), 'FieldProps', 'issuePlacement'),
    },
    size: (size, key) => {
        const { open, sealed } = SECRET_FIELDS()
        if (size === 'control') return pieceWhere(secretFrame(open))
        if (size === 'reveal') {
            const reveal = byLabel(open, SECRET_FIELD_WORDS.show)
            return key === 'icon' ? pieceWhere(iconOf(open, reveal)) : pieceWhere(reveal)
        }
        if (size === 'action') return pieceWhere(byLabel(sealed, SECRET_REPLACE))
        if (size === 'sealedMark') return pieceWhere(iconOf(sealed, secretFrame(sealed)))
        return undefined
    },
    paint: (_, name, state) => {
        const { open, sealed, replacing } = SECRET_FIELDS()
        const on = state.split('+').flatMap((one) => SECRET_ON[one] ?? [])
        if (name === 'control') return secretControl(state)
        if (name === 'reveal') return pieceWhere(byLabel(open, SECRET_FIELD_WORDS.show), on)
        if (name === 'cancel') return pieceWhere(byText(replacing, 'button', SECRET_FIELD_WORDS.cancel), on)
        if (name === 'replace') return pieceWhere(byLabel(sealed, SECRET_REPLACE), on)
        if (name === 'sealedMark') return pieceWhere(iconOf(sealed, secretFrame(sealed)))
        if (name === 'dots') return pieceWhere(byText(sealed, 'span', '••••••••'))
        if (name === 'setNote') return pieceWhere(sealed.find((element) => element.tag === 'span' && element.text.startsWith('Set ')))
        return undefined
    },
    effect: (state) => (state === 'disabled' || state.endsWith('focus') ? secretControl(state) : undefined),
    keys: {
        Tab: () => {
            const { open, sealed, replacing, invalid } = SECRET_FIELDS()
            const stops = [
                open.find((element) => element.tag === 'input'),
                byLabel(open, SECRET_FIELD_WORDS.show),
                byText(replacing, 'button', SECRET_FIELD_WORDS.cancel),
                byLabel(sealed, SECRET_REPLACE),
                invalid.find((element) => element.attrs['aria-haspopup'] === 'dialog'),
            ]
            return stops.every(focusable) ? true : 'the input, the reveal, Cancel, Replace or the issue mark is out of the tab order'
        },
        'Enter, Space (the reveal has focus)': () => {
            const reveal = byLabel(SECRET_FIELDS().open, SECRET_FIELD_WORDS.show)
            const toggles = liveSecret({ value: 'harbor-key' }, (box) => {
                const kinds = () =>
                    `${String(box.querySelector('input')?.type)}:${String(box.querySelector('[aria-pressed]')?.getAttribute('aria-pressed'))}`
                const toggle = () => act(() => box.querySelector<HTMLButtonElement>('[aria-pressed]')?.click())
                const before = kinds()
                toggle()
                const shown = kinds()
                toggle()
                return [before, shown, kinds()].join(' ') === 'password:false text:true password:false'
            })
            return reveal?.tag === 'button' && reveal.attrs['aria-pressed'] === 'false' && toggles
                ? true
                : 'the reveal is not a native toggle button'
        },
        'Enter, Space (Replace has focus)': () =>
            byLabel(SECRET_FIELDS().sealed, SECRET_REPLACE)?.tag === 'button' &&
            liveSecret({ sealed: true }, (box) => {
                act(() => box.querySelector<HTMLButtonElement>(`button[aria-label="${SECRET_REPLACE}"]`)?.click())
                const input = box.querySelector('input')
                return input !== null && document.activeElement === input
            })
                ? true
                : 'Replace does not open the input and move focus into it',
        'Escape (the input of a sealed field that can be changed has focus)': () => {
            // What Escape in the input does: the values the field hears, then `sealed` once Replace is back with the focus.
            const escape = (props: Partial<SecretFieldProps>) => {
                const said: string[] = []
                const all = { id: 'token', label: 'API token', onValueChange: (value?: string) => said.push(String(value)), ...props }
                return live(createElement(SecretField, all), (box) => {
                    press(box.querySelector('input'), 'Escape')
                    const replace = box.querySelector(`button[aria-label="${SECRET_REPLACE}"]`)
                    if (box.querySelector('input') === null && document.activeElement === replace) said.push('sealed')
                    return said.join(' ')
                })
            }
            return escape({ sealed: true, defaultReplacing: true }) === 'undefined sealed' &&
                escape({ value: 'harbor-key' }) === '' &&
                escape({ sealed: true, defaultReplacing: true, readOnly: true }) === ''
                ? true
                : 'Escape does not seal the field again'
        },
        'Enter, Space (Cancel has focus)': () =>
            byText(SECRET_FIELDS().replacing, 'button', SECRET_FIELD_WORDS.cancel)?.tag === 'button' &&
            liveSecret({ sealed: true, defaultReplacing: true }, (box, said) => {
                const cancel = [...box.querySelectorAll('button')].find((one) => one.textContent === SECRET_FIELD_WORDS.cancel)
                act(() => cancel?.click())
                const replace = box.querySelector(`button[aria-label="${SECRET_REPLACE}"]`)
                return box.querySelector('input') === null && document.activeElement === replace && said.join(' ') === 'undefined'
            })
                ? true
                : 'Cancel does not seal the field again',
    },
}

/** A secret field drawn in the page with the props, handed to `look` with the values it has heard. */
const liveSecret = <T>(props: Partial<SecretFieldProps>, look: (box: HTMLElement, said: string[]) => T) => {
    const said: string[] = []
    const all = { id: 'token', label: 'API token', onValueChange: (value?: string) => said.push(String(value)), ...props }
    return live(createElement(SecretField, all), (box) => look(box, said))
}

// Yes-no field

const YES_NO_FIELD = source('components/YesNoField.tsx')
const yesNoField = (props: Partial<YesNoFieldProps> = {}) =>
    draw(YesNoField, {
        id: 'notify',
        label: 'Notify on failure',
        value: null,
        onValueChange: noop,
        ...props,
    })
const YES_NO_FIELDS = once(() => ({
    unanswered: yesNoField(),
    answered: yesNoField({ value: true }),
    disabled: yesNoField({ disabled: true }),
    invalid: yesNoField({ error: 'Answer before you save' }),
    warned: yesNoField({
        issues: [{ tone: 'warning', text: 'Usually answered yes' }],
    }),
}))
const choiceOf = (elements: El[]) => elements.find((element) => element.attrs.role === 'group')
const optionOf = (elements: El[], label: string) =>
    elements.find((element) => element.tag === 'button' && element.attrs['aria-pressed'] !== undefined && element.text === label)
/** What a yes-no field answering `value`, drawn in the page, hands out when its button with the words is pressed. */
const answers = (value: boolean | null, words: string) => {
    const said: string[] = []
    const props = { id: 'notify', label: 'Notify on failure', value, onValueChange: (next: boolean | null) => said.push(String(next)) }
    return live(createElement(YesNoField, props), (box) => {
        act(() => [...box.querySelectorAll('button')].find((one) => one.textContent === words)?.click())
        return said.join(' ')
    })
}
const YES_NO_ON: Record<string, string[]> = {
    hover: ['hover'],
    keyFocus: ['focus-visible'],
}

const YES_NO_FIELD_ADAPTER: Adapter = {
    wordObjects: { YES_NO_FIELD_WORDS },
    complete: ['YES_NO_FIELD_WORDS'],
    words: {
        required: 'YES_NO_FIELD_WORDS.required',
        issueCritical: 'YES_NO_FIELD_WORDS.issueCritical',
        issueWarning: 'YES_NO_FIELD_WORDS.issueWarning',
        errors: [
            'IssueCount.errors',
            (_: never, fill) => draw(IssueCount, { critical: Number(fill.count), list: [] })[0]?.attrs['aria-label'] ?? '',
        ],
        warnings: [
            'IssueCount.warnings',
            (_: never, fill) =>
                draw(IssueCount, {
                    critical: 0,
                    warning: Number(fill.count),
                    list: [],
                })[0]?.attrs['aria-label'] ?? '',
        ],
        yes: 'YES_NO_FIELD_WORDS.yes',
        no: 'YES_NO_FIELD_WORDS.no',
        clear: 'YES_NO_FIELD_WORDS.clear',
        unanswered: 'YES_NO_FIELD_WORDS.unanswered',
    },
    options: {
        issuePlacement: propValues(source('components/Field.tsx'), 'FieldProps', 'issuePlacement'),
    },
    size: (size) => {
        const { unanswered, answered } = YES_NO_FIELDS()
        if (size === 'choice') return pieceWhere(choiceOf(unanswered), ['md'])
        if (size === 'option') return pieceWhere(optionOf(unanswered, YES_NO_FIELD_WORDS.yes), ['md'])
        if (size === 'clear') return pieceWhere(byText(answered, 'button', YES_NO_FIELD_WORDS.clear))
        return undefined
    },
    paint: (_, name, state) => {
        const { unanswered, answered, disabled } = YES_NO_FIELDS()
        const on = YES_NO_ON[state] ?? []
        if (name === 'choice') {
            const { invalid, warned } = YES_NO_FIELDS()
            return pieceWhere(
                choiceOf(state === 'disabled' ? disabled : state === 'invalid' ? invalid : state === 'warning' ? warned : unanswered),
            )
        }
        if (name === 'option') return pieceWhere(optionOf(state === 'chosen' ? answered : unanswered, YES_NO_FIELD_WORDS.yes), on)
        if (name === 'unanswered') return pieceWhere(byText(unanswered, 'span', YES_NO_FIELD_WORDS.unanswered))
        if (name === 'clear') return pieceWhere(byText(answered, 'button', YES_NO_FIELD_WORDS.clear), on)
        return undefined
    },
    effect: (state) => {
        if (state !== 'disabled') return undefined
        const { disabled } = YES_NO_FIELDS()
        const where = pieceWhere(choiceOf(disabled))
        return where === undefined
            ? undefined
            : {
                  ...where,
                  focusable: focusable(optionOf(disabled, YES_NO_FIELD_WORDS.yes)),
              }
    },
    keys: {
        Tab: () => {
            const { unanswered, answered, invalid } = YES_NO_FIELDS()
            const stops = [
                optionOf(unanswered, YES_NO_FIELD_WORDS.yes),
                optionOf(unanswered, YES_NO_FIELD_WORDS.no),
                byText(answered, 'button', YES_NO_FIELD_WORDS.clear),
                invalid.find((element) => element.attrs['aria-haspopup'] === 'dialog'),
            ]
            return stops.every(focusable) ? true : 'an option, Clear or the issue mark is out of the tab order'
        },
        'Enter, Space (an option has focus)': () =>
            optionOf(YES_NO_FIELDS().unanswered, YES_NO_FIELD_WORDS.yes)?.tag === 'button' &&
            answers(null, YES_NO_FIELD_WORDS.yes) === 'true' &&
            answers(null, YES_NO_FIELD_WORDS.no) === 'false' &&
            answers(true, YES_NO_FIELD_WORDS.no) === 'false'
                ? true
                : 'an option is not a native button that answers with it',
        'Enter, Space (Clear has focus)': () =>
            byText(YES_NO_FIELDS().answered, 'button', YES_NO_FIELD_WORDS.clear)?.tag === 'button' &&
            answers(true, YES_NO_FIELD_WORDS.clear) === 'null' &&
            answers(false, YES_NO_FIELD_WORDS.clear) === 'null'
                ? true
                : 'Clear does not take the answer back',
    },
    more: () =>
        layoutChecks('yes-no-field', {
            choiceGap: () => numberIn(YES_NO_FIELD, /'flex min-w-0 flex-wrap items-center gap-(\d+)'/, 'step'),
        }),
}

// Time field

const TIME_FIELD = source('components/TimeField.tsx')
const timeField = (props: Partial<TimeFieldProps> = {}) =>
    draw(TimeField, {
        id: 'window',
        label: 'Window opens',
        value: '14:30',
        onValueChange: noop,
        ...props,
    })
const TIME_FIELDS = once(() => ({
    plain: timeField({ zone: 'UTC' }),
    disabled: timeField({ disabled: true }),
    invalid: timeField({ error: 'Pick a later time' }),
    warning: timeField({
        issues: [{ tone: 'warning', text: 'After the nightly-export run' }],
    }),
}))
/** A time in the list, and the chosen one, which a server drawing leaves closed: their classes from the sources. */
const TIME_ROW = literalAfter(PICKERS, 'role="option"', 'className={cn(')
const TIME_CHOSEN = literalAfter(PICKERS, 'time === chosen && ')
const TIME_LIST = [literalAfter(PICKERS, 'role="listbox"', 'className={cn('), literalAfter(TIME_FIELD, '<TimeList', 'className=')]

/** A time field whose list offers four times, 09:00 to 10:30. */
const TIMES_OFFERED = { id: 'starts', label: 'Starts', value: '09:30', min: '09:00', max: '10:30' }
/** The time that has the focus in an open list of `TIMES_OFFERED` after each key is pressed in turn, from the chosen time. */
const timesReached = (keys: string[]) =>
    live(createElement(TimeField, { ...TIMES_OFFERED, onValueChange: noop, open: true, onOpenChange: noop }), () =>
        keys
            .map((key) => {
                press(document.activeElement, key)
                return document.activeElement?.getAttribute('role') === 'option' ? document.activeElement.textContent : 'away'
            })
            .join(' '),
    )

const TIME_FIELD_ADAPTER: Adapter = {
    wordObjects: { TIME_FIELD_WORDS },
    complete: ['TIME_FIELD_WORDS'],
    words: {
        required: 'TIME_FIELD_WORDS.required',
        issueCritical: 'TIME_FIELD_WORDS.issueCritical',
        issueWarning: 'TIME_FIELD_WORDS.issueWarning',
        errors: [
            'IssueCount.errors',
            (_: never, fill) => draw(IssueCount, { critical: Number(fill.count), list: [] })[0]?.attrs['aria-label'] ?? '',
        ],
        warnings: [
            'IssueCount.warnings',
            (_: never, fill) =>
                draw(IssueCount, {
                    critical: 0,
                    warning: Number(fill.count),
                    list: [],
                })[0]?.attrs['aria-label'] ?? '',
        ],
        unreadable: 'TIME_FIELD_WORDS.unreadable',
        example: ['TIME_FIELD_WORDS.example', (said: (sample: string) => string, fill) => said(String(fill.sample))],
        under: ['TIME_FIELD_WORDS.under', (said: (min: string) => string, fill) => said(String(fill.min))],
        over: ['TIME_FIELD_WORDS.over', (said: (max: string) => string, fill) => said(String(fill.max))],
        use: ['TIME_FIELD_WORDS.use', (said: (bound: string) => string, fill) => said(String(fill.bound))],
        pick: 'TIME_FIELD_WORDS.pick',
        clear: 'TIME_FIELD_WORDS.clear',
        'periods.am': ['TIME_FIELD_WORDS.periods', (said: readonly string[]) => said[0]],
        'periods.pm': ['TIME_FIELD_WORDS.periods', (said: readonly string[]) => said[1]],
    },
    options: {
        clock: [...(/\n\s+clock\?: ([^\n]+)/.exec(TIME_FIELD)?.[1] ?? '').matchAll(/\b(\d+)\b/g)].map((match) => match[1]),
        issuePlacement: propValues(source('components/Field.tsx'), 'FieldProps', 'issuePlacement'),
    },
    size: (size, key) => {
        const { plain } = TIME_FIELDS()
        if (size === 'control') return pieceWhere(dateFrame(plain))
        if (size === 'frameButton') {
            const clear = byLabel(plain, TIME_FIELD_WORDS.clear)
            return key === 'icon' ? pieceWhere(iconOf(plain, clear)) : pieceWhere(clear)
        }
        if (size === 'list') return { layers: TIME_LIST, on: [] }
        if (size === 'time') return { layers: [TIME_ROW], on: [] }
        return undefined
    },
    paint: (_, name, state) => {
        const { plain, disabled, invalid, warning } = TIME_FIELDS()
        const on = state.split('+').flatMap((one) => DATE_ON[one] ?? [])
        if (name === 'control') {
            const drawn = state.startsWith('invalid')
                ? invalid
                : state.startsWith('warning')
                  ? warning
                  : state === 'disabled'
                    ? disabled
                    : plain
            return pieceWhere(dateFrame(drawn), state.endsWith('focus') ? ['focus-within'] : on)
        }
        if (name === 'zone') return pieceWhere(byText(plain, 'span', 'UTC'))
        if (name === 'clear') return pieceWhere(byLabel(plain, TIME_FIELD_WORDS.clear), on)
        if (name === 'pick') return pieceWhere(byLabel(plain, TIME_FIELD_WORDS.pick), on)
        if (name === 'list') return { layers: CALENDAR_BOX, on: [] }
        if (name === 'time') {
            if (state === 'chosen') return { layers: [TIME_ROW, TIME_CHOSEN], on: [] }
            if (state === 'timeFocus') return { layers: [TIME_ROW], on: ['focus-visible'] }
            return { layers: [TIME_ROW], on }
        }
        return undefined
    },
    effect: (state) => {
        const { plain, disabled, invalid, warning } = TIME_FIELDS()
        if (state === 'focus') return pieceWhere(dateFrame(plain), ['focus-within'])
        if (state === 'invalid+focus') return pieceWhere(dateFrame(invalid), ['focus-within'])
        if (state === 'warning+focus') return pieceWhere(dateFrame(warning), ['focus-within'])
        if (state === 'disabled') return pieceWhere(dateFrame(disabled))
        return undefined
    },
    keys: {
        Tab: () => {
            const { plain } = TIME_FIELDS()
            const input = plain.find((element) => element.tag === 'input')
            const clear = byLabel(plain, TIME_FIELD_WORDS.clear)
            const pick = byLabel(plain, TIME_FIELD_WORDS.pick)
            return focusable(input) && focusable(clear) && focusable(pick)
                ? true
                : 'the input, the clear or the pick button is out of the tab order'
        },
        'Alt+ArrowDown (the input has focus and the field can be changed)': () =>
            opensOnAltDown(TimeField, { id: 'starts', label: 'Starts', value: '14:30', onValueChange: noop })
                ? true
                : 'Alt+ArrowDown does not open the list',
        'Enter, Space (the pick or the clear button has focus)': () => {
            const { plain } = TIME_FIELDS()
            return byLabel(plain, TIME_FIELD_WORDS.clear)?.tag === 'button' && byLabel(plain, TIME_FIELD_WORDS.pick)?.tag === 'button'
                ? true
                : 'the clear or the pick button is not a native button'
        },
        'ArrowUp, ArrowDown (the list is open)': () =>
            timesReached(['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown']) ===
            '09:00 09:00 09:30 10:00 10:30 10:30'
                ? true
                : 'the arrows do not move between the times, stopping at the ends',
        'Home, End (the list is open)': () =>
            timesReached(['End', 'Home']) === '10:30 09:00' ? true : 'Home and End do not go to the first and the last time',
        'Enter, Space (the list is open)': async () =>
            (await pickedFrom(TimeField, TIMES_OFFERED, () => [...document.querySelectorAll<HTMLElement>('[role="option"]')][2])) ===
                'value 10:00 open false' &&
            (await pickedFrom(TimeField, { ...TIMES_OFFERED, value: '09:30:00', seconds: true }, () =>
                [...document.querySelectorAll<HTMLElement>('[role="option"]')].at(-1),
            )) === 'value 10:30:00 open false'
                ? true
                : 'picking a time does not close the list',
        'Escape (the list is open)': BASE_UI('Popover', 'closes on Escape and puts focus back on its trigger'),
    },
    more: () =>
        layoutChecks('time-field', {
            listMaxHeight: () => numberIn(TIME_FIELD, /className="max-h-(\d+) /, 'step'),
        }),
}

// Computed field

const computedField = (props: Partial<ComputedFieldProps> = {}) =>
    draw(ComputedField, {
        id: 'depth',
        label: 'Depth',
        value: '4.2',
        unit: 'm',
        why: 'The level less the zero',
        formula: 'level - zero',
        ...props,
    })
const COMPUTED_FIELDS = once(() => ({ valued: computedField() }))
const computedInput = (elements: El[]) => elements.find((element) => element.tag === 'input')

const COMPUTED_FIELD_ADAPTER: Adapter = {
    wordObjects: { COMPUTED_FIELD_WORDS },
    complete: ['COMPUTED_FIELD_WORDS'],
    words: {
        pending: 'COMPUTED_FIELD_WORDS.pending',
        computed: 'COMPUTED_FIELD_WORDS.computed',
    },
    options: {},
    size: (size, key) => {
        const { valued } = COMPUTED_FIELDS()
        if (size === 'control') return pieceWhere(computedInput(valued))
        if (size === 'why') {
            const row = valued.find((element) => element.tag === 'span' && element.parent?.attrs.id === 'depth-help')
            return key === 'icon' ? pieceWhere(iconOf(valued, row)) : pieceWhere(row)
        }
        return undefined
    },
    paint: (_, name, state) => {
        const { valued } = COMPUTED_FIELDS()
        const row = valued.find((element) => element.tag === 'span' && element.parent?.attrs.id === 'depth-help')
        if (name === 'control') return pieceWhere(computedInput(valued), state === 'focus' ? ['focus-visible'] : [])
        if (name === 'hint') return pieceWhere(byText(valued, 'span', COMPUTED_FIELD_WORDS.computed))
        if (name === 'whyIcon') return pieceWhere(iconOf(valued, row))
        if (name === 'why') return pieceWhere(valued.find((element) => element.attrs.id === 'depth-help')?.parent)
        if (name === 'formula') return pieceWhere(byText(valued, 'span', 'level - zero'))
        return undefined
    },
    effect: (state) => (state === 'focus' ? pieceWhere(computedInput(COMPUTED_FIELDS().valued), ['focus-visible']) : undefined),
    keys: {
        Tab: () => (focusable(computedInput(COMPUTED_FIELDS().valued)) ? 'the value is in the tab order' : true),
    },
}

// Repeated group

const REPEATED_GROUP = source('components/RepeatedGroup.tsx')
const REPEATED_DRAG = source('components/RepeatedDrag.tsx')
const SORTABLE = source('components/Sortable.tsx')
const STEP_ROWS = [{ key: 'fetch' }, { key: 'upload' }]
const repeatedGroup = (props: Partial<RepeatedGroupProps> = {}) =>
    draw(
        TooltipProvider,
        {},
        createElement(RepeatedGroup, {
            label: 'Steps',
            rows: STEP_ROWS,
            children: () => null,
            onAdd: noop,
            onRemove: noop,
            onMove: noop,
            ...props,
        }),
    )
const REPEATED_GROUPS = once(() => ({
    plain: repeatedGroup(),
    marked: repeatedGroup({
        required: true,
        description: 'Each step runs after the one before.',
        error: 'Add a step',
    }),
    worded: repeatedGroup({ required: true, requiredMark: 'word' }),
}))
const groupHead = (elements: El[]) => elements.find((element) => classesOf(element).includes('min-h-(--density-control-sm)'))
const rowHeadOf = (elements: El[]) =>
    elements.find((element) => element.tag === 'div' && element.parent?.tag === 'section' && classesOf(element).includes('-my-1'))

const REPEATED_GROUP_ADAPTER: Adapter = {
    wordObjects: { REPEATED_GROUP_WORDS },
    complete: ['REPEATED_GROUP_WORDS'],
    words: {
        add: 'REPEATED_GROUP_WORDS.add',
        remove: 'REPEATED_GROUP_WORDS.remove',
        moveUp: 'REPEATED_GROUP_WORDS.moveUp',
        moveDown: 'REPEATED_GROUP_WORDS.moveDown',
        item: ['REPEATED_GROUP_WORDS.item', (said: (place: number) => string, fill) => said(Number(fill.place))],
        itemAction: [
            'REPEATED_GROUP_WORDS.itemAction',
            (said: (action: string, item: string) => string, fill) => said(String(fill.action), String(fill.item)),
        ],
        first: 'REPEATED_GROUP_WORDS.first',
        last: 'REPEATED_GROUP_WORDS.last',
        required: 'REPEATED_GROUP_WORDS.required',
        issueCritical: 'REPEATED_GROUP_WORDS.issueCritical',
        issueWarning: 'REPEATED_GROUP_WORDS.issueWarning',
    },
    options: {
        requiredMark: propValues(REPEATED_GROUP, 'RepeatedGroupProps', 'requiredMark'),
    },
    size: (size, key) => {
        const { plain, marked } = REPEATED_GROUPS()
        switch (size) {
            case 'group':
                return pieceWhere(plain.find((element) => element.tag === 'fieldset'))
            case 'head':
                return pieceWhere(groupHead(plain))
            case 'title':
                return pieceWhere(plain.find((element) => element.attrs.tabindex === '-1'))
            case 'issueMark':
                return pieceWhere(marked.find((element) => classesOf(element).includes('size-(--density-control-sm)')))
            case 'row':
                return pieceWhere(plain.find((element) => element.tag === 'section'))
            case 'rowHead':
                return pieceWhere(rowHeadOf(plain))
            case 'move':
                return pieceWhere(
                    byLabel(plain, REPEATED_GROUP_WORDS.itemAction(REPEATED_GROUP_WORDS.moveUp, REPEATED_GROUP_WORDS.item(2))),
                )
            case 'grip':
                return key === 'gap'
                    ? {
                          layers: [literalAfter(REPEATED_DRAG, '<SortableItem', 'className=')],
                          on: [],
                      }
                    : undefined
            default:
                return undefined
        }
    },
    paint: (_, name, state) => {
        const { plain, marked, worded } = REPEATED_GROUPS()
        const on = state === 'hover' ? ['hover'] : state === 'shut' ? ['aria-disabled'] : []
        const { moveUp, moveDown, remove, item, itemAction } = REPEATED_GROUP_WORDS
        switch (name) {
            case 'title':
                return pieceWhere(plain.find((element) => element.attrs.tabindex === '-1'))
            case 'requiredStar':
                return pieceWhere(marked.find((element) => element.tag === 'span' && element.text === '*'))
            case 'requiredWord':
                return pieceWhere(byText(worded, 'span', REPEATED_GROUP_WORDS.required))
            case 'description':
                return pieceWhere(marked.find((element) => element.tag === 'p'))
            case 'row':
                return pieceWhere(plain.find((element) => element.tag === 'section'))
            case 'itemName':
                return pieceWhere(byText(plain, 'span', item(1)))
            case 'add':
                return pieceWhere(byText(plain, 'button', REPEATED_GROUP_WORDS.add), on)
            // The first row's Move up and the last row's Move down are the shut ones.
            case 'moveUp':
                return pieceWhere(byLabel(plain, itemAction(moveUp, item(state === 'shut' ? 1 : 2))), on)
            case 'moveDown':
                return pieceWhere(byLabel(plain, itemAction(moveDown, item(state === 'shut' ? 2 : 1))), on)
            case 'remove':
                return pieceWhere(
                    plain.find((element) => element.tag === 'button' && element.attrs['aria-label'] === itemAction(remove, item(1))),
                    on,
                )
            default:
                return undefined
        }
    },
    effect: (state) => {
        if (state !== 'shut') return undefined
        const shut = byLabel(
            REPEATED_GROUPS().plain,
            REPEATED_GROUP_WORDS.itemAction(REPEATED_GROUP_WORDS.moveUp, REPEATED_GROUP_WORDS.item(1)),
        )
        return shut === undefined
            ? undefined
            : {
                  layers: [classesOf(shut)],
                  on: ['aria-disabled'],
                  around: ancestors(shut),
                  focusable: focusable(shut),
              }
    },
    keys: {
        Tab: () => {
            const { plain } = REPEATED_GROUPS()
            const { moveUp, moveDown, item, itemAction } = REPEATED_GROUP_WORDS
            return focusable(byText(plain, 'button', REPEATED_GROUP_WORDS.add)) &&
                focusable(byLabel(plain, itemAction(moveDown, item(1)))) &&
                focusable(byLabel(plain, itemAction(moveUp, item(1))))
                ? true
                : 'Add or a Move, a shut one included, is out of the tab order'
        },
        'Enter, Space (Add, a Move or a Remove has focus)': () =>
            byText(REPEATED_GROUPS().plain, 'button', REPEATED_GROUP_WORDS.add) !== undefined &&
            byLabel(REPEATED_GROUPS().plain, REPEATED_GROUP_WORDS.itemAction(REPEATED_GROUP_WORDS.moveDown, REPEATED_GROUP_WORDS.item(1)))
                ?.tag === 'button'
                ? true
                : 'Add or a Move is not a native button',
        'ArrowUp, ArrowDown (a grip has focus, inside a RepeatedDrag)': () =>
            /<SortableGrip/.test(REPEATED_DRAG) && sortableStep('ArrowUp', 'list') === -1 && sortableStep('ArrowDown', 'list') === 1
                ? true
                : 'the grip does not move its row with the arrows',
        'Enter, Space (a grip has focus, inside a RepeatedDrag)': () =>
            /useSensor\(KeyboardSensor/.test(DRAG_DROP) ? true : 'no keyboard sensor picks a row up in the drag scope',
        'Escape (a row is picked up)': () =>
            /useSensor\(KeyboardSensor/.test(DRAG_DROP) ? true : 'no keyboard sensor puts a row back in the drag scope',
    },
    more: () =>
        layoutChecks('repeated-group', {
            descriptionPull: () => numberIn(REPEATED_GROUP, /<p className="-mt-(\d+) /, 'step'),
            rowHeadPull: () => numberIn(REPEATED_GROUP, /<div className="-my-(\d+) /, 'step'),
            gripTop: () => numberIn(REPEATED_DRAG, /<SortableGrip type="button" className="mt-(\d+)"/, 'step'),
        }),
}

// Period picker

const PERIOD_PICKER = source('components/PeriodPicker.tsx')
const PERIODS = source('lib/periods.ts')
const periodPicker = (props: Partial<PeriodPickerProps> = {}) =>
    draw(PeriodPicker, {
        type: 'monthly',
        value: '202610',
        onValueChange: noop,
        today: '2026-11-08',
        ...props,
    })
/** Whether choosing Other in a period picker drawn in the page, opened by a press on its trigger, opens the typed input. */
const otherOpensTyping = () =>
    liveWaiting(
        createElement(PeriodPicker, { type: 'monthly', value: '202610', onValueChange: noop, today: '2026-11-08' }),
        async (box) => {
            const trigger = box.querySelector<HTMLElement>('[role="combobox"]')
            const other = () =>
                [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((one) => one.textContent === PERIOD_PICKER_WORDS.other)
            const closed = box.querySelector(`input[aria-label="${PERIOD_PICKER_WORDS.typed}"]`) === null
            await act(async () => {
                trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }))
                trigger?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
                trigger?.click()
            })
            if (!(await until(() => other() !== undefined))) return false
            await act(async () => {
                other()?.click()
            })
            return closed && (await until(() => box.querySelector(`input[aria-label="${PERIOD_PICKER_WORDS.typed}"]`) !== null))
        },
    )
const PERIOD_PICKERS = once(() => ({
    plain: periodPicker(),
    empty: periodPicker({ value: null }),
    disabled: periodPicker({ disabled: true }),
    typed: periodPicker({ value: '202401' }),
    typedDisabled: periodPicker({ value: '202401', disabled: true }),
    refused: periodPicker({ value: 'harbor' }),
    // In a field with a critical issue, the trigger wears the edge.
    inField: draw(Field, {
        id: 'period',
        label: 'Period',
        error: 'Choose a period',
        children: createElement(PeriodPicker, {
            type: 'monthly',
            value: '202610',
            onValueChange: noop,
            today: '2026-11-08',
        }),
    }),
}))
const periodTrigger = (elements: El[]) => elements.find((element) => element.attrs['data-slot'] === 'select-trigger')
const periodTyped = (elements: El[]) =>
    elements.find((element) => element.tag === 'input' && element.attrs['aria-label'] === PERIOD_PICKER_WORDS.typed)
const periodIdOf = (elements: El[]) => elements.find((element) => element.tag === 'span' && classesOf(element).includes('font-mono'))
const triggerOn = (elements: El[], on: string[]): Where | undefined => {
    const trigger = periodTrigger(elements)
    return trigger === undefined
        ? undefined
        : {
              layers: [classesOf(trigger)],
              on,
              around: ancestors(trigger),
              focusable: focusable(trigger),
          }
}
/** A word of the period labels that is one entry of a list or a record. */
const entry = (path: string, at: string | number): WordSource => [path, (said: Record<string | number, string>) => said[at]]

const PERIOD_PICKER_ADAPTER: Adapter = {
    wordObjects: { PERIOD_PICKER_WORDS },
    complete: ['PERIOD_PICKER_WORDS'],
    words: {
        empty: 'PERIOD_PICKER_WORDS.empty',
        otherType: [
            'PERIOD_PICKER_WORDS.otherType',
            (said: (id: unknown, its: unknown, wanted: unknown, example: unknown) => string, fill) =>
                said(fill.id, fill.its, fill.wanted, fill.example),
        ],
        notPeriod: [
            'PERIOD_PICKER_WORDS.notPeriod',
            (said: (text: unknown, wanted: unknown, example: unknown) => string, fill) => said(fill.text, fill.wanted, fill.example),
        ],
        ...Object.fromEntries(
            PERIOD_PICKER_WORDS.monthNames.map((_, at) => [`monthNames.${String(at)}`, entry('PERIOD_PICKER_WORDS.monthNames', at)]),
        ),
        ...Object.fromEntries(
            PERIOD_PICKER_WORDS.shortMonthNames.map((_, at) => [
                `shortMonthNames.${String(at)}`,
                entry('PERIOD_PICKER_WORDS.shortMonthNames', at),
            ]),
        ),
        ...Object.fromEntries(
            Object.keys(PERIOD_PICKER_WORDS.types).map((type) => [`types.${type}`, entry('PERIOD_PICKER_WORDS.types', type)]),
        ),
        day: [
            'PERIOD_PICKER_WORDS.day',
            (said: (month: unknown, date: unknown, year: unknown) => string, fill) => said(fill.month, fill.date, fill.year),
        ],
        week: [
            'PERIOD_PICKER_WORDS.week',
            (said: (week: unknown, year: unknown, startMonth: unknown, startDate: unknown) => string, fill) =>
                said(fill.week, fill.year, fill.startMonth, fill.startDate),
        ],
        month: ['PERIOD_PICKER_WORDS.month', (said: (month: unknown, year: unknown) => string, fill) => said(fill.month, fill.year)],
        months: [
            'PERIOD_PICKER_WORDS.months',
            (said: (first: unknown, last: unknown, year: unknown) => string, fill) => said(fill.first, fill.last, fill.year),
        ],
        year: ['PERIOD_PICKER_WORDS.year', (said: (year: unknown) => string, fill) => said(fill.year)],
        issueCritical: 'PERIOD_PICKER_WORDS.issueCritical',
        issueWarning: 'PERIOD_PICKER_WORDS.issueWarning',
        other: 'PERIOD_PICKER_WORDS.other',
        typed: 'PERIOD_PICKER_WORDS.typed',
        placeholder: 'PERIOD_PICKER_WORDS.placeholder',
    },
    options: {
        type: [...(/export type PeriodType = ([^\n]+)/.exec(PERIODS)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
    },
    size: (size) => {
        const { plain, typed } = PERIOD_PICKERS()
        switch (size) {
            case 'picker':
                return pieceWhere(plain[0])
            case 'trigger':
                return triggerOn(plain, ['data-[size=md]'])
            case 'row':
                return pieceWhere(periodIdOf(plain)?.parent)
            case 'periodId':
                return pieceWhere(periodIdOf(plain))
            case 'typed':
                return pieceWhere(periodTyped(typed))
            default:
                return undefined
        }
    },
    paint: (_, name, state) => {
        const { plain, empty, disabled, typed, typedDisabled, refused } = PERIOD_PICKERS()
        switch (name) {
            case 'trigger':
                if (state === 'placeholder') return triggerOn(empty, ['data-placeholder'])
                if (state === 'disabled') return triggerOn(disabled, ['disabled'])
                if (state === 'fieldInvalid') return triggerOn(PERIOD_PICKERS().inField, [])
                return triggerOn(plain, state === 'focus' ? ['focus-visible'] : [])
            case 'list':
                return { layers: [POPUP_LOOK, SELECT_LIST.list], on: [] }
            case 'row':
                return { layers: [SELECT_LIST.row], on: rowOn(state) }
            case 'periodId':
                return {
                    layers: [SELECT_LIST.row, classesOf(periodIdOf(plain))],
                    on: rowOn(state),
                }
            case 'separator':
                return { layers: [SELECT_LIST.separator], on: [] }
            case 'typed': {
                const drawn = state.startsWith('invalid') ? refused : state === 'disabled' ? typedDisabled : typed
                const on = state === 'disabled' ? ['disabled'] : state.endsWith('typedFocus') ? ['focus-visible'] : []
                return pieceWhere(periodTyped(drawn), state.startsWith('invalid') ? ['aria-invalid', ...on] : on)
            }
            default:
                return undefined
        }
    },
    effect: (state) => {
        const { disabled, typed, refused } = PERIOD_PICKERS()
        if (state === 'typedFocus') return pieceWhere(periodTyped(typed), ['focus-visible'])
        if (state === 'invalid+typedFocus') return pieceWhere(periodTyped(refused), ['aria-invalid', 'focus-visible'])
        if (state === 'disabled') return triggerOn(disabled, ['disabled'])
        return undefined
    },
    keys: {
        Tab: () => {
            const { plain, typed, disabled } = PERIOD_PICKERS()
            return focusable(periodTrigger(plain)) && focusable(periodTyped(typed)) && !focusable(periodTrigger(disabled))
                ? true
                : 'the trigger or the typed input is out of the tab order, or a disabled one in it'
        },
        'Enter, Space, ArrowDown, ArrowUp (the trigger has focus)': () => {
            const trigger = periodTrigger(PERIOD_PICKERS().plain)
            return trigger?.tag === 'button' && trigger.attrs.role === 'combobox' ? true : "the trigger is not Base UI's combobox button"
        },
        'ArrowDown, ArrowUp (the list is open)': BASE_UI('select', 'moves the highlight'),
        'Enter, Space (a row is highlighted)': async () =>
            (await otherOpensTyping()) ? true : 'Other period does not open the typed input',
        'Escape (the list is open)': () => focusBack(SELECT),
    },
    more: () =>
        layoutChecks('period-picker', {
            listMaxHeight: () => numberIn(PERIOD_PICKER, /<SelectContent alignItemWithTrigger=\{false\} className="max-h-(\d+)"/, 'step'),
            issueRoom: () => numberIn(PERIOD_PICKER, /cn\('pr-(\d+)', ISSUE_EDGE\.critical\)/, 'step'),
        }),
}

// Tree select

const TREE_SELECT = source('components/TreeSelect.tsx')
const TREE = source('components/Tree.tsx')
const POPOVER = source('components/ui/popover.tsx')
const BARE_INPUT = literalAfter(source('components/ui/input.tsx'), 'const BARE =')
const REGIONS: TreeNode[] = [
    {
        id: 'europe',
        label: 'Europe',
        icon: Folder,
        meta: 2,
        children: [
            {
                id: 'norway',
                label: 'Norway',
                children: [
                    { id: 'bergen', label: 'Bergen' },
                    { id: 'oslo', label: 'Oslo' },
                ],
            },
            { id: 'portugal', label: 'Portugal' },
        ],
    },
]
const treeSelect = (props: Partial<TreeSelectProps> = {}) =>
    draw(TreeSelect, {
        nodes: REGIONS,
        value: ['bergen'],
        onValueChange: noop,
        ...props,
    })
const tree = (props: Partial<TreeProps> = {}) =>
    draw(Tree, {
        label: TREE_SELECT_WORDS.search,
        nodes: REGIONS,
        selected: ['bergen'],
        defaultExpanded: ['europe', 'norway'],
        unavailable: (node: TreeNode) => (node.id === 'oslo' ? 'Outside the assignment' : undefined),
        ...props,
    })
const TREE_SELECTS = once(() => ({
    plain: treeSelect(),
    empty: treeSelect({ value: [] }),
    several: treeSelect({ value: ['bergen', 'portugal'] }),
    refused: treeSelect({ invalid: true }),
    single: tree(),
    multiple: tree({ selectionMode: 'multiple' }),
    found: tree({ query: 'Ber' }),
}))
const treeTrigger = (elements: El[]) => elements.find((element) => element.attrs['data-slot'] === 'popover-trigger')
const treeRow = (elements: El[], id: string) =>
    elements.find((element) => element.attrs.role === 'treeitem' && element.attrs['data-id'] === id)
/** A node's own icon, after its toggle's chevron: the first row's 16 icon. */
const nodeIcon = (elements: El[]) => {
    const row = treeRow(elements, 'europe')
    return row === undefined
        ? undefined
        : elements.find((element) => element.tag === 'svg' && classesOf(element).includes('size-4') && within(element, row))
}
const treeToggle = (elements: El[]) =>
    elements.find((element) => element.tag === 'button' && element.attrs.tabindex === '-1' && classesOf(element).includes('size-5'))
/** The popup's parts, which open in a portal no server drawing reaches: their classes are read from the sources. */
const TREE_SELECT_POPUP = {
    popup: [POPUP_LOOK, literalAfter(POPOVER, 'data-slot="popover-content"'), literalAfter(TREE_SELECT, '<PopoverContent', 'className=')],
    searchBar: literalAfter(TREE_SELECT, '<PopoverContent', '<div className='),
    searchIcon: literalAfter(TREE_SELECT, '<Search className='),
    search: [BARE_INPUT, literalAfter(TREE_SELECT, 'aria-label={words.search}', 'className=')],
    clear: literalAfter(TREE_SELECT, '!optional && (', 'className='),
    clearIcon: literalAfter(TREE_SELECT, '!optional && (', '<X className='),
    list: /<div className="(max-h-\d+ overflow-y-auto p-\d+)"/.exec(TREE_SELECT)?.[1] ?? '',
    clearRow: literalAfter(TREE_SELECT, 'aria-pressed={value.length === 0}', 'className={cn('),
    clearRowChosen: literalAfter(TREE_SELECT, 'aria-pressed={value.length === 0}', 'value.length === 0 &&'),
    statusRow: literalAfter(TREE, 'key={`${row.node.id}:status`}', 'className='),
    failed: literalAfter(TREE, 'key={`${row.node.id}:status`}', '<span className="size-5 shrink-0" aria-hidden />', '<span className='),
    retry: literalAfter(TREE, 'onClick={() => retry(row.node.id)}', 'className='),
    retryIcon: literalAfter(TREE, 'onClick={() => retry(row.node.id)}', '<RotateCw className='),
    trailPath: literalAfter(TREE, '<span ref={trailRef}', 'className='),
    note: literalAfter(TREE, "note === 'searching' ? (", '<p className='),
}
const TREE_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
    rowFocus: ['focus-visible'],
    invalid: ['aria-invalid'],
    'invalid+focus': ['aria-invalid', 'focus-visible'],
    'chosen+hover': ['hover'],
    checked: ['data-checked'],
    mixed: ['data-indeterminate'],
    shut: ['disabled'],
}
/** Sites for a tree drawn in the page: Europe holds Norway, which holds Bergen, and Asia stands after it. */
const SITES: TreeNode[] = [
    { id: 'europe', label: 'Europe', children: [{ id: 'norway', label: 'Norway', children: [{ id: 'bergen', label: 'Bergen' }] }] },
    { id: 'asia', label: 'Asia' },
]
/** A tree of the sites drawn in the page, handed to `look` with a way to find a row by its node's id. */
const liveTree = <T>(props: Partial<TreeProps>, look: (row: (id: string) => HTMLElement | null) => T) =>
    live(createElement(Tree, { nodes: SITES, label: 'Sites', selectionMode: 'single', ...props }), (box) =>
        look((id) => box.querySelector<HTMLElement>(`[role="treeitem"][data-id="${id}"]`)),
    )
/** Whether a key on a tree's first row chooses it. */
const treeChooses = (key: string) => {
    const chosen: string[][] = []
    liveTree({ onSelectedChange: (ids) => chosen.push(ids) }, (row) => press(row('europe'), key))
    return chosen.map((ids) => ids.join()).join(' ') === 'europe'
}

/** What an open tree select, one choice or `multiple`, says when Enter chooses its first row: `value <ids>` and `open <open>`. */
const treeSelectChooses = (multiple: boolean) => {
    const said: string[] = []
    const props = {
        nodes: REGIONS,
        value: [],
        multiple,
        onValueChange: (ids: string[]) => said.push(`value ${ids.join()}`),
        defaultOpen: true,
        onOpenChange: (open: boolean) => said.push(`open ${String(open)}`),
    }
    return live(createElement(TreeSelect, props), () => {
        press(document.querySelector('[role="treeitem"][data-id="europe"]'), 'Enter')
        return said.join(', ')
    })
}

const TREE_SELECT_ADAPTER: Adapter = {
    wordObjects: { TREE_SELECT_WORDS },
    complete: ['TREE_SELECT_WORDS'],
    words: {
        placeholder: 'TREE_SELECT_WORDS.placeholder',
        search: 'TREE_SELECT_WORDS.search',
        clear: 'TREE_SELECT_WORDS.clear',
        empty: 'TREE_SELECT_WORDS.empty',
        emptyBranch: 'TREE_SELECT_WORDS.emptyBranch',
        selected: ['TREE_SELECT_WORDS.selected', (said: (count: number) => string, fill) => said(Number(fill.count))],
        loading: 'TREE_SELECT_WORDS.loading',
        failed: 'TREE_SELECT_WORDS.failed',
        retry: 'TREE_SELECT_WORDS.retry',
        searching: 'TREE_SELECT_WORDS.searching',
        searchFailed: 'TREE_SELECT_WORDS.searchFailed',
    },
    options: {},
    size: (size, key) => {
        const { plain, single, multiple } = TREE_SELECTS()
        const trigger = treeTrigger(plain)
        const literal = (classes: string): Where => ({ layers: [classes], on: [] })
        switch (size) {
            case 'trigger':
                return pieceWhere(trigger)
            case 'value':
                return pieceWhere(plain.find((element) => element.tag === 'span' && element.parent === trigger))
            case 'chevron':
                return pieceWhere(iconOf(plain, trigger))
            case 'searchBar':
                return literal(TREE_SELECT_POPUP.searchBar)
            case 'searchIcon':
                return literal(TREE_SELECT_POPUP.searchIcon)
            case 'search':
                return { layers: TREE_SELECT_POPUP.search, on: [] }
            case 'clear':
                return literal(key === 'icon' ? TREE_SELECT_POPUP.clearIcon : TREE_SELECT_POPUP.clear)
            case 'list':
                return literal(TREE_SELECT_POPUP.list)
            case 'clearRow':
                return literal(TREE_SELECT_POPUP.clearRow)
            case 'row':
                return pieceWhere(treeRow(single, 'europe'))
            case 'toggle':
                return key === 'icon' ? pieceWhere(iconOf(single, treeToggle(single))) : pieceWhere(treeToggle(single))
            case 'icon':
                return pieceWhere(nodeIcon(single))
            case 'checkbox':
                return pieceWhere(multiple.find((element) => element.attrs['data-slot'] === 'checkbox'))
            case 'statusRow':
                return literal(TREE_SELECT_POPUP.statusRow)
            case 'retry':
                return literal(key === 'icon' ? TREE_SELECT_POPUP.retryIcon : TREE_SELECT_POPUP.retry)
            case 'note':
                return literal(TREE_SELECT_POPUP.note)
            default:
                return undefined
        }
    },
    paint: (_, name, state) => {
        const { plain, empty, several, refused, single, multiple, found } = TREE_SELECTS()
        const on = state.split('+').flatMap((one) => TREE_ON[one] ?? [])
        const literal = (...layers: string[]): Where => ({ layers, on })
        switch (name) {
            case 'trigger':
                return pieceWhere(treeTrigger(state.startsWith('invalid') ? refused : plain), on)
            case 'value':
                return pieceWhere(
                    empty.find(
                        (element) =>
                            element.tag === 'span' && element.text === TREE_SELECT_WORDS.placeholder && element.parent?.tag === 'span',
                    ),
                )
            case 'path':
                return pieceWhere(plain.find((element) => element.tag === 'span' && element.text === 'Europe / Norway'))
            case 'count':
                return pieceWhere(several.find((element) => element.attrs['aria-label'] === TREE_SELECT_WORDS.selected(2)))
            case 'chevron':
                return pieceWhere(iconOf(plain, treeTrigger(plain)))
            case 'popup':
                return { layers: TREE_SELECT_POPUP.popup, on: [] }
            case 'searchBar':
                return literal(TREE_SELECT_POPUP.searchBar)
            case 'searchIcon':
                return literal(TREE_SELECT_POPUP.searchIcon)
            case 'search':
                return { layers: TREE_SELECT_POPUP.search, on: [] }
            case 'clear':
                return literal(TREE_SELECT_POPUP.clear)
            case 'clearRow':
                return literal(TREE_SELECT_POPUP.clearRow, ...(state.startsWith('chosen') ? [TREE_SELECT_POPUP.clearRowChosen] : []))
            case 'row':
                return pieceWhere(treeRow(single, state.startsWith('chosen') ? 'bergen' : state === 'shut' ? 'oslo' : 'europe'), on)
            case 'toggle':
                return pieceWhere(treeToggle(single), on)
            case 'icon':
                return pieceWhere(nodeIcon(single))
            case 'checkbox':
                return pieceWhere(
                    multiple.find((element) => element.attrs['data-slot'] === 'checkbox'),
                    on,
                )
            case 'match':
                return pieceWhere(found.find((element) => element.tag === 'mark'))
            case 'trailPath':
                return literal(TREE_SELECT_POPUP.trailPath)
            case 'reason':
                return pieceWhere(single.find((element) => element.tag === 'span' && element.attrs.title === 'Outside the assignment'))
            case 'meta':
                return pieceWhere(
                    single.find((element) => element.tag === 'span' && element.text === '2' && classesOf(element).includes('tabular-nums')),
                )
            case 'loadingRow':
                return literal(TREE_SELECT_POPUP.statusRow)
            case 'failedRow':
                return literal(TREE_SELECT_POPUP.statusRow, TREE_SELECT_POPUP.failed)
            case 'retry':
                return literal(TREE_SELECT_POPUP.retry)
            case 'note':
                return literal(TREE_SELECT_POPUP.note)
            default:
                return undefined
        }
    },
    effect: (state) => {
        const { plain, refused } = TREE_SELECTS()
        if (state === 'focus') return pieceWhere(treeTrigger(plain), ['focus-visible'])
        if (state === 'invalid+focus') return pieceWhere(treeTrigger(refused), ['aria-invalid', 'focus-visible'])
        return undefined
    },
    keys: {
        Tab: () => (focusable(treeTrigger(TREE_SELECTS().plain)) ? true : 'the trigger is out of the tab order'),
        'Enter, Space (the trigger has focus)': () =>
            treeTrigger(TREE_SELECTS().plain)?.tag === 'button' ? true : "the trigger is not Base UI's popover button",
        'ArrowDown, ArrowUp (a row has focus)': () =>
            liveTree({}, (row) => {
                press(row('europe'), 'ArrowDown')
                const down = document.activeElement === row('asia')
                press(row('asia'), 'ArrowUp')
                return down && document.activeElement === row('europe')
            })
                ? true
                : 'the tree does not move by ArrowDown and ArrowUp',
        'Home, End (a row has focus)': () =>
            liveTree({}, (row) => {
                press(row('europe'), 'End')
                const end = document.activeElement === row('asia')
                press(row('asia'), 'Home')
                return end && document.activeElement === row('europe')
            })
                ? true
                : 'the tree does not move by Home and End',
        'Shift+ArrowDown, Shift+ArrowUp (a row has focus)': () => {
            const chosen: string[] = []
            const down = liveTree({ selectionMode: 'multiple', onSelectedChange: (ids) => chosen.push(ids.join()) }, (row) => {
                act(() => row('europe')?.focus())
                press(row('europe'), 'ArrowDown', { shiftKey: true })
                return document.activeElement === row('asia')
            })
            const up = liveTree({ selectionMode: 'multiple', onSelectedChange: (ids) => chosen.push(ids.join()) }, (row) => {
                act(() => row('asia')?.focus())
                press(row('asia'), 'ArrowUp', { shiftKey: true })
                return document.activeElement === row('europe')
            })
            return down && up && chosen.join(' | ') === 'europe,asia | europe,asia'
                ? true
                : `Shift with the arrows chose ${chosen.join(' | ')}`
        },
        'Shift+Click (a row has focus)': () => {
            const chosen: string[] = []
            liveTree({ selectionMode: 'multiple', onSelectedChange: (ids) => chosen.push(ids.join()) }, (row) => {
                act(() => row('europe')?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
                act(() => row('asia')?.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true })))
            })
            return chosen.join(' | ') === 'europe | europe,asia' ? true : `a press, then Shift with a press, chose ${chosen.join(' | ')}`
        },
        'ArrowRight (a row has focus)': () =>
            liveTree({}, (row) => {
                press(row('europe'), 'ArrowRight')
                return row('europe')?.getAttribute('aria-expanded') === 'true' && row('norway') !== null
            })
                ? true
                : 'ArrowRight does not open a branch',
        'ArrowLeft (a row has focus)': () =>
            liveTree({ defaultExpanded: ['europe'] }, (row) => {
                press(row('europe'), 'ArrowLeft')
                return row('europe')?.getAttribute('aria-expanded') === 'false' && row('norway') === null
            })
                ? true
                : 'ArrowLeft does not close a branch',
        'Enter, Space (a row has focus)': () =>
            treeChooses('Enter') &&
            treeChooses(' ') &&
            treeSelectChooses(false) === 'value europe, open false' &&
            treeSelectChooses(true) === 'value europe'
                ? true
                : 'a row is not chosen by Enter or Space, or a single choice does not close the popup',
        'Escape (the popup is open)': () => focusBack(POPOVER),
    },
    more: () =>
        layoutChecks('tree-select', {
            popupMinWidth: () => numberIn(TREE_SELECT_POPUP.popup[2], /\bmin-w-(\d+)\b/, 'step'),
            popupOffset: () => numberIn(POPOVER, /sideOffset = (\d+),/),
            listMaxHeight: () => numberIn(TREE_SELECT_POPUP.list, /\bmax-h-(\d+)\b/, 'step'),
            indent: () => numberIn(TREE, /paddingLeft: `calc\(\$\{row\.level - 1\} \* (\d+)rem/, 'rem'),
            indentStart: () => numberIn(TREE, /paddingLeft: `calc\(\$\{row\.level - 1\} \* \d+rem \+ ([\d.]+)rem\)`/, 'rem'),
        }),
}

// Tree

/** What a tree of the sites says once a row is renamed from F2 to each name in turn, Enter after each: `refused <reason>` while the field stays open, `kept` once it closes. */
const treeRenames = (names: string[]) =>
    liveWaiting(
        createElement(Tree, {
            nodes: SITES,
            label: 'Sites',
            onRename: (_id: string, name: string) => (name === 'Asia' ? Promise.resolve('A site is called Asia already') : undefined),
        }),
        async (box) => {
            const said: string[] = []
            const row = () => box.querySelector<HTMLElement>('[role="treeitem"][data-id="europe"]')
            const field = () => row()?.querySelector<HTMLInputElement>('input') ?? null
            press(row(), 'F2')
            for (const name of names) {
                const input = field()
                if (input === null) return `no field for ${name}`
                input.value = name
                await pressWaiting(input, 'Enter')
                await until(() => field() === null || field()?.getAttribute('aria-invalid') === 'true')
                said.push(field() === null ? 'kept' : `refused ${box.querySelector('[role="alert"]')?.textContent ?? '(no reason said)'}`)
            }
            return said.join(', ')
        },
    )
/** The moves a tree of the sites hears when `key` with Alt is pressed on the row of `id`, Europe open. */
const treeKeyMoves = (id: string, key: string) => {
    const said: string[] = []
    liveTree(
        { defaultExpanded: ['europe'], onMove: (node, into, index) => said.push(`${node} into ${String(into)} at ${String(index)}`) },
        (row) => {
            act(() => row(id)?.focus())
            press(row(id), key, { altKey: true })
        },
    )
    return said.join(', ')
}

/** A row of a tree, with the list's classes under it, which give it its text. */
function treeRowWhere(elements: El[], id: string, on: string[] = []): Where | undefined {
    const row = treeRow(elements, id)
    const list = elements.find((element) => element.attrs.role === 'tree')
    return row === undefined ? undefined : { layers: [classesOf(list), classesOf(row)], on, around: ancestors(row) }
}

/** The tree's pieces drawn only while a row is renamed, refused, dragged or dropped on: their classes, read from the source. */
const TREE_PIECES = {
    renameField: literalAfter(TREE, 'function RenameField', 'className={cn('),
    renameKept: literalAfter(TREE, 'function RenameField', 'className={cn(', 'refused === null ? '),
    renameRefused: literalAfter(TREE, 'function RenameField', 'className={cn(', "refused === null ? 'border-primary' : "),
    refusal: literalAfter(TREE, 'id={refusalId}', 'className='),
    dropLine: literalAfter(TREE, "(at === 'before' || at === 'after') && (", 'className={cn('),
    dragging: literalAfter(TREE, "dragProps['data-dragging'] === true && "),
    dropInside: literalAfter(TREE, "at === 'inside' && "),
}

/** Trees with a row toggle and with row actions. */
const TREE_DRAWN = once(() => ({
    toggled: tree({ rowToggles: [{ id: 'show', icon: Eye, label: 'Show', value: () => true, onValueChange: () => undefined }] }),
    acting: tree({ actions: () => [{ id: 'rename', label: 'Rename', onSelect: () => undefined }] }),
}))

const TREE_ADAPTER: Adapter = {
    wordObjects: { TREE_WORDS },
    complete: ['TREE_WORDS'],
    words: {
        actions: 'TREE_WORDS.actions',
        loading: 'TREE_WORDS.loading',
        failed: 'TREE_WORDS.failed',
        retry: 'TREE_WORDS.retry',
        searching: 'TREE_WORDS.searching',
        searchFailed: 'TREE_WORDS.searchFailed',
        empty: 'TREE_WORDS.empty',
        emptyBranch: 'TREE_WORDS.emptyBranch',
        moved: [
            'TREE_WORDS.moved',
            (said: (item: string, into: string, place: number, count: number) => string, fill) =>
                said(String(fill.item), String(fill.into), Number(fill.place), Number(fill.count)),
        ],
        topLevel: 'TREE_WORDS.topLevel',
        rename: ['TREE_WORDS.rename', (said: (item: string) => string, fill) => said(String(fill.item))],
    },
    options: {
        selectionMode: propValues(TREE, 'TreeProps', 'selectionMode'),
        selectionBehavior: propValues(TREE, 'TreeProps', 'selectionBehavior'),
        cut: propValues(TREE, 'TreeProps', 'cut'),
    },
    size: (size, key) => {
        const { single, multiple } = TREE_SELECTS()
        const literal = (classes: string): Where => ({ layers: [classes], on: [] })
        switch (size) {
            case 'row':
                return treeRowWhere(single, 'europe')
            case 'toggle':
                return key === 'icon' ? pieceWhere(iconOf(single, treeToggle(single))) : pieceWhere(treeToggle(single))
            case 'icon':
                return pieceWhere(nodeIcon(single))
            case 'checkbox':
                return pieceWhere(multiple.find((element) => element.attrs['data-slot'] === 'checkbox'))
            case 'renameField':
                return literal(TREE_PIECES.renameField)
            case 'refusal':
                return literal(TREE_PIECES.refusal)
            case 'statusRow':
                return literal(TREE_SELECT_POPUP.statusRow)
            case 'retry':
                return literal(key === 'icon' ? TREE_SELECT_POPUP.retryIcon : TREE_SELECT_POPUP.retry)
            case 'note':
                return literal(TREE_SELECT_POPUP.note)
            default:
                return undefined
        }
    },
    paint: (_, name, state) => {
        const { single, multiple, found } = TREE_SELECTS()
        const on = state.split('+').flatMap((one) => TREE_ON[one] ?? [])
        const literal = (...layers: string[]): Where => ({ layers, on })
        switch (name) {
            case 'row':
                if (state === 'dragging') return literal(classesOf(treeRow(single, 'europe')), TREE_PIECES.dragging)
                if (state === 'dropInside') return literal(classesOf(treeRow(single, 'europe')), TREE_PIECES.dropInside)
                return treeRowWhere(single, state.startsWith('chosen') ? 'bergen' : state === 'shut' ? 'oslo' : 'europe', on)
            case 'toggle':
                return pieceWhere(treeToggle(single), on)
            case 'icon':
                return pieceWhere(nodeIcon(single))
            case 'checkbox':
                return pieceWhere(
                    multiple.find((element) => element.attrs['data-slot'] === 'checkbox'),
                    on,
                )
            case 'match':
                return pieceWhere(found.find((element) => element.tag === 'mark'))
            case 'trailPath':
                return literal(TREE_SELECT_POPUP.trailPath)
            case 'reason':
                return pieceWhere(single.find((element) => element.tag === 'span' && element.attrs.title === 'Outside the assignment'))
            case 'meta':
                return pieceWhere(
                    single.find((element) => element.tag === 'span' && element.text === '2' && classesOf(element).includes('tabular-nums')),
                )
            case 'rowToggles':
                return pieceWhere(
                    TREE_DRAWN().toggled.find((element) => element.attrs['data-slot'] === 'tree-toggle'),
                    on,
                )
            case 'actions':
                return pieceWhere(TREE_DRAWN().acting.find((element) => element.attrs['aria-label'] === TREE_WORDS.actions))
            case 'renameField':
                return literal(TREE_PIECES.renameField, state === 'refused' ? TREE_PIECES.renameRefused : TREE_PIECES.renameKept)
            case 'refusal':
                return literal(TREE_PIECES.refusal)
            case 'dropLine':
                return literal(TREE_PIECES.dropLine)
            case 'loadingRow':
            case 'emptyRow':
                return literal(TREE_SELECT_POPUP.statusRow)
            case 'failedRow':
                return literal(TREE_SELECT_POPUP.statusRow, TREE_SELECT_POPUP.failed)
            case 'retry':
                return literal(TREE_SELECT_POPUP.retry)
            case 'note':
                return literal(TREE_SELECT_POPUP.note)
            default:
                return undefined
        }
    },
    effect: () => skip('it states no effects'),
    keys: {
        'Tab (a row has focus)': () =>
            liveTree({}, (row) => row('europe')?.tabIndex === 0 && row('asia')?.tabIndex === -1)
                ? true
                : 'the tree is not one tab stop on its first row',
        'ArrowDown, ArrowUp (a row has focus)': () =>
            liveTree({}, (row) => {
                press(row('europe'), 'ArrowDown')
                const down = document.activeElement === row('asia')
                press(row('asia'), 'ArrowUp')
                return down && document.activeElement === row('europe')
            })
                ? true
                : 'the tree does not move by ArrowDown and ArrowUp',
        'Home, End (a row has focus)': () =>
            liveTree({}, (row) => {
                press(row('europe'), 'End')
                const end = document.activeElement === row('asia')
                press(row('asia'), 'Home')
                return end && document.activeElement === row('europe')
            })
                ? true
                : 'the tree does not move by Home and End',
        'ArrowRight (a row has focus)': () =>
            liveTree({}, (row) => {
                press(row('europe'), 'ArrowRight')
                const opened = row('europe')?.getAttribute('aria-expanded') === 'true' && row('norway') !== null
                press(row('europe'), 'ArrowRight')
                return opened && document.activeElement === row('norway')
            })
                ? true
                : 'ArrowRight does not open a branch, then move to its first child',
        'ArrowLeft (a row has focus)': () =>
            liveTree({ defaultExpanded: ['europe'] }, (row) => {
                act(() => row('norway')?.focus())
                press(row('norway'), 'ArrowLeft')
                const parent = document.activeElement === row('europe')
                press(row('europe'), 'ArrowLeft')
                return parent && row('europe')?.getAttribute('aria-expanded') === 'false' && row('norway') === null
            })
                ? true
                : 'ArrowLeft does not move to the parent, then close it',
        'Enter, Space (a row has focus)': () => (treeChooses('Enter') && treeChooses(' ') ? true : 'a row is not chosen by Enter or Space'),
        'Shift+ArrowDown, Shift+ArrowUp (a row has focus)': () => {
            const chosen: string[] = []
            liveTree({ selectionMode: 'multiple', onSelectedChange: (ids) => chosen.push(ids.join()) }, (row) => {
                act(() => row('europe')?.focus())
                press(row('europe'), 'ArrowDown', { shiftKey: true })
            })
            return chosen.join(' | ') === 'europe,asia' ? true : `Shift with ArrowDown chose ${chosen.join(' | ')}`
        },
        'Shift+Click (a row has focus)': () => {
            const chosen: string[] = []
            liveTree({ selectionMode: 'multiple', onSelectedChange: (ids) => chosen.push(ids.join()) }, (row) => {
                act(() => row('europe')?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
                act(() => row('asia')?.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true })))
            })
            return chosen.join(' | ') === 'europe | europe,asia' ? true : `a press, then Shift with a press, chose ${chosen.join(' | ')}`
        },
        'Mod+Click (a row has focus)': () => {
            const chosen: string[] = []
            liveTree(
                {
                    selectionMode: 'multiple',
                    selectionBehavior: 'replace',
                    selected: ['europe'],
                    onSelectedChange: (ids) => chosen.push(ids.join()),
                },
                (row) => {
                    act(() => row('asia')?.dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true })))
                    act(() => row('europe')?.dispatchEvent(new MouseEvent('click', { bubbles: true, metaKey: true })))
                },
            )
            return chosen.join(' | ') === 'europe,asia | '
                ? true
                : `Ctrl with a press on Asia, then Cmd with one on Europe, chose ${chosen.join(' | ')}`
        },
        'F2 (a row has focus, with onRename, and the node not renamable false)': () =>
            liveTree({ onRename: () => undefined }, (row) => {
                press(row('europe'), 'F2')
                return row('europe')?.querySelector('input') !== null
            })
                ? true
                : 'F2 does not open the rename field',
        'Enter (the rename field has focus)': async () => {
            const said = await treeRenames(['Asia', 'Nordics'])
            return said === 'refused A site is called Asia already, kept' ? true : `renaming to Asia, then Nordics, said ${said}`
        },
        'Escape (the rename field has focus)': () => {
            const heard: string[] = []
            return liveTree({ onRename: (id, name) => void heard.push(`${id} ${name}`) }, (row) => {
                press(row('europe'), 'F2')
                const input = row('europe')?.querySelector('input')
                if (input !== null && input !== undefined) input.value = 'Nordics'
                press(input, 'Escape')
                return row('europe')?.querySelector('input') === null && heard.length === 0
            })
                ? true
                : 'Escape does not drop the name and close the field'
        },
        'Alt+ArrowUp, Alt+ArrowDown (a row has focus, with onMove, no query)': () => {
            const said = `${treeKeyMoves('asia', 'ArrowUp')}; ${treeKeyMoves('europe', 'ArrowDown')}`
            return said === 'asia into null at 0; europe into null at 1' ? true : `Alt with the arrows moved ${said}`
        },
        'Alt+ArrowRight, Alt+ArrowLeft (a row has focus, with onMove, no query)': () => {
            const said = `${treeKeyMoves('asia', 'ArrowRight')}; ${treeKeyMoves('norway', 'ArrowLeft')}`
            return said === 'asia into europe at 1; norway into null at 1' ? true : `Alt with the arrows moved ${said}`
        },
        'Space, Enter (a row toggle has focus)': () =>
            liveTree(
                { rowToggles: [{ id: 'show', icon: Eye, label: 'Show', value: () => true, onValueChange: () => undefined }] },
                (row) => row('europe')?.querySelector('[data-slot="tree-toggle"]')?.tagName === 'BUTTON',
            )
                ? true
                : 'a row toggle is not a native button',
    },
    more: () =>
        layoutChecks('tree', {
            indent: () => numberIn(TREE, /paddingLeft: `calc\(\$\{row\.level - 1\} \* (\d+)rem/, 'rem'),
            indentStart: () => numberIn(TREE, /paddingLeft: `calc\(\$\{row\.level - 1\} \* \d+rem \+ ([\d.]+)rem\)`/, 'rem'),
            dropLine: () => (TREE.includes("'pointer-events-none absolute right-0 h-0.5 rounded-full bg-primary'") ? '2' : undefined),
            openAfter: () => numberIn(TREE, /const OPEN_AFTER = (\d+)/),
            virtualFrom: () => numberIn(TREE, /const VIRTUAL_FROM = (\d+)/),
            overscan: () => numberIn(TREE, /const OVERSCAN = (\d+)/),
            menuWidth: () => numberIn(TREE, /<DropdownMenuContent align="end" className="w-(\d+)"/, 'step'),
        }),
}

// Prompt

const PROMPT = source('components/PromptDialog.tsx')
/** What an open prompt drawn in the page submits when Enter is pressed in its field: the text, or nothing. */
function promptSubmits(props: Partial<PromptDialogProps>, init: KeyboardEventInit = {}): string {
    const sent: string[] = []
    const all: PromptDialogProps = {
        open: true,
        onOpenChange: noop,
        title: 'New project',
        label: 'Name',
        onSubmit: (text) => void sent.push(text),
        ...props,
    }
    live(createElement(PromptDialog, all), () => press(document.querySelector('[role="dialog"] input'), 'Enter', init))
    return sent.join(' ')
}

/** The prompt is the dialog's frame with one field: its looks are parts/dialog's and the field's, so its words, width and keys are its own. */
const PROMPT_ADAPTER: Adapter = {
    wordObjects: { PROMPT_DIALOG_WORDS },
    complete: ['PROMPT_DIALOG_WORDS'],
    words: {
        submit: 'PROMPT_DIALOG_WORDS.submit',
        submitting: 'PROMPT_DIALOG_WORDS.submitting',
        cancel: 'PROMPT_DIALOG_WORDS.cancel',
        empty: 'PROMPT_DIALOG_WORDS.empty',
        failed: 'PROMPT_DIALOG_WORDS.failed',
    },
    options: {},
    size: () => undefined,
    paint: () => undefined,
    effect: () => undefined,
    keys: {
        'Enter (the field has focus, and Submit is not shut or busy)': () =>
            promptSubmits({ defaultValue: 'harbor' }) === 'harbor' &&
            promptSubmits({}) === '' &&
            promptSubmits({ defaultValue: 'harbor', busy: true }) === '' &&
            promptSubmits({ defaultValue: 'harbor' }, { isComposing: true }) === ''
                ? true
                : 'Enter in the field does not submit, or submits while shut or busy',
        'Escape (not busy, or busy past busy-release)': () =>
            /<DialogShell/.test(PROMPT) && !/dismissible=\{false\}/.test(PROMPT) ? true : 'the prompt is not a dismissible DialogShell',
        Tab: () => (/<DialogShell/.test(PROMPT) ? true : 'the prompt is not drawn in DialogShell, which holds focus inside'),
    },
    more: () => {
        const wanted = SPECS.get('prompt')?.layout?.width
        const value = typeof wanted === 'object' && 'value' in wanted ? wanted.value : wanted
        const named = /width="(\w+)"/.exec(PROMPT)?.[1]
        return [check('layout.width', String(value), named === undefined ? undefined : widthFrom(DIALOG_WIDTHS[named]))]
    },
}

// Group label

const GROUP_LABEL = source('components/GroupLabel.tsx')

const GROUP_LABEL_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: { as: propValues(GROUP_LABEL, 'GroupLabelProps', 'as') },
    size: () => undefined,
    paint: () => pieceWhere(draw(GroupLabel, { children: 'Runs' })[0]),
    effect: () => skip('the group label states no effects'),
    keys: {},
}

// Unfoldable

const UNFOLDABLES = once(() => ({
    shut: draw(Unfoldable, {
        heading: 'Steps',
        aside: '3',
        summary: 'fetch, transform, upload',
        children: createElement('p', {}, 'fetch'),
    }),
    forced: draw(Unfoldable, {
        heading: 'Steps',
        forced: true,
        children: createElement('p', {}, 'fetch'),
    }),
}))
/** Each piece of an unfoldable, by its name in the spec. */
const unfoldablePieces = (state = 'rest'): Record<string, El | undefined> => {
    const { shut, forced } = UNFOLDABLES()
    const drawn = state === 'forced' ? forced : shut
    const row = shut.find((element) => element.tag === 'button')
    return {
        unfoldable: shut[0],
        row,
        chevron: drawn.find((element) => element.tag === 'svg'),
        aside: shut.find((element) => element.tag === 'div' && /\btext-xs\b/.test(classesOf(element)) && element.text === '3'),
        summary: shut.find((element) => element.attrs['data-slot'] === 'unfoldable-summary'),
    }
}
const UNFOLDABLE_ON: Record<string, string[]> = {
    hover: ['hover'],
    focus: ['focus-visible'],
}

const UNFOLDABLE_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {},
    size: (size) => pieceWhere(unfoldablePieces()[size]),
    paint: (_, name, state) => pieceWhere(unfoldablePieces(state)[name], UNFOLDABLE_ON[state] ?? []),
    effect: () => skip('the unfoldable states no effects'),
    keys: {
        'Tab (it unfolds and is not forced)': () => (focusable(unfoldablePieces().row) ? true : 'the row is out of the tab order'),
        'Enter, Space (the row has focus)': () => {
            const row = unfoldablePieces().row
            return row?.tag === 'button' && 'aria-expanded' in row.attrs ? true : 'the row is not a native button with aria-expanded'
        },
    },
    more: () =>
        layoutChecks('unfoldable', {
            indent: () => numberIn(classesOf(unfoldablePieces().summary), /\bpl-(\d+(?:\.\d+)?)\b/, 'step'),
        }),
}

// Choice list

const CHOICE_LIST = source('components/ChoiceList.tsx')
const CHOICES = once(() =>
    draw(ChoiceList, {
        options: [
            { value: 'paper', label: 'Paper', description: 'Light and warm' },
            { value: 'steel', label: 'Steel', aside: '12' },
        ],
        value: 'paper',
        onValueChange: () => undefined,
        label: 'Theme',
    }),
)
/** Each piece of a choice list, by its name in the spec: the chosen row's, or the other's. */
const choicePieces = (chosen: boolean): Record<string, El | undefined> => {
    const elements = CHOICES()
    const rows = elements.filter((element) => element.tag === 'label')
    const row = chosen ? rows[0] : rows[1]
    const inRow = (test: (element: El) => boolean) =>
        row === undefined ? undefined : elements.find((element) => within(element, row) && test(element))
    return {
        list: elements.find((element) => element.attrs.role === 'radiogroup'),
        row,
        radio: inRow((element) => element.attrs['data-slot'] === 'radio-group-item'),
        label: inRow((element) => element.tag === 'span' && /\bfont-medium\b/.test(classesOf(element))),
        description:
            rows[0] === undefined
                ? undefined
                : elements.find((element) => within(element, rows[0]) && /\btext-xs\b/.test(classesOf(element))),
        aside: inRow((element) => element.tag === 'span' && /\btabular-nums\b/.test(classesOf(element))),
    }
}

/** Whether readOnly reaches Base UI's radio group, which then says aria-readonly and keeps a press, the arrows and Space from choosing. */
const choiceReadOnly = () =>
    draw(ChoiceList, { options: [{ value: 'a', label: 'A' }], value: 'a', onValueChange: noop, readOnly: true }).some(
        (element) => element.attrs.role === 'radiogroup' && element.attrs['aria-readonly'] === 'true',
    )
const choiceArrows = () =>
    !/<RadioGroup\b/.test(CHOICE_LIST)
        ? "the list is not Base UI's radio group, which moves and chooses by the arrows"
        : choiceReadOnly() || 'readOnly does not reach the radio group, which keeps the arrows from choosing'

const CHOICE_LIST_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {},
    size: (size) => pieceWhere(choicePieces(true)[size]),
    paint: (_, name, state) => {
        const pieces = choicePieces(state === 'chosen')
        if (name === 'label') return inside(pieces.row, pieces.label)
        if (name === 'radio')
            return pieceWhere(pieces.radio, state === 'chosen' ? ['data-checked'] : state === 'focus' ? ['focus-visible'] : [])
        return pieceWhere(pieces[name], state === 'hover' ? ['hover'] : [])
    },
    effect: () => skip('the choice list states no effects'),
    keys: {
        // Base UI's roving focus makes the active radio the tab stop once hydrated; the server marks it.
        Tab: () =>
            'data-composite-item-active' in (choicePieces(true).radio?.attrs ?? {}) ? true : 'the chosen radio is not the tab stop',
        'ArrowDown, ArrowRight (a choice has focus)': () => choiceArrows(),
        'ArrowUp, ArrowLeft (a choice has focus)': () => choiceArrows(),
        'Space (a choice has focus)': () =>
            choicePieces(false).radio?.attrs.role !== 'radio'
                ? "a choice is not Base UI's radio"
                : choiceReadOnly() || 'readOnly does not reach the radio group, which keeps Space from choosing',
    },
}

// Checkbox field: the field, the list, and the box every part draws

const CHECKBOX_LOOK = source('components/ui/checkbox-look.tsx')
const KIND_SOURCE_FOR_DOT = source('lib/kind.ts')
const CHECKS = once(() => ({
    plain: draw(CheckboxField, {
        label: 'Runs',
        description: 'Every run in the period',
        dot: 'blue',
        checked: false,
        onCheckedChange: noop,
    }),
    ticked: draw(CheckboxField, { label: 'fetch', quiet: 'checked', checked: true, onCheckedChange: noop }),
    mixed: draw(CheckboxField, { label: 'All runs', indeterminate: true, checked: false, onCheckedChange: noop }),
    critical: draw(CheckboxField, { label: 'I understand', tone: 'critical', checked: false, onCheckedChange: noop }),
    disabled: draw(CheckboxField, { label: 'Skip the notify step', disabled: true }),
    shut: draw(CheckboxField, { label: 'Keep the logs', reason: 'Logs are kept on this plan.' }),
    list: draw(CheckboxList, { label: 'Include', children: createElement(CheckboxField, { label: 'Logs' }) }),
}))
/** Each piece of a drawn checkbox field, by its name in the spec. */
const checkPieces = (elements: El[]): Record<string, El | undefined> => {
    const row = elements.find((element) => element.tag === 'label')
    const inRow = (test: (element: El) => boolean) =>
        row === undefined ? undefined : elements.find((element) => within(element, row) && test(element))
    return {
        list: elements.find((element) => element.tag === 'fieldset'),
        title: elements.find((element) => element.tag === 'legend'),
        row,
        box: inRow((element) => element.attrs.role === 'checkbox'),
        mark: inRow((element) => element.attrs['data-slot'] === 'checkbox-indicator'),
        label: inRow((element) => /\bleading-5\b/.test(classesOf(element))),
        dot: inRow((element) => /\bsize-2\.5\b/.test(classesOf(element))),
        description: inRow((element) => /\btext-xs\b/.test(classesOf(element))),
    }
}
const CHECK_ON: Record<string, string[]> = {
    rest: [],
    hover: ['hover'],
    focus: ['focus-visible'],
    checked: ['data-checked'],
    indeterminate: ['data-indeterminate'],
    invalid: ['aria-invalid'],
    'invalid+focus': ['aria-invalid', 'focus-visible'],
}
const CHECK_DRAWN: Record<string, keyof ReturnType<typeof CHECKS>> = {
    checked: 'ticked',
    quiet: 'ticked',
    indeterminate: 'mixed',
}
/** Whether a press on a checkbox field's row reaches its box, and whether a shut one stays as it is. */
const checkRowPress = (reason?: string) => {
    const heard: boolean[] = []
    return live(createElement(CheckboxField, { label: 'Runs', reason, onCheckedChange: (next) => heard.push(next) }), (box) => {
        act(() => box.querySelector('label')?.click())
        return heard.join(' ')
    })
}

const CHECKBOX_FIELD_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        tone: propValues(CHECKBOX_FIELD, 'CheckboxFieldProps', 'tone'),
        dot: [...(/export type KindColor = ([^\n]+)/.exec(KIND_SOURCE_FOR_DOT)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
        quiet: propValues(CHECKBOX_FIELD, 'CheckboxFieldProps', 'quiet'),
    },
    size: (size, key) => {
        if (size === 'critical') return pieceWhere(checkPieces(CHECKS().critical).row)
        // The check inside a ticked box's indicator.
        if (size === 'box' && key === 'icon') return pieceWhere(checkPieces(CHECKS().ticked).mark, ['[&>svg]'])
        const elements = size === 'list' || size === 'title' ? CHECKS().list : CHECKS().plain
        return pieceWhere(checkPieces(elements)[size])
    },
    paint: (group, name, state) => {
        if (group === 'variants')
            return pieceWhere(checkPieces(name === 'critical' ? CHECKS().critical : CHECKS().plain).row, CHECK_ON[state])
        const pieces = checkPieces(name === 'title' ? CHECKS().list : CHECKS()[CHECK_DRAWN[state] ?? 'plain'])
        if (name === 'label') return inside(pieces.row, pieces.label)
        return pieceWhere(pieces[name], CHECK_ON[state] ?? [])
    },
    effect: (state) => {
        const drawn = state === 'disabled' ? CHECKS().disabled : state === 'shut' ? CHECKS().shut : undefined
        if (drawn === undefined) return undefined
        const pieces = checkPieces(drawn)
        const where = pieceWhere(pieces.row, state === 'disabled' ? ['has-disabled'] : [])
        return where === undefined ? undefined : { ...where, focusable: focusable(pieces.box) }
    },
    keys: {
        Tab: () =>
            !focusable(checkPieces(CHECKS().plain).box)
                ? 'the box takes no focus'
                : !focusable(checkPieces(CHECKS().shut).box)
                  ? 'a shut box leaves the tab order'
                  : focusable(checkPieces(CHECKS().disabled).box)
                    ? 'a disabled box stays in the tab order'
                    : true,
        'Space, Enter (the box has focus)': () => {
            const box = checkPieces(CHECKS().plain).box
            if (box?.tag !== 'button' || box.attrs.role !== 'checkbox')
                return 'the box is not a button with role checkbox, which Space and Enter press'
            return /if \(!shut\) onCheckedChange/.test(CHECKBOX_LOOK) ? true : 'a press on a shut box is not let go'
        },
        Click: () => {
            const ticks = checkRowPress()
            if (ticks !== 'true') return `a press on the row says ${ticks || 'nothing'}`
            const shut = checkRowPress('Logs are kept on this plan.')
            return shut === '' ? true : `a press on a shut row says ${shut}`
        },
    },
    more: () =>
        layoutChecks('checkbox-field', {
            boxTop: () => numberIn(CHECKBOX_FIELD, /className="mt-(\d+(?:\.\d+)?)\b/, 'step'),
            dotGap: () => numberIn(CHECKBOX_FIELD, /\bme-(\d+(?:\.\d+)?)\b/, 'step'),
            titleGap: () => numberIn(CHECKBOX_FIELD, /<legend className="mb-(\d+(?:\.\d+)?)\b/, 'step'),
            boxHitX: () => numberIn(CHECKBOX_LOOK, /after:-inset-x-(\d+(?:\.\d+)?)\b/, 'step'),
            boxHitY: () => numberIn(CHECKBOX_LOOK, /after:-inset-y-(\d+(?:\.\d+)?)\b/, 'step'),
        }),
}

// Switch field: the field, and the switch every part draws

const SWITCH = source('components/ui/switch.tsx')
const SWITCHES = once(() => ({
    off: draw(SwitchField, {
        id: 'sf-retry',
        label: 'Retry a failed step once',
        explain: 'One retry a run.',
        note: 'default',
        onCheckedChange: noop,
    }),
    on: draw(SwitchField, { id: 'sf-schedule', label: 'Run on its schedule', checked: true, onCheckedChange: noop }),
    held: draw(SwitchField, { id: 'sf-delete', label: 'Delete runs after 30 days', reason: 'Only an owner can change this.' }),
    sm: draw(Switch, { size: 'sm', 'aria-label': 'Paused' }),
}))
/** Each piece of a drawn switch field, by its name in the spec. */
const switchPieces = (elements: El[]): Record<string, El | undefined> => {
    const help = elements.find((element) => element.tag === 'button' && element.attrs['aria-label'] !== undefined)
    return {
        row: elements.find((element) => element.tag === 'label'),
        labelLine: elements.find((element) => /\bflex-wrap\b/.test(classesOf(element))),
        label: elements.find((element) => element.attrs.id?.endsWith('-label') === true),
        note: elements.find((element) => element.tag === 'span' && /\btext-xs\b/.test(classesOf(element))),
        help,
        helpIcon: help === undefined ? undefined : elements.find((element) => element.tag === 'svg' && within(element, help)),
        reason: elements.find((element) => element.attrs.id?.endsWith('-reason') === true),
        switch: elements.find((element) => element.attrs['data-slot'] === 'switch'),
        thumb: elements.find((element) => element.attrs['data-slot'] === 'switch-thumb'),
    }
}
const SWITCH_ON: Record<string, string[]> = {
    rest: ['data-unchecked'],
    hover: ['hover'],
    focus: ['data-unchecked', 'focus-visible'],
    checked: ['data-checked'],
    disabled: ['data-unchecked', 'data-disabled'],
    invalid: ['data-unchecked', 'aria-invalid'],
    'invalid+focus': ['data-unchecked', 'aria-invalid', 'focus-visible'],
}
/** What a switch field hears when its row is pressed. */
const switchRowPress = (reason?: string) => {
    const heard: boolean[] = []
    return live(
        createElement(SwitchField, { id: 'sf-press', label: 'Retry', reason, onCheckedChange: (next) => heard.push(next) }),
        (box) => {
            act(() => box.querySelector('label')?.click())
            return heard.join(' ')
        },
    )
}
/** What a switch hears when a key is pressed on it. */
const switchKeyed = (key: string) => {
    const heard: boolean[] = []
    return live(createElement(Switch, { 'aria-label': 'Paused', onCheckedChange: (next: boolean) => heard.push(next) }), (box) => {
        const target = box.querySelector('[role=switch]')
        press(target, key)
        act(() => {
            target?.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }))
        })
        return heard.join(' ')
    })
}

const SWITCH_FIELD_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        size: [...(/size\?: ([^\n]+)/.exec(SWITCH)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
    },
    size: (size, key) => {
        const off = switchPieces(SWITCHES().off)
        if (size === 'sm') return pieceWhere(switchPieces(SWITCHES().sm).switch, ['data-[size=sm]'])
        if (size === 'thumbSm') return pieceWhere(switchPieces(SWITCHES().sm).thumb, ['group-data-[size=sm]/switch'])
        if (size === 'switch') return pieceWhere(off.switch, ['data-[size=md]'])
        if (size === 'thumb') return pieceWhere(off.thumb, ['group-data-[size=md]/switch'])
        if (size === 'reason') return pieceWhere(switchPieces(SWITCHES().held).reason)
        // The icon's own size is on the svg inside the mark.
        if (size === 'help' && key === 'icon') return pieceWhere(off.helpIcon)
        return pieceWhere(off[size])
    },
    paint: (_, name, state) => {
        const pieces = switchPieces(state === 'checked' ? SWITCHES().on : state === 'disabled' ? SWITCHES().held : SWITCHES().off)
        if (name === 'reason') return pieceWhere(switchPieces(SWITCHES().held).reason)
        const on = name === 'help' ? (state === 'rest' ? [] : (CHECK_ON[state] ?? [])) : (SWITCH_ON[state] ?? [])
        return pieceWhere(pieces[name], on)
    },
    effect: (state) => {
        if (state !== 'disabled') return undefined
        const held = switchPieces(SWITCHES().held).switch
        const where = pieceWhere(held, SWITCH_ON.disabled)
        return where === undefined ? undefined : { ...where, focusable: focusable(held) }
    },
    keys: {
        Tab: () =>
            !focusable(switchPieces(SWITCHES().off).help)
                ? 'the help mark takes no focus'
                : !focusable(switchPieces(SWITCHES().off).switch)
                  ? 'the switch takes no focus'
                  : focusable(switchPieces(SWITCHES().held).switch)
                    ? 'a disabled switch stays in the tab order'
                    : true,
        'Space, Enter (the switch has focus)': () => {
            const space = switchKeyed(' ')
            const enter = switchKeyed('Enter')
            return space === 'true' && enter === 'true' ? true : `Space says ${space || 'nothing'}, Enter ${enter || 'nothing'}`
        },
        Click: () => {
            const turns = switchRowPress()
            if (turns !== 'true') return `a press on the row says ${turns || 'nothing'}`
            const held = switchRowPress('Only an owner can change this.')
            return held === '' ? true : `a press on a disabled row says ${held}`
        },
    },
    more: () =>
        layoutChecks('switch-field', {
            thumbTravel: () => {
                const thumb = numberIn(SWITCH, /group-data-\[size=md\]\/switch:size-(\d+(?:\.\d+)?)\b/, 'step')
                return /group-data-\[size=md\]\/switch:data-checked:translate-x-\[calc\(100%-2px\)\]/.test(SWITCH) && thumb !== undefined
                    ? String(Number(thumb) - 2)
                    : undefined
            },
            switchHitX: () => numberIn(SWITCH, /after:-inset-x-(\d+(?:\.\d+)?)\b/, 'step'),
            switchHitY: () => numberIn(SWITCH, /after:-inset-y-(\d+(?:\.\d+)?)\b/, 'step'),
        }),
}

// Badge

const BADGE = source('components/ui/badge.tsx')
const KIND_SOURCE = source('lib/kind.ts')
const badgeWhere = (props: Partial<BadgeProps>, on: string[] = []) => pieceWhere(draw(Badge, { children: 'v2.4.1', ...props })[0], on)

const BADGE_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        variant: variantKeys(BADGE, 'variant'),
        kind: [...(/export type KindColor = ([^\n]+)/.exec(KIND_SOURCE)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
    },
    size: () => badgeWhere({}),
    paint: (_, name, state) => {
        const on = state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : []
        const kind = /^kind-(\w+)$/.exec(name)?.[1]
        return kind === undefined ? badgeWhere({ variant: name as never }, on) : badgeWhere({ kind: kind as never }, on)
    },
    effect: (state) => (state === 'focus' ? badgeWhere({}, ['focus-visible']) : undefined),
    keys: {
        Tab: () => (/useRender\(/.test(BADGE) ? true : 'a badge cannot be drawn as another element, such as a link'),
    },
}

// Chip

const CHIP = source('components/Chip.tsx')
/** The values of one of the chip's exported union types. */
const chipUnion = (name: string) =>
    [...(new RegExp(`export type ${name} = ([^\\n]+)`).exec(CHIP)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1])
const drawChip = (props: Partial<ChipProps>) => draw(Chip, { children: 'harbor', ...props } as ChipProps)
/** Each piece of a drawn chip, by its name in the spec. */
const chipPieces = (elements: El[]) => {
    const container = elements.find((element) => element.attrs['data-slot'] === 'chip')
    const remove = elements.find((element) => element.attrs['data-slot'] === 'chip-remove')
    const face = elements.find((element) => element.parent === container && element !== remove)
    return { container, face, remove }
}
/** A chip drawn in the page inside a row that counts the presses and keys reaching it. */
const liveChip = <T>(props: Partial<ChipProps>, look: (box: HTMLElement, reached: () => number) => T) => {
    let reached = 0
    const row = createElement(
        'div',
        { onClick: () => (reached += 1), onKeyDown: () => (reached += 1) },
        createElement(Chip, { children: 'harbor', ...props } as ChipProps),
    )
    return live(row, (box) => look(box, () => reached))
}

const CHIP_ADAPTER: Adapter = {
    wordObjects: { CHIP_WORDS },
    complete: ['CHIP_WORDS'],
    words: { remove: 'CHIP_WORDS.remove', newTab: 'CHIP_WORDS.newTab' },
    options: {
        tone: chipUnion('ChipTone'),
        hue: [
            ...(/export type ChipHue = ([^\n]+)/.exec(CHIP)?.[1] ?? '')
                .split('|')
                .flatMap((one) => (/^\s*(\d)\s*$/.exec(one) ?? []).slice(1)),
            ...[...(/export type KindColor = ([^\n]+)/.exec(KIND_SOURCE)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
        ],
        size: chipUnion('ChipSize'),
        menuAlign: chipUnion('ChipMenuAlign'),
    },
    size: (size, key) => {
        if (size === 'remove') return pieceWhere(chipPieces(drawChip({ onRemove: () => undefined })).remove)
        // The hit area is a pressable face's.
        if (key === 'phoneHitHeight') return pieceWhere(chipPieces(drawChip({ size: size as ChipProps['size'], onSelect: noop })).face)
        const pieces = chipPieces(drawChip({ size: size as ChipProps['size'] }))
        return pieceWhere(key === 'padX' || key === 'gap' ? pieces.face : pieces.container)
    },
    paint: (group, name, state) => {
        const on = state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : state === 'selected' ? ['data-selected'] : []
        if (group === 'pieces') {
            const pieces = chipPieces(drawChip({ onSelect: () => undefined, onRemove: () => undefined }))
            // The remove button takes the chip's ink (`inherit`): only its own classes are read.
            if (name === 'remove') {
                const where = pieceWhere(pieces.remove, on)
                return where === undefined ? undefined : { ...where, around: [] }
            }
            return pieceWhere(pieces.face, on)
        }
        // A status chip's variant (`status-pending`) is StatusChip's paint for that run state.
        const status = /^status-([\w-]+)$/.exec(name)?.[1]
        if (status !== undefined) {
            const drawn = draw(StatusChip, { status: status.replaceAll('-', '_') })
            return pieceWhere(drawn.find((element) => element.attrs['data-status'] !== undefined))
        }
        const hue = /^hue-(\w+)$/.exec(name)?.[1]
        const props: Partial<ChipProps> =
            hue === undefined ? { tone: name as ChipProps['tone'] } : { hue: (/^\d$/.test(hue) ? Number(hue) : hue) as ChipProps['hue'] }
        const selected = state === 'selected' ? { onSelect: () => undefined, selected: true } : {}
        return pieceWhere(chipPieces(drawChip({ ...props, ...selected })).container, on)
    },
    effect: (state) =>
        state === 'focus' ? pieceWhere(chipPieces(drawChip({ onSelect: () => undefined })).face, ['focus-visible']) : undefined,
    keys: {
        Tab: () => {
            const pressable = chipPieces(drawChip({ onSelect: () => undefined, onRemove: () => undefined }))
            const plain = drawChip({})
            if (pressable.face?.tag !== 'button' || !focusable(pressable.face))
                return 'the face of a chip with onSelect is not a button in the tab order'
            if (pressable.remove?.tag !== 'button' || !focusable(pressable.remove)) return 'the remove button is not its own stop'
            if (chipPieces(drawChip({ href: '#/projects/harbor' })).face?.tag !== 'a') return 'the face of a chip with href is not a link'
            return plain.some((element) => element.tag === 'button' || element.tag === 'a') ? 'a plain chip takes focus' : true
        },
        'Enter, Space (the face has focus)': () => {
            let selected = 0
            return liveChip({ onSelect: () => (selected += 1) }, (box, reached) => {
                const face = box.querySelector<HTMLElement>('[data-slot="chip-select"]')
                if (face?.tagName !== 'BUTTON') return 'the face is not a native button, which Enter and Space press'
                press(face, 'Enter')
                press(face, ' ')
                act(() => face.click())
                return selected === 1 && reached() === 0 ? true : 'a press of the face reaches the row around the chip'
            })
        },
        'Enter, Space (the remove button has focus)': () => {
            let removed = 0
            return liveChip({ onRemove: () => (removed += 1) }, (box, reached) => {
                const button = box.querySelector<HTMLElement>('[data-slot="chip-remove"]')
                if (button?.tagName !== 'BUTTON') return 'the remove button is not a native button'
                press(button, 'Enter')
                press(button, ' ')
                act(() => button.click())
                return removed === 1 && reached() === 0 ? true : 'a press of the remove button reaches the row around the chip'
            })
        },
        "ArrowDown (the face is a menu's trigger)": () => {
            const face = chipPieces(drawChip({ menu: [{ label: 'Filter', onSelect: () => undefined }] })).face
            return face?.attrs['data-slot'] === 'chip-select' && standInOpens('ArrowDown', true)
                ? true
                : "the face is not parts/dropdown-menu's trigger"
        },
    },
}

// Filter chip

const FILTER_CHIP = source('components/FilterChip.tsx')
const HARBOR_OPTIONS = [
    { value: 'harbor', label: 'Harbor' },
    { value: 'juniper', label: 'Juniper' },
]
const drawFilterChip = (props: Partial<FilterChipProps> = {}) => draw(FilterChip, { facet: 'Project', ...props })
/** A set chip: Project is Harbor, with a remove. */
const SET_CHIP: Partial<FilterChipProps> = { operator: 'is', value: 'Harbor', onClear: noop }
/** Each piece of a drawn filter chip, by its name in the spec. */
const filterChipPieces = (elements: El[]) => {
    const container = elements.find((element) => element.attrs['data-slot'] === 'filter-chip')
    const face = elements.find((element) => element.parent === container)
    const remove = elements.find((element) => element.parent === container && element !== face)
    const inFace = elements.filter((element) => element.parent === face)
    const spans = inFace.filter((element) => element.tag === 'span')
    return {
        container,
        face,
        remove,
        facet: spans[0],
        operator: spans.length > 2 ? spans[1] : undefined,
        value: spans.length > 1 ? spans.at(-1) : undefined,
        chevron: inFace.find((element) => element.tag === 'svg'),
        x: elements.find((element) => remove !== undefined && element.tag === 'svg' && element.parent === remove),
    }
}
/** A filter chip drawn in the page, handed to `look` with its face and its remove. */
const liveFilterChip = <T>(props: Partial<FilterChipProps>, look: (face: HTMLElement | null, remove: HTMLElement | null) => T) =>
    live(createElement(FilterChip, { facet: 'Project', ...props }), (box) => {
        const chip = box.querySelector('[data-slot="filter-chip"]')
        return look(
            chip?.querySelector<HTMLElement>(':scope > :first-child') ?? null,
            chip?.querySelector<HTMLElement>(':scope > button + button') ?? null,
        )
    })

const FILTER_CHIP_ADAPTER: Adapter = {
    wordObjects: { FILTER_CHIP_WORDS },
    complete: ['FILTER_CHIP_WORDS'],
    words: {
        clear: ['FILTER_CHIP_WORDS.clear', (said: (facet: string) => string, fill) => said(String(fill.facet))],
        any: 'FILTER_CHIP_WORDS.any',
        more: ['FILTER_CHIP_WORDS.more', (said: (count: number) => string, fill) => said(Number(fill.count))],
        search: 'FILTER_CHIP_WORDS.search',
        empty: 'FILTER_CHIP_WORDS.empty',
    },
    options: { order: propValues(FILTER_CHIP, 'FilterChipProps', 'order') },
    size: (size, key) => {
        const pieces = filterChipPieces(drawFilterChip(SET_CHIP))
        if (size === 'remove') return pieceWhere(key === 'icon' ? pieces.x : pieces.remove)
        // The face pads the chip and spaces its pieces; the chevron is the icon's size.
        if (key === 'padX' || key === 'gap') return pieceWhere(pieces.face)
        if (key === 'icon') return pieceWhere(filterChipPieces(drawFilterChip()).chevron)
        return pieceWhere(pieces.container)
    },
    paint: (group, name, state) => {
        const on = state === 'hover' ? ['hover'] : state === 'open' ? ['data-popup-open'] : state === 'focus' ? ['focus-visible'] : []
        if (group === 'variants') return pieceWhere(filterChipPieces(drawFilterChip(name === 'set' ? SET_CHIP : {})).container, on)
        const pieces = filterChipPieces(drawFilterChip(name === 'chevron' ? { options: HARBOR_OPTIONS } : SET_CHIP))
        const where = pieceWhere(pieces[name as keyof typeof pieces], on)
        if (where === undefined) return undefined
        // The face takes the chip's ink (`inherit`): only its own classes are read.
        if (name === 'face') return { ...where, around: [] }
        return where
    },
    effect: (state) =>
        // Focus on the face rings the whole chip, which draws it so its overflow cannot clip it.
        state === 'focus'
            ? pieceWhere(filterChipPieces(drawFilterChip(SET_CHIP)).container, ['has-[>:first-child:focus-visible]'])
            : undefined,
    keys: {
        Tab: () => {
            const { face, remove } = filterChipPieces(drawFilterChip(SET_CHIP))
            return face?.tag === 'button' && focusable(face) && remove?.tag === 'button' && focusable(remove)
                ? true
                : 'the face and the remove are not buttons in the tab order'
        },
        'Enter, Space (the face has focus)': () => {
            let opened = 0
            return liveFilterChip({ onOpen: () => (opened += 1) }, (face) => {
                // A native button: a browser presses it on Enter and Space, and the press is a click.
                if (face?.tagName !== 'BUTTON') return 'the face is not a native button, which Enter and Space press'
                act(() => face.click())
                return opened === 1 ? true : 'a press of the face does not call onOpen'
            })
        },
        'ArrowDown (the face opens a menu (options with no search))': () => {
            const { face } = filterChipPieces(drawFilterChip({ options: HARBOR_OPTIONS }))
            return face?.attrs['aria-haspopup'] === 'menu' && standInOpens('ArrowDown', true)
                ? true
                : "the face is not parts/dropdown-menu's trigger"
        },
        'Enter, Space (the remove button has focus)': () => {
            let cleared = 0
            return liveFilterChip({ ...SET_CHIP, onClear: () => (cleared += 1) }, (_, remove) => {
                if (remove?.tagName !== 'BUTTON') return 'the remove button is not a native button'
                act(() => remove.click())
                return cleared === 1 ? true : 'a press of the remove does not clear the chip'
            })
        },
        'ArrowUp, ArrowDown, Enter (the popover with a search is open)': skip(
            "the library's OptionList is Base UI's Combobox, which moves its highlight and picks on these keys in a browser",
        ),
        'Escape (open)': BASE_UI('Menu and Popover', 'close on Escape and put focus back on their trigger'),
    },
    more: () =>
        layoutChecks('filter-chip', {
            valueMaxWidth: () => numberIn(FILTER_CHIP, /"max-w-(\d+) min-w-0 truncate text-label"/, 'step'),
            menuMaxWidth: () => numberIn(FILTER_CHIP, /className="w-max max-w-(\d+) min-w-\(--anchor-width\)"/, 'step'),
            searchWidth: () => numberIn(FILTER_CHIP, /facet,\s*'w-(\d+)',/, 'step'),
            editorWidth: () => numberIn(FILTER_CHIP, /editorLabel \?\? facet, 'w-(\d+)'\)/, 'step'),
            searchPast: () => /const SEARCH_PAST = (\d+)\b/.exec(FILTER_CHIP)?.[1],
        }),
}

// Filter bar

const FILTER_BAR = source('components/FilterBar.tsx')
const FILTER_FIELDS: FilterField[] = [
    { id: 'project', label: 'Project', type: 'set', options: HARBOR_OPTIONS },
    { id: 'job', label: 'Job', type: 'text' },
]
const drawFilterBar = (filters: Filter[] = []) => draw(FilterBar, { fields: FILTER_FIELDS, filters })
/** A bar with Project set to Harbor. */
const SET_BAR: Filter[] = [{ field: 'project', operator: 'oneOf', values: ['harbor'] }]
/** Add and Clear all, the bar's own buttons, with no filter or with one. */
const filterBarButtons = (filters: Filter[] = []) => {
    const drawn = drawFilterBar(filters)
    const buttons = drawn.filter((element) => element.tag === 'button' && element.parent?.attrs['data-slot'] !== 'filter-chip')
    return { drawn, add: buttons[0], clear: byText(drawn, 'button', FILTER_BAR_WORDS.clear) }
}
/** The plain example a word written in the locale is checked by: the spec's word with no values given. */
const unfilled = (fill: Record<string, string | number>) => fill === FILL

const FILTER_BAR_ADAPTER: Adapter = {
    wordObjects: { FILTER_BAR_WORDS },
    complete: ['FILTER_BAR_WORDS'],
    words: {
        ...Object.fromEntries(
            [
                'add',
                'addMore',
                'fields',
                'noField',
                'clear',
                'label',
                'operator',
                'value',
                'from',
                'to',
                'since',
                'until',
                'search',
                'empty',
            ].map((key) => [key, `FILTER_BAR_WORDS.${key}`]),
        ),
        ...Object.fromEntries(
            Object.keys(FILTER_BAR_WORDS.operators).map((operator) => [
                `operators.${operator}`,
                ['FILTER_BAR_WORDS.operators', (said: Record<string, string>) => said[operator]] as WordSource,
            ]),
        ),
        remove: ['FILTER_BAR_WORDS.remove', (said: (field: string) => string, fill) => said(String(fill.field))],
        more: ['FILTER_BAR_WORDS.more', (said: (count: number) => string, fill) => said(Number(fill.count))],
        // The spec's plain word is its example, 1200 in seconds.
        number: [
            'FILTER_BAR_WORDS.number',
            (said: (value: string, unit?: string) => string, fill) =>
                unfilled(fill) ? said('1200', 's') : said(String(fill.value), fill.unit === undefined ? undefined : String(fill.unit)),
        ],
        date: [
            'FILTER_BAR_WORDS.date',
            (said: (value: string) => string, fill) => said(unfilled(fill) ? '2026-11-02' : String(fill.value)),
        ],
        range: ['FILTER_BAR_WORDS.range', (said: (from: string, to: string) => string, fill) => said(String(fill.from), String(fill.to))],
    },
    options: {},
    size: (size) => {
        const { add, clear } = filterBarButtons(size === 'clear' ? SET_BAR : [])
        return pieceWhere(size === 'clear' ? clear : add)
    },
    paint: (_, name, state) => {
        const { add, clear } = filterBarButtons(SET_BAR)
        const on = state === 'hover' ? ['hover'] : state === 'open' ? ['aria-expanded'] : []
        if (name === 'add') return pieceWhere(add, on)
        if (name === 'clear') return pieceWhere(clear, on)
        return undefined
    },
    effect: (state, piece) => (state === 'focus' && piece === 'add' ? pieceWhere(filterBarButtons().add, ['focus-visible']) : undefined),
    keys: {
        Tab: () => {
            const { drawn, add, clear } = filterBarButtons(SET_BAR)
            const chip = filterChipPieces(drawn)
            const order = [chip.face, chip.remove, add, clear]
            const places = order.map((element) => (element === undefined ? -1 : drawn.indexOf(element)))
            return order.every((element) => element?.tag === 'button' && focusable(element)) &&
                places.every((place, index) => place >= 0 && (index === 0 || place > places[index - 1]))
                ? true
                : `drawn in another order, or out of the tab order: ${places.join(', ')}`
        },
        'Enter, Space (Add has focus)': () =>
            filterBarButtons().add?.tag === 'button' && /<PopoverTrigger\b/.test(FILTER_BAR)
                ? true
                : 'Add is not a native button opening the fields menu',
        'ArrowUp, ArrowDown (the fields menu is open)': skip(
            "the fields menu is the library's OptionList, Base UI's Combobox, which moves its highlight on these keys in a browser",
        ),
        // Base UI's Combobox picks the highlighted field on Enter in a browser; the bar adds its filter and opens its editor.
        'Enter (the fields menu is open)': () =>
            /onValueChange=\{\(\[id\]\) => \{\s*if \(id !== undefined\) pick\(id\)/.test(FILTER_BAR)
                ? true
                : 'a pick in the fields menu adds no filter',
        "Enter, Space (a chip's face has focus)": () =>
            filterChipPieces(drawFilterBar(SET_BAR)).face?.tag === 'button' ? true : "a chip's face is not a native button",
        "ArrowLeft, ArrowRight (the editor's Compare has focus)": () =>
            /<Segmented\b/.test(FILTER_BAR) ? true : "the editor's Compare is not parts/segmented",
        "ArrowUp, ArrowDown, Enter (a set's editor is open)": skip(
            "a set's values are the library's OptionList, Base UI's Combobox, which moves its highlight and ticks on these keys in a browser",
        ),
        "Enter (a value's field has focus)": () => {
            const heard: string[] = []
            const filters: Filter[] = [{ field: 'job', operator: 'contains', values: [''] }]
            return live(
                createElement(FilterBar, {
                    fields: FILTER_FIELDS,
                    filters,
                    defaultEditing: 'job',
                    onFiltersChange: (next) => heard.push(next.map((one) => one.field).join(',') || 'none'),
                }),
                () => {
                    const field = document.querySelector<HTMLElement>(`input[aria-label="${FILTER_BAR_WORDS.value}"]`)
                    if (field === null) return "the editor's value field is not drawn"
                    press(field, 'Enter')
                    return heard.join(' ') === 'none' ? true : `Enter in an empty value's field heard ${heard.join(', ') || 'nothing'}`
                },
            )
        },
        'Escape (open)': BASE_UI('Popover', 'closes on Escape and puts focus back on its trigger'),
        "Enter, Space (a chip's remove has focus)": () => {
            const heard: string[] = []
            return live(
                createElement(FilterBar, {
                    fields: FILTER_FIELDS,
                    filters: SET_BAR,
                    onFiltersChange: (next) => heard.push(String(next.length)),
                }),
                (box) => {
                    const remove = box.querySelector<HTMLElement>(`[aria-label="${FILTER_BAR_WORDS.remove('Project')}"]`)
                    if (remove?.tagName !== 'BUTTON') return "a chip's remove is not a native button"
                    act(() => remove.click())
                    return heard.join(' ') === '0' ? true : 'a press of the remove does not take its filter away'
                },
            )
        },
        'Enter, Space (Clear all has focus)': () => {
            const heard: string[] = []
            return live(
                createElement(FilterBar, {
                    fields: FILTER_FIELDS,
                    filters: SET_BAR,
                    onFiltersChange: (next) => heard.push(String(next.length)),
                }),
                (box) => {
                    const clear = [...box.querySelectorAll<HTMLElement>('button')].find(
                        (button) => button.textContent === FILTER_BAR_WORDS.clear,
                    )
                    if (clear === undefined) return 'Clear all is not a native button'
                    act(() => clear.click())
                    return heard.join(' ') === '0' ? true : 'a press of Clear all does not take every filter away'
                },
            )
        },
    },
    more: () =>
        layoutChecks('filter-bar', {
            gap: () => numberIn(FILTER_BAR, /'flex min-w-0 flex-wrap items-center gap-(\d+)'/, 'step'),
            fieldsMenuWidth: () => numberIn(FILTER_BAR, /className="w-(\d+) max-w-\(--available-width\) gap-0/, 'step'),
            fieldsMenuMaxHeight: () => numberIn(FILTER_BAR, /className="max-h-\[min\((\d+)rem,var\(--available-height\)\)\]"/, 'rem'),
            editorWidth: () => numberIn(FILTER_CHIP, /editorLabel \?\? facet, 'w-(\d+)'\)/, 'step'),
            editorPadding: () => numberIn(FILTER_BAR, /<div className="border-b border-border p-(\d+)">/, 'step'),
            searchHeight: () => numberIn(source('components/option-list.tsx'), /className="h-(\d+) min-w-0 flex-1 bg-transparent/, 'step'),
        }),
}

// Stat

const STAT = source('components/Stat.tsx')
const STATS = once(() => {
    const common = {
        label: 'Runs today',
        value: '1,204',
        unit: 'runs',
        change: '+12%',
        note: 'vs last week',
    }
    return {
        plain: draw(Stat, common),
        good: draw(Stat, { ...common, good: true }),
        bad: draw(Stat, { ...common, good: false }),
        tile: draw(Stat, { ...common, variant: 'tile', onSelect: () => undefined }),
        lg: draw(Stat, { ...common, variant: 'tile', size: 'lg' }),
    }
})
/** Each piece of a stat, by its name in the spec. */
const statTilePieces = (elements: El[]): Record<string, El | undefined> => {
    const container = elements[0]
    const valueRow = elements.find((element) => element.tag === 'div' && /\bitems-baseline\b/.test(classesOf(element)))
    const children = elements.filter((element) => element.parent === container)
    return {
        container,
        tile: container,
        cover: elements.find((element) => element.tag === 'button'),
        label: children.find((element) => element.tag === 'span' && /\bitems-center\b/.test(classesOf(element))),
        value:
            valueRow === undefined
                ? undefined
                : elements.find((element) => element.parent === valueRow && /\btabular-nums\b/.test(classesOf(element))),
        valueRow,
        unit: valueRow === undefined ? undefined : elements.find((element) => element.parent === valueRow && element.text === 'runs'),
        change: elements.find((element) => element.tag === 'span' && /\bgap-0\.5\b/.test(classesOf(element))),
        note: children.filter((element) => element.tag === 'span').at(-1),
    }
}

const STAT_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        variant: propValues(STAT, 'StatProps', 'variant'),
        size: propValues(STAT, 'StatProps', 'size'),
        direction: propValues(STAT, 'StatProps', 'direction'),
    },
    size: (size) => {
        const { plain, tile, lg } = STATS()
        if (size === 'md') return pieceWhere(statTilePieces(tile).value)
        if (size === 'lg') return pieceWhere(statTilePieces(lg).value)
        if (size === 'tile') return pieceWhere(statTilePieces(tile).container)
        if (size === 'value') return pieceWhere(statTilePieces(plain).valueRow)
        return pieceWhere(statTilePieces(plain)[size])
    },
    paint: (group, name, state) => {
        const stats = STATS()
        const on = state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : []
        if (group === 'variants') return pieceWhere(statTilePieces(name === 'tile' ? stats.tile : stats.plain).container, on)
        const drawn = state === 'good' ? stats.good : state === 'bad' ? stats.bad : stats.plain
        return pieceWhere(statTilePieces(drawn)[name], on)
    },
    effect: () => skip('the stat states no effects'),
    keys: {
        Tab: () => (focusable(statTilePieces(STATS().tile).cover) ? true : 'the tile is out of the tab order'),
        'Enter (the tile has focus)': () =>
            statTilePieces(STATS().tile).cover?.tag === 'button' ? true : 'the tile is not a native button',
    },
}

// Description list

const DESCRIPTION_FACTS = [
    { term: 'Job', value: 'nightly-export' },
    { term: 'Owner', value: null },
]
const DESCRIPTION_LISTS = once(() => ({
    side: draw(DescriptionList, { items: DESCRIPTION_FACTS }),
    stacked: draw(DescriptionList, {
        items: DESCRIPTION_FACTS,
        layout: 'stacked',
        columns: 2,
    }),
    row: draw(DescriptionList, { items: DESCRIPTION_FACTS, layout: 'row' }),
}))

const DESCRIPTION_LIST_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        layout: propValues(DESCRIPTION_LIST, 'DescriptionListProps', 'layout'),
        size: propValues(DESCRIPTION_LIST, 'DescriptionListProps', 'size'),
    },
    size: (size) => {
        const drawn = DESCRIPTION_LISTS()[size as 'side' | 'stacked' | 'row'] as El[] | undefined
        return drawn === undefined ? undefined : pieceWhere(byTag(drawn, 'dl'))
    },
    paint: (_, name, state) => {
        const { side } = DESCRIPTION_LISTS()
        const values = side.filter((element) => element.tag === 'dd')
        if (name === 'term') return pieceWhere(byTag(side, 'dt'))
        return inside(byTag(side, 'dl'), state === 'missing' ? values[1] : values[0])
    },
    effect: () => skip('the description list states no effects'),
    keys: {},
    more: () =>
        layoutChecks('description-list', {
            rowGap: () => numberIn(classesOf(byTag(DESCRIPTION_LISTS().side, 'dl')), /\bgap-y-(\d+(?:\.\d+)?)\b/, 'step'),
            termWidth: () => numberIn(DESCRIPTION_LIST, /termWidth = '(\d+(?:\.\d+)?)rem'/, 'rem'),
            termMax: () => {
                const share = /(\d+)%/.exec(DESCRIPTION_LIST)?.[1]
                return share === undefined ? undefined : String(Number(share) / 100)
            },
        }),
}

// API link

const API_PATH = '/api/jobs/nightly-export'
const API_LINKS = once(() => ({
    plain: draw(ApiLink, { path: API_PATH }),
    linked: draw(ApiLink, {
        path: API_PATH,
        href: 'https://api.example.org/docs',
    }),
    write: draw(ApiLink, { method: 'POST', path: API_PATH }),
    delete: draw(ApiLink, { method: 'DELETE', path: API_PATH }),
    open: draw(ApiLink, { path: API_PATH, open: true }),
}))
const methodOf = (elements: El[]) => elements.find((element) => element.tag === 'span' && /\bfont-medium\b/.test(classesOf(element)))

const API_LINK_ADAPTER: Adapter = {
    wordObjects: { API_LINK_WORDS },
    complete: ['API_LINK_WORDS'],
    words: {
        copy: 'API_LINK_WORDS.copy',
        copied: 'API_LINK_WORDS.copied',
        opens: 'API_LINK_WORDS.opens',
    },
    options: {},
    size: () => pieceWhere(API_LINKS().plain[0]),
    paint: (group, name, state) => {
        const links = API_LINKS()
        const on = state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : []
        if (group === 'variants') return pieceWhere((name === 'open' ? links.open : links.plain)[0], on)
        if (name === 'method')
            return pieceWhere(methodOf(state === 'write' ? links.write : state === 'delete' ? links.delete : links.plain))
        if (name === 'arrow') return pieceWhere(links.open.find((element) => element.tag === 'svg'))
        if (state === 'rest') return pieceWhere(links.plain.find((element) => element.tag === 'span' && element.attrs.title === API_PATH))
        return pieceWhere(
            links.linked.find((element) => element.tag === 'a'),
            on,
        )
    },
    effect: () => skip('the API link states no effects'),
    keys: {
        Tab: () => {
            const { linked } = API_LINKS()
            const link = linked.find((element) => element.tag === 'a')
            const copy = linked.find((element) => element.tag === 'button')
            return focusable(link) && focusable(copy) ? true : 'the path or the copy button is out of the tab order'
        },
        'Enter (the path or the chip (open) has focus)': () =>
            API_LINKS().open[0]?.tag === 'a' &&
            API_LINKS().linked.some((element) => element.tag === 'a' && element.attrs.href !== undefined)
                ? true
                : 'the path or the open chip is not a link',
        'Enter, Space (the copy button has focus)': () =>
            API_LINKS().plain.some((element) => element.tag === 'button') ? true : 'the copy button is not a native button',
    },
    more: () =>
        layoutChecks('api-link', {
            chipStart: () => lengthOn(API_LINKS().plain[0], READ.padStart),
        }),
}

// Issue count

const ISSUE_MARK = source('components/IssueMark.tsx')
const ISSUE_ENTRY = {
    label: 'Job name',
    issue: {
        tone: 'critical' as const,
        text: 'A job named nightly-export already exists.',
    },
    onGo: noop,
}
const ISSUE_COUNTS = once(() => ({
    critical: draw(IssueCount, { critical: 2, warning: 1, list: [ISSUE_ENTRY] }),
    warning: draw(IssueCount, { critical: 0, warning: 1, list: [ISSUE_ENTRY] }),
}))
const ISSUE_COUNT_SOURCE = ISSUE_MARK.slice(ISSUE_MARK.indexOf('export function IssueCount'))
/** The list and its entries open only on a press, which no server drawing makes: their classes are read from the source. */
const ISSUE_LIST = literalAfter(ISSUE_COUNT_SOURCE, 'side="top" align="start"', 'className=')
const ISSUE_ENTRY_CLASSES = literalAfter(ISSUE_COUNT_SOURCE, 'entry.onGo()', 'className=')
const issueCountPieces = (elements: El[]): Record<string, El | undefined> => ({
    face: elements.find((element) => element.tag === 'button'),
    figure: elements.find((element) => element.tag === 'span' && /\bpx-2\b/.test(classesOf(element))),
})
const ISSUE_COUNT_ON: Record<string, string> = {
    hover: 'hover',
    open: 'data-popup-open',
    focus: 'focus-visible',
}

const ISSUE_COUNT_ADAPTER: Adapter = {
    wordObjects: { ISSUE_COUNT_WORDS },
    complete: ['ISSUE_COUNT_WORDS'],
    words: {
        errors: ['ISSUE_COUNT_WORDS.errors', (said: (count: number) => string, fill) => said(Number(fill.count))],
        warnings: ['ISSUE_COUNT_WORDS.warnings', (said: (count: number) => string, fill) => said(Number(fill.count))],
    },
    options: {},
    size: (size) => {
        if (size === 'list') return { layers: [ISSUE_LIST], on: [] }
        if (size === 'entry') return { layers: [ISSUE_ENTRY_CLASSES], on: [] }
        return pieceWhere(issueCountPieces(ISSUE_COUNTS().critical)[size])
    },
    paint: (_, name, state) => {
        const states = state.split('+')
        const on = states.flatMap((one) => (ISSUE_COUNT_ON[one] === undefined ? [] : [ISSUE_COUNT_ON[one]]))
        if (name === 'entry') return { layers: [ISSUE_ENTRY_CLASSES], on }
        const counts = ISSUE_COUNTS()
        return pieceWhere(issueCountPieces(states.includes('warning') ? counts.warning : counts.critical)[name], on)
    },
    effect: () => skip('the issue count states no effects'),
    keys: {
        Tab: () => (focusable(issueCountPieces(ISSUE_COUNTS().critical).face) ? true : 'the face is out of the tab order'),
        'Enter, Space (the face has focus)': () =>
            issueCountPieces(ISSUE_COUNTS().critical).face?.tag === 'button' ? true : 'the face is not a native button',
        'Enter, Space (an entry has focus)': () =>
            /<button\s+key=\{index\}\s+type="button"/.test(ISSUE_COUNT_SOURCE) ? true : 'an entry is not a native button',
        'Escape (the list is open)': () => (/<Popover\b/.test(ISSUE_COUNT_SOURCE) ? true : "the list is not Base UI's popover"),
    },
}

// Server menu

const SERVER_MENU = source('components/ServerMenu.tsx')
const SERVER_MENUS = once(() => draw(ServerMenu, { name: 'api', version: 'v2.4.1', state: 'up' }))
/**
 * Each piece of a server menu, by its name in the spec. The menu opens only once Base UI's menu has
 * loaded, and loading it in this process turns every later server drawing of a menu into Base UI's
 * own parts, which the server cannot draw: the menu's and its info's classes are read from the source.
 */
const serverMenuWhere = (name: string, on: string[] = []): Where | undefined => {
    const elements = SERVER_MENUS()
    const face = elements.find((element) => element.tag === 'button')
    switch (name) {
        case 'face':
            return pieceWhere(face, on)
        case 'chevron':
            return pieceWhere(elements.filter((element) => element.tag === 'svg').at(-1), on)
        case 'version':
            return pieceWhere(
                elements.find((element) => element.attrs['data-slot'] === 'badge'),
                on,
            )
        case 'menu':
            return {
                layers: [literalAfter(SERVER_MENU, '<DropdownMenuContent align="end" className=')],
                on,
            }
        case 'info':
            return {
                layers: [literalAfter(SERVER_MENU, '</DropdownMenuGroup>', '<div className=')],
                on,
            }
        default:
            return undefined
    }
}

const SERVER_MENU_ADAPTER: Adapter = {
    wordObjects: { SERVER_MENU_WORDS },
    complete: ['SERVER_MENU_WORDS'],
    words: {
        up: 'SERVER_MENU_WORDS.up',
        down: 'SERVER_MENU_WORDS.down',
        checking: 'SERVER_MENU_WORDS.checking',
        check: 'SERVER_MENU_WORDS.check',
        label: 'SERVER_MENU_WORDS.label',
        checkedAt: ['SERVER_MENU_WORDS.checkedAt', (said: (ago: string) => string, fill) => said(String(fill.ago))],
    },
    options: {
        state: [...(/export type ServerState = ([^\n]+)/.exec(SERVER_MENU)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
    },
    size: (size) => serverMenuWhere(size),
    paint: (_, name) => serverMenuWhere(name),
    effect: () => skip('the server menu states no effects'),
    keys: {
        Tab: () => (focusable(SERVER_MENUS().find((element) => element.tag === 'button')) ? true : 'the face is out of the tab order'),
        'Enter, Space, ArrowDown (the face has focus)': () =>
            /<DropdownMenuTrigger render=\{button\}/.test(SERVER_MENU) ? true : "the face does not open parts/dropdown-menu's menu",
        'Escape (the menu is open)': () => (/<DropdownMenu\b/.test(SERVER_MENU) ? true : "the menu is not parts/dropdown-menu's"),
    },
}

// Item card

const ITEM_CARD = source('components/ItemCard.tsx')
const ITEM_CARDS = once(() => ({
    full: draw(ItemCard, {
        title: 'Harbor',
        code: 'harbor',
        icon: createElement(Folder),
        status: 'running',
        description: 'Nightly exports to the archive.',
        facts: [{ label: 'Jobs', value: 12 }],
        menu: createElement('div', {}, 'Rename'),
        onSelect: noop,
        selected: true,
    }),
    plain: draw(ItemCard, { title: 'Harbor', onSelect: noop }),
}))
/** Each piece of an item card, by its name in the spec. */
const itemCardPieces = (elements: El[]): Record<string, El | undefined> => {
    const slot = (name: string) => elements.find((element) => element.attrs['data-slot'] === `item-card-${name}`)
    return {
        card: elements.find((element) => element.attrs['data-slot'] === 'item-card'),
        cover: slot('cover'),
        body: slot('body'),
        head: slot('head'),
        icon: slot('icon'),
        check: slot('check'),
        menu: slot('menu'),
        status: slot('status'),
        description: slot('description'),
        facts: slot('facts'),
    }
}

const ITEM_CARD_ADAPTER: Adapter = {
    wordObjects: { ITEM_CARD_WORDS },
    complete: ['ITEM_CARD_WORDS'],
    words: { menu: 'ITEM_CARD_WORDS.menu' },
    options: {},
    size: (size) => pieceWhere(itemCardPieces(ITEM_CARDS().full)[size]),
    paint: (_, name, state) => {
        const cards = ITEM_CARDS()
        const on = state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : []
        if (name === 'card') {
            if (state === 'selected') return pieceWhere(itemCardPieces(cards.full).card)
            if (state === 'focus') return pieceWhere(itemCardPieces(cards.plain).cover, on)
            return pieceWhere(itemCardPieces(cards.plain).card, on)
        }
        return pieceWhere(itemCardPieces(cards.full)[name], on)
    },
    effect: () => skip('the item card states no effects'),
    keys: {
        Tab: () => {
            const { cover, menu } = itemCardPieces(ITEM_CARDS().full)
            return focusable(cover) && focusable(menu) ? true : 'the card or its menu is out of the tab order'
        },
        'Enter (the card has focus)': () =>
            itemCardPieces(ITEM_CARDS().plain).cover?.tag === 'button' ? true : 'the card is not a native button',
        'Enter, Space, ArrowDown (the menu button has focus)': () =>
            /<DropdownMenuTrigger\b/.test(ITEM_CARD) ? true : "the menu is not parts/dropdown-menu's",
    },
    more: () =>
        layoutChecks('item-card', {
            factMin: () => numberIn(ITEM_CARD, /minmax\((\d+(?:\.\d+)?)rem,1fr\)/, 'rem'),
        }),
}

// Sortable grid

const SORTABLE_GRIDS = once(() =>
    draw(SortableGrid<string>, {
        items: ['harbor', 'juniper', 'larkspur'],
        itemKey: (item) => item,
        itemLabel: (item) => item,
        renderItem: (item) => createElement('div', {}, item),
        onMove: noop,
    }),
)

const SORTABLE_GRID_ADAPTER: Adapter = {
    wordObjects: { SORTABLE_WORDS },
    complete: ['SORTABLE_WORDS'],
    words: {
        move: ['SORTABLE_WORDS.move', (said: (item: string) => string, fill) => said(String(fill.item))],
        moved: [
            'SORTABLE_WORDS.moved',
            (said: (item: string, place: number, count: number) => string, fill) =>
                said(String(fill.item), Number(fill.place), Number(fill.count)),
        ],
    },
    options: { handle: propValues(SORTABLE, 'SortableGridProps', 'handle') },
    size: (size) => (size === 'grid' ? pieceWhere(byTag(SORTABLE_GRIDS(), 'ul')) : undefined),
    paint: (_, name, state) =>
        name === 'item' ? pieceWhere(byTag(SORTABLE_GRIDS(), 'li'), state === 'focus' ? ['focus-visible'] : []) : undefined,
    effect: (state) => (state === 'dragging' ? { layers: [literalAfter(SORTABLE, 'sortable.isDragging &&')], on: [] } : undefined),
    keys: {
        Tab: () => (focusable(byTag(SORTABLE_GRIDS(), 'li')) ? true : 'a card is out of the tab order'),
        'ArrowUp, ArrowLeft (a card has focus)': () =>
            sortableStep('ArrowUp', 'grid') === -1 && sortableStep('ArrowLeft', 'grid') === -1
                ? true
                : 'the arrows back do not move a card',
        'ArrowDown, ArrowRight (a card has focus)': () =>
            sortableStep('ArrowDown', 'grid') === 1 && sortableStep('ArrowRight', 'grid') === 1 ? true : 'the arrows on do not move a card',
        'Space, Enter (a card has focus)': () =>
            /KeyboardSensor/.test(DRAG_DROP) ? true : "the drag engine's keyboard sensor is not used",
        'Escape (a card is being moved)': () => (/KeyboardSensor/.test(DRAG_DROP) ? true : "the drag engine's keyboard sensor is not used"),
    },
    more: () =>
        layoutChecks('sortable-grid', {
            minItemWidth: () => numberIn(SORTABLE, /minItemWidth = '(\d+(?:\.\d+)?)rem'/, 'rem'),
        }),
}

/**
 * Each sokkel-ui drift entry in a spec, by its `what`, with the checks it covers: they may differ,
 * and must, or the entry is stale. A function instead says whether the difference is still there,
 * for a drift no class or word shows.
 */
const DRIFT: Record<string, Record<string, readonly string[] | (() => boolean)>> = {}

/** Differences where the spec is to change, by part and check, until the pin moves past the change: spec change pending. */
const PENDING: Record<string, Record<string, string>> = {}

// Markdown view

const MARKDOWN_VIEW = source('components/markdown-view.tsx')
/** A text with every piece the spec paints: a quote, a rule, a table, code, a link, a tag, highlights, embeds and the five callouts. */
const MARKDOWN_TEXT = [
    '# One',
    '## Two',
    '### Three',
    '#### Four',
    '',
    'Words with `code`, a [link](https://example.org), ==marked== words, #harbor and ![[Nightly export]].',
    '',
    '![[Retry a run]]',
    '',
    '> A quote.',
    '',
    '---',
    '',
    '| Job | State |',
    '| --- | --- |',
    '| nightly-export | failed |',
    '',
    ...(['note', 'tip', 'important', 'warning', 'caution'] as const).flatMap((kind) => [`> [!${kind}]`, `> The ${kind}.`, '']),
    '> [!tip]- Folded',
    '> Out of sight.',
].join('\n')
const markdownView = once(() => ({
    message: draw(PlainMarkdown, {
        content: MARKDOWN_TEXT,
        highlight: 'words',
        links: { onOpen: () => undefined, onTag: () => undefined, embed: (target) => (target === 'Retry a run' ? 'drawn' : null) },
    }),
    document: draw(PlainMarkdown, { content: MARKDOWN_TEXT, scale: 'document' }),
    mention: draw(PlainMarkdown, { content: 'cc @grace', mentions: { people: [{ id: 'grace', name: 'Grace Holm' }] } }),
    mentionMe: draw(PlainMarkdown, { content: 'cc @grace', mentions: { people: [{ id: 'grace', name: 'Grace Holm' }], me: 'grace' } }),
    lined: draw(PlainMarkdown, { content: MARKDOWN_TEXT, line: 1 }),
}))
/** The root's own classes read through one of its descendant selectors, such as `[&_blockquote]`. */
const markdownThrough = (scale: 'message' | 'document' | 'lined', selector: string): Where | undefined => {
    const root = markdownView()[scale][0]
    return root === undefined ? undefined : { layers: [classesOf(root)], on: [selector], around: [] }
}
const MARKDOWN_PIECES: Record<string, () => Where | undefined> = {
    body: () => pieceWhere(markdownView().message[0]),
    quote: () => markdownThrough('message', '[&_blockquote]'),
    rule: () => markdownThrough('message', '[&_hr]'),
    tableCell: () => markdownThrough('message', '[&_td]'),
    tableHead: () => markdownThrough('message', '[&_th]'),
    inlineCode: () => markdownThrough('message', '[&_:not(pre)>code]'),
    link: () => markdownThrough('message', '[&_a]'),
    mark: () => markdownThrough('message', '[&_mark[data-marked]]'),
    reached: () => markdownThrough('lined', '[&_[data-reached]]'),
    tag: () => pieceWhere(markdownView().message.find((element) => element.attrs['data-tag'] !== undefined)),
    mention: () => pieceWhere(markdownView().mention.find((element) => element.attrs['data-mention'] !== undefined)),
    mentionMe: () => pieceWhere(markdownView().mentionMe.find((element) => element.attrs['data-mention'] !== undefined)),
    searchMark: () =>
        pieceWhere(markdownView().message.find((element) => element.tag === 'mark' && element.attrs['data-marked'] === undefined)),
    embedFrame: () => pieceWhere(markdownView().message.find((element) => element.attrs['data-embed'] === 'Nightly export')),
    embedRule: () => pieceWhere(markdownView().message.find((element) => element.attrs['data-embed'] === 'Retry a run')),
    ...Object.fromEntries(
        (['message', 'document'] as const).flatMap((scale) =>
            [1, 2, 3, 4].map((level) => [`${scale}Heading${String(level)}`, () => markdownThrough(scale, `[&_h${String(level)}]`)]),
        ),
    ),
}
/** A callout's box and its title, by kind. */
const calloutWhere = (kind: string): Where | undefined => {
    const elements = markdownView().message
    const frame = elements.find((element) => element.tag === 'div' && element.attrs['data-callout'] === kind)
    const title = frame === undefined ? undefined : elements.find((element) => element.tag === 'p' && element.parent?.parent === frame)
    return inside(frame, title)
}

const MARKDOWN_VIEW_ADAPTER: Adapter = {
    wordObjects: { MARKDOWN_WORDS },
    complete: [],
    words: {
        note: 'MARKDOWN_WORDS.note',
        tip: 'MARKDOWN_WORDS.tip',
        important: 'MARKDOWN_WORDS.important',
        warning: 'MARKDOWN_WORDS.warning',
        caution: 'MARKDOWN_WORDS.caution',
    },
    options: {
        scale: propValues(MARKDOWN_VIEW, 'MarkdownProps', 'scale'),
        measureAlign: [...(/export type MarkdownMeasureAlign = ([^\n]+)/.exec(MARKDOWN_VIEW)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(
            (match) => match[1],
        ),
        inlineCode: [...(/export type MarkdownInlineCode = ([^\n]+)/.exec(MARKDOWN_VIEW)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(
            (match) => match[1],
        ),
        frontmatter: [...(/export type MarkdownFrontmatter = ([^\n]+)/.exec(MARKDOWN_VIEW)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(
            (match) => match[1],
        ),
    },
    size: () => skip('the markdown view has no sizes'),
    paint: (group, name, state) => {
        if (state !== 'rest') return skip(`no state of its own on ${name}`)
        if (group === 'variants') return calloutWhere(name)
        return MARKDOWN_PIECES[name]?.()
    },
    effect: () => skip('the markdown view states no effects'),
    keys: {
        Tab: () => (focusable(markdownView().message.find((element) => element.tag === 'a')) ? true : 'no link takes focus'),
        Enter: () =>
            markdownView().message.some((element) => element.tag === 'a' && element.attrs.href !== undefined)
                ? true
                : 'no link has an address',
        "Enter, Space (a folding callout's title has focus)": () =>
            markdownView().message.some((element) => element.tag === 'summary') ? true : 'a folding callout has no summary',
    },
    more: () => {
        const root = classesOf(markdownView().message[0])
        const frame = classesOf(markdownView().message.find((element) => element.tag === 'div' && element.attrs['data-callout'] === 'note'))
        return layoutChecks('markdown-view', {
            blockGap: () => numberIn(root, /\[&_p\]:my-(\d+(?:\.\d+)?)/, 'step'),
            listInset: () => numberIn(root, /\[&_ul\]:pl-(\d+(?:\.\d+)?)/, 'step'),
            quoteInset: () => numberIn(root, /\[&_blockquote\]:pl-(\d+(?:\.\d+)?)/, 'step'),
            cellPadX: () => numberIn(root, /\[&_td\]:px-(\d+(?:\.\d+)?)/, 'step'),
            cellPadY: () => numberIn(root, /\[&_td\]:py-(\d+(?:\.\d+)?)/, 'step'),
            calloutPadX: () => numberIn(frame, /(?:^|\s)px-(\d+(?:\.\d+)?)/, 'step'),
            calloutPadY: () => numberIn(frame, /(?:^|\s)py-(\d+(?:\.\d+)?)/, 'step'),
            calloutGap: () => numberIn(frame, /(?:^|\s)gap-(\d+(?:\.\d+)?)/, 'step'),
        })
    },
}

// Map parts

/**
 * A map as far as the overlays and layers use one, without maplibre's WebGL, which happy-dom has
 * none of: it keeps the sources, layers and images it is given, answers the camera with a plain
 * projection (a degree is 100 pixels, north up) and hands out the events it is told to fire. A
 * source made with `cluster` also holds one cluster of all its points, which is how a count is drawn.
 */
interface FakeLayer {
    id: string
    type: string
    source?: string
    filter?: unknown
    layout?: Record<string, unknown>
    paint?: Record<string, unknown>
}

interface FakeMap {
    map: MapContextValue['map']
    fire: (type: string, event?: object) => void
    layers: Map<string, FakeLayer>
    sources: Map<string, { data: FeatureCollection; cluster?: boolean; clusterRadius?: number }>
    images: Map<string, { pixelRatio?: number; sdf?: boolean; width?: number }>
    calls: { method: string; options: Record<string, unknown> }[]
}

function fakeMap(): FakeMap {
    const handlers = new Map<string, Set<(event: object) => void>>()
    const layers: FakeMap['layers'] = new Map()
    const sources: FakeMap['sources'] = new Map()
    const images: FakeMap['images'] = new Map()
    const calls: FakeMap['calls'] = []
    const container = document.createElement('div')
    const canvas = document.createElement('canvas')
    container.append(canvas)
    let bearing = 0
    const matches = (filter: unknown, properties: Record<string, unknown>): boolean => {
        if (!Array.isArray(filter)) return true
        if (filter[0] === '!') return !matches(filter[1], properties)
        if (filter[0] === 'has') return properties[filter[1] as string] !== undefined
        return true
    }
    const map = {
        on: (type: string, handler: (event: object) => void) => {
            const set = handlers.get(type) ?? new Set()
            set.add(handler)
            handlers.set(type, set)
        },
        off: (type: string, handler: (event: object) => void) => handlers.get(type)?.delete(handler),
        getBearing: () => bearing,
        getZoom: () => 6,
        getCenter: () => ({ lng: 0, lat: 0 }),
        getContainer: () => container,
        getCanvas: () => canvas,
        getCanvasContainer: () => container,
        project: ([lng, lat]: [number, number]) => ({ x: lng * 100, y: -lat * 100 }),
        unproject: ([x, y]: [number, number]) => ({ lng: x / 100, lat: -y / 100 }),
        easeTo: (options: Record<string, unknown>) => {
            calls.push({ method: 'easeTo', options })
            if (typeof options.bearing === 'number') bearing = options.bearing
        },
        flyTo: (options: Record<string, unknown>) => calls.push({ method: 'flyTo', options }),
        addSource: (id: string, spec: { data: FeatureCollection; cluster?: boolean; clusterRadius?: number }) =>
            sources.set(id, { ...spec }),
        getSource: (id: string) => {
            const held = sources.get(id)
            if (held === undefined) return undefined
            return {
                setData: (data: FeatureCollection) => (held.data = data),
                getClusterExpansionZoom: () => Promise.resolve(8),
            }
        },
        removeSource: (id: string) => sources.delete(id),
        addLayer: (spec: FakeLayer) => layers.set(spec.id, structuredClone(spec)),
        getLayer: (id: string) => layers.get(id),
        removeLayer: (id: string) => layers.delete(id),
        getLayersOrder: () => [...layers.keys()],
        setPaintProperty: (id: string, key: string, value: unknown) => {
            const layer = layers.get(id)
            if (layer !== undefined) layer.paint = { ...layer.paint, [key]: value }
        },
        setLayoutProperty: (id: string, key: string, value: unknown) => {
            const layer = layers.get(id)
            if (layer !== undefined) layer.layout = { ...layer.layout, [key]: value }
        },
        hasImage: (name: string) => images.has(name),
        addImage: (name: string, image: { width?: number }, options: { pixelRatio?: number; sdf?: boolean }) =>
            images.set(name, { ...options, width: image.width }),
        updateImage: () => undefined,
        setFeatureState: () => undefined,
        queryRenderedFeatures: ({ layers: wanted }: { layers: string[] }) =>
            wanted.flatMap((id) => {
                const layer = layers.get(id)
                const held = layer?.source === undefined ? undefined : sources.get(layer.source)
                if (layer === undefined || held === undefined) return []
                const points = held.data.features.filter((feature) => feature.geometry.type === 'Point')
                const gathered =
                    held.cluster === true && points.length > 0
                        ? [{ ...points[0], properties: { cluster_id: 1, point_count: points.length, hostile: 0 } }]
                        : []
                return [...points, ...gathered].filter((feature) => matches(layer.filter, feature.properties ?? {}))
            }),
    }
    return {
        map: map as unknown as MapContextValue['map'],
        fire: (type, event = {}) =>
            act(() => {
                for (const handler of handlers.get(type) ?? []) handler(event)
            }),
        layers,
        sources,
        images,
        calls,
    }
}

/** What a fake map holds now, kept past the part's unmounting, which takes its layers down. */
const kept = (fake: FakeMap): FakeMap => ({
    ...fake,
    layers: new Map(fake.layers),
    sources: new Map(fake.sources),
    images: new Map(fake.images),
})

/** A part drawn in the page inside a map's context over a fake map, with the map's corners and overlay in the box handed to `look`. */
function liveMap<T>(part: ReactElement, look: (box: HTMLElement, fake: FakeMap) => T, context: Partial<MapContextValue> = {}): T {
    const fake = fakeMap()
    const corners: MapContextValue['corners'] = {
        'top-left': document.createElement('div'),
        'top-right': document.createElement('div'),
        'bottom-left': document.createElement('div'),
        'bottom-right': document.createElement('div'),
    }
    const overlay = document.createElement('div')
    const scope = document.createElement('div')
    scope.append(...Object.values(corners), overlay)
    document.body.append(scope)
    const value: MapContextValue = {
        map: fake.map,
        scope,
        overlay,
        corners,
        dark: false,
        reading: 0,
        selected: null,
        select: () => undefined,
        register: () => () => undefined,
        holdCamera: () => () => undefined,
        takeClicks: () => undefined,
        labels: labelRegistry(),
        ...context,
    }
    try {
        return live(createElement(TooltipProvider, null, createElement(MapContext.Provider, { value }, part)), () => look(scope, fake))
    } finally {
        scope.remove()
    }
}

/** A part drawn over a fake map, its corners and overlay read as a server drawing is, after `then` has done what it does to the map. */
const drawMap = (part: ReactElement, then?: (fake: FakeMap) => void) =>
    liveMap(part, (box, fake) => {
        then?.(fake)
        return parse(box.innerHTML)
    })

const MAPS_SOURCE = (path: string) => withShared(join(ROOT, 'packages', 'maps', 'src', path))
/** The values of a union type a map module exports. */
const mapUnion = (path: string, name: string) =>
    [...(new RegExp(`export type ${name} = ([^\\n]+)`).exec(MAPS_SOURCE(path))?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1])
const MAP_CORNERS = mapUnion('context.ts', 'MapCorner')
const MAP_UNITS = Object.keys(UNIT_SYMBOLS)

/**
 * What a maplibre expression gives for a feature in a feature state: the operators the map layers
 * paint with (case, match, step, get, has, feature-state, concat and plain arithmetic), and a
 * straight interpolation by the zoom the state gives.
 */
function evaluate(expression: unknown, properties: Record<string, unknown>, state: Record<string, unknown> = {}): unknown {
    if (!Array.isArray(expression)) return expression
    const [op, ...args] = expression as [string, ...unknown[]]
    const at = (value: unknown) => evaluate(value, properties, state)
    switch (op) {
        case 'case': {
            for (let index = 0; index + 1 < args.length; index += 2) if (at(args[index]) === true) return at(args[index + 1])
            return at(args.at(-1))
        }
        case 'match': {
            const input = at(args[0])
            for (let index = 1; index + 1 < args.length; index += 2) if (args[index] === input) return at(args[index + 1])
            return at(args.at(-1))
        }
        case 'step': {
            const input = Number(at(args[0]))
            let value = at(args[1])
            for (let index = 2; index + 1 < args.length; index += 2) if (input >= Number(args[index])) value = at(args[index + 1])
            return value
        }
        case 'get':
            return properties[args[0] as string]
        case 'has':
            return properties[args[0] as string] !== undefined
        case 'feature-state':
            return state[args[0] as string]
        case 'boolean': {
            const value = at(args[0])
            return typeof value === 'boolean' ? value : at(args[1])
        }
        case 'to-number':
            return Number(at(args[0]) ?? at(args[1]))
        case '!':
            return at(args[0]) !== true
        case '>':
            return Number(at(args[0])) > Number(at(args[1]))
        case '==':
            return at(args[0]) === at(args[1])
        case '*':
            return args.reduce<number>((product, value) => product * Number(at(value)), 1)
        case '+':
            return args.reduce<number>((sum, value) => sum + Number(at(value)), 0)
        case 'concat':
            return args.map((value) => String(at(value))).join('')
        case '^':
            return Number(at(args[0])) ** Number(at(args[1]))
        case 'zoom':
            return state.zoom
        case 'interpolate': {
            // Between the stops either side of the input, and held at the first and the last.
            const input = Number(at(args[1]))
            const stops = args.slice(2)
            for (let index = 0; index + 3 < stops.length; index += 2) {
                const [from, to] = [Number(stops[index]), Number(stops[index + 2])]
                if (input > to) continue
                const [low, high] = [Number(at(stops[index + 1])), Number(at(stops[index + 3]))]
                return input <= from ? low : low + ((input - from) / (to - from)) * (high - low)
            }
            return at(stops.at(-1))
        }
        default:
            return undefined
    }
}

/**
 * A color a map layer paints, in the contract's grammar: `var(--card)` is card, a color-mix in
 * oklab is `mix-oklab()`, an opacity of 0 is none and one below 1 is its alpha.
 */
function mapColor(value: unknown, opacity: unknown = 1): string {
    if (Number(opacity) === 0) return 'none'
    const text = String(value)
    const token = /^var\(--([a-z0-9-]+)\)$/.exec(text)?.[1]
    const mix = /^color-mix\(in oklab, var\(--([a-z0-9-]+)\) (\d+)%, var\(--([a-z0-9-]+)\)\)$/.exec(text)
    const named = token ?? (mix === null ? text : `mix-oklab(${mix[1]} ${mix[2]}%, ${mix[3]})`)
    return Number(opacity) < 1 ? `${named}/${String(Math.round(Number(opacity) * 100))}` : named
}

/** Checks of a piece the map paints on its canvas, against the spec's paint of it in a state. */
function mapPaintChecks(id: string, piece: string, state: string, found: Record<string, string | undefined>): Check[] {
    const paint = SPECS.get(id)?.pieces?.[piece]?.[state] as Record<string, unknown> | undefined
    return Object.entries(found).flatMap(([key, value]) =>
        paint?.[key] === undefined ? [] : [check(`pieces.${piece}.${state}.${key}`, String(paint[key]), value)],
    )
}

/** The first button drawn among a map's: the ruler's or the compass's. */
const mapButton = (elements: El[]) => elements.find((element) => element.tag === 'button')

/** Puts a text in a field as typing does, so React hears it. */
function type(input: HTMLInputElement, text: string) {
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text)
        input.dispatchEvent(new Event('input', { bubbles: true }))
    })
}

// Track layer

const WATCH_TRACKS: Track[] = [
    { id: 'pilot', position: [5, 60], heading: 90, affiliation: 'friend', kind: 'vessel', label: 'Pilot 4', trail: [[4.8, 60]] },
    { id: 'survey', position: [5.2, 60], affiliation: 'unknown', kind: 'aircraft', label: 'Survey 2' },
]
/** The track layer over a fake map: its style layers and sources, and the labels and counts it writes in the overlay. */
const drawTracks = (props: Partial<TrackLayerProps>, selected: string | null = null) =>
    liveMap(
        createElement(TrackLayer, { id: 'watch', tracks: WATCH_TRACKS, transition: 0, ...props }),
        (box, fake) => {
            // The labels are measured a frame after the map draws.
            act(() => vi.advanceTimersByTime(50))
            return { fake: kept(fake), elements: parse(box.innerHTML) }
        },
        { selected },
    )
const TRACKS = once(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
    try {
        return { plain: drawTracks({}), selected: drawTracks({}, 'pilot'), clustered: drawTracks({ cluster: true }) }
    } finally {
        vi.useRealTimers()
    }
})
const trackLabel = (elements: El[], text: string) => elements.find((element) => element.tag === 'span' && element.text === text)
const trackCount = (elements: El[]) => elements.find((element) => element.tag === 'span' && /^\d+$/.test(element.text))
const trackLayerOf = (fake: FakeMap, suffix: string) => fake.layers.get(`wui-watch${suffix}`)

const TRACK_LAYER_ADAPTER: Adapter = {
    wordObjects: { TRACK_WORDS },
    complete: ['TRACK_WORDS'],
    words: Object.fromEntries(Object.keys(TRACK_WORDS).map((key) => [key, `TRACK_WORDS.${key}`])),
    options: {},
    size: (size) => {
        if (size === 'symbol') return skip("a maplibre icon, not a box: its size is read from the symbol layer's icon-size in more")
        return pieceWhere(trackLabel(TRACKS().plain.elements, 'Survey 2'))
    },
    paint: (_, name, state) => {
        if (name !== 'label') return skip(`maplibre paints the ${name} on its canvas: read from its style layer in more`)
        return state === 'selected'
            ? pieceWhere(trackLabel(TRACKS().selected.elements, 'Pilot 4'))
            : pieceWhere(trackLabel(TRACKS().plain.elements, 'Survey 2'))
    },
    effect: () => skip('a track layer states no effects'),
    keys: {},
    more: () => {
        const { plain, selected, clustered } = TRACKS()
        const symbol = trackLayerOf(plain.fake, '-symbol')
        const ring = trackLayerOf(plain.fake, '-ring')
        const trail = trackLayerOf(plain.fake, '-trail-line')
        const glow = trackLayerOf(plain.fake, '-glow')
        const halo = trackLayerOf(plain.fake, '-halo')
        const pulse = trackLayerOf(plain.fake, '-pulse')
        const cluster = trackLayerOf(clustered.fake, '-cluster')
        const unknown = { affiliation: 'unknown', kind: 'vessel' }
        const image = plain.fake.images.get('wui-track-vessel')
        const symbolSize =
            symbol === undefined || image === undefined
                ? undefined
                : // The symbols scale with the zoom, and are their size at zoom 6.
                  String((Number(evaluate(symbol.layout?.['icon-size'], {}, { zoom: 6 })) * 48) / Number(image.pixelRatio ?? 1))
        const ringIn = (state: Record<string, unknown>) => ({
            ground: mapColor(
                evaluate(ring?.paint?.['circle-color'], unknown, state),
                evaluate(ring?.paint?.['circle-opacity'], unknown, state),
            ),
            edge: mapColor(
                evaluate(ring?.paint?.['circle-stroke-color'], unknown, state),
                evaluate(ring?.paint?.['circle-stroke-opacity'], unknown, state),
            ),
        })
        const label = trackLabel(plain.elements, 'Survey 2')
        const left = /left:\s*([\d.]+)px/.exec(label?.attrs.style ?? '')?.[1]
        const count = trackCount(clustered.elements)
        const clusterPaint = SPECS.get('track-layer')?.pieces?.cluster?.rest
        const hostile = { point_count: 3, hostile: 1 }
        return [
            check('sizes.symbol.width', '24', symbolSize),
            check('sizes.symbol.height', '24', symbolSize),
            check(
                'sizes.label.offset (0.75 of the size plus 4 right of the track)',
                String(Math.round(24 * 0.75) + 4),
                left === undefined ? undefined : String(Number(left) - 520),
            ),
            check(
                "states.selected (a label covering another track's symbol is left out, but never the selected track's)",
                'left out at rest, drawn when selected',
                `${trackLabel(plain.elements, 'Pilot 4') === undefined ? 'left out' : 'drawn'} at rest, ${trackLabel(selected.elements, 'Pilot 4') === undefined ? 'left out' : 'drawn'} when selected`,
            ),
            ...mapPaintChecks('track-layer', 'symbol', 'rest', {
                ground: mapColor(evaluate(symbol?.paint?.['icon-color'], unknown)),
                edge: mapColor(symbol?.paint?.['icon-halo-color']),
            }),
            ...mapPaintChecks('track-layer', 'trail', 'rest', { ink: mapColor(evaluate(trail?.paint?.['line-color'], unknown)) }),
            // The light around a track, once the spec paints it: the map drawn here is a light one.
            ...mapPaintChecks('track-layer', 'glow', 'rest', {
                ground: mapColor(evaluate(glow?.paint?.['circle-color'], unknown)),
                opacity: String(glow?.paint?.['circle-opacity']),
            }),
            ...mapPaintChecks('track-layer', 'halo', 'selected', { ground: mapColor(halo?.paint?.['circle-color']) }),
            ...mapPaintChecks('track-layer', 'pulse', 'rest', { ground: mapColor(pulse?.paint?.['circle-color']) }),
            ...mapPaintChecks('track-layer', 'ring', 'rest', ringIn({})),
            ...mapPaintChecks('track-layer', 'ring', 'hover', { edge: ringIn({ hover: true }).edge.replace(/\/80$/, '') }),
            ...mapPaintChecks('track-layer', 'ring', 'selected', ringIn({ selected: true })),
            ...mapPaintChecks('track-layer', 'cluster', 'rest', {
                ground: mapColor(evaluate(cluster?.paint?.['circle-color'], { point_count: 3, hostile: 0 })),
                edge: mapColor(evaluate(cluster?.paint?.['circle-stroke-color'], { point_count: 3, hostile: 0 })),
            }),
            ...(count === undefined || clusterPaint === undefined
                ? [check('pieces.cluster.rest.ink', 'a count drawn', 'none')]
                : paintChecks(
                      'pieces.cluster.rest',
                      { ink: clusterPaint.ink, text: clusterPaint.text, weight: clusterPaint.weight },
                      { layers: [classesOf(count)], on: [], around: ancestors(count) },
                  )),
            check(
                'pieces.cluster.rest.edge (a cluster holding a hostile track: 3 in track-hostile)',
                'track-hostile 3',
                `${mapColor(evaluate(cluster?.paint?.['circle-stroke-color'], hostile))} ${String(evaluate(cluster?.paint?.['circle-stroke-width'], hostile))}`,
            ),
            ...layoutChecks('track-layer', {
                trailWidth: () => (trail === undefined ? undefined : String(trail.paint?.['line-width'])),
                haloWidth: () => (symbol === undefined ? undefined : String(symbol.paint?.['icon-halo-width'])),
                clusterRadius: () => {
                    const held = clustered.fake.sources.get('wui-watch')
                    return held?.clusterRadius === undefined ? undefined : String(held.clusterRadius)
                },
            }),
        ]
    },
}

// Map ruler

const RULER_POINTS: [LngLat, LngLat] = [
    [5.32, 60.39],
    [4.6, 60.7],
]
const RULERS = once(() => ({
    rest: drawMap(createElement(MapRuler, {})),
    on: drawMap(createElement(MapRuler, { defaultActive: true, defaultPoints: RULER_POINTS })),
}))
const rulerChip = (elements: El[]) => elements.find((element) => element.attrs.role === 'status')

const MAP_RULER_ADAPTER: Adapter = {
    wordObjects: { MAP_RULER_WORDS },
    complete: ['MAP_RULER_WORDS'],
    words: {
        measure: 'MAP_RULER_WORDS.measure',
        measured: [
            'MAP_RULER_WORDS.measured',
            (said: (distance: string, bearing: string) => string, fill) => said(String(fill.distance), String(fill.bearing)),
        ],
    },
    options: { unit: MAP_UNITS, corner: MAP_CORNERS },
    size: (size) => pieceWhere(size === 'button' ? mapButton(RULERS().rest) : rulerChip(RULERS().on)),
    paint: (_, name, state) => {
        if (name === 'line') return skip("maplibre paints the line on its canvas: read from the ruler's style layers in more")
        if (name === 'chip') return pieceWhere(rulerChip(RULERS().on))
        return pieceWhere(mapButton(state === 'on' ? RULERS().on : RULERS().rest), state === 'hover' ? ['hover'] : [])
    },
    effect: () => skip('a ruler states no effects'),
    keys: {
        'Escape (the ruler is on and the map has focus)': () => {
            const measured: unknown[] = []
            return liveMap(
                createElement(MapRuler, { defaultActive: true, defaultPoints: RULER_POINTS, onMeasure: (one) => measured.push(one) }),
                (box) => {
                    const pressed = () => box.querySelector('button')?.getAttribute('aria-pressed')
                    if (box.querySelector('[role="status"]') === null) return 'no measurement drawn to clear'
                    press(box, 'Escape')
                    if (box.querySelector('[role="status"]') !== null || measured.at(-1) !== null) return 'Escape leaves the measurement'
                    if (pressed() !== 'true') return 'Escape with a measurement turns the ruler off'
                    press(box, 'Escape')
                    return pressed() === 'false' ? true : 'Escape with nothing measured leaves the ruler on'
                },
            )
        },
    },
    more: () => {
        const fake = liveMap(createElement(MapRuler, { defaultActive: true, defaultPoints: RULER_POINTS }), (_, made) => kept(made))
        const find = (suffix: string) => [...fake.layers.values()].find((layer) => layer.id.endsWith(suffix))
        const casing = find('-casing')
        const ink = find('-line')
        const ends = find('-ends')
        const chip = rulerChip(RULERS().on)
        const lift = /-translate-y-\[calc\(100%\+([\d.]+)rem\)\]/.exec(classesOf(chip))?.[1]
        return [
            ...mapPaintChecks('map-ruler', 'line', 'rest', {
                ink: mapColor(ink?.paint?.['line-color']),
                edge: mapColor(casing?.paint?.['line-color'], casing?.paint?.['line-opacity']),
            }),
            check(
                'pieces.line.rest (1.75 wide, dashed 3 on 2, over a 4 wide casing; each end 3.5 ringed 1.5)',
                '1.75 [3,2] 4 3.5 1.5',
                [
                    ink?.paint?.['line-width'],
                    JSON.stringify(ink?.paint?.['line-dasharray']),
                    casing?.paint?.['line-width'],
                    ends?.paint?.['circle-radius'],
                    ends?.paint?.['circle-stroke-width'],
                ]
                    .map(String)
                    .join(' '),
            ),
            check('states.on (the chip says the distance and the bearing from the first point)', '52.3 km · 312°', chip?.text),
            ...layoutChecks('map-ruler', { chipLift: () => (lift === undefined ? undefined : String(Number(lift) * 16)) }),
        ]
    },
}

// Map coordinates

const COORDINATES = once(() => ({
    offscreen: drawMap(createElement(MapCoordinates, {})),
    rest: drawMap(createElement(MapCoordinates, {}), (fake) => fake.fire('mousemove', { lngLat: { lng: 5.3221, lat: 60.3913 } })),
}))
const coordinatePieces = (elements: El[]) => {
    const bar = elements.find((element) => element.attrs['aria-hidden'] !== undefined && classesOf(element).includes('border-b'))
    return {
        container: elements.find((element) => element.attrs.role === 'group'),
        position: elements.find((element) => element.tag === 'output'),
        scale: bar?.parent,
        bar,
    }
}

const MAP_COORDINATES_ADAPTER: Adapter = {
    wordObjects: { MAP_COORDINATES_WORDS },
    complete: ['MAP_COORDINATES_WORDS'],
    words: Object.fromEntries(Object.keys(MAP_COORDINATES_WORDS).map((key) => [key, `MAP_COORDINATES_WORDS.${key}`])),
    options: { corner: MAP_CORNERS, format: mapUnion('geodesy.ts', 'CoordinateFormat'), unit: MAP_UNITS },
    size: () => pieceWhere(coordinatePieces(COORDINATES().rest).container),
    paint: (_, name, state) => {
        const pieces = coordinatePieces(state === 'offscreen' ? COORDINATES().offscreen : COORDINATES().rest)
        if (name === 'scale') {
            const { scale, bar } = pieces
            // The scale's words and the bar under them: the bar's edge is its rule.
            return scale === undefined || bar === undefined
                ? undefined
                : { layers: [classesOf(scale), classesOf(bar)], on: [], around: ancestors(scale) }
        }
        return pieceWhere(name === 'position' ? pieces.position : pieces.container)
    },
    effect: () => skip('a coordinate readout states no effects'),
    keys: {},
    more: () => {
        const { rest, offscreen } = COORDINATES()
        const width = /\bmin-w-(\d+)\b/.exec(classesOf(coordinatePieces(rest).position))?.[1]
        return [
            check('states.rest (the pointer on the map: its position)', '60.3913° N, 5.3221° E', coordinatePieces(rest).position?.text),
            check('states.offscreen (the pointer off the map)', 'Offscreen', coordinatePieces(offscreen).position?.text),
            check('layout.scaleRound (a round length: 1, 2 or 5 times a power of ten)', '100 km', coordinatePieces(rest).scale?.text),
            ...layoutChecks('map-coordinates', {
                scaleWidth: () => {
                    // The widest bar over a sweep of zooms: as wide as a bar is ever drawn.
                    let widest = 0
                    for (let step = 0; step <= 4000; step += 1)
                        widest = Math.max(widest, scaleBar(10 ** (step / 400), 100, 'km')?.width ?? 0)
                    return String(widest)
                },
                positionMinWidth: () => (width === undefined ? undefined : String(Number(width) * 4)),
            }),
        ]
    },
}

// Map go-to

/** A go-to field given a text and sent, as Enter in its field sends it. */
const goToSent = (text: string) =>
    liveMap(createElement(MapGoTo, {}), (box) => {
        const input = box.querySelector('input')
        if (input !== null) type(input, text)
        act(() => box.querySelector('form')?.requestSubmit())
        return parse(box.innerHTML)
    })
const GO_TOS = once(() => ({ rest: drawMap(createElement(MapGoTo, {})), invalid: goToSent('harbor') }))
const goToPieces = (elements: El[]) => {
    const container = elements.find((element) => element.tag === 'form')
    return {
        container,
        row: elements.find((element) => element.parent === container && element.tag === 'div'),
        issue: elements.find((element) => element.tag === 'p'),
    }
}

/** What a go-to field does with a text and Enter pressed in it: the position it flies to and hands on, or what it says. */
function goTo(text: string): string {
    const went: LngLat[] = []
    return liveMap(createElement(MapGoTo, { onGo: (position) => went.push(position) }), (box, fake) => {
        const input = box.querySelector('input')
        if (input === null) return 'no field'
        type(input, text)
        const event = press(input, 'Enter')
        // A browser submits a field's form on Enter when the form has a submit button; happy-dom does not, so it is sent as a browser would.
        if (event !== undefined && !event.defaultPrevented) {
            if (input.form === null) return 'the field is in no form, so Enter sends nothing'
            if (input.form.querySelector('button[type="submit"]') === null) return 'the form has no submit button, so Enter sends nothing'
            act(() => input.form?.requestSubmit())
        }
        const flown = fake.calls.find((call) => call.method === 'flyTo')
        if (flown !== undefined) return `${JSON.stringify(flown.options.center)} ${JSON.stringify(went[0])}`
        return box.querySelector('p')?.textContent ?? 'nothing'
    })
}

const MAP_GO_TO_ADAPTER: Adapter = {
    wordObjects: { MAP_GO_TO_WORDS },
    complete: ['MAP_GO_TO_WORDS'],
    words: Object.fromEntries(Object.keys(MAP_GO_TO_WORDS).map((key) => [key, `MAP_GO_TO_WORDS.${key}`])),
    options: { corner: MAP_CORNERS },
    size: (_, key) => {
        const pieces = goToPieces(GO_TOS().rest)
        return pieceWhere(key === 'gap' ? pieces.row : pieces.container)
    },
    paint: (_, name) => pieceWhere(name === 'issue' ? goToPieces(GO_TOS().invalid).issue : goToPieces(GO_TOS().rest).container),
    effect: () => skip('a go-to field states no effects'),
    keys: {
        'Enter (the field has focus)': () => {
            const went = goTo('60.39, 5.32')
            if (went !== '[5.32,60.39] [5.32,60.39]') return `Enter on a position does ${went}`
            const refused = goTo('harbor')
            return refused === MAP_GO_TO_WORDS.invalid ? true : `Enter on what is not a position says ${refused}`
        },
    },
    more: () => [
        check(
            'states.invalid (the field takes its invalid edge)',
            'true',
            GO_TOS().invalid.find((element) => element.tag === 'input')?.attrs['aria-invalid'],
        ),
    ],
}

// Map area

const MAP_AREA = MAPS_SOURCE('MapArea.tsx')
/** Whether the map area's source handles a key: its keys are read in the source rather than pressed. */
const areaHandles = (pattern: RegExp, missing: string) => (pattern.test(MAP_AREA) ? true : missing)
/** A box drawn about the middle of the fake map, whose handles stand over it. */
const HARBOR_BOX = boxArea([5.3, 60.4], [5.4, 60.35])
const AREAS = once(() => ({
    rest: drawLayer(createElement(MapArea, {})),
    drawing: drawLayer(createElement(MapArea, { defaultActive: true })),
    drawn: drawLayer(createElement(MapArea, { defaultArea: HARBOR_BOX })),
}))
/** An area's layer on the fake map, by the end of its id: `-fill`, `-casing` or `-edge`. */
const areaLayer = (fake: FakeMap, suffix: string) => [...fake.layers.values()].find((layer) => layer.id.endsWith(suffix))
const areaHandle = (elements: El[], key: string) => elements.find((element) => element.attrs['data-area-handle'] === key)
const MAP_AREA_ADAPTER: Adapter = {
    wordObjects: { MAP_AREA_WORDS },
    complete: ['MAP_AREA_WORDS'],
    words: Object.fromEntries(Object.keys(MAP_AREA_WORDS).map((key) => [key, `MAP_AREA_WORDS.${key}`])),
    options: { shape: mapUnion('MapArea.tsx', 'MapAreaShape'), corner: MAP_CORNERS },
    size: (size) =>
        size === 'button'
            ? pieceWhere(mapButton(AREAS().rest.elements))
            : size === 'handle'
              ? pieceWhere(areaHandle(AREAS().drawn.elements, 'northwest'))
              : undefined,
    paint: (_, name, state) => {
        if (name === 'button')
            return pieceWhere(
                mapButton((state === 'drawing' ? AREAS().drawing : AREAS().rest).elements),
                state === 'hover' ? ['hover'] : [],
            )
        if (name === 'handle') return pieceWhere(areaHandle(AREAS().drawn.elements, 'northwest'))
        return skip('maplibre paints the area on its canvas: read from its style layers in more')
    },
    effect: () => skip('a map area states no effects'),
    keys: {
        "Enter (drawing, and the map has focus, or nothing has where the map takes none (sokkel-egui's proposal f10))": () =>
            areaHandles(/event\.key !== 'Enter'/, 'no Enter handled while drawing'),
        'Escape (drawing)': () => areaHandles(/event\.key === 'Escape'/, 'no Escape handled while drawing'),
        'ArrowLeft, ArrowRight, ArrowUp, ArrowDown (a handle has focus)': () =>
            areaHandles(/ARROWS\[event\.key\]/, 'no arrows handled on a handle'),
        'Delete, Backspace (a handle has focus)': () =>
            areaHandles(/event\.key === 'Delete' \|\| event\.key === 'Backspace'/, 'no Delete or Backspace handled on a handle'),
    },
    more: () => {
        const { fake, elements } = AREAS().drawn
        const fill = areaLayer(fake, '-fill')
        const casing = areaLayer(fake, '-casing')
        const edge = areaLayer(fake, '-edge')
        const handles = elements.filter((element) => element.attrs['data-area-handle'] !== undefined)
        return [
            ...mapPaintChecks('map-area', 'area', 'rest', {
                ground: mapColor(fill?.paint?.['fill-color'], fill?.paint?.['fill-opacity']),
                edge: mapColor(edge?.paint?.['line-color']),
            }),
            check(
                'anatomy.area (its edge 2 wide over a 4 wide casing in card at 80 percent)',
                '2 4 card/80',
                `${String(edge?.paint?.['line-width'])} ${String(casing?.paint?.['line-width'])} ${mapColor(casing?.paint?.['line-color'], casing?.paint?.['line-opacity'])}`,
            ),
            check(
                "anatomy.handle (a box's four corners on radius-mini, its middle round)",
                'northwest:radius-mini northeast:radius-mini southeast:radius-mini southwest:radius-mini move:radius-full',
                handles
                    .map((handle) => `${handle.attrs['data-area-handle']}:${String(resolve([classesOf(handle)], [], READ.radius))}`)
                    .join(' '),
            ),
            check(
                "anatomy.handle (the surface's elevation)",
                'elevation-surface',
                /\bshadow-surface\b/.test(classesOf(handles[0])) ? 'elevation-surface' : classesOf(handles[0]),
            ),
        ]
    },
}

// Map search

const MAP_SEARCH = MAPS_SOURCE('MapSearch.tsx')
/** The map search stands on the page search, whose own checks press these keys. */
const onSearch = () => (/<Search\b/.test(MAP_SEARCH) ? true : 'it no longer stands on Search, which handles these keys')
const MAP_SEARCHES = once(() => drawMap(createElement(MapSearch, { search: () => [] })))
/** The map search's card: the box the page search stands in. */
const mapSearchCard = () => MAP_SEARCHES().find((element) => /\bw-56\b/.test(classesOf(element)))
const MAP_SEARCH_ADAPTER: Adapter = {
    wordObjects: { MAP_SEARCH_WORDS },
    complete: ['MAP_SEARCH_WORDS'],
    words: Object.fromEntries(Object.keys(MAP_SEARCH_WORDS).map((key) => [key, `MAP_SEARCH_WORDS.${key}`])),
    options: { corner: MAP_CORNERS },
    size: () => pieceWhere(mapSearchCard()),
    paint: (_, name) => (name === 'container' ? pieceWhere(mapSearchCard()) : undefined),
    effect: () => skip('a map search states no effects'),
    keys: {
        'ArrowDown, ArrowUp (the field has focus)': onSearch,
        'Enter (the field has focus and places are listed)': onSearch,
        'Escape (the field has focus)': onSearch,
    },
    more: () => [
        check(
            "anatomy.container (the surface's elevation)",
            'elevation-surface',
            /\bshadow-surface\b/.test(classesOf(mapSearchCard())) ? 'elevation-surface' : classesOf(mapSearchCard()),
        ),
    ],
}

// Map follow

const FOLLOWS = once(() => drawMap(createElement(MapFollow, { position: [5.32, 60.39], name: 'Patrol 7', onRelease: () => undefined })))
const followPieces = (elements: El[]) => {
    const banner = elements.find((element) => element.attrs.role === 'status')
    return {
        banner,
        name: elements.find((element) => element.tag === 'span' && element.parent === banner),
        icon: elements.find((element) => element.tag === 'svg' && element.parent === banner),
    }
}
/** The banner with its name's classes laid over its own: the banner's text is the name it says. */
const followText = () => {
    const { banner, name, icon } = followPieces(FOLLOWS())
    return banner === undefined || name === undefined
        ? undefined
        : { layers: [classesOf(banner), classesOf(name)], on: [], around: ancestors(banner), mark: classesOf(icon) }
}

const MAP_FOLLOW_ADAPTER: Adapter = {
    wordObjects: { MAP_FOLLOW_WORDS },
    complete: ['MAP_FOLLOW_WORDS'],
    words: {
        following: ['MAP_FOLLOW_WORDS.following', (said: (name: string) => string, fill) => said(String(fill.name))],
        release: 'MAP_FOLLOW_WORDS.release',
    },
    options: { corner: MAP_CORNERS },
    size: (_, key) => {
        const { banner, icon } = followPieces(FOLLOWS())
        if (key === 'padX') return skip('padded 8 before and 2 after, which one length cannot say: each end read in more')
        if (key === 'icon') return pieceWhere(icon)
        return key === 'text' ? followText() : pieceWhere(banner)
    },
    paint: () => followText(),
    effect: () => skip('a follow banner states no effects'),
    keys: {},
    more: () => {
        const { banner } = followPieces(FOLLOWS())
        let released = 0
        const eased = liveMap(
            createElement(MapFollow, { position: [5.32, 60.39], name: 'Patrol 7', onRelease: () => (released += 1) }),
            (box, fake) => {
                // The page lays nothing out: the map is given its size, which the first move waits for.
                const container = fake.map.getContainer()
                Object.defineProperty(container, 'clientWidth', { value: 800 })
                Object.defineProperty(container, 'clientHeight', { value: 600 })
                fake.fire('resize')
                fake.fire('dragstart')
                act(() => box.querySelector('button')?.click())
                return fake.calls.find((call) => call.method === 'easeTo')?.options.center
            },
        )
        return [
            check('sizes.banner.padX (before)', '8', banner === undefined ? undefined : resolve([classesOf(banner)], [], READ.padStart)),
            check(
                'sizes.banner.padX (after: anatomy.banner)',
                '2',
                banner === undefined ? undefined : resolve([classesOf(banner)], [], lengthOf('pe-')),
            ),
            check('states.rest (the map eases to the followed position)', '[5.32,60.39]', JSON.stringify(eased)),
            check('states.rest (a drag and a press of the button each let it go)', '2', String(released)),
        ]
    },
}

// Map layer toggle

const LAYER_TOGGLES = once(() => ({
    rest: drawMap(createElement(MapLayerToggle, { label: 'Zones', icon: createElement('svg'), visible: false })),
    on: drawMap(createElement(MapLayerToggle, { label: 'Zones', icon: createElement('svg'), visible: true })),
}))
const MAP_LAYER_TOGGLE_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: { corner: MAP_CORNERS },
    size: () => pieceWhere(mapButton(LAYER_TOGGLES().rest)),
    paint: (_, name, state) => {
        if (name === 'icon') return skip("the app's icon, in the button's ink")
        return pieceWhere(mapButton(state === 'on' ? LAYER_TOGGLES().on : LAYER_TOGGLES().rest), state === 'hover' ? ['hover'] : [])
    },
    effect: () => skip('a layer toggle states no effects'),
    keys: {
        'Enter, Space (the button has focus)': () => {
            const asked: boolean[] = []
            return liveMap(
                createElement(MapLayerToggle, {
                    label: 'Zones',
                    icon: createElement('svg'),
                    onVisibleChange: (next: boolean) => asked.push(next),
                }),
                (box) => {
                    const button = box.querySelector('button')
                    // A native button: a browser presses it on Enter and Space, and the press is a click.
                    if (button === null) return 'no native button, which Enter and Space press'
                    act(() => button.click())
                    if (asked.at(-1) !== false || button.getAttribute('aria-pressed') !== 'false')
                        return 'a press does not hide a shown layer'
                    act(() => button.click())
                    return asked.at(-1) === true && button.getAttribute('aria-pressed') === 'true'
                        ? true
                        : 'a press does not show a hidden layer'
                },
            )
        },
    },
    more: () => {
        const named = liveMap(
            createElement(MapLayerToggle, { label: 'Zones', icon: createElement('svg') }),
            (box) => box.querySelector('button')?.getAttribute('aria-label') ?? undefined,
        )
        return [check('options.label (the button is named for the layer)', 'Zones', named)]
    },
}

// Map note

const NOTES = once(() => drawMap(createElement(MapNote, { icon: createElement('svg'), children: 'Press the map to set the start' })))
const notePieces = (elements: El[]) => {
    const note = elements.find((element) => element.attrs.role === 'status')
    const icon = elements.find((element) => element.tag === 'span' && element.parent === note && element.attrs['aria-hidden'] !== undefined)
    return { note, icon }
}
const MAP_NOTE_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: { corner: MAP_CORNERS },
    size: (_, key) => {
        const { note, icon } = notePieces(NOTES())
        if (key === 'icon') return pieceWhere(icon)
        return pieceWhere(note)
    },
    paint: (_, name) => pieceWhere(notePieces(NOTES())[name === 'icon' ? 'icon' : 'note']),
    effect: () => skip('a map note states no effects'),
    keys: {},
    more: () => {
        const { note } = notePieces(NOTES())
        return [check('states.rest (the note is a status, so a screen reader says it)', 'status', note?.attrs.role)]
    },
}

// Map compass

const COMPASS = once(() => drawMap(createElement(MapCompass, {})))
const MAP_COMPASS_ADAPTER: Adapter = {
    wordObjects: { MAP_COMPASS_WORDS },
    complete: ['MAP_COMPASS_WORDS'],
    words: { resetNorth: ['MAP_COMPASS_WORDS.resetNorth', (said: (bearing: string) => string, fill) => said(String(fill.bearing))] },
    options: { corner: MAP_CORNERS },
    size: () => pieceWhere(mapButton(COMPASS())),
    paint: (_, name, state) => {
        if (name === 'needle') return skip('an svg filled and stroked rather than inked: read in more')
        return pieceWhere(mapButton(COMPASS()), state === 'hover' ? ['hover'] : [])
    },
    effect: () => skip('a compass states no effects'),
    keys: {
        'Enter, Space (the button has focus)': () =>
            liveMap(createElement(MapCompass, {}), (box, fake) => {
                const button = box.querySelector('button')
                // A native button: a browser presses it on Enter and Space, and the press is a click.
                if (button === null) return 'no native button, which Enter and Space press'
                fake.map.easeTo({ bearing: 47 })
                act(() => button.click())
                return fake.calls.at(-1)?.options.bearing === 0 ? true : 'a press does not turn the map to north'
            }),
    },
    more: () => {
        const needle = COMPASS().find((element) => element.tag === 'svg')
        const fill = resolve([classesOf(needle)], [], prefixed('fill-'))
        const stroke = resolve([classesOf(needle)], [], prefixed('stroke-'))
        const turned = liveMap(createElement(MapCompass, {}), (box, fake) => {
            fake.map.easeTo({ bearing: 47 })
            fake.fire('rotate')
            return [box.querySelector('button')?.getAttribute('aria-label'), box.querySelector('svg')?.style.transform]
        })
        return [
            check('pieces.needle.rest.ink', 'critical', fill === stroke ? fill : `fill ${String(fill)}, stroke ${String(stroke)}`),
            check(
                'states.rest (the needle turned against the bearing, and its name says the bearing)',
                'Reset to north (bearing 047°) rotate(-47deg)',
                turned.join(' '),
            ),
        ]
    },
}

// Zone layer

/** A square zone round a position, `half` degrees each way. */
const square = ([lng, lat]: LngLat, half: number): LngLat[] => [
    [lng - half, lat - half],
    [lng + half, lat - half],
    [lng + half, lat + half],
    [lng - half, lat + half],
]
const ZONES: Zone[] = [
    {
        id: 'harbor',
        area: square([5, 60], 0.2),
        label: 'Harbor',
        fill: 'hatched',
    },
    // Its middle is the harbor's, so the two labels cover one another.
    {
        id: 'anchorage',
        area: square([5, 60], 0.1),
        label: 'Anchorage',
        edge: 'dashed',
    },
]
/** A map layer drawn over a fake map: its style layers, sources and images, and what it writes in the overlay once measured. */
function drawLayer(part: ReactElement, context: Partial<MapContextValue> = {}): { fake: FakeMap; elements: El[] } {
    vi.useFakeTimers({
        toFake: ['requestAnimationFrame', 'cancelAnimationFrame'],
    })
    try {
        return liveMap(
            part,
            (box, fake) => {
                // The overlay is measured a frame after the map draws.
                act(() => vi.advanceTimersByTime(50))
                return { fake: kept(fake), elements: parse(box.innerHTML) }
            },
            context,
        )
    } finally {
        vi.useRealTimers()
    }
}
const drawZones = (props: Partial<ZoneLayerProps> = {}, selected: string | null = null) =>
    drawLayer(createElement(ZoneLayer, { id: 'areas', zones: ZONES, ...props }), {
        selected,
    })
const ZONE_DRAWINGS = once(() => ({
    plain: drawZones(),
    selected: drawZones({}, 'anchorage'),
}))
/** A track, a zone and a link on one map, the zone's middle and the link's on the track's label. */
const CROSSING = once(
    () =>
        drawLayer(
            createElement(
                Fragment,
                null,
                createElement(TrackLayer, {
                    id: 'watch',
                    tracks: [{ id: 'ferry', position: [5, 60], affiliation: 'friend', kind: 'vessel', label: 'Ferry Juniper' }],
                    transition: 0,
                }),
                createElement(ZoneLayer, {
                    id: 'areas',
                    zones: [{ id: 'boarding', area: square([5.6, 60], 0.05), label: 'Pilot boarding' }],
                }),
                createElement(LinkLayer, { id: 'links', links: [{ id: 'relay', from: [5.3, 59.85], to: [5.9, 60.05], measure: true }] }),
            ),
        ).elements,
)
const overlayText = (elements: El[], text: string) => elements.find((element) => element.tag === 'span' && element.text === text)
const styleLayer = (fake: FakeMap, id: string, suffix: string) => fake.layers.get(`wui-${id}${suffix}`)
/** A style layer's paint property for a feature in a feature state. */
const painted = (layer: FakeLayer | undefined, key: string, properties: Record<string, unknown>, state: Record<string, unknown> = {}) =>
    evaluate(layer?.paint?.[key], properties, state)

const ZONE_LAYER_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        fill: mapUnion('ZoneLayer.tsx', 'ZoneFill'),
        edge: mapUnion('ZoneLayer.tsx', 'ZoneEdge'),
    },
    size: () => pieceWhere(overlayText(ZONE_DRAWINGS().plain.elements, 'Harbor')),
    paint: (_, name, state) => {
        if (name !== 'label') return skip(`maplibre paints the ${name} on its canvas: read from its style layers in more`)
        return state === 'selected'
            ? pieceWhere(overlayText(ZONE_DRAWINGS().selected.elements, 'Anchorage'))
            : pieceWhere(overlayText(ZONE_DRAWINGS().plain.elements, 'Harbor'))
    },
    effect: () => skip('a zone layer states no effects'),
    keys: {},
    more: () => {
        const { plain, selected } = ZONE_DRAWINGS()
        const fill = styleLayer(plain.fake, 'areas', '-fill')
        const hatch = styleLayer(plain.fake, 'areas', '-hatch')
        const edge = styleLayer(plain.fake, 'areas', '-edge')
        const dashed = styleLayer(plain.fake, 'areas', '-dashed')
        const halo = styleLayer(plain.fake, 'areas', '-halo')
        const tile = plain.fake.images.get('wui-areas-hatch-plain')
        const zone = { tone: 'plain', fill: 'solid', edge: 'solid' }
        const fillIn = (state: Record<string, unknown>) => ({
            ground: mapColor(painted(fill, 'fill-color', zone, state), painted(fill, 'fill-opacity', zone, state)),
        })
        const widths = [{}, { hover: true }, { selected: true }].map((state) => String(painted(edge, 'line-width', zone, state)))
        return [
            ...mapPaintChecks('zone-layer', 'fill', 'rest', fillIn({})),
            ...mapPaintChecks('zone-layer', 'fill', 'hover', fillIn({ hover: true })),
            ...mapPaintChecks('zone-layer', 'fill', 'selected', fillIn({ selected: true })),
            ...mapPaintChecks('zone-layer', 'edge', 'rest', {
                edge: mapColor(painted(edge, 'line-color', zone)),
            }),
            ...mapPaintChecks('zone-layer', 'edge', 'selected', {
                edge: mapColor(painted(edge, 'line-color', zone, { selected: true })),
            }),
            check(
                'states.hover (the edge 1.5, then 2 under the pointer and 2.5 selected; a hatch 0.7, 0.95 and full)',
                '1.5 2 2.5 0.7 0.95 1',
                [
                    ...widths,
                    ...[{}, { hover: true }, { selected: true }].map((state) => String(painted(hatch, 'fill-opacity', zone, state))),
                ].join(' '),
            ),
            check(
                'states.rest (a dashed edge is dashed 3 on 2, and a hatch is the tone as a pattern)',
                '[3,2] wui-areas-hatch-plain',
                `${JSON.stringify(dashed?.paint?.['line-dasharray'])} ${String(painted(hatch, 'fill-pattern', zone))}`,
            ),
            check(
                'states.selected (a label covering another zone is left out, but never the selected zone)',
                'left out at rest, drawn when selected',
                `${overlayText(plain.elements, 'Anchorage') === undefined ? 'left out' : 'drawn'} at rest, ${overlayText(selected.elements, 'Anchorage') === undefined ? 'left out' : 'drawn'} when selected`,
            ),
            check(
                "states.rest (a zone's label yields to a track's, and a link's chip to both)",
                'Ferry Juniper',
                CROSSING()
                    .filter((element) => element.tag === 'span' && element.parent?.tag === 'div')
                    .map((element) => element.text)
                    .join(', '),
            ),
            ...layoutChecks('zone-layer', {
                edgeWidth: () => widths[0],
                hatchSpacing: () => (tile?.width === undefined ? undefined : String(tile.width / Number(tile.pixelRatio ?? 1))),
                haloWidth: () => {
                    const rest = painted(halo, 'line-width', zone)
                    return rest === 0 ? String(painted(halo, 'line-width', zone, { selected: true })) : `${String(rest)} at rest`
                },
            }),
        ]
    },
}

// Coverage layer

const COVER = once(() =>
    drawLayer(
        createElement(CoverageLayer, {
            id: 'cover',
            cones: [
                {
                    id: 'radar',
                    position: [5, 60],
                    range: 40_000,
                    bearing: 90,
                    width: 120,
                },
            ],
            rings: [{ id: 'watch', position: [5, 60], distances: [420, 20_000] }],
        }),
    ),
)

const COVERAGE_LAYER_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: { unit: MAP_UNITS },
    size: () => pieceWhere(overlayText(COVER().elements, '20 km')),
    paint: (_, name) => {
        if (name !== 'distance') return skip(`maplibre paints the ${name} on its canvas: read from its style layers in more`)
        return pieceWhere(overlayText(COVER().elements, '20 km'))
    },
    effect: () => skip('a coverage layer states no effects'),
    keys: {},
    more: () => {
        const { fake, elements } = COVER()
        const band = styleLayer(fake, 'cover', '-band')
        const edge = styleLayer(fake, 'cover', '-edge')
        const ring = styleLayer(fake, 'cover', '-ring')
        const plain = { tone: 'plain' }
        const near = Number(painted(band, 'fill-opacity', { ...plain, fade: 1 }))
        const bands = fake.sources.get('wui-cover')?.data.features.filter((feature) => feature.properties?.kind === 'band').length
        return [
            ...mapPaintChecks('coverage-layer', 'cone', 'rest', {
                ground: mapColor(painted(band, 'fill-color', plain), near),
            }),
            ...mapPaintChecks('coverage-layer', 'edge', 'rest', {
                edge: mapColor(painted(edge, 'line-color', plain), painted(edge, 'line-opacity', plain)),
            }),
            ...mapPaintChecks('coverage-layer', 'ring', 'rest', {
                edge: mapColor(painted(ring, 'line-color', plain), painted(ring, 'line-opacity', plain)),
            }),
            check(
                'states.rest (a cone cut into 6 bands; each ring dashed 2 on 2, written with its distance, whole meters under a kilometer)',
                '6 [2,2] 420 m 20 km',
                [
                    String(bands),
                    JSON.stringify(ring?.paint?.['line-dasharray']),
                    overlayText(elements, '420 m')?.text,
                    overlayText(elements, '20 km')?.text,
                ].join(' '),
            ),
            check(
                'states.rest (the layer answers no pointer)',
                'none',
                liveMap(
                    createElement(CoverageLayer, {
                        id: 'cover',
                        cones: [{ id: 'radar', position: [5, 60], range: 40_000 }],
                    }),
                    () => 'none',
                    {
                        register: (_, entry) => {
                            if (entry.hitLayers.length > 0) throw new Error(`the layer is hit on ${entry.hitLayers.join(', ')}`)
                            return () => undefined
                        },
                    },
                ),
            ),
            ...layoutChecks('coverage-layer', {
                edgeWidth: () => {
                    const [edgeWidth, ringWidth] = [edge?.paint?.['line-width'], ring?.paint?.['line-width']]
                    return edgeWidth === ringWidth ? String(edgeWidth) : `edge ${String(edgeWidth)}, ring ${String(ringWidth)}`
                },
                // The sweep is drawn by a shader: its turn and trail are the values it is given.
                sweepPeriod: () => String(SWEEP.period),
                sweepTrail: () => String(SWEEP.trail),
            }),
        ]
    },
}

// Link layer

const LINKS: MapLink[] = [
    { id: 'patrol', from: [5, 60], to: [6, 61], measure: true },
    // Its middle is the patrol's, so the two chips cover one another.
    { id: 'relay', from: [6, 60], to: [5, 61], measure: true, dashed: true },
]
const drawLinks = (props: Partial<LinkLayerProps> = {}, selected: string | null = null) =>
    drawLayer(createElement(LinkLayer, { id: 'links', links: LINKS, ...props }), {
        selected,
    })
const LINK_DRAWINGS = once(() => ({
    plain: drawLinks(),
    selected: drawLinks({}, 'relay'),
}))
const linkChips = (elements: El[]) => elements.filter((element) => element.tag === 'span' && element.text.includes(' · '))

const LINK_LAYER_ADAPTER: Adapter = {
    wordObjects: { LINK_WORDS },
    complete: ['LINK_WORDS'],
    words: {
        measured: [
            'LINK_WORDS.measured',
            (said: (distance: string, bearing: string) => string, fill) => said(String(fill.distance), String(fill.bearing)),
        ],
    },
    options: { path: mapUnion('LinkLayer.tsx', 'LinkPath'), unit: MAP_UNITS },
    size: () => pieceWhere(linkChips(LINK_DRAWINGS().plain.elements)[0]),
    paint: (_, name) => {
        if (name === 'line') return skip('maplibre paints the line on its canvas: read from its style layers in more')
        if (name === 'flow') return skip("a WebGL shader draws the flow in its link's tone, which happy-dom cannot run")
        return pieceWhere(linkChips(LINK_DRAWINGS().plain.elements)[0])
    },
    effect: () => skip('a link layer states no effects'),
    keys: {},
    more: () => {
        const { plain, selected } = LINK_DRAWINGS()
        const casing = styleLayer(plain.fake, 'links', '-casing')
        const line = styleLayer(plain.fake, 'links', '-line')
        const dashed = styleLayer(plain.fake, 'links', '-dashed')
        const link = { tone: 'plain', dashed: false }
        const width = (state: Record<string, unknown>) => Number(painted(line, 'line-width', link, state))
        const chip = linkChips(plain.elements)[0]
        const lift = /-translate-y-\[calc\(100%\+([\d.]+)rem\)\]/.exec(classesOf(chip))?.[1]
        return [
            ...mapPaintChecks('link-layer', 'line', 'rest', {
                ink: mapColor(painted(line, 'line-color', link)),
                edge: mapColor(painted(casing, 'line-color', link), casing?.paint?.['line-opacity']),
            }),
            ...mapPaintChecks('link-layer', 'line', 'selected', {
                ink: mapColor(painted(line, 'line-color', link, { selected: true })),
            }),
            check(
                'states.hover (the line 1.5, 0.75 more under the pointer and 1 more selected; dashed 3 on 2)',
                '1.5 2.25 2.5 [3,2]',
                [width({}), width({ hover: true }), width({ selected: true }), JSON.stringify(dashed?.paint?.['line-dasharray'])].join(' '),
            ),
            check('states.rest (the chip says the distance and the bearing from where the link starts)', '124 km · 026°', chip?.text),
            check(
                'states.selected (a chip covering another is left out, but never the selected link)',
                'one at rest, the relay selected',
                `${linkChips(plain.elements).length === 1 ? 'one' : String(linkChips(plain.elements).length)} at rest, ${
                    linkChips(selected.elements).length === 1 && linkChips(selected.elements)[0].text !== chip?.text
                        ? 'the relay'
                        : 'another'
                } selected`,
            ),
            ...layoutChecks('link-layer', {
                chipLift: () => (lift === undefined ? undefined : String(Number(lift) * 16)),
                casing: () => String(Number(painted(casing, 'line-width', link)) - width({})),
            }),
        ]
    },
}

// What the tracking parts share: the values of a union a core module exports

const unionIn = (text: string, name: string) =>
    [...(new RegExp(`export type ${name} = ([^\\n]+)`).exec(text)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1])
const TRACKS_SOURCE = source('lib/tracks.ts')
const TRACK_KIND_VALUES = unionIn(TRACKS_SOURCE, 'TrackKind')
const TRACK_AFFILIATION_VALUES = unionIn(TRACKS_SOURCE, 'TrackAffiliation')
const bySlotIn = (elements: El[], slot: string) => elements.find((element) => element.attrs['data-slot'] === slot)
/** A piece with the classes of the part around it laid under its own, for a text size the part sets and the piece keeps. */
const withPart = (outer: El | undefined, element: El | undefined, on: string[] = []): Where | undefined =>
    outer === undefined || element === undefined
        ? undefined
        : {
              layers: [classesOf(outer), classesOf(element)],
              on,
              around: ancestors(element),
          }

// Track glyph

const TRACK_GLYPH = source('components/TrackGlyph.tsx')
const glyph = (props: Partial<TrackGlyphProps> = {}) => draw(TrackGlyph, { kind: 'vessel', ...props })
/** The color a glyph is filled in: its svg's color, which its shape fills with. */
const glyphFill = (elements: El[]) => {
    const svg = elements.find((element) => element.tag === 'svg')
    const shape = elements.find((element) => element.tag === 'polygon' || element.tag === 'circle')
    const color = /color:\s*var\(--([a-z0-9-]+)\)/.exec(svg?.attrs.style ?? '')?.[1]
    return shape?.attrs.fill === 'currentColor' ? (color ?? 'inherit') : `a fill of ${String(shape?.attrs.fill)}`
}

const TRACK_GLYPH_ADAPTER: Adapter = {
    wordObjects: { TRACK_NAMES_WORDS },
    complete: ['TRACK_NAMES_WORDS'],
    words: Object.fromEntries(Object.keys(TRACK_NAMES_WORDS).map((key) => [key, `TRACK_NAMES_WORDS.${key}`])),
    options: {
        kind: TRACK_KIND_VALUES,
        affiliation: TRACK_AFFILIATION_VALUES,
        size: unionIn(TRACK_GLYPH, 'TrackGlyphSize'),
    },
    size: (size) => pieceWhere(glyph({ size: size as TrackGlyphProps['size'] })[0]),
    paint: () => skip('the shape is filled in currentColor, the color a style sets on the svg: read in more'),
    effect: () => skip('a glyph states no effects'),
    keys: {},
    more: () => {
        const turned = (props: Partial<TrackGlyphProps>) => glyph(props).find((element) => element.tag === 'g')?.attrs.transform ?? 'none'
        const named = (props: Partial<TrackGlyphProps>) => {
            const svg = glyph(props)[0]
            return svg.attrs['aria-hidden'] === 'true' ? 'hidden' : `${String(svg.attrs.role)} ${String(svg.attrs['aria-label'])}`
        }
        const sensor = glyph({ kind: 'sensor' }).filter((element) => element.tag === 'circle')
        return [
            check(
                'pieces.shape.rest.ground',
                'track-friend',
                glyphFill(glyph({ affiliation: 'friend' })),
                glyphFill(glyph({ affiliation: 'friend' })) === 'track-friend',
            ),
            check(
                'pieces.shape.rest (each affiliation its token; the ink around it without one)',
                [...TRACK_AFFILIATION_VALUES.map((one) => `track-${one}`), 'inherit'].join(' '),
                [
                    ...TRACK_AFFILIATION_VALUES.map((one) => glyphFill(glyph({ affiliation: one as TrackGlyphProps['affiliation'] }))),
                    glyphFill(glyph({})),
                ].join(' '),
            ),
            check(
                'states.rest (turned clockwise about its middle to its heading; a sensor never turns)',
                'rotate(90 24 24) none none',
                [turned({ heading: 90 }), turned({ kind: 'sensor', heading: 90 }), turned({})].join(' '),
            ),
            check(
                'states.rest (a sensor is a ring 5 wide of radius 14 round a dot of radius 4.5, in a 48 square)',
                '0 0 48 48 14 5 4.5',
                [glyph({ kind: 'sensor' })[0].attrs.viewBox, sensor[0]?.attrs.r, sensor[0]?.attrs['stroke-width'], sensor[1]?.attrs.r].join(
                    ' ',
                ),
            ),
            check(
                'states.rest (true names it by its affiliation and kind; without a label it is decoration)',
                'img Hostile vessel | img Patrol 7 | hidden',
                [named({ affiliation: 'hostile', label: true }), named({ label: 'Patrol 7' }), named({})].join(' | '),
            ),
        ]
    },
}

// Freshness

const SECOND_MS = 1_000
/** A freshness mark whose reading is `age` old, on a fixed clock; no reading for null. */
const freshness = (age: number | null, props: Partial<FreshnessProps> = {}) =>
    draw(Freshness, {
        at: age === null ? null : NOON - age,
        now: NOON,
        timeZone: 'UTC',
        ...props,
    })
const FRESHNESS_AGES: Record<string, number | null> = {
    live: 2 * SECOND_MS,
    recent: 12 * SECOND_MS,
    rest: 12 * SECOND_MS,
    stale: 2 * 60 * SECOND_MS,
    lost: 10 * 60 * SECOND_MS,
}
const freshnessPieces = (elements: El[]) => {
    const mark = bySlotIn(elements, 'freshness')
    const dot = elements.find((element) => element.attrs['aria-hidden'] === 'true' && /\brounded-full\b/.test(classesOf(element)))
    return { mark, dot }
}
/** A dot's paint, which a style sets: its ground, or its edge when it is hollow. */
const dotPaint = (dot: El | undefined) => {
    const style = dot?.attrs.style ?? ''
    return {
        ground: /background:\s*var\(--([a-z0-9-]+)\)/.exec(style)?.[1],
        edge: /border-color:\s*var\(--([a-z0-9-]+)\)/.exec(style)?.[1],
    }
}

const FRESHNESS_ADAPTER: Adapter = {
    wordObjects: { FRESHNESS_WORDS },
    complete: ['FRESHNESS_WORDS'],
    words: {
        live: 'FRESHNESS_WORDS.live',
        never: 'FRESHNESS_WORDS.never',
        ...Object.fromEntries(
            (['seconds', 'minutes', 'hours', 'days'] as const).map((key) => [
                key,
                [
                    `FRESHNESS_WORDS.${key}`,
                    (said: (count: number) => string, fill: Record<string, string | number>) => said(Number(fill.count)),
                ],
            ]),
        ),
        updated: ['FRESHNESS_WORDS.updated', (said: (time: string) => string, fill) => said(String(fill.time))],
    },
    options: {},
    size: () => skip('a freshness mark states no sizes'),
    paint: (_, name, state) => {
        const age = FRESHNESS_AGES[state]
        if (age === undefined) return skip(`no age reaches ${state}`)
        const { mark } = freshnessPieces(freshness(age))
        if (name === 'dot') return skip('the dot is painted by a style its color sets: read in more')
        return pieceWhere(mark)
    },
    effect: () => skip('a freshness mark states no effects'),
    keys: {},
    more: () => {
        const said = (age: number | null) => {
            const { mark } = freshnessPieces(freshness(age))
            return `${String(mark?.attrs['data-state'])} ${String(mark?.text)}`
        }
        const dotOf = (state: string) => dotPaint(freshnessPieces(freshness(FRESHNESS_AGES[state] ?? null)).dot)
        const title = freshnessPieces(freshness(12 * SECOND_MS)).mark?.attrs.title
        const dayOld = freshnessPieces(freshness(2 * 24 * 3_600_000)).mark?.attrs.title
        return [
            ...(['live', 'stale', 'lost'] as const).flatMap((state) => {
                const paint = SPECS.get('freshness')?.pieces?.dot?.[state]
                const found = dotOf(state)
                return (['ground', 'edge'] as const).flatMap((key) =>
                    paint?.[key] === undefined ? [] : [check(`pieces.dot.${state}.${key}`, paint[key], found[key])],
                )
            }),
            check(
                'pieces.dot.rest (none while recent)',
                'none',
                freshnessPieces(freshness(FRESHNESS_AGES.recent)).dot === undefined ? 'none' : 'a dot',
            ),
            check(
                'states.live (a pulsing dot)',
                'pulsing',
                /\banimate-live\b/.test(classesOf(freshnessPieces(freshness(FRESHNESS_AGES.live)).dot?.parent)) ? 'pulsing' : 'still',
            ),
            check(
                'states.rest (Live, then the largest whole unit; No data with no reading, which is lost)',
                'live Live | recent 12 s ago | stale 2 min ago | lost 3 h ago | lost 2 d ago | lost No data',
                [2 * SECOND_MS, 12 * SECOND_MS, 2 * 60 * SECOND_MS, 3 * 3_600_000, 2 * 24 * 3_600_000, null].map(said).join(' | '),
            ),
            check(
                'states.rest (the tooltip says Updated and the time of the reading, its date too once a day old)',
                'Updated 11:59:48 AM | with its date',
                `${String(title)} | ${dayOld !== undefined && /Nov/.test(dayOld) ? 'with its date' : String(dayOld)}`,
            ),
            check(
                'layout.clockLive (5000 under an hour, 60000 after)',
                '1000 5000 60000',
                [freshnessTick(0), freshnessTick(30 * 60_000), freshnessTick(2 * 3_600_000)].join(' '),
            ),
            ...layoutChecks('freshness', {
                clockLive: () => String(freshnessTick(0)),
            }),
        ]
    },
}

// Track card

const TRACK_CARD_PROPS: TrackCardProps = {
    name: 'Ferry Juniper',
    code: 'TV-204',
    kind: 'vessel',
    affiliation: 'friend',
    heading: 45,
    thumbnail: 'https://example.org/juniper.png',
    states: ['Simulated', { label: 'Live', tone: 'good' }],
    detail: '12 kn · 045°',
    updatedAt: NOON - 3_000,
    now: NOON,
}
const trackCard = (props: Partial<TrackCardProps> = {}) => draw(TrackCard, { ...TRACK_CARD_PROPS, ...props })
const TRACK_CARDS = once(() => ({
    full: trackCard({ onAffiliationChange: noop }),
    pressable: trackCard({ onSelect: noop, onAffiliationChange: noop }),
    selected: trackCard({ onSelect: noop, selected: true }),
}))
const trackCardPieces = (elements: El[]): Record<string, El | undefined> => {
    const head = bySlotIn(elements, 'track-card-head')
    const chips = bySlotIn(elements, 'track-card-chips')
    return {
        container: bySlotIn(elements, 'track-card'),
        cover: bySlotIn(elements, 'track-card-cover'),
        thumbnail: bySlotIn(elements, 'track-card-thumbnail'),
        head,
        name: elements.find((element) => element.parent === head && element.tag === 'span' && element.text === 'Ferry Juniper'),
        code: elements.find((element) => element.parent === head && element.tag === 'span' && element.text === 'TV-204'),
        detail: elements.find((element) => element.parent === chips && element.text === '12 kn · 045°'),
    }
}
/** A track card drawn in the page, with the presses its cover hears. */
const liveTrackCard = <T>(look: (box: HTMLElement, selected: () => number) => T) => {
    let selected = 0
    return live(
        createElement(TrackCard, {
            ...TRACK_CARD_PROPS,
            onSelect: () => (selected += 1),
            onAffiliationChange: noop,
        }),
        (box) => look(box, () => selected),
    )
}

const TRACK_CARD_ADAPTER: Adapter = {
    wordObjects: { TRACK_CARD_WORDS },
    complete: ['TRACK_CARD_WORDS'],
    words: {
        changeAffiliation: [
            'TRACK_CARD_WORDS.changeAffiliation',
            (said: (affiliation: string) => string, fill) => said(String(fill.affiliation)),
        ],
    },
    options: { kind: TRACK_KIND_VALUES, affiliation: TRACK_AFFILIATION_VALUES },
    size: (size, key) => {
        const pieces = trackCardPieces(TRACK_CARDS().full)
        if (size === 'head' && key === 'text') return withPart(pieces.container, pieces.head)
        return pieceWhere(pieces[size])
    },
    paint: (_, name, state) => {
        const cards = TRACK_CARDS()
        if (name === 'container') {
            if (state === 'focus') return pieceWhere(trackCardPieces(cards.pressable).cover, ['focus-visible'])
            if (state === 'selected') return pieceWhere(trackCardPieces(cards.selected).container)
            return pieceWhere(trackCardPieces(cards.pressable).container, state === 'hover' ? ['hover'] : [])
        }
        const pieces = trackCardPieces(cards.full)
        return withPart(pieces.container, pieces[name])
    },
    effect: () => skip('the track card states no effects'),
    keys: {
        Tab: () => {
            const { cover } = trackCardPieces(TRACK_CARDS().pressable)
            const menu = TRACK_CARDS().pressable.find((element) => element.attrs['data-slot'] === 'chip-select')
            if (cover?.tag !== 'button' || !focusable(cover)) return 'the card is not a button in the tab order'
            if (menu?.tag !== 'button' || !focusable(menu)) return "the affiliation chip's menu is not its own stop"
            if (TRACK_CARDS().full.some((element) => element.attrs['data-slot'] === 'track-card-cover'))
                return 'a card with no onSelect takes focus'
            return TRACK_CARDS().pressable.indexOf(cover) < TRACK_CARDS().pressable.indexOf(menu)
                ? true
                : "the affiliation chip's menu comes before the card"
        },
        'Enter (the card has focus)': () =>
            liveTrackCard((box, selected) => {
                const cover = box.querySelector<HTMLElement>('[data-slot="track-card-cover"]')
                // A native button: a browser presses it on Enter, and the press is a click.
                if (cover?.tagName !== 'BUTTON') return 'the card is not a native button, which Enter presses'
                act(() => cover.click())
                const chip = box.querySelector<HTMLElement>('[data-slot="chip-select"]')
                act(() => chip?.click())
                return selected() === 1 ? true : `a press of the card and its chip call onSelect ${String(selected())} times`
            }),
    },
    more: () => {
        const { full } = TRACK_CARDS()
        const unframed = trackCardPieces(trackCard({ framed: false })).container
        const glyphOf = full.find((element) => element.tag === 'svg' && element.attrs['data-kind'] === 'vessel')
        const chip = full.find((element) => element.attrs['data-slot'] === 'chip-select')
        const fresh = bySlotIn(full, 'freshness')
        return [
            check(
                'states.rest (the glyph md and named, the freshness at the head, the affiliation a menu)',
                'size-4 Friend vessel | live Live | Affiliation: Friend. Change',
                [
                    `${String(/\bsize-\d+(?:\.\d+)?\b/.exec(classesOf(glyphOf))?.[0])} ${String(glyphOf?.attrs['aria-label'])}`,
                    `${String(fresh?.attrs['data-state'])} ${String(fresh?.text)}`,
                    chip?.attrs['aria-label'],
                ].join(' | '),
            ),
            check(
                'states.rest (framed false drops the edge, ground and padding)',
                'none none none',
                [READ.edge, READ.ground, READ.pad].map((read) => resolve([classesOf(unframed)], [], read) ?? 'none').join(' '),
            ),
            check(
                'states.rest (a state chip is an outline chip, or in its tone)',
                'outline good',
                ['Simulated', 'Live']
                    .map((label) => {
                        const one = full.find((element) => element.attrs['data-slot'] === 'chip' && element.text === label)
                        const tone = chipUnion('ChipTone').find(
                            (each) => classesOf(chipPieces(drawChip({ tone: each as ChipProps['tone'] })).container) === classesOf(one),
                        )
                        return tone ?? 'another look'
                    })
                    .join(' '),
            ),
        ]
    },
}

// Task card

const TASK_CARD_PROPS: TaskCardProps = {
    title: 'Follow',
    code: 'T-17',
    state: 'executing',
    elapsed: 247_000,
    from: {
        name: 'Patrol 7',
        glyph: createElement(TrackGlyph, { kind: 'vessel', affiliation: 'friend' }),
    },
    to: {
        name: 'Contact 14',
        glyph: createElement(TrackGlyph, {
            kind: 'vessel',
            affiliation: 'unknown',
        }),
    },
    facts: [{ term: 'Priority', value: 'High' }],
    actions: [
        { label: 'Pause', onSelect: noop },
        { label: 'Report', onSelect: noop, primary: true },
        {
            label: 'Cancel',
            onSelect: noop,
            destructive: true,
            confirm: { question: 'Cancel Follow?' },
        },
    ],
}
const taskCard = (props: Partial<TaskCardProps> = {}) => draw(TaskCard, { ...TASK_CARD_PROPS, ...props })
const TASK_CARDS = once(() => ({
    full: taskCard(),
    selected: taskCard({ selected: true }),
}))
const taskCardPieces = (elements: El[]): Record<string, El | undefined> => {
    const container = bySlotIn(elements, 'task-card')
    const line = bySlotIn(elements, 'task-card-line')
    return {
        container,
        title: elements.find((element) => element.tag === 'h3'),
        elapsed: bySlotIn(elements, 'task-card-elapsed'),
        line,
        arrow: elements.find((element) => element.tag === 'svg' && element.parent === line),
        actions: bySlotIn(elements, 'task-card-actions'),
    }
}
/** A task card drawn in the page: what its actions ran, and the confirm dialog's buttons once one asks. */
function taskActs(press: (box: HTMLElement) => void): string {
    const ran: string[] = []
    const actions = (TASK_CARD_PROPS.actions ?? []).map((action) => ({
        ...action,
        onSelect: () => ran.push(action.label),
    }))
    return live(createElement(TaskCard, { ...TASK_CARD_PROPS, actions }), (box) => {
        press(box)
        const dialog = document.querySelector('[role="alertdialog"], [role="dialog"]')
        const buttons = dialog === null ? [] : [...dialog.querySelectorAll('button')].map((button) => button.textContent.trim())
        return `${ran.join(' ') || 'nothing'} | ${buttons.join(' ') || 'no dialog'}`
    })
}

const TASK_CARD_ADAPTER: Adapter = {
    wordObjects: { TASK_CARD_WORDS },
    complete: ['TASK_CARD_WORDS'],
    words: Object.fromEntries(Object.keys(TASK_CARD_WORDS).map((key) => [key, `TASK_CARD_WORDS.${key}`])),
    options: { state: [...TASK_STATES] },
    size: (size, key) => {
        const pieces = taskCardPieces(TASK_CARDS().full)
        if (size === 'line' && key === 'icon') return pieceWhere(pieces.arrow)
        return pieceWhere(pieces[size])
    },
    paint: (_, name, state) => {
        const pieces = taskCardPieces(state === 'selected' ? TASK_CARDS().selected : TASK_CARDS().full)
        return name === 'container' ? pieceWhere(pieces.container) : withPart(pieces.container, pieces[name])
    },
    effect: () => skip('the task card states no effects'),
    keys: {
        Tab: () => {
            const buttons = TASK_CARDS().full.filter((element) => element.tag === 'button')
            return buttons.length === 3 && buttons.every(focusable) ? true : 'an action is not a button in the tab order'
        },
        'Enter, Space (an action has focus)': () => {
            // A native button: a browser presses it on Enter and Space, and the press is a click.
            const button = (label: string) => (box: HTMLElement) =>
                act(() => [...box.querySelectorAll('button')].find((one) => one.textContent.trim() === label)?.click())
            const plain = taskActs(button('Report'))
            const asked = taskActs(button('Cancel'))
            return plain === 'Report | no dialog' && asked === 'nothing | Keep Cancel'
                ? true
                : `a press runs ${plain}; a destructive one with confirm runs ${asked}`
        },
    },
    more: () => {
        const { full } = TASK_CARDS()
        // Each action against the small button of each variant.
        const looks = (['outline', 'default', 'destructive'] as const).map((variant) => [
            variant,
            classesOf(draw(Button, { variant, size: 'sm' }, 'Run')[0]),
        ])
        const variants = full
            .filter((element) => element.tag === 'button')
            .map((element) => looks.find(([, classes]) => classes === classesOf(element))?.[0] ?? 'another look')
        const statuses = taskStatuses()
        return [
            check(
                'states.pending (the chip in each state: its word and tone, executing pulsing)',
                'pending pending | executing running live | paused warning | done good | failed critical',
                TASK_STATES.map((state) => {
                    const look = statuses[state]
                    return `${look.label} ${String(look.color)}${look.live === true ? ' live' : ''}`
                }).join(' | '),
            ),
            check(
                'states.executing (the chip says the state)',
                TASK_STATES.join(' '),
                TASK_STATES.map((state) =>
                    taskCard({ state })
                        .find((element) => element.attrs['data-status'] === state)
                        ?.text.trim(),
                ).join(' '),
            ),
            check(
                'states.rest (the elapsed time as a clock: 4:07 under an hour, 1:04:07 past one)',
                'Elapsed 4:07 | Elapsed 1:04:07',
                [247_000, 3_847_000].map((elapsed) => taskCardPieces(taskCard({ elapsed })).elapsed?.text).join(' | '),
            ),
            check(
                'states.rest (actions outline, primary filled, destructive in its variant)',
                'outline default destructive',
                variants.join(' '),
            ),
            check('states.rest (the line reads from, to, and its end)', 'Patrol 7 to Contact 14', taskCardPieces(full).line?.text),
        ]
    },
}

// Track roster

const ROSTER_TRACKS: TrackRosterItem[] = [
    {
        id: 'tv-311',
        name: 'Survey Larkspur',
        kind: 'aircraft',
        affiliation: 'unknown',
        updatedAt: NOON - 40_000,
    },
    {
        id: 'tv-204',
        name: 'Ferry Juniper',
        kind: 'vessel',
        affiliation: 'friend',
        states: ['Simulated'],
        updatedAt: NOON - 2_000,
    },
    {
        id: 'tv-107',
        name: 'Pilot 4',
        kind: 'vessel',
        affiliation: 'friend',
        updatedAt: NOON - 400_000,
    },
    {
        id: 'tv-099',
        name: 'Contact 14',
        kind: 'vessel',
        affiliation: 'hostile',
        updatedAt: NOON - 9_000,
    },
]
const roster = (props: Partial<TrackRosterProps> = {}) => draw(TrackRoster, { tracks: ROSTER_TRACKS, now: NOON, ...props })
/** The group heads and rows a roster draws, in order. */
const rosterOrder = (elements: El[]) =>
    elements
        .filter((element) => element.attrs['data-group'] !== undefined || element.attrs['data-row'] !== undefined)
        .map((element) => element.attrs['data-group'] ?? element.attrs['data-row'])
        .join(' ')
/** A roster drawn in the page, with the tracks it picked. */
const liveRoster = <T>(look: (box: HTMLElement, picked: string[]) => T) => {
    const picked: string[] = []
    return live(
        createElement(TrackRoster, {
            tracks: ROSTER_TRACKS,
            now: NOON,
            onSelect: (id) => picked.push(id),
        }),
        (box) => look(box, picked),
    )
}

const TRACK_ROSTER_ADAPTER: Adapter = {
    wordObjects: { TRACK_ROSTER_WORDS },
    complete: ['TRACK_ROSTER_WORDS'],
    words: Object.fromEntries(Object.keys(TRACK_ROSTER_WORDS).map((key) => [key, `TRACK_ROSTER_WORDS.${key}`])),
    options: {},
    size: () => skip('the roster states no sizes: its rows are track cards and its frame the table'),
    paint: () => skip("the roster states no paints: its rows are track cards and its frame the table's"),
    effect: () => skip('the roster states no effects'),
    keys: {
        '/': () =>
            liveWaiting(createElement(TrackRoster, { tracks: ROSTER_TRACKS, now: NOON }), async (box) => {
                // The table's search arrives once its parts are fetched.
                if (!(await until(() => box.querySelector('input') !== null))) return 'no search drawn'
                press(document.body, '/')
                return document.activeElement === box.querySelector('input') ? true : '/ does not focus the search'
            }),
        // Focus starts on the first track: Down, Down, Up, Down moves the active row over the rows alone,
        // past the group heads, to the third track, which Enter picks.
        'ArrowUp, ArrowDown': () =>
            liveRoster((box, picked) => {
                const grid = box.querySelector<HTMLElement>('[role="grid"]')
                act(() => grid?.focus())
                for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowDown', 'Enter']) press(grid, key)
                return picked.join(' ') === 'tv-099'
                    ? true
                    : `Down, Down, Up, Down and Enter pick ${picked.join(' ') || 'nothing'}, not the third track`
            }),
        'Enter (the list has focus)': () =>
            liveRoster((box, picked) => {
                const grid = box.querySelector<HTMLElement>('[role="grid"]')
                act(() => grid?.focus())
                press(grid, 'Enter')
                return picked.join(' ') === 'tv-204' ? true : `Enter on the first track picks ${picked.join(' ') || 'nothing'}`
            }),
    },
    more: () => {
        const plain = roster()
        const picked = roster({ selected: 'tv-099' })
        const empty = roster({ tracks: [] })
        const chosen = picked.find((element) => element.attrs['data-row'] === 'tv-099')
        return [
            check(
                'states.rest (under their affiliations, friend first, sorted by name)',
                'friend tv-204 tv-107 hostile tv-099 unknown tv-311',
                rosterOrder(plain),
            ),
            check('states.selected (the track picked drawn as the chosen row)', 'true', chosen?.attrs['aria-selected']),
            check(
                'states.empty (no tracks)',
                'No tracks.',
                empty.some((element) => element.text.trim() === TRACK_ROSTER_WORDS.empty) ? TRACK_ROSTER_WORDS.empty : 'not said',
            ),
            check(
                'states.rest (the rows are unframed track cards, with no column heads)',
                'unframed, no heads',
                `${plain.some((element) => element.attrs['data-slot'] === 'track-card' && /\bborder\b/.test(classesOf(element))) ? 'framed' : 'unframed'}, ${
                    plain.some((element) => element.attrs.role === 'columnheader') ? 'heads' : 'no heads'
                }`,
            ),
        ]
    },
}

// Detection overlay

const DETECTION_OVERLAY = source('components/DetectionOverlay.tsx')
const DETECTION_PROPS: DetectionOverlayProps = {
    time: 1,
    detections: [
        { id: 'p-1', label: 'person', samples: [{ t: 1, x: 0.1, y: 0.2, w: 0.1, h: 0.3, confidence: 0.9 }] },
        { id: 'v-2', label: 'vehicle', affiliation: 'neutral', samples: [{ t: 1, x: 0.5, y: 0.5, w: 0.2, h: 0.2 }] },
    ],
}
const detectionOverlay = (props: Partial<DetectionOverlayProps> = {}) => draw(DetectionOverlay, { ...DETECTION_PROPS, ...props })
const detectionMarks = (elements: El[]) => elements.filter((element) => element.attrs['data-slot'] === 'detection')

/**
 * An element's classes with the colors its style sets read in: a class on `(--name)` as the token
 * the style sets `--name` to, and a background the style sets as its `bg-` class.
 */
function styledClasses(element: El | undefined): string {
    const style = element?.attrs.style ?? ''
    let classes = classesOf(element)
    for (const [, name, token] of style.matchAll(/(--[a-z0-9-]+):\s*var\(--([a-z0-9-]+)\)/g))
        classes = classes.replaceAll(`(${name})`, token)
    const ground = /background-color:\s*var\(--([a-z0-9-]+)\)/.exec(style)?.[1]
    return ground === undefined ? classes : `${classes} bg-${ground}`
}
const styledWhere = (element: El | undefined, on: string[] = []): Where | undefined =>
    element === undefined ? undefined : { layers: [styledClasses(element)], on, around: ancestors(element) }
/** The first detection's mark, unselected unless asked, and what it holds. */
function detectionPieces(props: Partial<DetectionOverlayProps> = {}) {
    const drawn = detectionOverlay(props)
    const mark = detectionMarks(drawn)[0]
    const inside = drawn.filter((element) => element.parent === mark)
    return {
        mark,
        tag: inside.find((element) => classesOf(element).includes('bg-terminal/80')),
        corner: drawn.find((element) => element.parent?.parent === mark && classesOf(element).includes('size-3')),
        marker: inside.find((element) => classesOf(element).includes('rounded-full')),
    }
}

const DETECTION_OVERLAY_ADAPTER: Adapter = {
    wordObjects: { DETECTION_OVERLAY_WORDS },
    complete: ['DETECTION_OVERLAY_WORDS'],
    words: { detections: 'DETECTION_OVERLAY_WORDS.detections', detection: 'DETECTION_OVERLAY_WORDS.detection' },
    options: { look: unionIn(DETECTION_OVERLAY, 'DetectionLook') },
    size: (size, key) => {
        if (size === 'box' && key === 'width') return skip('an outline width, which no size reader reads: checked under more')
        if (size === 'brackets' && key === 'radius') return skip('each corner rounds only its own corner: checked under more')
        if (size === 'tag' && key === 'text') return skip('the tag is at 500: its text is checked with its weight in pieces.tag')
        if (size === 'box') return pieceWhere(detectionPieces().mark)
        if (size === 'brackets') return pieceWhere(detectionPieces({ look: 'brackets' }).corner)
        if (size === 'marker') return pieceWhere(detectionPieces({ look: 'marker' }).marker)
        if (size === 'tag') return pieceWhere(detectionPieces().tag)
        return undefined
    },
    paint: (_, name, state) => {
        if (name === 'tag') return state === 'rest' ? pieceWhere(detectionPieces().tag) : undefined
        if (name !== 'mark') return undefined
        if (state === 'rest') return styledWhere(detectionPieces().mark)
        if (state === 'selected') return styledWhere(detectionPieces({ selected: 'p-1' }).mark)
        if (state === 'focus') return styledWhere(detectionPieces({ onSelect: noop }).mark, ['focus-visible'])
        return undefined
    },
    effect: () => skip('the detection overlay states no effects'),
    keys: {
        Tab: () => {
            const marks = detectionMarks(detectionOverlay({ onSelect: noop }))
            if (marks.length !== 2 || !marks.every((mark) => mark.tag === 'button' && focusable(mark)))
                return 'each mark is not a button in the tab order with onSelect'
            return detectionMarks(detectionOverlay()).every((mark) => mark.tag === 'span') ? true : 'a mark with no onSelect takes focus'
        },
        'Enter (a mark has focus)': () => {
            const chosen: (string | undefined)[] = []
            return live(
                createElement(DetectionOverlay, { ...DETECTION_PROPS, selected: 'v-2', onSelect: (id) => chosen.push(id) }),
                (box) => {
                    const marks = [...box.querySelectorAll<HTMLElement>('[data-slot="detection"]')]
                    // A native button: a browser presses it on Enter, and the press is a click.
                    if (marks.some((mark) => mark.tagName !== 'BUTTON')) return 'a mark is not a native button, which Enter presses'
                    act(() => marks[0].click())
                    act(() => marks[1].click())
                    return chosen.join(' ') === 'p-1 '
                        ? true
                        : `pressing a mark, then the selected one, chose ${chosen.map(String).join(', ')}`
                },
            )
        },
    },
    more: () => {
        const tags = detectionOverlay({ ids: true }).filter(
            (element) => element.text.includes('person') || element.text.includes('vehicle'),
        )
        const looks = (['box', 'brackets', 'marker'] as const).map(
            (look) => detectionMarks(detectionOverlay({ look }))[0]?.attrs['data-look'],
        )
        return [
            check(
                'anatomy.tag (label, id with ids, then a whole percent)',
                'person p-1 90%',
                tags.find((tag) => tag.text.startsWith('person'))?.text,
            ),
            check('options.look (each look drawn)', 'box brackets marker', looks.join(' ')),
            check('sizes.box.width (the outline, 2 wide)', '2', /\bborder-(\d)\b/.exec(classesOf(detectionPieces().mark))?.[1]),
            check(
                'sizes.brackets.radius (each corner at radius-mini)',
                'radius-mini',
                /\brounded-tl-mini\b/.test(classesOf(detectionPieces({ look: 'brackets' }).corner)) ? 'radius-mini' : undefined,
            ),
            check(
                'options.time (a detection shown only where its samples are)',
                '2 0',
                `${String(detectionMarks(detectionOverlay()).length)} ${String(detectionMarks(detectionOverlay({ time: 5 })).length)}`,
            ),
        ]
    },
}

// Video follow

const VIDEO_FOLLOW_PROPS: VideoFollowProps = {
    time: 1,
    onRelease: noop,
    detection: { id: 'p-1', label: 'person', samples: [{ t: 1, x: 0.4, y: 0.4, w: 0.1, h: 0.2 }] },
}
const videoFollow = (props: Partial<VideoFollowProps> = {}) => draw(VideoFollow, { ...VIDEO_FOLLOW_PROPS, ...props })
/** The banner, its mark and the name it says. */
function videoFollowPieces() {
    const drawn = videoFollow()
    const container = drawn.find((element) => element.attrs['data-slot'] === 'video-follow')
    const inside = drawn.filter((element) => element.parent === container)
    return { container, mark: inside.find((element) => element.tag === 'svg'), name: inside.find((element) => element.tag === 'span') }
}

const VIDEO_FOLLOW_ADAPTER: Adapter = {
    wordObjects: { VIDEO_FOLLOW_WORDS },
    complete: ['VIDEO_FOLLOW_WORDS'],
    words: {
        following: ['VIDEO_FOLLOW_WORDS.following', (said: (name: string) => string, fill) => said(String(fill.name))],
        lost: ['VIDEO_FOLLOW_WORDS.lost', (said: (name: string) => string, fill) => said(String(fill.name))],
        release: 'VIDEO_FOLLOW_WORDS.release',
    },
    options: {},
    size: (size, key) => {
        if (size === 'container' && key === 'padX') return skip('the banner pads its start and its end apart: checked under more')
        const { container, mark } = videoFollowPieces()
        return pieceWhere(size === 'container' ? container : size === 'mark' ? mark : undefined)
    },
    paint: (_, name, state) => {
        if (state !== 'rest') return undefined
        const { container, name: said } = videoFollowPieces()
        return pieceWhere(name === 'container' ? container : name === 'name' ? said : undefined)
    },
    effect: () => skip('video follow states no effects'),
    keys: {
        Tab: () => {
            const button = videoFollow().find((element) => element.tag === 'button')
            return button !== undefined && focusable(button) ? true : 'the release button is not in the tab order'
        },
        'Enter (the release button has focus)': () => {
            let released = 0
            return live(createElement(VideoFollow, { ...VIDEO_FOLLOW_PROPS, onRelease: () => (released += 1) }), (box) => {
                const button = box.querySelector<HTMLElement>('button')
                // A native button: a browser presses it on Enter, and the press is a click.
                if (button === null) return 'there is no native release button, which Enter presses'
                act(() => button.click())
                return released === 1 ? true : 'pressing the release button did not call onRelease'
            })
        },
    },
    more: () => {
        const said = (elements: El[]) => elements.find((element) => element.attrs['data-slot'] === 'video-follow')?.text
        return [
            check('states.rest (the banner names what it follows)', 'Following person p-1', said(videoFollow())),
            check('states.lost (no sample within hold of the moment)', 'Lost person p-1', said(videoFollow({ time: 5 }))),
            check(
                'sizes.container.padX (8 at the start, 2 at the end beside the release button)',
                '8 2',
                ((classes) => `${String(resolve([classes], [], READ.padStart))} ${String(resolve([classes], [], lengthOf('pe-')))}`)(
                    classesOf(videoFollowPieces().container),
                ),
            ),
        ]
    },
}

// Camera wall

const CAMERA_WALL = source('components/CameraWall.tsx')
const CAMERA_WALL_PROPS: CameraWallProps = {
    playing: false,
    cameras: [
        { id: 'gate', name: 'Harbor gate', state: 'recording', src: 'gate.webm', detections: 3, alert: true },
        { id: 'quay', name: 'Harbor quay', state: 'live', src: 'quay.webm' },
        { id: 'dock', name: 'Juniper dock', state: 'offline' },
    ],
}
const cameraWall = (props: Partial<CameraWallProps> = {}) => draw(CameraWall, { ...CAMERA_WALL_PROPS, ...props })
const cameraPresses = (elements: El[]) => elements.filter((element) => element.attrs['data-slot'] === 'camera-tile-press')
/** A camera's tile, its press, its state chip and its name, by the camera's id. */
function cameraPieces(id: string, props: Partial<CameraWallProps> = {}) {
    const drawn = cameraWall({ onFocusChange: noop, ...props })
    const tiles = drawn.filter((element) => element.attrs['data-slot'] === 'camera-tile')
    const tile = tiles[CAMERA_WALL_PROPS.cameras.findIndex((camera) => camera.id === id)]
    const inside = (element: El) => {
        for (let up = element.parent; up !== undefined; up = up.parent) if (up === tile) return true
        return false
    }
    const within = drawn.filter(inside)
    return {
        grid: drawn.find((element) => classesOf(element).includes('grid-flow-row-dense')),
        tile,
        press: within.find((element) => element.attrs['data-slot'] === 'camera-tile-press'),
        state: within.find((element) => element.tag === 'span' && classesOf(element).includes('bg-terminal/70')),
        name: within.find((element) => classesOf(element).includes('bg-linear-to-t')),
    }
}

const CAMERA_WALL_ADAPTER: Adapter = {
    wordObjects: { CAMERA_WALL_WORDS },
    complete: ['CAMERA_WALL_WORDS'],
    words: {
        live: 'CAMERA_WALL_WORDS.live',
        recording: 'CAMERA_WALL_WORDS.recording',
        offline: 'CAMERA_WALL_WORDS.offline',
        connecting: 'CAMERA_WALL_WORDS.connecting',
        detections: ['CAMERA_WALL_WORDS.detections', (said: (count: number) => string, fill) => said(Number(fill.count))],
        enlarge: ['CAMERA_WALL_WORDS.enlarge', (said: (name: string) => string, fill) => said(String(fill.name))],
        asleep: 'CAMERA_WALL_WORDS.asleep',
        wake: ['CAMERA_WALL_WORDS.wake', (said: (name: string) => string, fill) => said(String(fill.name))],
    },
    options: { min: propValues(CAMERA_WALL, 'CameraWallProps', 'min') },
    size: (size, key) => {
        if (size === 'state' && key === 'text') return skip('the state is at 450: its text is checked with its weight in pieces.state')
        if (size === 'name' && key === 'text') return skip('the name is at 450: its text is checked with its weight in pieces.name')
        const pieces = cameraPieces('quay')
        return pieceWhere(size === 'container' ? pieces.grid : size === 'state' ? pieces.state : size === 'name' ? pieces.name : undefined)
    },
    paint: (_, name, state) => {
        if (name === 'fact' || name === 'wake') {
            const drawn = draw(CameraWall, {
                cameras: [
                    { id: 'yard', name: 'Juniper yard', state: 'asleep', facts: [{ id: 'battery', label: 'Battery', value: '31%' }] },
                ],
                onWake: noop,
            })
            const found = drawn.find((element) => element.attrs['data-slot'] === (name === 'fact' ? 'camera-fact' : 'camera-tile-wake'))
            if (name === 'fact') return state === 'rest' ? pieceWhere(found) : undefined
            return pieceWhere(found, state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : [])
        }
        const pieces = cameraPieces(state === 'alert' ? 'gate' : 'quay')
        if (name === 'state') return state === 'rest' ? pieceWhere(pieces.state) : undefined
        if (name === 'name') return state === 'rest' ? pieceWhere(pieces.name) : undefined
        if (name !== 'tile' || pieces.tile === undefined || pieces.press === undefined) return undefined
        if (state === 'rest' || state === 'alert') return pieceWhere(pieces.tile)
        if (state === 'hover')
            return { layers: [classesOf(pieces.tile), classesOf(pieces.press)], on: ['hover'], around: ancestors(pieces.tile) }
        if (state === 'focus') return pieceWhere(pieces.press, ['focus-visible'])
        return undefined
    },
    effect: () => skip('the camera wall states no effects'),
    keys: {
        Tab: () => {
            const presses = cameraPresses(cameraWall({ onFocusChange: noop }))
            if (presses.length !== 3 || !presses.every((press) => press.tag === 'button' && focusable(press)))
                return 'each tile is not a button in the tab order with onFocusChange'
            return cameraPresses(cameraWall()).length === 0 ? true : 'a tile takes focus with no onFocusChange'
        },
        "Enter (a tile's button has focus)": () => {
            const chosen: (string | undefined)[] = []
            return live(
                createElement(CameraWall, { ...CAMERA_WALL_PROPS, focused: 'quay', onFocusChange: (id) => chosen.push(id) }),
                (box) => {
                    const presses = [...box.querySelectorAll<HTMLElement>('[data-slot="camera-tile-press"]')]
                    // A native button: a browser presses it on Enter, and the press is a click.
                    if (presses.some((press) => press.tagName !== 'BUTTON'))
                        return "a tile's press is not a native button, which Enter presses"
                    act(() => presses[0].click())
                    act(() => presses[1].click())
                    return chosen.join(' ') === 'gate '
                        ? true
                        : `pressing a tile, then the large one, chose ${chosen.map(String).join(', ')}`
                },
            )
        },
        "Enter (an asleep tile's wake has focus)": () => {
            const woken: string[] = []
            const cameras = [...CAMERA_WALL_PROPS.cameras, { id: 'yard', name: 'Larkspur yard', state: 'asleep' as const }]
            return live(createElement(CameraWall, { ...CAMERA_WALL_PROPS, cameras, onWake: (id) => woken.push(id) }), (box) => {
                const wake = box.querySelector<HTMLElement>('[data-slot="camera-tile-wake"]')
                // A native button: a browser presses it on Enter, and the press is a click.
                if (wake?.tagName !== 'BUTTON') return "an asleep tile's wake is not a native button, which Enter presses"
                act(() => wake.click())
                return woken.join(' ') === 'yard' ? true : `pressing the wake woke ${woken.join(', ') || 'nothing'}`
            })
        },
    },
    more: () => {
        const tiles = cameraWall({ focused: 'quay' }).filter((element) => element.attrs['data-slot'] === 'camera-tile')
        return [
            check(
                'states.focused (the focused tile is drawn large)',
                'quay',
                tiles.find((tile) => tile.attrs['data-large'] !== undefined)?.attrs['data-state'] === 'live' ? 'quay' : 'none',
            ),
            check(
                'states.alert (an alert tile is ringed)',
                'recording',
                tiles.find((tile) => tile.attrs['data-alert'] !== undefined)?.attrs['data-state'],
            ),
            check(
                'anatomy.picture (offline draws no picture)',
                'none',
                cameraWall({ cameras: [{ id: 'dock', name: 'Juniper dock', state: 'offline', src: 'dock.webm' }] }).some(
                    (element) => element.tag === 'video',
                )
                    ? 'a video'
                    : 'none',
            ),
        ]
    },
}

// Detection timeline

const DETECTION_TIMELINE_PROPS: DetectionTimelineProps = {
    duration: 12,
    time: 4,
    spans: [
        { id: 'p-1', label: 'person', start: 0, end: 5, alert: true },
        { id: 'p-2', label: 'person', start: 1, end: 9 },
        { id: 'v-3', label: 'vehicle', affiliation: 'neutral', start: 2, end: 6 },
    ],
}
const detectionTimeline = (props: Partial<DetectionTimelineProps> = {}) =>
    draw(DetectionTimeline, { ...DETECTION_TIMELINE_PROPS, ...props })
const timelineSpans = (elements: El[]) => elements.filter((element) => element.attrs['data-slot'] === 'detection-span')
/** The timeline, the first person lane's track, a span drawn in no affiliation's color and the playhead. */
function timelinePieces(props: Partial<DetectionTimelineProps> = {}) {
    const drawn = detectionTimeline(props)
    const lane = drawn.filter((element) => element.attrs['data-slot'] === 'detection-lane')[1]
    return {
        container: drawn.find((element) => element.attrs['data-slot'] === 'detection-timeline'),
        lane: drawn.find((element) => element.parent === lane && element.tag === 'div'),
        span: timelineSpans(drawn).find((span) => span.parent?.parent === lane),
        playhead: drawn.find((element) => element.attrs['data-slot'] === 'detection-playhead'),
    }
}

/** The seconds a detection timeline's playhead seeks to on each key, apart by spaces. */
function timelineHeadKeys(keys: [string, KeyboardEventInit?][], time = 4): string {
    const sought: number[] = []
    const said = live(
        createElement(DetectionTimeline, { ...DETECTION_TIMELINE_PROPS, time, onSeek: (seconds) => sought.push(seconds) }),
        (box) => {
            const head = box.querySelector<HTMLElement>('[role="slider"]')
            if (head === null) return 'there is no slider'
            for (const [key, init] of keys) act(() => head.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init })))
            return true
        },
    )
    return said === true ? sought.join(' ') : String(said)
}

const DETECTION_TIMELINE_ADAPTER: Adapter = {
    wordObjects: { DETECTION_TIMELINE_WORDS },
    complete: ['DETECTION_TIMELINE_WORDS'],
    words: {
        timeline: 'DETECTION_TIMELINE_WORDS.timeline',
        alerts: 'DETECTION_TIMELINE_WORDS.alerts',
        seek: [
            'DETECTION_TIMELINE_WORDS.seek',
            (said: (name: string, time: string) => string, fill) => said(String(fill.name), String(fill.time)),
        ],
        position: 'DETECTION_TIMELINE_WORDS.position',
    },
    options: {},
    size: (size, key) => {
        // A lane takes its hit area only where a press seeks.
        const pieces = timelinePieces(key === 'phoneHitHeight' ? { onSeek: noop } : {})
        return styledWhere(
            size === 'container' ? pieces.container : size === 'lane' ? pieces.lane : size === 'playhead' ? pieces.playhead : undefined,
        )
    },
    paint: (_, name, state) => {
        if (name === 'playhead' && state === 'focus')
            return pieceWhere(
                detectionTimeline({ onSeek: noop }).find((element) => element.attrs['data-slot'] === 'detection-head'),
                ['focus-visible'],
            )
        if (state !== 'rest') return undefined
        const pieces = timelinePieces()
        return styledWhere(
            name === 'lane' ? pieces.lane : name === 'span' ? pieces.span : name === 'playhead' ? pieces.playhead : undefined,
        )
    },
    effect: () => skip('the detection timeline states no effects'),
    keys: {
        Tab: () => {
            const drawn = detectionTimeline({ onSeek: noop })
            const stops = drawn
                .filter((element) => element.attrs.tabindex === '0' || element.tag === 'button')
                .map((element) => element.attrs['data-slot'])
            if (stops.join(' ') !== 'detection-head detection-span detection-span detection-span')
                return `the stops with onSeek are ${stops.join(', ')}, not the playhead and then each span`
            const spans = timelineSpans(drawn)
            if (!spans.every((span) => span.tag === 'button')) return 'each span is not a button with onSeek'
            const still = detectionTimeline()
            if (still.some((element) => element.attrs.role === 'slider')) return 'the playhead is a slider with no onSeek'
            return timelineSpans(still).every((span) => span.tag === 'span') ? true : 'a span takes focus with no onSeek'
        },
        // The tick of a 12 second video is 2 seconds; the time is 4.
        'ArrowLeft, ArrowDown (the playhead has focus)': () => {
            const heard = timelineHeadKeys([['ArrowLeft'], ['ArrowDown'], ['ArrowLeft', { shiftKey: true }]])
            return heard === '3 3 2' ? true : `back a step, a step and a tick sought ${heard}`
        },
        'ArrowRight, ArrowUp (the playhead has focus)': () => {
            const heard = timelineHeadKeys([['ArrowRight'], ['ArrowUp'], ['ArrowRight', { shiftKey: true }]])
            const atEnd = timelineHeadKeys([['ArrowRight']], 11.5)
            return heard === '5 5 6' && atEnd === '12' ? true : `on a step, a step and a tick sought ${heard}; near the end ${atEnd}`
        },
        'PageDown, PageUp (the playhead has focus)': () => {
            const heard = timelineHeadKeys([['PageDown'], ['PageUp']], 6)
            return heard === '0 12' ? true : `ten steps back and on, held at the ends, sought ${heard}`
        },
        'Home (the playhead has focus)': () => {
            const heard = timelineHeadKeys([['Home']])
            return heard === '0' ? true : `Home sought ${heard}`
        },
        'End (the playhead has focus)': () => {
            const heard = timelineHeadKeys([['End']])
            return heard === '12' ? true : `End sought ${heard}`
        },
        'Enter (a span has focus)': () => {
            const sought: number[] = []
            return live(
                createElement(DetectionTimeline, { ...DETECTION_TIMELINE_PROPS, onSeek: (seconds) => sought.push(seconds) }),
                (box) => {
                    const spans = [...box.querySelectorAll<HTMLElement>('[data-slot="detection-span"]')]
                    // A native button: a browser presses it on Enter, and the press is a click.
                    if (spans.some((span) => span.tagName !== 'BUTTON')) return 'a span is not a native button, which Enter presses'
                    act(() => spans[2].click())
                    return sought.join(' ') === '2' ? true : `pressing the vehicle's span sought ${sought.join(', ')}`
                },
            )
        },
    },
    more: () => {
        const drawn = detectionTimeline()
        const lanes = drawn
            .filter((element) => element.attrs['data-slot'] === 'detection-lane')
            .map((lane) => drawn.find((element) => element.parent === lane && element.tag === 'span')?.text)
        return [check('anatomy.lane (the alerts first, then a lane per label)', 'Alerts person vehicle', lanes.join(' '))]
    },
}

// Detection gallery

const DETECTION_GALLERY = source('components/DetectionGallery.tsx')
const DETECTION_GALLERY_PROPS: DetectionGalleryProps = {
    sightings: [
        {
            id: 's-1',
            label: 'person',
            when: '14:02:04',
            image: 'frame.jpg',
            box: { x: 0.4, y: 0.4, w: 0.05, h: 0.2 },
            confidence: 0.9,
            alert: true,
        },
        { id: 's-2', label: 'vehicle', affiliation: 'neutral', when: '14:02:06', image: 'frame.jpg' },
    ],
}
const detectionGallery = (props: Partial<DetectionGalleryProps> = {}) => draw(DetectionGallery, { ...DETECTION_GALLERY_PROPS, ...props })
const sightingTiles = (elements: El[]) => elements.filter((element) => element.attrs['data-slot'] === 'sighting')

const DETECTION_GALLERY_ADAPTER: Adapter = {
    wordObjects: { DETECTION_GALLERY_WORDS },
    complete: ['DETECTION_GALLERY_WORDS'],
    words: {
        open: [
            'DETECTION_GALLERY_WORDS.open',
            (said: (name: string, when: string) => string, fill) => said(String(fill.name), String(fill.when)),
        ],
    },
    options: { min: propValues(DETECTION_GALLERY, 'DetectionGalleryProps', 'min') },
    size: (size) => {
        const drawn = detectionGallery({ onSelect: noop })
        const tile = sightingTiles(drawn)[0]
        if (size === 'container') return pieceWhere(drawn[0])
        if (size === 'tile') return pieceWhere(tile)
        if (size === 'name') return pieceWhere(drawn.find((element) => element.parent === tile && classesOf(element).includes('text-xs')))
        return undefined
    },
    paint: (_, name, state) => {
        const drawn = detectionGallery({ onSelect: noop, selected: state === 'selected' ? 's-1' : undefined })
        const tile = sightingTiles(drawn)[0]
        const on = state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : []
        if (name === 'tile') return pieceWhere(tile, on)
        if (name === 'crop')
            return pieceWhere(drawn.find((element) => element.parent === tile && classesOf(element).includes('aspect-square')))
        if (name === 'place') return pieceWhere(drawn.find((element) => element.parent === tile && classesOf(element).includes('text-2xs')))
        // The confidence stands over the crop's top end, a child of the crop.
        if (name === 'confidence')
            return pieceWhere(drawn.find((element) => element.parent?.parent === tile && classesOf(element).includes('bg-terminal/75')))
        return undefined
    },
    effect: () => skip('the detection gallery states no effects'),
    keys: {
        Tab: () => {
            const tiles = sightingTiles(detectionGallery({ onSelect: noop }))
            if (tiles.length !== 2 || !tiles.every((tile) => tile.tag === 'button' && focusable(tile)))
                return 'each tile is not a button in the tab order with onSelect'
            return sightingTiles(detectionGallery()).every((tile) => tile.tag === 'div') ? true : 'a tile takes focus with no onSelect'
        },
        'Enter (a tile has focus)': () => {
            const picked: string[] = []
            return live(createElement(DetectionGallery, { ...DETECTION_GALLERY_PROPS, onSelect: (id) => picked.push(id) }), (box) => {
                const tiles = [...box.querySelectorAll<HTMLElement>('[data-slot="sighting"]')]
                // A native button: a browser presses it on Enter, and the press is a click.
                if (tiles.some((tile) => tile.tagName !== 'BUTTON')) return 'a tile is not a native button, which Enter presses'
                act(() => tiles[1].click())
                return picked.join(' ') === 's-2' ? true : `pressing the second tile picked ${picked.join(', ')}`
            })
        },
    },
    more: () => {
        const tiles = sightingTiles(detectionGallery({ selected: 's-2' }))
        return [
            check(
                'states.alert (an alert sighting is marked)',
                's-1',
                tiles.find((tile) => tile.attrs['data-alert'] !== undefined) === tiles[0] ? 's-1' : 'none',
            ),
            check(
                'states.selected (the chosen sighting is marked)',
                's-2',
                tiles.find((tile) => tile.attrs['data-selected'] !== undefined) === tiles[1] ? 's-2' : 'none',
            ),
        ]
    },
}

// Picture zones

const PICTURE_ZONES_PROPS: PictureZonesProps = {
    zones: [
        {
            id: 'quay',
            name: 'Quay',
            kind: 'region',
            points: [
                [0.1, 0.1],
                [0.4, 0.1],
                [0.4, 0.4],
            ],
        },
        {
            id: 'gate',
            name: 'Gate line',
            kind: 'line',
            tone: 'critical',
            points: [
                [0.5, 0.2],
                [0.5, 0.8],
            ],
        },
    ],
}
const pictureZones = (props: Partial<PictureZonesProps> = {}) => draw(PictureZones, { ...PICTURE_ZONES_PROPS, ...props })
const zoneHandles = (elements: El[]) => elements.filter((element) => element.attrs['data-slot'] === 'zone-handle')

/** The names the focus stands on after each key in the zones' list, from the first zone. */
function zoneListKeys(keys: string[]): string {
    const reached: string[] = []
    const said = live(createElement(PictureZones, { ...PICTURE_ZONES_PROPS, onSelect: noop }), (box) => {
        for (const key of keys) {
            const at = box.querySelector<HTMLElement>('[role="option"][tabindex="0"]')
            if (at === null) return 'no name holds the tab stop'
            act(() => at.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })))
            reached.push(box.querySelector<HTMLElement>('[role="option"][tabindex="0"]')?.textContent ?? 'none')
        }
        return true
    })
    return said === true ? reached.join(', ') : String(said)
}

/** The points a line drawn by these keys hands over, rounded, and what was said last. */
function drawKeys(keys: [string, KeyboardEventInit?][]): { drawn: string; said: string } {
    let drawn = ''
    let said = ''
    live(
        createElement(PictureZones, {
            ...PICTURE_ZONES_PROPS,
            draw: 'line',
            onDrawn: (points) => (drawn = points.map(([x, y]) => `${String(round(x))},${String(round(y))}`).join(' ')),
        }),
        (box) => {
            const layer = box.querySelector<HTMLElement>('[data-slot="zone-draw"]')
            if (layer === null) return 'there is no drawing layer'
            for (const [key, init] of keys) act(() => layer.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init })))
            said = box.querySelector('[aria-live]')?.textContent ?? ''
            return true
        },
    )
    return { drawn, said }
}
const round = (value: number) => Math.round(value * 1000) / 1000

const PICTURE_ZONES_ADAPTER: Adapter = {
    wordObjects: { PICTURE_ZONES_WORDS },
    complete: ['PICTURE_ZONES_WORDS'],
    words: {
        zones: 'PICTURE_ZONES_WORDS.zones',
        point: [
            'PICTURE_ZONES_WORDS.point',
            (said: (zone: string, place: number) => string, fill) => said(String(fill.zone), Number(fill.place)),
        ],
        drawing: 'PICTURE_ZONES_WORDS.drawing',
        cursor: [
            'PICTURE_ZONES_WORDS.cursor',
            (said: (across: number, down: number) => string, fill) => said(Number(fill.across), Number(fill.down)),
        ],
        placed: ['PICTURE_ZONES_WORDS.placed', (said: (place: number) => string, fill) => said(Number(fill.place))],
    },
    options: { draw: ['region', 'line'] },
    size: (size) => {
        const drawn = pictureZones({ selected: 'quay', onZonesChange: noop })
        if (size === 'handle') return pieceWhere(zoneHandles(drawn)[0])
        if (size === 'name') return pieceWhere(drawn.find((element) => element.attrs['data-slot'] === 'zone-name'))
        if (size === 'cursor')
            return pieceWhere(pictureZones({ draw: 'region' }).find((element) => element.attrs['data-slot'] === 'zone-cursor'))
        return undefined
    },
    paint: (group, name, state) => {
        const drawn = pictureZones({ selected: 'quay', onZonesChange: noop })
        const on = state === 'focus' ? ['focus-visible'] : []
        if (group === 'variants' || name === 'region') return skip('a zone is painted with SVG attributes, which more checks')
        if (name === 'handle') return pieceWhere(zoneHandles(drawn)[0], on)
        if (name === 'name')
            return pieceWhere(
                pictureZones({ selected: 'quay', onSelect: noop }).find((element) => element.attrs['data-slot'] === 'zone-name'),
                on,
            )
        if (name === 'cursor')
            return pieceWhere(pictureZones({ draw: 'region' }).find((element) => element.attrs['data-slot'] === 'zone-cursor'))
        return undefined
    },
    effect: () => skip('picture zones state no effects'),
    keys: {
        Tab: () => {
            const handles = zoneHandles(pictureZones({ selected: 'quay', onZonesChange: noop }))
            if (handles.length !== 3 || !handles.every((handle) => handle.tag === 'button' && focusable(handle)))
                return "the picked zone's corners are not buttons in the tab order"
            if (zoneHandles(pictureZones({ selected: 'quay' })).length !== 0) return 'handles show with no onChange'
            const names = pictureZones({ selected: 'gate', onSelect: noop }).filter((element) => element.attrs['data-slot'] === 'zone-name')
            if (names.some((name) => name.attrs.role !== 'option')) return 'with onSelect a name is not an option'
            const stops = names.filter((name) => name.attrs.tabindex === '0').map((name) => name.text)
            if (stops.join(' ') !== 'Gate line') return `the names in the tab order are ${stops.join(', ')}, not the picked zone's alone`
            return pictureZones().some((element) => element.attrs.role === 'option' || element.attrs.tabindex !== undefined)
                ? 'a name takes focus with no onSelect'
                : true
        },
        "ArrowDown, ArrowRight, ArrowUp, ArrowLeft (the zones' list has focus)": () => {
            const reached = zoneListKeys(['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowUp', 'ArrowLeft'])
            return reached === 'Gate line, Gate line, Quay, Quay, Quay' ? true : `the arrows reached ${reached}`
        },
        "Home, End (the zones' list has focus)": () => {
            const reached = zoneListKeys(['End', 'Home'])
            return reached === 'Gate line, Quay' ? true : `End and Home reached ${reached}`
        },
        "Enter, Space (the zones' list has focus)": () => {
            const picked: (string | undefined)[] = []
            return live(
                createElement(PictureZones, { ...PICTURE_ZONES_PROPS, selected: 'quay', onSelect: (id) => picked.push(id) }),
                (box) => {
                    const list = box.querySelector<HTMLElement>('[role="listbox"]')
                    if (list === null) return 'there is no list'
                    const press = (key: string) => {
                        const at = box.querySelector<HTMLElement>('[role="option"][tabindex="0"]')
                        act(() => at?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })))
                    }
                    press('Enter')
                    press('ArrowDown')
                    press(' ')
                    const said = picked.map(String).join(' ')
                    return said === 'undefined gate' ? true : `Enter on the picked zone and Space on the next picked ${said}`
                },
            )
        },
        'ArrowLeft, ArrowRight, ArrowUp, ArrowDown (a handle has focus)': () => {
            let changed: PictureZone[] = []
            return live(
                createElement(PictureZones, { ...PICTURE_ZONES_PROPS, selected: 'quay', onZonesChange: (zones) => (changed = zones) }),
                (box) => {
                    const handle = box.querySelector<HTMLElement>('[data-slot="zone-handle"]')
                    if (handle === null) return 'there is no handle'
                    act(() => {
                        handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
                    })
                    const moved = changed.find((zone) => zone.id === 'quay')?.points[0]
                    return moved !== undefined && Math.abs(moved[0] - 0.11) < 1e-9 && moved[1] === 0.1
                        ? true
                        : `ArrowRight moved the corner to ${String(moved)}`
                },
            )
        },
        'ArrowLeft, ArrowRight, ArrowUp, ArrowDown (drawing)': () => {
            const { said } = drawKeys([['ArrowRight'], ['ArrowDown', { shiftKey: true }], ['ArrowLeft'], ['ArrowUp']])
            return said === 'Cursor at 50% across, 54% down' ? true : `the arrows from the middle left the cursor saying ${said}`
        },
        'Enter (drawing)': () => {
            const { drawn, said } = drawKeys([['Enter'], ['ArrowRight', { shiftKey: true }], ['Enter'], ['Enter']])
            return drawn === '0.5,0.5 0.55,0.5' && said === 'Point 2 placed'
                ? true
                : `Enter, Shift with ArrowRight, Enter and Enter drew ${drawn}, saying ${said}`
        },
        'Escape (drawing)': () => {
            let cancelled = 0
            return live(
                createElement(PictureZones, { ...PICTURE_ZONES_PROPS, draw: 'region', onDrawCancel: () => (cancelled += 1) }),
                (box) => {
                    const layer = box.querySelector<HTMLElement>('[data-slot="zone-draw"]')
                    if (layer === null) return 'there is no drawing layer'
                    act(() => {
                        layer.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
                    })
                    return cancelled === 1 ? true : 'Escape did not give up drawing'
                },
            )
        },
    },
    more: () => {
        const names = pictureZones()
            .filter((element) => element.attrs['data-slot'] === 'zone-name')
            .map((element) => element.text)
        // Each tone's region, at rest and picked: its fill and fill opacity are the ground, its stroke the edge.
        const tones = (['primary', 'warning', 'critical'] as const).flatMap((tone) =>
            (['rest', 'selected'] as const).flatMap((state) => {
                const zone: PictureZone = { id: 'yard', name: 'Yard', kind: 'region', tone, points: PICTURE_ZONES_PROPS.zones[0].points }
                const region = pictureZones({ zones: [zone], selected: state === 'selected' ? 'yard' : undefined }).find(
                    (element) => element.attrs['data-zone'] === 'yard',
                )
                const paint = SPECS.get('picture-zones')?.variants?.[tone]?.[state] as Record<string, unknown> | undefined
                const found: Record<string, string | undefined> = {
                    ground: region === undefined ? undefined : mapColor(region.attrs.fill, region.attrs['fill-opacity']),
                    edge: region === undefined ? undefined : mapColor(region.attrs.stroke),
                }
                return Object.entries(found).flatMap(([key, value]) =>
                    paint?.[key] === undefined ? [] : [check(`variants.${tone}.${state}.${key}`, String(paint[key]), value)],
                )
            }),
        )
        return [check('anatomy.name (each zone named)', 'Quay Gate line', names.join(' ')), ...tones]
    },
}

// Camera control

const CAMERA_CONTROL_PROPS: CameraControlProps = {
    onMove: noop,
    onZoom: noop,
    onHome: noop,
    presets: [
        { id: 'gate', name: 'Gate' },
        { id: 'quay', name: 'Quay' },
    ],
    preset: 'gate',
    onPreset: noop,
}

const CAMERA_CONTROL_ADAPTER: Adapter = {
    wordObjects: { CAMERA_CONTROL_WORDS },
    complete: ['CAMERA_CONTROL_WORDS'],
    words: Object.fromEntries(Object.keys(CAMERA_CONTROL_WORDS).map((key) => [key, `CAMERA_CONTROL_WORDS.${key}`])),
    options: {},
    size: (size) => {
        const drawn = draw(CameraControl, CAMERA_CONTROL_PROPS)
        if (size === 'container') return pieceWhere(drawn.find((element) => element.attrs['data-slot'] === 'camera-control'))
        if (size === 'pad') return pieceWhere(drawn.find((element) => element.attrs['data-slot'] === 'camera-pad'))
        return undefined
    },
    paint: (_, name, state) => {
        const pad = draw(CameraControl, CAMERA_CONTROL_PROPS).find((element) => element.attrs['data-slot'] === 'camera-pad')
        return name === 'pad' ? pieceWhere(pad, state === 'focus' ? ['focus-visible'] : []) : undefined
    },
    effect: () => skip('the camera control states no effects'),
    keys: {
        Tab: () => {
            const drawn = draw(CameraControl, CAMERA_CONTROL_PROPS)
            const pad = drawn.find((element) => element.attrs['data-slot'] === 'camera-pad')
            if (pad?.attrs.tabindex !== '0') return 'the pad is not a stop'
            const stops = drawn
                .filter((element) => element.tag === 'button' && focusable(element))
                .map((element) => element.attrs['aria-label'] ?? element.text)
            return stops.join(', ') === 'Home, Zoom in, Zoom out, Gate, Quay'
                ? true
                : `the buttons in the tab order are ${stops.join(', ')}`
        },
        'ArrowUp, ArrowDown, ArrowLeft, ArrowRight (the pad has focus)': () => {
            const told: (CameraMove | null)[] = []
            return live(createElement(CameraControl, { ...CAMERA_CONTROL_PROPS, onMove: (move) => told.push(move) }), (box) => {
                const pad = box.querySelector<HTMLElement>('[data-slot="camera-pad"]')
                if (pad === null) return 'there is no pad'
                act(() => {
                    pad.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
                })
                act(() => {
                    pad.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowLeft', bubbles: true }))
                })
                const said = told.map((move) => (move === null ? 'stop' : `${String(move.pan)} ${String(move.tilt)}`)).join(', ')
                if (said !== '-1 0, stop') return `holding and letting go of ArrowLeft told ${said}`
                told.length = 0
                for (const [type, key] of [
                    ['keydown', 'ArrowUp'],
                    ['keydown', 'ArrowLeft'],
                    ['keyup', 'ArrowUp'],
                    ['keyup', 'ArrowLeft'],
                ])
                    act(() => pad.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true })))
                const pair = told.map((move) => (move === null ? 'stop' : `${String(move.pan)} ${String(move.tilt)}`)).join(', ')
                return pair === '0 -1, -1 -1, -1 0, stop' ? true : `holding ArrowUp with ArrowLeft and letting them go told ${pair}`
            })
        },
        'Home (the pad has focus, with onHome)': () => {
            let homed = 0
            return live(createElement(CameraControl, { ...CAMERA_CONTROL_PROPS, onHome: () => (homed += 1) }), (box) => {
                const pad = box.querySelector<HTMLElement>('[data-slot="camera-pad"]')
                if (pad === null) return 'there is no pad'
                act(() => pad.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true })))
                return homed === 1 ? true : `Home on the pad called onHome ${String(homed)} times`
            })
        },
        'Enter, Space (a zoom button has focus)': () => {
            const told: number[] = []
            return live(createElement(CameraControl, { ...CAMERA_CONTROL_PROPS, onZoom: (step) => told.push(step) }), (box) => {
                const zoom = (label: string) => box.querySelector<HTMLElement>(`button[aria-label="${label}"]`)
                const zoomIn = zoom(CAMERA_CONTROL_WORDS.zoomIn)
                const zoomOut = zoom(CAMERA_CONTROL_WORDS.zoomOut)
                if (zoomIn === null || zoomOut === null) return 'there is no zoom'
                for (const [button, type, key] of [
                    [zoomIn, 'keydown', 'Enter'],
                    [zoomIn, 'keyup', 'Enter'],
                    [zoomOut, 'keydown', ' '],
                    [zoomOut, 'keyup', ' '],
                ] as const)
                    act(() => button.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true })))
                return told.join(' ') === '1 0 -1 0' ? true : `Enter held on Zoom in and Space on Zoom out told ${told.join(' ')}`
            })
        },
    },
}

// Color field

const COLOR_FIELD = source('components/ColorField.tsx')
/** The color picker's pieces, read from its source: the area, the hue track and a swatch. */
const COLOR_PIECES = {
    swatch: literalAfter(COLOR_FIELD, 'data-slot="color-field-swatch"', 'className='),
    area: literalAfter(COLOR_FIELD, 'data-slot="color-area"', 'className='),
    hue: literalAfter(COLOR_FIELD, '<SliderPrimitive.Track', 'className='),
    swatches: literalAfter(COLOR_FIELD, 'data-slot="color-swatch"', 'cn('),
    alphaStrip: literalAfter(COLOR_FIELD, 'data-slot="color-alpha"', '<SliderPrimitive.Track', 'className='),
}
/** The sizes a typed field's frame is drawn at, read from its source. */
const FIELD_SIZES = [
    ...(/export type FieldSize = ([^\n]+)/.exec(source('components/entry.shared.ts'))?.[1] ?? '').matchAll(/'([^']+)'/g),
].map((match) => match[1])

const COLOR_FIELD_ADAPTER: Adapter = {
    wordObjects: { COLOR_FIELD_WORDS, COLOR_PICKER_WORDS },
    complete: ['COLOR_PICKER_WORDS'],
    words: {
        unreadable: 'COLOR_FIELD_WORDS.unreadable',
        example: 'COLOR_FIELD_WORDS.example',
        pick: 'COLOR_FIELD_WORDS.pick',
        clear: 'COLOR_FIELD_WORDS.clear',
        area: 'COLOR_PICKER_WORDS.area',
        areaValue: [
            'COLOR_PICKER_WORDS.areaValue',
            (said: (saturation: number, brightness: number) => string, fill) => said(Number(fill.saturation), Number(fill.brightness)),
        ],
        hue: 'COLOR_PICKER_WORDS.hue',
        alpha: 'COLOR_PICKER_WORDS.alpha',
        swatches: 'COLOR_PICKER_WORDS.swatches',
    },
    options: { size: FIELD_SIZES },
    size: (size) => (size in COLOR_PIECES ? { layers: [COLOR_PIECES[size as keyof typeof COLOR_PIECES]], on: [] } : undefined),
    paint: (_, name, state) =>
        name in COLOR_PIECES
            ? { layers: [COLOR_PIECES[name as keyof typeof COLOR_PIECES]], on: state === 'focus' ? ['focus-visible'] : [] }
            : undefined,
    effect: () => skip('the color field states no effects'),
    keys: {
        'Alt, ArrowDown (the input has focus)': () =>
            live(createElement(ColorField, { id: 'c', label: 'Color', defaultValue: '#1e90ff' }), (box) => {
                const input = box.querySelector<HTMLInputElement>('input')
                if (input === null) return 'there is no input'
                act(() => {
                    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true }))
                })
                const trigger = box.querySelector<HTMLElement>('[aria-label="Choose a color"]')
                return trigger?.getAttribute('aria-expanded') === 'true' ? true : 'Alt and the down arrow did not open the picker'
            }),
        'ArrowLeft, ArrowRight (the area has focus)': () => {
            const told: string[] = []
            return live(createElement(ColorPicker, { value: '#808080', onValueChange: (value) => told.push(value) }), (box) => {
                const area = box.querySelector<HTMLElement>('[data-slot="color-area"]')
                if (area === null) return 'there is no area'
                act(() => {
                    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }))
                })
                return told.length === 1 && told[0] !== '#808080' ? true : `ArrowRight with Shift told ${told.join(', ')}`
            })
        },
        'ArrowUp, ArrowDown (the area has focus)': () => {
            const told: string[] = []
            return live(createElement(ColorPicker, { value: '#808080', onValueChange: (value) => told.push(value) }), (box) => {
                const area = box.querySelector<HTMLElement>('[data-slot="color-area"]')
                if (area === null) return 'there is no area'
                act(() => {
                    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true }))
                })
                return told[0] === '#9a9a9a' ? true : `ArrowUp with Shift told ${told.join(', ')}`
            })
        },
        'ArrowUp, ArrowDown (the alpha percent has focus)': () => {
            const told: (string | null)[] = []
            return live(
                createElement(ColorField, {
                    id: 'c',
                    label: 'Color',
                    alpha: true,
                    defaultValue: '#1e90ff66',
                    onValueChange: (value) => told.push(value),
                }),
                (box) => {
                    const percent = box.querySelector<HTMLInputElement>('input[aria-label="Alpha"]')
                    if (percent === null) return 'there is no alpha percent'
                    act(() => {
                        percent.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true }))
                    })
                    return told[0] === '#1e90ff80' ? true : `ArrowUp with Shift told ${told.join(', ')}`
                },
            )
        },
    },
    more: () => {
        const input = draw(ColorField, { id: 'c', label: 'Color', defaultValue: '#1e90ff' }).find((element) => element.tag === 'input')
        return [check('options.value (written as #rrggbb)', '#1e90ff', input?.attrs.value)]
    },
}

// Property row

const PROPERTY_ROW = source('components/PropertyRow.tsx')
const propertyRow = (size?: 'xs' | 'sm') => draw(PropertyRow, { label: 'Range', htmlFor: 'range', size, children: 'x' })
/** A property row's label classes once a bare field with scrub has handed it its handle, read from the page. */
const scrubbedLabel = once(() =>
    live(
        createElement(PropertyRow, {
            label: 'Range',
            htmlFor: 'range',
            children: createElement(NumberField, { id: 'range', label: 'Range', bare: true, scrub: true, defaultValue: 140 }),
        }),
        (box) => box.querySelector('[data-slot="property-row"] > label')?.getAttribute('class') ?? '',
    ),
)

const PROPERTY_ROW_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: { size: propValues(PROPERTY_ROW, 'PropertyRowProps', 'size') },
    size: (size) => (size === 'xs' || size === 'sm' ? pieceWhere(propertyRow(size)[0]) : undefined),
    paint: (_, name, state) => {
        if (name !== 'label') return undefined
        if (state === 'rest') return pieceWhere(propertyRow().find((element) => element.tag === 'label'))
        if (state === 'scrub+hover') return { layers: [scrubbedLabel()], on: ['hover'] }
        return undefined
    },
    effect: () => skip('the property row states no effects'),
    keys: {},
    more: () => {
        const scrubbing = live(
            createElement(PropertyRow, {
                label: 'Range',
                htmlFor: 'range',
                children: createElement(NumberField, { id: 'range', label: 'Range', bare: true, scrub: true, defaultValue: 140 }),
            }),
            (box) => box.querySelector('[data-slot="property-row"] > label')?.hasAttribute('data-scrub') === true,
        )
        return [
            check('options.labelWidth.default', '24', String(PROPERTY_LABEL_WIDTH)),
            check('options.size.default', 'sm', /size = '(\w+)'/.exec(PROPERTY_ROW)?.[1]),
            check("options.scrub (the label is the bare field's handle)", 'true', String(scrubbing)),
            ...layoutChecks('property-row', {
                labelWidth: () =>
                    /calc\(var\(--spacing\)\*(\d+)\)/.exec(classesOf(propertyRow()[0]))?.[1] === String(PROPERTY_LABEL_WIDTH)
                        ? String(PROPERTY_LABEL_WIDTH * 4)
                        : classesOf(propertyRow()[0]),
                groupGap: () => lengthOn(draw(PropertyGroup, { children: 'x' })[0], READ.gap),
                scrubSlop: () => /SCRUB_SLOP = (\d+)/.exec(source('hooks/use-scrub.shared.ts'))?.[1],
            }),
        ]
    },
}

// Number field

const NUMBER_FIELD = source('components/NumberField.tsx')

/** A number field drawn in the page at 5, a key pressed in its input, and the last number it told. */
const numberAfter = (key: string, shiftKey = false): number | null | undefined => {
    let told: number | null | undefined
    live(
        createElement(NumberField, { id: 'n', label: 'Count', defaultValue: 5, onValueChange: (value: number | null) => (told = value) }),
        (box) => {
            const input = box.querySelector('input')
            act(() => {
                input?.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true }))
            })
        },
    )
    return told
}

/** A typed field's frame: the box around its input that sets its height. */
const typedFrame = (elements: El[]) =>
    elements.find((element) => element.tag === 'div' && /(?:^|\s)h-\(--density-control(?:-sm|-xs)?\)/.test(classesOf(element)))
const numberField = (props: Partial<Parameters<typeof NumberField>[0]> = {}) =>
    draw(NumberField, { id: 'n', label: 'Count', defaultValue: 5, ...props })

/**
 * Where a typed field's frame is drawn in a state: the drawing that reaches it (refused, disabled
 * or plain) and the variants it turns on; focus anywhere in the frame is `focus-within`.
 */
function typedFrameWhere(drawn: (props: { error?: string; disabled?: boolean }) => El[], state: string): Where | undefined {
    const elements = state.startsWith('invalid')
        ? drawn({ error: 'Too many' })
        : state === 'disabled'
          ? drawn({ disabled: true })
          : drawn({})
    const frame = typedFrame(elements)
    if (frame === undefined) return undefined
    const input = elements.find((element) => element.tag === 'input')
    return {
        layers: [classesOf(frame)],
        on: state.endsWith('focus') ? ['focus-within'] : [],
        around: ancestors(frame),
        focusable: focusable(input),
    }
}

/** A typed field's frame at a size; its text from md up, where the phone's 16 gives way to the size's own. */
function typedSizeWhere(drawn: (props: { size?: 'xs' | 'sm' | 'md' }) => El[], size: string, key: string): Where | undefined {
    if (!FIELD_SIZES.includes(size)) return undefined
    const frame = typedFrame(drawn({ size: size as 'xs' | 'sm' | 'md' }))
    return frame === undefined ? undefined : { layers: [classesOf(frame)], on: key === 'text' ? ['md'] : [], around: ancestors(frame) }
}

const NUMBER_FIELD_ADAPTER: Adapter = {
    wordObjects: { NUMBER_FIELD_WORDS },
    complete: ['NUMBER_FIELD_WORDS'],
    words: {
        required: 'NUMBER_FIELD_WORDS.required',
        issueCritical: 'NUMBER_FIELD_WORDS.issueCritical',
        issueWarning: 'NUMBER_FIELD_WORDS.issueWarning',
        errors: [
            'IssueCount.errors',
            (_: never, fill) => draw(IssueCount, { critical: Number(fill.count), list: [] })[0]?.attrs['aria-label'] ?? '',
        ],
        warnings: [
            'IssueCount.warnings',
            (_: never, fill) => draw(IssueCount, { critical: 0, warning: Number(fill.count), list: [] })[0]?.attrs['aria-label'] ?? '',
        ],
        unreadable: 'NUMBER_FIELD_WORDS.unreadable',
        whole: 'NUMBER_FIELD_WORDS.whole',
        places: ['NUMBER_FIELD_WORDS.places', (said: (count: number) => string, fill) => said(Number(fill.count))],
        example: ['NUMBER_FIELD_WORDS.example', (said: (sample: string) => string, fill) => said(String(fill.sample))],
        under: ['NUMBER_FIELD_WORDS.under', (said: (min: string) => string, fill) => said(String(fill.min))],
        over: ['NUMBER_FIELD_WORDS.over', (said: (max: string) => string, fill) => said(String(fill.max))],
        use: ['NUMBER_FIELD_WORDS.use', (said: (bound: string) => string, fill) => said(String(fill.bound))],
        increase: 'NUMBER_FIELD_WORDS.increase',
        decrease: 'NUMBER_FIELD_WORDS.decrease',
    },
    options: {
        size: FIELD_SIZES,
        issuePlacement: propValues(source('components/Field.tsx'), 'FieldProps', 'issuePlacement'),
    },
    size: (size, key) => {
        if (size === 'frameButton') {
            const drawn = numberField({ stepper: true })
            const plus = byLabel(drawn, NUMBER_FIELD_WORDS.increase)
            return key === 'icon' ? pieceWhere(iconOf(drawn, plus)) : pieceWhere(plus)
        }
        return typedSizeWhere(numberField, size, key)
    },
    paint: (_, name, state) => {
        if (name === 'control') return typedFrameWhere(numberField, state)
        const drawn = numberField({ stepper: true, prefix: '$', suffix: 'ms' })
        if (name === 'prefix' && state === 'rest') return pieceWhere(byText(drawn, 'span', '$'))
        if (name === 'suffix' && state === 'rest') return pieceWhere(byText(drawn, 'span', 'ms'))
        if (name === 'stepper') return pieceWhere(byLabel(drawn, NUMBER_FIELD_WORDS.increase), state === 'hover' ? ['hover'] : [])
        return undefined
    },
    effect: (state) => typedFrameWhere(numberField, state),
    keys: {
        'ArrowUp, ArrowDown (the input has focus)': () => {
            const up = numberAfter('ArrowUp', true)
            return up === 15 ? true : `ArrowUp with Shift told ${String(up)}`
        },
        'PageUp, PageDown (the input has focus)': () => {
            const down = numberAfter('PageDown')
            return down === -5 ? true : `PageDown told ${String(down)}`
        },
        // The input is native; the stepper's buttons are out of the tab order.
        Tab: () => (/tabIndex=\{-1\}/.test(NUMBER_FIELD) ? true : 'the stepper is in the tab order'),
    },
    more: () => [
        check('options.step.default', '1', /step = (\d+)/.exec(NUMBER_FIELD)?.[1]),
        check('options.size.default', 'md', /size = '(\w+)'/.exec(NUMBER_FIELD)?.[1]),
        check('layout.scrubSlop', '3', /SCRUB_SLOP = (\d+)/.exec(source('hooks/use-scrub.shared.ts'))?.[1]),
    ],
}

// Money, the money field, the money choice field and line items

const MONEY_SOURCE = source('lib/money.ts')
/** The values of one of lib/money's exported union types. */
const moneyUnion = (name: string) =>
    [...(new RegExp(`export type ${name} = ([^\\n]+)`).exec(MONEY_SOURCE)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1])
const MONEY_FIELD = source('components/MoneyField.tsx')
/** The money displays a field takes: lib/money's, less those the field's type leaves out. */
const fieldDisplays = (text: string) => {
    const left = [...(/display\?: Exclude<MoneyDisplay, ([^>]+)>/.exec(text)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1])
    return moneyUnion('MoneyDisplay').filter((display) => !left.includes(display))
}

/** A money field in dollars drawn in the page at $5.00, a key pressed in its input, and the last sum it told. */
const moneyAfter = (key: string, shiftKey = false): number | null | undefined => {
    let told: number | null | undefined
    live(
        createElement(MoneyField, {
            id: 'm',
            label: 'Cap',
            currency: 'USD',
            defaultValue: 500,
            onValueChange: (value: number | null) => (told = value),
        }),
        (box) => {
            const input = box.querySelector('input')
            act(() => {
                input?.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true }))
            })
        },
    )
    return told
}

const moneyField = (props: Partial<Parameters<typeof MoneyField>[0]> = {}) =>
    draw(MoneyField, { id: 'm', label: 'Cap', currency: 'USD', defaultValue: 500, ...props })

const MONEY_FIELD_ADAPTER: Adapter = {
    ...NUMBER_FIELD_ADAPTER,
    options: { size: FIELD_SIZES, display: fieldDisplays(MONEY_FIELD) },
    size: (size, key) => typedSizeWhere(moneyField, size, key),
    paint: (_, name, state) => {
        if (name === 'control') return typedFrameWhere(moneyField, state)
        if (name === 'mark' && state === 'rest') return pieceWhere(byText(moneyField(), 'span', '$'))
        return undefined
    },
    effect: (state) => typedFrameWhere(moneyField, state),
    keys: {
        'ArrowUp, ArrowDown (the input has focus)': () => {
            const up = moneyAfter('ArrowUp', true)
            return up === 1500 ? true : `ArrowUp with Shift told ${String(up)}`
        },
        'PageUp, PageDown (the input has focus)': () => {
            const down = moneyAfter('PageDown')
            return down === -500 ? true : `PageDown told ${String(down)}`
        },
        Tab: () => (/tabIndex=\{-1\}/.test(NUMBER_FIELD) ? true : 'the stepper is in the tab order'),
    },
    more: () => {
        const over = draw(MoneyField, { id: 'cap', label: 'Cap', currency: 'USD', max: 50000, value: 72000 })
        const kroner = draw(MoneyField, { id: 'cap', label: 'Cap', currency: 'NOK', locale: 'nb-NO', value: 125050 })
        const input = (elements: El[]) => elements.find((element) => element.tag === 'input')
        return [
            check(
                'words.over (said with the bound in its currency)',
                'Error: Enter $500.00 or less',
                over.find((element) => element.attrs['aria-label']?.startsWith('Error:') === true)?.attrs['aria-label'],
            ),
            check('options.locale (its marks, with the currency decimals)', '1 250,50', input(kroner)?.attrs.value),
            check(
                'options.display (the mark after the number in nb-NO)',
                'kr',
                kroner.find((element, index, all) => element.tag === 'span' && all[index - 1] === input(kroner))?.text,
            ),
            check('options.display.default', 'symbol', /display = '(\w+)'/.exec(MONEY_FIELD)?.[1]),
        ]
    },
}

const MONEY_ADAPTER: Adapter = {
    wordObjects: { MONEY_WORDS },
    complete: ['MONEY_WORDS'],
    words: { was: ['MONEY_WORDS.was', (said: (was: string, now: string) => string, fill) => said(String(fill.was), String(fill.now))] },
    options: { display: moneyUnion('MoneyDisplay'), sign: moneyUnion('MoneySign') },
    size: (size) => (size === 'former' ? pieceWhere(draw(Money, { value: 7200, was: 9000, currency: 'USD' })[0]) : undefined),
    paint: (_, name, state) => {
        const lowered = draw(Money, { value: 7200, was: 9000, currency: 'USD' })
        if (name === 'sum' && state === 'rest') return pieceWhere(draw(Money, { value: 7200, currency: 'USD' })[0])
        if (name === 'sum' && state === 'former') return pieceWhere(byText(lowered, 'span', '$72.00'))
        if (name === 'former' && state === 'rest') return pieceWhere(lowered.find((element) => element.tag === 's'))
        return undefined
    },
    effect: () => skip('money states no effects'),
    keys: {},
    more: () => {
        const negative = draw(Money, { value: -124950, currency: 'USD' })
        const lowered = draw(Money, { value: 7200, was: 9000, currency: 'USD' })
        return [
            check('options.value (written with the minus sign)', '−$1,249.50', negative[0]?.text),
            check(
                'options.value (in tabular figures on one line)',
                'true',
                String(/\btabular-nums\b/.test(classesOf(negative[0])) && /\bwhitespace-nowrap\b/.test(classesOf(negative[0]))),
            ),
            check(
                'options.was (struck through in muted-foreground)',
                'text-muted-foreground',
                classesOf(lowered.find((element) => element.tag === 's')),
            ),
            check(
                'words.was (said in place of the figures)',
                'Was $90.00, now $72.00',
                lowered.find((element) => classesOf(element) === 'sr-only')?.text,
            ),
        ]
    },
}

/** Line items with a detail, a credit and a note, and their pieces. */
const lineItemsPieces = once(() => {
    const drawn = draw(LineItems, {
        items: [
            { label: 'Worker hours', amount: 5040, detail: '12 h at $4.20' },
            { label: 'Credit', amount: -1000 },
        ],
        currency: 'USD',
        note: 'Billed monthly',
    })
    const rows = drawn.filter((element) => element.tag === 'div' && classesOf(element).includes('grid-cols-subgrid'))
    const sums = drawn.filter((element) => element.tag === 'dd')
    return {
        rows,
        label: byText(drawn, 'span', 'Worker hours'),
        detail: byText(drawn, 'span', '12 h at $4.20'),
        amount: sums[0],
        credit: sums[1],
        total: rows.at(-1),
        note: byText(drawn, 'p', 'Billed monthly'),
    }
})

const LINE_ITEMS_ADAPTER: Adapter = {
    wordObjects: { LINE_ITEMS_WORDS },
    complete: ['LINE_ITEMS_WORDS'],
    words: { total: 'LINE_ITEMS_WORDS.total' },
    options: { display: moneyUnion('MoneyDisplay') },
    size: (size, key) => {
        const { rows } = lineItemsPieces()
        if (size === 'list') return pieceWhere(rows[0])
        // The total's 10 is its padding below the rule alone (pt-), which the size readers do not take: read under more.
        if (size === 'total' && key === 'padY') return skip('the padding below the rule alone: checked under more')
        return undefined
    },
    paint: (_, name, state) => {
        const pieces = lineItemsPieces()
        if (name === 'amount') return pieceWhere(state === 'credit' ? pieces.credit : pieces.amount)
        if (state !== 'rest') return undefined
        return pieceWhere(
            name === 'label'
                ? pieces.label
                : name === 'detail'
                  ? pieces.detail
                  : name === 'total'
                    ? pieces.total
                    : name === 'note'
                      ? pieces.note
                      : undefined,
        )
    },
    effect: () => skip('line items state no effects'),
    keys: {},
    more: () => {
        const lines = draw(LineItems, {
            items: [
                { label: 'Worker hours', amount: 5040 },
                { label: 'Credit', amount: -1000 },
            ],
            currency: 'USD',
        })
        const sums = lines.filter((element) => element.tag === 'dd')
        return [
            check('options.items (a credit in good-ink)', 'true', String(/\btext-good-ink\b/.test(classesOf(sums[1])))),
            check('options.total (the lines’ sum by default)', '$40.40', sums[2]?.text),
            check(
                'sizes.total.padY (below the rule)',
                String(SPECS.get('line-items')?.sizes?.total?.padY),
                lengthOn(lineItemsPieces().total, lengthOf('pt-')),
            ),
        ]
    },
}

// One-time code field

const ONE_TIME_CODE_FIELD = source('components/OneTimeCodeField.tsx')

/** A one-time code field in two groups of three, and its pieces: the row, a group, its first place, the separator and the input. */
function oneTimeCodePieces(props: Partial<Parameters<typeof OneTimeCodeField>[0]> = {}) {
    const drawn = draw(OneTimeCodeField, { id: 'code', label: 'Code', groups: [3, 3], ...props })
    return {
        row: drawn.find((element) => classesOf(element).includes('cn-input-otp')),
        group: drawn.find((element) => element.attrs['data-slot'] === 'input-otp-group'),
        place: drawn.find((element) => element.attrs['data-slot'] === 'input-otp-slot'),
        separator: drawn.find((element) => element.attrs['data-slot'] === 'input-otp-separator'),
        input: drawn.find((element) => element.tag === 'input'),
    }
}

/** The variants each of the places' states turns on. */
const ONE_TIME_CODE_ON: Record<string, string[]> = {
    rest: [],
    active: ['data-[active=true]'],
    invalid: ['aria-invalid'],
    'invalid+active': ['aria-invalid', 'data-[active=true]'],
}

const ONE_TIME_CODE_FIELD_ADAPTER: Adapter = {
    wordObjects: { FIELD_WORDS },
    complete: ['FIELD_WORDS'],
    words: {
        required: 'FIELD_WORDS.required',
        issueCritical: 'FIELD_WORDS.issueCritical',
        issueWarning: 'FIELD_WORDS.issueWarning',
        errors: [
            'IssueCount.errors',
            (_: never, fill) => draw(IssueCount, { critical: Number(fill.count), list: [] })[0]?.attrs['aria-label'] ?? '',
        ],
        warnings: [
            'IssueCount.warnings',
            (_: never, fill) => draw(IssueCount, { critical: 0, warning: Number(fill.count), list: [] })[0]?.attrs['aria-label'] ?? '',
        ],
    },
    options: {
        characters: propValues(ONE_TIME_CODE_FIELD, 'OneTimeCodeFieldProps', 'characters'),
        requiredMark: propValues(ONE_TIME_CODE_FIELD, 'OneTimeCodeFieldProps', 'requiredMark'),
        issuePlacement: propValues(ONE_TIME_CODE_FIELD, 'OneTimeCodeFieldProps', 'issuePlacement'),
    },
    size: (size, key) => {
        const pieces = oneTimeCodePieces()
        if (size === 'place')
            // A group is rounded as one box: its first and last places take its corners (checked under more).
            return pieceWhere(key === 'radius' ? pieces.group : pieces.place)
        if (size === 'row') return key === 'icon' ? pieceWhere(pieces.separator, SIZE_ON.icon) : pieceWhere(pieces.row)
        return undefined
    },
    paint: (_, name, state) => {
        if (name === 'separator') return state === 'rest' ? pieceWhere(oneTimeCodePieces().separator) : undefined
        if (name !== 'places') return undefined
        if (state === 'disabled') {
            const { row } = oneTimeCodePieces({ disabled: true })
            return row === undefined ? undefined : { layers: [classesOf(row)], on: ['has-disabled'], around: ancestors(row) }
        }
        const on = ONE_TIME_CODE_ON[state]
        if (on === undefined) return undefined
        const { group, place } = oneTimeCodePieces(state.startsWith('invalid') ? { error: 'That code is wrong' } : {})
        // The group's corners, under the place's own edge and ring.
        return place === undefined ? undefined : { layers: [classesOf(group), classesOf(place)], on, around: ancestors(place) }
    },
    effect: (state) => {
        if (state !== 'disabled') return undefined
        const { row, input } = oneTimeCodePieces({ disabled: true })
        return row === undefined || input === undefined
            ? undefined
            : { layers: [classesOf(row), classesOf(input)], on: ['has-disabled', 'disabled'], around: ancestors(row) }
    },
    keys: {
        Tab: () =>
            live(createElement(OneTimeCodeField, { id: 'code', label: 'Code' }), (box) => {
                const inputs = box.querySelectorAll('input')
                const places = [...box.querySelectorAll('[data-slot=input-otp-slot]')]
                if (inputs.length !== 1) return `${String(inputs.length)} inputs, not one`
                return places.some((place) => place.hasAttribute('tabindex')) ? 'a place is in the tab order' : true
            }),
    },
    more: () =>
        live(createElement(OneTimeCodeField, { id: 'code', label: 'Code', groups: [3, 3], error: 'That code is wrong' }), (box) => {
            const input = box.querySelector('input')
            const places = [...box.querySelectorAll('[data-slot=input-otp-slot]')]
            return [
                check('options.length (six places by default)', '6', String(places.length)),
                check('options.groups (a dash between two groups of three)', '1', String(box.querySelectorAll('[role=separator]').length)),
                check(
                    'options.characters (the phone offers the code from a message)',
                    'one-time-code',
                    input?.getAttribute('autocomplete') ?? undefined,
                ),
                check('options.characters.digits (the number keyboard)', 'numeric', input?.getAttribute('inputmode') ?? undefined),
                check(
                    'options.issues (the error edges every place)',
                    'true',
                    String(places.length > 0 && places.every((place) => place.getAttribute('aria-invalid') === 'true')),
                ),
                check(
                    'options.issuePlacement.below (the error said under the places)',
                    'true',
                    String((box.textContent ?? '').includes('That code is wrong')),
                ),
                check(
                    "sizes.place.radius (a group's first and last places rounded at their outer corners)",
                    'true',
                    String(
                        /\bfirst:rounded-l-control\b/.test(classesOf(oneTimeCodePieces().place)) &&
                            /\blast:rounded-r-control\b/.test(classesOf(oneTimeCodePieces().place)),
                    ),
                ),
            ]
        }),
}

// Phone number

/** A link's underline (`decoration-*`) read as the rule the paint check reads: its color as a border's. */
const underlineAsRule = (classes: string) =>
    classes
        .split(/\s+/)
        .map((token) => {
            const { mods, name } = utility(token)
            const color = /^decoration-(.+)$/.exec(name)?.[1]
            return color === undefined || ['dotted', 'solid', 'dashed', 'wavy', 'double'].includes(color)
                ? token
                : [...mods, `border-${color}`].join(':')
        })
        .join(' ')

/** A linked phone number's pieces: the link and its glyph. */
function phoneNumberPieces() {
    const drawn = draw(PhoneNumber, { value: '+47 22 33 44 55' })
    return { link: drawn.find((element) => element.tag === 'a'), glyph: drawn.find((element) => element.tag === 'svg') }
}

const PHONE_NUMBER_ON: Record<string, string[]> = { rest: [], hover: ['hover'], focus: ['focus-visible'] }

const PHONE_NUMBER_ADAPTER: Adapter = {
    wordObjects: { PHONE_NUMBER_WORDS },
    complete: ['PHONE_NUMBER_WORDS'],
    words: { call: ['PHONE_NUMBER_WORDS.call', (said: (phone: string) => string, fill) => said(String(fill.phone))] },
    options: {},
    size: (size, key) => {
        if (size !== 'link') return undefined
        const { link, glyph } = phoneNumberPieces()
        if (key === 'icon') return pieceWhere(glyph)
        return pieceWhere(link, key === 'phoneHitHeight' ? SIZE_ON.phoneHitHeight : [])
    },
    paint: (_, name, state) => {
        const { link, glyph } = phoneNumberPieces()
        if (name === 'glyph') return state === 'rest' ? pieceWhere(glyph) : undefined
        const on = PHONE_NUMBER_ON[state]
        if (name !== 'link' || on === undefined || link === undefined) return undefined
        return { layers: [underlineAsRule(classesOf(link))], on, around: ancestors(link) }
    },
    effect: () => skip('the phone number states no effects'),
    keys: {
        // A native link: a browser follows it on Enter.
        'Enter (the link has focus)': () => {
            const link = draw(PhoneNumber, { value: '+47 22 33 44 55' }).find((element) => element.tag === 'a')
            return link?.attrs.href?.startsWith('tel:') === true ? true : 'no native link to the number'
        },
    },
    more: () => {
        const linked = draw(PhoneNumber, { value: '+47 (22) 33-44.55' })
        const link = linked.find((element) => element.tag === 'a')
        const plain = draw(PhoneNumber, { value: '+47 22 33 44 55', plain: true })
        return [
            check('options.href (the tel: address, its separators taken out)', 'tel:+4722334455', link?.attrs.href),
            check('words.call (the link named for a screen reader)', 'Call +47 (22) 33-44.55', link?.attrs['aria-label']),
            check('options.plain (no link)', '0', String(plain.filter((element) => element.tag === 'a').length)),
            check(
                'pieces.link.rest.rule (dotted, 2 under the baseline)',
                'dotted 2',
                `${/\bdecoration-dotted\b/.test(classesOf(link)) ? 'dotted' : 'not dotted'} ${String(/\bunderline-offset-(\d+)\b/.exec(classesOf(link))?.[1])}`,
            ),
            check('pieces.link.hover.rule (solid)', 'true', String(/\bhover:decoration-solid\b/.test(classesOf(link)))),
        ]
    },
}

// Code readout

const CODE_READOUT = source('components/CodeReadout.tsx')

/** A code readout and its pieces: the container, the label's line, the expired word, the code and the note. */
function codeReadoutPieces(props: Partial<Parameters<typeof CodeReadout>[0]> = {}) {
    const drawn = draw(CodeReadout, { value: '481226', label: 'Pairing code', note: 'Type it on the other screen', ...props })
    const container = drawn[0]
    const row = drawn.find((element) => element.parent === container)
    return {
        container,
        label: drawn.find((element) => element.parent === row && element.tag === 'span'),
        expired: byText(drawn, 'span', CODE_READOUT_WORDS.expired),
        code: drawn.find((element) => element.attrs['aria-hidden'] !== undefined && /\bfont-mono\b/.test(classesOf(element))),
        note: byText(drawn, 'span', 'Type it on the other screen'),
    }
}

const CODE_READOUT_ADAPTER: Adapter = {
    wordObjects: { CODE_READOUT_WORDS },
    complete: ['CODE_READOUT_WORDS'],
    words: { expired: 'CODE_READOUT_WORDS.expired', copy: 'CODE_READOUT_WORDS.copy', copied: 'CODE_READOUT_WORDS.copied' },
    options: {
        size: propValues(CODE_READOUT, 'CodeReadoutProps', 'size'),
        variant: propValues(CODE_READOUT, 'CodeReadoutProps', 'variant'),
    },
    size: (size, key) => {
        if (size === 'tile') return pieceWhere(codeReadoutPieces({ variant: 'tile' }).container)
        if (size !== 'md' && size !== 'lg') return undefined
        const pieces = codeReadoutPieces({ size })
        return pieceWhere(key === 'text' ? pieces.code : pieces.container)
    },
    paint: (_, name, state) => {
        if (name === 'tile') return state === 'rest' ? pieceWhere(codeReadoutPieces({ variant: 'tile' }).container) : undefined
        if (name === 'code' && state === 'expired') return pieceWhere(codeReadoutPieces({ expired: true }).code)
        if (state !== 'rest') return undefined
        if (name === 'expired') return pieceWhere(codeReadoutPieces({ expired: true }).expired)
        const pieces = codeReadoutPieces()
        return pieceWhere(name === 'label' ? pieces.label : name === 'code' ? pieces.code : name === 'note' ? pieces.note : undefined)
    },
    effect: () => skip('the code readout states no effects'),
    keys: {
        // CopyButton's native button: a browser presses it on Enter and Space.
        'Enter, Space (the copy button has focus)': () => {
            const button = draw(CodeReadout, { value: '481226', label: 'Pairing code' }).find((element) => element.tag === 'button')
            return button?.attrs['aria-label'] === CODE_READOUT_WORDS.copy ? true : 'no native copy button'
        },
    },
    more: () => {
        const grouped = draw(CodeReadout, { value: '481226', label: 'Pairing code', group: 3 })
        const expired = draw(CodeReadout, { value: '481226', label: 'Pairing code', expired: true })
        const shown = grouped.find((element) => element.attrs['aria-hidden'] !== undefined && /\bfont-mono\b/.test(classesOf(element)))
        return [
            check(
                'options.group (the characters in groups)',
                '481 226',
                grouped
                    .filter((element) => element.parent === shown)
                    .map((element) => element.text)
                    .join(' '),
            ),
            check(
                'options.value (said one character at a time)',
                '4 8 1 2 2 6',
                grouped.find((element) => classesOf(element) === 'sr-only')?.text,
            ),
            check('options.expired (no copy button)', '0', String(expired.filter((element) => element.tag === 'button').length)),
            check('options.expired (the word beside the label)', 'Expired', byText(expired, 'span', CODE_READOUT_WORDS.expired)?.text),
            ...((tile) => [
                check(
                    'pieces.label.rest (foreground at text.label in a tile)',
                    'foreground text.label',
                    `${String(resolve([classesOf(tile.label)], [], READ.ink))} text.${String(resolve([classesOf(tile.label)], [], READ.size))}`,
                ),
                check('anatomy.code (4 more above it in a tile)', '4', lengthOn(tile.code, lengthOf('mt-'))),
            ])(codeReadoutPieces({ variant: 'tile' })),
            check(
                'anatomy.expired (text.xs at 450)',
                'text.xs 450',
                ((word) =>
                    `text.${String(resolve([classesOf(word)], [], READ.size))} ${String(resolve([classesOf(word)], [], READ.weight))}`)(
                    codeReadoutPieces({ expired: true }).expired,
                ),
            ),
        ]
    },
}

// Countdown

const COUNTDOWN = source('components/Countdown.tsx')

/** A two-minute countdown drawn at a moment in a shape, and its pieces: the container, the label, the time, the track and the fill. */
function countdownPieces(now: string, shape: 'bar' | 'ring' = 'bar') {
    const drawn = draw(Countdown, { start: '2026-11-02T09:00:00Z', end: '2026-11-02T09:02:00Z', now, label: 'Code works for', shape })
    const track = drawn.find((element) => element.attrs.role === 'progressbar')
    return {
        container: drawn[0],
        label: byText(drawn, 'span', 'Code works for'),
        time: drawn.find((element) => /\btabular-nums\b/.test(classesOf(element))),
        track,
        fill: drawn.find((element) => element.parent === track),
        circles: drawn.filter((element) => element.tag === 'circle'),
    }
}

/** A moment in each of the countdown's states. */
const COUNTDOWN_AT: Record<string, string> = {
    rest: '2026-11-02T09:01:18Z',
    critical: '2026-11-02T09:01:55Z',
    ended: '2026-11-02T09:03:00Z',
}

const COUNTDOWN_ADAPTER: Adapter = {
    wordObjects: { COUNTDOWN_WORDS },
    complete: ['COUNTDOWN_WORDS'],
    words: {
        left: ['COUNTDOWN_WORDS.left', (said: (remaining: string) => string, fill) => said(String(fill.remaining))],
        ended: 'COUNTDOWN_WORDS.ended',
    },
    options: { shape: propValues(COUNTDOWN, 'CountdownProps', 'shape') },
    size: (size, key) => {
        if (size !== 'bar' && size !== 'ring') return undefined
        const pieces = countdownPieces(COUNTDOWN_AT.rest, size)
        if (key === 'text') return pieceWhere(pieces.label)
        if (key === 'height' || key === 'icon') return pieceWhere(pieces.track)
        return pieceWhere(pieces.container)
    },
    paint: (_, name, state) => {
        const at = COUNTDOWN_AT[state]
        if (at === undefined) return undefined
        const pieces = countdownPieces(at)
        return pieceWhere(
            name === 'time'
                ? pieces.time
                : name === 'label'
                  ? pieces.label
                  : name === 'track'
                    ? pieces.track
                    : name === 'fill'
                      ? pieces.fill
                      : undefined,
        )
    },
    effect: () => skip('the countdown states no effects'),
    keys: {},
    more: () => {
        const at = (now: string) =>
            draw(Countdown, { start: '2026-11-02T09:00:00Z', end: '2026-11-02T09:02:00Z', now, label: 'Code works for' })
        const meter = (elements: El[]) => elements.find((element) => element.attrs.role === 'progressbar')
        const tone = (elements: El[]) => elements.find((element) => element.attrs['data-tone'] !== undefined)?.attrs['data-tone']
        const running = at('2026-11-02T09:01:18Z')
        const critical = at('2026-11-02T09:01:55Z')
        const ended = at('2026-11-02T09:03:00Z')
        return [
            check('words.left (the time as a clock writes it, rounded up)', '0:42 left', meter(running)?.attrs['aria-valuetext']),
            check('options.start (the share of the span left)', '35', meter(running)?.attrs['aria-valuenow']),
            check(
                'options.critical (critical in the last 10 seconds)',
                'running critical',
                `${String(tone(running))} ${String(tone(critical))}`,
            ),
            check('words.ended (in place of the time)', 'Time is up', meter(ended)?.attrs['aria-valuetext']),
            ...((pieces) => [
                check('anatomy.container (the label and the time 12 apart)', '12', lengthOn(pieces.label?.parent, READ.gap)),
                check(
                    'anatomy.time (text.sm at 450)',
                    'text.sm 450',
                    `text.${String(resolve([classesOf(pieces.time)], [], READ.size))} ${String(resolve([classesOf(pieces.time)], [], READ.weight))}`,
                ),
                check('anatomy.track (fully rounded)', 'radius-full', resolve([classesOf(pieces.track)], [], READ.radius)),
            ])(countdownPieces(COUNTDOWN_AT.rest)),
            ...((rest, urgent) => [
                check(
                    'anatomy.track (ring: its stroke 2 in muted, the fill in primary, critical in the last seconds)',
                    '2 stroke-muted stroke-primary stroke-critical',
                    `${String(rest.circles[0]?.attrs['stroke-width'])} ${classesOf(rest.circles[0])} ${classesOf(rest.circles[1])} ${classesOf(urgent.circles[1])}`,
                ),
            ])(countdownPieces(COUNTDOWN_AT.rest, 'ring'), countdownPieces(COUNTDOWN_AT.critical, 'ring')),
        ]
    },
}

// Lower third and chapter badge

/** The color classes a piece draws its mark with as a ground (`bg-`) or an edge (`border-`), read as the ink the paint check reads a mark by. */
const markOf = (element: El | undefined, as: 'bg' | 'border' = 'bg') =>
    element === undefined
        ? undefined
        : classesOf(element)
              .split(/\s+/)
              .filter((token) => token.startsWith(`${as}-`))
              .map((token) => `text-${token.slice(as.length + 1)}`)
              .join(' ')

/** The length the classes give, read as the contract writes lengths. */
const lengthIn = (classes: string, read: Reader) => resolve([classes], [], read)

/** A lower third in a tone and a size, and its pieces: the card, its bar, the box of its lines, the kicker and the headline. */
function lowerThirdPieces(props: Partial<Parameters<typeof LowerThird>[0]> = {}) {
    const drawn = draw(LowerThird, { kicker: 'Same project, new name', headline: 'Juniper → Larkspur · 2024', ...props })
    const card = drawn.find((element) => element.attrs['data-slot'] === 'lower-third')
    return {
        card,
        bar: drawn.find((element) => element.attrs['data-slot'] === 'lower-third-bar'),
        lines: drawn.find((element) => element.parent === card && element.tag === 'div'),
        kicker: drawn.find((element) => element.attrs['data-slot'] === 'lower-third-kicker'),
        headline: drawn.find((element) => element.attrs['data-slot'] === 'lower-third-headline'),
    }
}

const isSize = (size: string): size is (typeof VIDEO_OVERLAY_SIZES)[number] => (VIDEO_OVERLAY_SIZES as readonly string[]).includes(size)
const isTone = (tone: string): tone is (typeof VIDEO_OVERLAY_TONES)[number] => (VIDEO_OVERLAY_TONES as readonly string[]).includes(tone)

const LOWER_THIRD_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: { tone: VIDEO_OVERLAY_TONES, size: VIDEO_OVERLAY_SIZES },
    size: (size, key) => {
        if (!isSize(size)) return undefined
        if (key === 'text') return skip("the headline's size at 700, a plain size at a weight of its own: checked under more")
        const pieces = lowerThirdPieces({ size })
        return pieceWhere(key === 'radius' ? pieces.card : pieces.lines)
    },
    paint: (group, name, state) => {
        if (state !== 'rest') return undefined
        if (group === 'variants') {
            if (!isTone(name)) return undefined
            const pieces = lowerThirdPieces({ tone: name })
            const where = pieceWhere(pieces.kicker)
            return where === undefined ? undefined : { ...where, mark: markOf(pieces.bar) }
        }
        const pieces = lowerThirdPieces()
        return pieceWhere(
            name === 'container' ? pieces.card : name === 'kicker' ? pieces.kicker : name === 'headline' ? pieces.headline : undefined,
        )
    },
    effect: (state) => (state === 'hidden' ? pieceWhere(lowerThirdPieces({ open: false }).card) : undefined),
    keys: {},
    more: () => {
        const shown = draw(LowerThird, { kicker: 'Same project, new name', headline: 'Juniper → Larkspur · 2024' })
        const hidden = draw(LowerThird, { headline: 'Margaret', open: false })
        const card = (elements: El[]) => elements.find((element) => element.attrs['data-slot'] === 'lower-third')
        const pieces = lowerThirdPieces()
        return [
            check(
                'options.kicker (in capitals)',
                'true',
                String(/\buppercase\b/.test(classesOf(byText(shown, 'p', 'Same project, new name')))),
            ),
            check(
                'options.open (kept above what the player holds)',
                'true',
                String(classesOf(card(shown)).includes('var(--video-bottom-held')),
            ),
            check('options.open (false: out of the reading order)', 'true', card(hidden)?.attrs['aria-hidden']),
            ...VIDEO_OVERLAY_SIZES.map((size) =>
                check(
                    `sizes.${size}.text (the headline's, on the narrowest player)`,
                    String(SPECS.get('lower-third')?.sizes?.[size]?.text),
                    ((found) => (found === undefined ? undefined : `text.${found}`))(
                        resolve([classesOf(lowerThirdPieces({ size }).headline)], [], READ.size),
                    ),
                ),
            ),
            check(
                'layout.inset (from the edges, 8 on the narrowest player)',
                '8',
                /\[--lower-third-inset:--spacing\(2\)\]/.test(classesOf(pieces.card)) ? '8' : classesOf(pieces.card),
            ),
            check('layout.bar (its width)', '4', lengthIn(classesOf(pieces.bar), READ.width)),
            check(
                'layout.enter (eased in and out)',
                'motion-base',
                /\bduration-base\b/.test(classesOf(pieces.card)) ? 'motion-base' : undefined,
            ),
        ]
    },
}

/** A chapter badge at its third of ten chapters, and its pieces: the card, the count, its number, the title and a segment of each kind. */
function chapterBadgePieces(props: Partial<Parameters<typeof ChapterBadge>[0]> = {}) {
    const drawn = draw(ChapterBadge, { index: 2, count: 10, title: 'The harbor at dawn', ...props })
    const count = drawn.find((element) => element.attrs['data-slot'] === 'chapter-badge-count')
    const segment = (kind: string) => drawn.find((element) => element.attrs['data-segment'] === kind)
    return {
        card: drawn.find((element) => element.attrs['data-slot'] === 'chapter-badge'),
        count,
        number: drawn.find((element) => element.parent === count && element.tag === 'span' && /\bfont-bold\b/.test(classesOf(element))),
        title: drawn.find((element) => element.attrs['data-slot'] === 'chapter-badge-title'),
        segments: drawn.find((element) => element.attrs['data-slot'] === 'chapter-badge-segments'),
        later: segment('later'),
        current: segment('current'),
    }
}

const CHAPTER_BADGE_ADAPTER: Adapter = {
    wordObjects: { CHAPTER_BADGE_WORDS },
    complete: ['CHAPTER_BADGE_WORDS'],
    words: {
        chapterOf: [
            'CHAPTER_BADGE_WORDS.chapterOf',
            (said: (number: number, count: number) => string, fill) => said(Number(fill.number), Number(fill.count)),
        ],
        chapterOfTitled: [
            'CHAPTER_BADGE_WORDS.chapterOf',
            (said: (number: number, count: number, title: string) => string, fill) =>
                said(Number(fill.number), Number(fill.count), String(fill.title)),
        ],
    },
    options: { tone: VIDEO_OVERLAY_TONES, size: VIDEO_OVERLAY_SIZES },
    size: (size, key) => {
        if (!isSize(size)) return undefined
        const pieces = chapterBadgePieces({ size })
        // The count's size is the badge's text; the card pads it and stands the count's line over the segments.
        return pieceWhere(key === 'text' ? pieces.count : pieces.card)
    },
    paint: (group, name, state) => {
        if (state !== 'rest') return undefined
        if (group === 'variants') {
            if (!isTone(name)) return undefined
            const pieces = chapterBadgePieces({ tone: name })
            const where = pieceWhere(pieces.title)
            return where === undefined ? undefined : { ...where, mark: markOf(pieces.current) }
        }
        const pieces = chapterBadgePieces()
        if (name === 'count')
            return pieces.count === undefined || pieces.number === undefined
                ? undefined
                : { layers: [classesOf(pieces.count), classesOf(pieces.number)], on: [], around: ancestors(pieces.number) }
        return pieceWhere(
            name === 'container' ? pieces.card : name === 'title' ? pieces.title : name === 'segments' ? pieces.later : undefined,
        )
    },
    effect: () => skip('the chapter badge states no effects'),
    keys: {},
    more: () => {
        const badge = draw(ChapterBadge, { index: 2, count: 10, title: 'The harbor at dawn' })
        const segments = badge.map((element) => element.attrs['data-segment']).filter((segment) => segment !== undefined)
        const pieces = chapterBadgePieces()
        return [
            check('options.index (the segments played, playing and to come)', 'past past current later', segments.slice(0, 4).join(' ')),
            check('options.count (a segment per chapter)', '10', String(segments.length)),
            check(
                'words.chapterOf (the reading, the drawn count hidden)',
                'Chapter 3 of 10: The harbor at dawn',
                badge.find((element) => classesOf(element) === 'sr-only')?.text,
            ),
            check('options.index (nothing before the first chapter)', '0', String(draw(ChapterBadge, { index: -1, count: 10 }).length)),
            check(
                'layout.inset (from the edges, 8 on the narrowest player)',
                '8',
                /\[--chapter-badge-inset:--spacing\(2\)\]/.test(classesOf(pieces.card)) ? '8' : classesOf(pieces.card),
            ),
            check('layout.segmentHeight', '4', lengthIn(classesOf(pieces.later), READ.height)),
            check('layout.segmentGap', '2', lengthIn(classesOf(pieces.segments), READ.gap)),
        ]
    },
}

// The deck and its slide layouts

/** A slide layout's adapter: no words or keys of its own, its options' values, where its pieces are drawn, and what else to check. */
const slideAdapter = (
    options: Adapter['options'],
    pieces: (name: string, state: string) => Where | Skip | undefined = () => undefined,
    more?: () => Check[],
    effect: Adapter['effect'] = () => skip('it states no effects'),
): Adapter => ({
    wordObjects: {},
    complete: [],
    words: {},
    options,
    size: () => skip('it has no sizes'),
    paint: (_, name, state) => pieces(name, state),
    effect,
    keys: {},
    more,
})

/** The frame every slide layout is laid out in: its padding, and the gap between its lines. */
const slideFrame = (frame: El | undefined, gap: string): Check[] => [
    check('layout.padding (the frame, all round)', '48', lengthIn(classesOf(frame), READ.pad)),
    check('layout.gap', gap, lengthIn(classesOf(frame), READ.gap)),
]

/** Whether every key in the list is read as the action: true, or the keys read otherwise. */
const deckKeys = (action: DeckKeyAction, keys: [string, boolean?][]) => () => {
    const other = keys.filter(([key, shift]) => deckKeyAction(key, shift) !== action).map(([key]) => key)
    return other.length === 0 ? (true as const) : `not ${action}: ${other.join(', ')}`
}

const KICKER_ADAPTER: Adapter = {
    ...slideAdapter({ tone: VIDEO_OVERLAY_TONES }, (name, state) =>
        name === 'container' && state === 'rest' ? pieceWhere(draw(Kicker, { children: 'Harbor' })[0]) : undefined,
    ),
    paint: (group, name, state) => {
        if (state !== 'rest') return undefined
        if (group === 'variants') return isTone(name) ? pieceWhere(draw(Kicker, { children: 'Harbor', tone: name })[0]) : undefined
        return name === 'container' ? pieceWhere(draw(Kicker, { children: 'Harbor' })[0]) : undefined
    },
    more: () => [
        check('anatomy.container (in capitals)', 'true', String(/\buppercase\b/.test(classesOf(draw(Kicker, { children: 'Harbor' })[0])))),
    ],
}

const titleSlide = () => draw(TitleSlide, { headline: 'Nightly-export moves', subtitle: 'From a cron line to the scheduler' })

const TITLE_SLIDE_ADAPTER = slideAdapter(
    {},
    (name, state) => {
        if (state !== 'rest') return undefined
        const drawn = titleSlide()
        return pieceWhere(
            name === 'headline'
                ? drawn.find((element) => element.tag === 'h2')
                : name === 'subtitle'
                  ? byText(drawn, 'p', 'From a cron line to the scheduler')
                  : undefined,
        )
    },
    () => [
        check(
            'anatomy.headline (a heading)',
            'h2',
            draw(TitleSlide, { headline: 'Nightly-export moves' }).find((element) => element.tag === 'h2')?.tag,
        ),
        ...slideFrame(
            titleSlide().find((element) => element.attrs['data-slot'] === 'title-slide'),
            '16',
        ),
    ],
)

const statementSlide = (figure?: string) =>
    draw(StatementSlide, { statement: 'of nightly runs on time', figure, detail: 'Since the move, across harbor and juniper' })

const STATEMENT_SLIDE_ADAPTER = slideAdapter(
    {},
    (name, state) => {
        if (state !== 'rest') return undefined
        const drawn = statementSlide(name === 'figure' ? '99.8%' : undefined)
        return pieceWhere(
            drawn.find((element) =>
                name === 'figure'
                    ? element.attrs['data-slot'] === 'statement-figure'
                    : name === 'statement'
                      ? element.attrs['data-slot'] === 'statement'
                      : name === 'detail'
                        ? element.tag === 'p' && element.text === 'Since the move, across harbor and juniper'
                        : false,
            ),
        )
    },
    () => {
        const counted = statementSlide('99.8%')
        return [
            check(
                'anatomy.figure (in the accent)',
                'true',
                String(
                    classesOf(counted.find((element) => element.attrs['data-slot'] === 'statement-figure')).includes(
                        'text-terminal-accent',
                    ),
                ),
            ),
            check(
                'pieces.statement.rest.weight (500 under a figure)',
                '500',
                resolve([classesOf(counted.find((element) => element.attrs['data-slot'] === 'statement'))], [], READ.weight),
            ),
            ...slideFrame(
                counted.find((element) => element.attrs['data-slot'] === 'statement-slide'),
                '16',
            ),
        ]
    },
)

const quoteSlide = () => draw(QuoteSlide, { quote: 'It just runs.', name: 'Margaret', role: 'Runs the harbor project' })

const QUOTE_SLIDE_ADAPTER = slideAdapter(
    {},
    (name, state) => {
        if (state !== 'rest') return undefined
        const drawn = quoteSlide()
        const frame = drawn.find((element) => element.attrs['data-slot'] === 'quote-slide')
        return pieceWhere(
            name === 'mark'
                ? drawn.find((element) => element.parent === frame && element.tag === 'span')
                : name === 'quote'
                  ? drawn.find((element) => element.tag === 'blockquote')
                  : name === 'credit'
                    ? byText(drawn, 'span', 'Runs the harbor project')
                    : undefined,
        )
    },
    () => {
        const drawn = quoteSlide()
        const named = byText(drawn, 'span', 'Margaret')
        return [
            check(
                'anatomy.quote (a blockquote)',
                'blockquote',
                draw(QuoteSlide, { quote: 'It just runs.' }).find((element) => element.tag === 'blockquote')?.tag,
            ),
            check(
                'pieces.credit.rest (the name in terminal-foreground at 600)',
                'terminal-foreground 600',
                `${String(resolve([classesOf(named)], [], READ.ink))} ${String(resolve([classesOf(named)], [], READ.weight))}`,
            ),
            ...slideFrame(
                drawn.find((element) => element.attrs['data-slot'] === 'quote-slide'),
                '20',
            ),
        ]
    },
)

const freeSlide = () => draw(Slide, { headline: 'Runs', children: 'chart' })

const SLIDE_ADAPTER = slideAdapter(
    {},
    (name, state) =>
        name === 'headline' && state === 'rest' ? pieceWhere(freeSlide().find((element) => element.tag === 'h2')) : undefined,
    () => [
        check(
            "anatomy.body (the app's children)",
            'chart',
            freeSlide().find((element) => element.attrs['data-slot'] === 'slide-body')?.text,
        ),
        ...slideFrame(
            freeSlide().find((element) => element.attrs['data-slot'] === 'slide'),
            '32',
        ),
    ],
)

const stepsSlide = (items = ['Fetch', 'Transform', 'Validate']) => draw(StepsSlide, { items, step: 1 })
/** A step of a steps slide in a state, its tile and its text. */
function stepPieces(state: string) {
    const drawn = stepsSlide()
    const row = drawn.find((element) => element.attrs['data-step'] === state)
    return {
        row,
        tile: drawn.find((element) => element.parent === row && element.attrs['data-slot'] === 'step-tile'),
        text: drawn.find((element) => element.parent === row && element.tag === 'span' && element.attrs['data-slot'] === undefined),
    }
}

const STEPS_SLIDE_ADAPTER = slideAdapter(
    { later: STEPS_SLIDE_LATER },
    (name, state) => {
        if (name === 'tile') return pieceWhere(stepPieces(state === 'current' ? 'current' : 'done').tile)
        if (name === 'text') return state === 'rest' ? pieceWhere(stepPieces('done').text) : undefined
        return undefined
    },
    () => {
        const steps = stepsSlide()
        const frame = steps.find((element) => element.attrs['data-slot'] === 'steps-slide')
        const tile = stepPieces('done').tile
        return [
            check(
                'states (done, current, later)',
                'done current later',
                steps
                    .map((element) => element.attrs['data-step'])
                    .filter((state) => state !== undefined)
                    .join(' '),
            ),
            check(
                'states.current (marked)',
                'step',
                steps.find((element) => element.attrs['data-step'] === 'current')?.attrs['aria-current'],
            ),
            ...slideFrame(frame, '32'),
            check('layout.tile (square)', '56', lengthIn(classesOf(tile), READ.square)),
            check(
                'layout.tile (44 past four steps)',
                '44',
                lengthIn(
                    classesOf(
                        stepsSlide(['Fetch', 'Transform', 'Validate', 'Upload', 'Notify']).find(
                            (element) => element.attrs['data-slot'] === 'step-tile',
                        ),
                    ),
                    READ.square,
                ),
            ),
            check('layout.reveal (eased)', 'motion-base', /\bduration-base\b/.test(classesOf(tile)) ? 'motion-base' : undefined),
        ]
    },
    (state) => (state === 'later' ? pieceWhere(stepPieces('later').row) : undefined),
)

/** A comparison slide, its after side shown or not, and its pieces. */
function comparisonPieces(revealed = true) {
    const drawn = draw(ComparisonSlide, { before: 'A cron line', after: 'A scheduled job', revealed })
    const before = drawn.find((element) => element.attrs['data-slot'] === 'comparison-before')
    const after = drawn.find((element) => element.attrs['data-slot'] === 'comparison-after')
    return {
        frame: drawn.find((element) => element.attrs['data-slot'] === 'comparison-slide'),
        grid: before?.parent,
        before,
        beforeText: drawn.find((element) => element.parent === before && element.tag === 'div'),
        after,
        arrow: drawn.find((element) => element.tag === 'svg'),
    }
}

const COMPARISON_SLIDE_ADAPTER: Adapter = {
    ...slideAdapter(
        {},
        (name, state) => {
            if (state !== 'rest') return undefined
            const pieces = comparisonPieces()
            if (name === 'panel')
                return pieces.before === undefined || pieces.beforeText === undefined
                    ? undefined
                    : { layers: [classesOf(pieces.before), classesOf(pieces.beforeText)], on: [], around: ancestors(pieces.beforeText) }
            if (name === 'arrow') return pieceWhere(pieces.arrow)
            if (name === 'bar') return pieces.after === undefined ? undefined : { layers: [], on: [], mark: markOf(pieces.after, 'border') }
            return undefined
        },
        () => {
            const pieces = comparisonPieces()
            return [
                check(
                    'states.before (the after side out of the reading order)',
                    'true',
                    comparisonPieces(false).after?.attrs['aria-hidden'],
                ),
                check('layout.padding (the frame, all round)', '48', lengthIn(classesOf(pieces.frame), READ.pad)),
                check('layout.gap (between the panels and the arrow)', '24', lengthIn(classesOf(pieces.grid), READ.gap)),
                check('layout.arrow (square)', '48', lengthIn(classesOf(pieces.arrow), READ.square)),
                check("layout.bar (the after panel's start edge)", '4', /\bborder-s-4\b/.test(classesOf(pieces.after)) ? '4' : undefined),
                check(
                    'layout.reveal (eased)',
                    'motion-base',
                    /\bduration-base\b/.test(classesOf(pieces.after)) ? 'motion-base' : undefined,
                ),
            ]
        },
        (state) => (state === 'before' ? pieceWhere(comparisonPieces(false).after) : undefined),
    ),
    wordObjects: { COMPARISON_SLIDE_WORDS },
    complete: ['COMPARISON_SLIDE_WORDS'],
    words: { before: 'COMPARISON_SLIDE_WORDS.before', after: 'COMPARISON_SLIDE_WORDS.after' },
}

const PICTURE_SLIDE_ADAPTER = slideAdapter({ fit: PICTURE_SLIDE_FITS, tone: VIDEO_OVERLAY_TONES, size: VIDEO_OVERLAY_SIZES })

/** A deck of two slides at its first, and its stage and progress line. */
function deckPieces() {
    const drawn = draw(Deck, { slides: [{ content: 'Nightly-export moves' }, { content: 'Four steps' }] })
    const progress = drawn.find((element) => element.attrs['data-slot'] === 'deck-progress')
    return {
        deck: drawn.find((element) => element.attrs['data-slot'] === 'deck'),
        stage: drawn.find((element) => element.attrs['data-slot'] === 'deck-stage'),
        canvas: drawn.find((element) => element.attrs['data-slot'] === 'deck-canvas'),
        progress,
        fill: drawn.find((element) => element.parent === progress),
    }
}

const DECK_ADAPTER: Adapter = {
    wordObjects: { DECK_WORDS },
    complete: ['DECK_WORDS'],
    words: {
        ...Object.fromEntries(
            Object.keys(DECK_WORDS)
                .filter((key) => key !== 'slideOf' && key !== 'stepOf')
                .map((key) => [key, `DECK_WORDS.${key}`]),
        ),
        slideOf: [
            'DECK_WORDS.slideOf',
            (said: (number: number, count: number) => string, fill) => said(Number(fill.number), Number(fill.count)),
        ],
        stepOf: [
            'DECK_WORDS.stepOf',
            (said: (number: number, count: number) => string, fill) => said(Number(fill.number), Number(fill.count)),
        ],
    },
    options: { view: DECK_VIEWS },
    size: () => skip('the deck has no sizes'),
    paint: (_, name, state) => {
        if (state !== 'rest') return undefined
        const pieces = deckPieces()
        if (name === 'stage') return pieceWhere(pieces.stage)
        if (name === 'progress') {
            const where = pieceWhere(pieces.progress)
            return where === undefined ? undefined : { ...where, mark: markOf(pieces.fill) }
        }
        return undefined
    },
    effect: () => skip('the deck states no effects'),
    keys: {
        'ArrowRight, ArrowDown, PageDown, Space': deckKeys('next', [['ArrowRight'], ['ArrowDown'], ['PageDown'], [' ']]),
        'ArrowLeft, ArrowUp, PageUp, Shift+Space': deckKeys('previous', [['ArrowLeft'], ['ArrowUp'], ['PageUp'], [' ', true]]),
        Home: deckKeys('first', [['Home']]),
        End: deckKeys('last', [['End']]),
        F: deckKeys('fullscreen', [['f'], ['F']]),
        P: deckKeys('presenter', [['p'], ['P']]),
        'C (the deck has captions)': deckKeys('captions', [['c'], ['C']]),
    },
    more: () => {
        const pieces = deckPieces()
        return [
            check('anatomy.container (a region named Slides)', 'Slides', pieces.deck?.attrs['aria-label']),
            check('anatomy.progress (along the foot)', 'true', String(pieces.progress !== undefined)),
            check('layout.canvas (its width)', '1024', lengthIn(classesOf(pieces.canvas), READ.width)),
            check('layout.gap (the stage over the controls)', '8', lengthIn(classesOf(pieces.deck), READ.gap)),
            check('layout.progress (its height)', '4', lengthIn(classesOf(pieces.progress), READ.height)),
        ]
    },
}

const DECK_PLAYER_ADAPTER: Adapter = {
    ...slideAdapter({}),
    wordObjects: { DECK_PLAYER_WORDS },
    complete: ['DECK_PLAYER_WORDS'],
    words: { narration: 'DECK_PLAYER_WORDS.narration' },
    keys: {
        'K (the deck has the keys)': () =>
            deckPlayerPlays('k') && deckPlayerPlays('K') && !deckPlayerPlays('j') ? true : 'deckPlayerPlays does not name K alone',
    },
}

// Shell panel

/** A shell with a screen's panel, on a window as wide as `width`, open as `open` holds it. */
function withScreenPanel<T>(width: number, open: boolean, look: (box: HTMLElement, told: boolean[]) => T): T {
    const media = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
        const found = /\((min|max)-width:\s*([\d.]+)(px|rem)\)/.exec(query)
        const at = found === null ? 0 : Number(found[2]) * (found[3] === 'rem' ? 16 : 1)
        const matches = found !== null && (found[1] === 'min' ? width >= at : width <= at)
        return { matches, media: query, addEventListener: noop, removeEventListener: noop } as unknown as MediaQueryList
    })
    const told: boolean[] = []
    function Screen() {
        const [shown, setShown] = useState(open)
        return createElement(
            Shell,
            { rail: null, children: undefined },
            createElement(ShellPanel, {
                open: shown,
                onOpenChange: (next: boolean) => {
                    told.push(next)
                    setShown(next)
                },
                children: 'Run 1842',
            }),
        )
    }
    try {
        return live(createElement(Screen), (box) => look(box, told))
    } finally {
        media.mockRestore()
    }
}

const SHELL_PANEL_ADAPTER: Adapter = {
    wordObjects: { SHELL_PANEL_WORDS },
    complete: ['SHELL_PANEL_WORDS'],
    words: { show: 'SHELL_PANEL_WORDS.show', hide: 'SHELL_PANEL_WORDS.hide' },
    options: {},
    // Its looks are the shell's and the side panel's (patterns/shell, parts/side-panel): it has no sizes, paints or effects of its own.
    size: () => skip('it has no sizes of its own'),
    paint: () => skip('it has no paints of its own'),
    effect: () => skip('it states no effects'),
    keys: {
        // The shell's toggle is a native button: a browser presses it on Enter and Space.
        'Enter, Space (the panel toggle has focus)': () =>
            withScreenPanel(1440, true, (box, told) => {
                const toggle = box.querySelector('button[aria-pressed]')
                if (!(toggle instanceof HTMLButtonElement)) return 'no native toggle'
                act(() => toggle.click())
                return told.join(' ') === 'false' && toggle.getAttribute('aria-pressed') === 'false'
                    ? true
                    : 'a press does not close the panel'
            }),
        'Escape (the panel is open as a sheet)': () =>
            withScreenPanel(390, true, (box, told) => {
                press(box.querySelector('[data-overlay]'), 'Escape')
                return told.join(' ') === 'false' ? true : 'Escape does not close the sheet'
            }),
    },
    more: () =>
        withScreenPanel(1440, true, (box) => {
            const toggle = box.querySelector('button[aria-pressed]')
            return [
                check('options.children (drawn in the shell’s panel)', 'true', String((box.textContent ?? '').includes('Run 1842'))),
                check('words.hide (the toggle’s name while open)', SHELL_PANEL_WORDS.hide, toggle?.getAttribute('aria-label') ?? undefined),
            ]
        }),
}

const MONEY_CHOICE_FIELD = source('components/MoneyChoiceField.tsx')

const MONEY_CHOICE_FIELD_ADAPTER: Adapter = {
    wordObjects: { MONEY_CHOICE_FIELD_WORDS },
    complete: ['MONEY_CHOICE_FIELD_WORDS'],
    words: { other: 'MONEY_CHOICE_FIELD_WORDS.other', amount: 'MONEY_CHOICE_FIELD_WORDS.amount' },
    options: {
        display: fieldDisplays(MONEY_CHOICE_FIELD),
        variant: [...(/export type SegmentedVariant = ([^\n]+)/.exec(SEGMENTED)?.[1].matchAll(/'(\w+)'/g) ?? [])].map((match) => match[1]),
    },
    size: () => skip('it has no sizes of its own: its options are parts/segmented at md'),
    paint: () => skip('it paints nothing of its own: its options are parts/segmented'),
    effect: () => skip('the money choice field states no effects'),
    keys: {
        // The options are Segmented's native buttons, each in the tab order, then the typed field's input.
        Tab: () => (/tabIndex/.test(SEGMENTED) ? 'an option is out of the tab order' : true),
        'Enter, Space (an option has focus)': () =>
            live(createElement(MoneyChoiceField, { id: 'b', label: 'Budget', currency: 'USD', amounts: [5000] }), (box) => {
                act(() => {
                    ;[...box.querySelectorAll('button')].find((button) => button.textContent === 'Other')?.click()
                })
                const input = box.querySelector('input')
                return input !== null && document.activeElement === input ? true : 'Other did not put the focus in the typed field'
            }),
    },
    more: () => {
        const chosen = draw(MoneyChoiceField, { id: 'b', label: 'Budget', currency: 'USD', amounts: [5000, 10050] })
        const labels = chosen.filter((element) => element.tag === 'button').map((element) => element.text)
        return [
            check('options.amounts (whole sums trimmed, then Other)', '$50, $100.50, Other', labels.join(', ')),
            check(
                'options.value (nothing chosen until a press)',
                '0',
                String(chosen.filter((element) => element.attrs['aria-pressed'] === 'true').length),
            ),
            ...layoutChecks('money-choice-field', {
                otherGap: () => numberIn(MONEY_CHOICE_FIELD, /<MoneyField[\s\S]*?className="mt-(\d+(?:\.\d+)?)"/, 'step'),
            }),
        ]
    },
}

// Slider field

const SLIDER_FIELD = source('components/SliderField.tsx')

const sliderField = (props: { size?: 'xs' | 'sm' | 'md'; inline?: boolean; editable?: boolean } = {}) =>
    draw(SliderField, { id: 's', label: 'Gain', value: 40, max: 100, onValueChange: noop, ...props })
const sliderRoot = (elements: El[]) => elements.find((element) => element.attrs['data-slot'] === 'slider-field')

const SLIDER_FIELD_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: { size: FIELD_SIZES },
    size: (size, key) => {
        const drawn = sliderField()
        if (size === 'track')
            return pieceWhere(
                drawn.find((element) => element.attrs['data-slot'] === 'slider-track'),
                ['data-horizontal'],
            )
        if (size === 'thumb') return pieceWhere(drawn.find((element) => element.attrs['data-slot'] === 'slider-thumb'))
        const box = /^box-(xs|sm|md)$/.exec(size)?.[1] as 'xs' | 'sm' | 'md' | undefined
        if (box === undefined) return undefined
        const frame = typedFrame(sliderField({ size: box, editable: true }))
        return frame === undefined ? undefined : { layers: [classesOf(frame)], on: key === 'text' ? ['md'] : [] }
    },
    paint: (_, name, state) => {
        if (state !== 'rest') return undefined
        const drawn = sliderField()
        if (name === 'slider') return pieceWhere(drawn.find((element) => element.attrs['data-slot'] === 'slider-track'))
        if (name === 'value') return pieceWhere(byText(drawn, 'span', '40'))
        return undefined
    },
    effect: () => skip('the slider field states no effects'),
    keys: {
        // Base UI's slider takes these on its thumb.
        'ArrowLeft, ArrowRight, ArrowUp, ArrowDown (the thumb has focus)': () => true,
        'PageUp, PageDown (the thumb has focus)': () => true,
        'Home, End (the thumb has focus)': () => true,
        'ArrowUp, ArrowDown (the number box has focus)': () =>
            live(
                createElement(SliderField, { id: 's', label: 'Gain', value: 4, max: 10, editable: true, onValueChange: () => {} }),
                (box) => box.querySelector('input#s-value') !== null,
            )
                ? true
                : 'no number box with editable',
        Tab: () => true,
    },
    more: () => [
        check('options.size.default', 'md', /size = '(\w+)'/.exec(SLIDER_FIELD)?.[1]),
        ...layoutChecks('slider-field', {
            stackGap: () => lengthOn(sliderRoot(sliderField()), READ.gap),
            inlineGap: () => lengthOn(sliderRoot(sliderField({ inline: true })), READ.gap),
            editableGap: () => lengthOn(sliderRoot(sliderField({ inline: true, editable: true })), READ.gap),
            valueWidth: () =>
                lengthOn(
                    sliderField({ inline: true }).find((element) => element.tag === 'span' && element.text === '40'),
                    READ.width,
                ),
            sliderMinWidth: () =>
                lengthOn(
                    sliderField({ inline: true }).find((element) => classesOf(element).includes('flex-1')),
                    READ.minWidth,
                ),
        }),
    ],
}

// Vector field

const VECTOR_FIELD = source('components/VectorField.tsx')

/** A vector drawn in the page, a key pressed in its second axis's field, and the vectors it told. */
const vectorAfter = (key: string, shiftKey = false): number[][] => {
    const told: number[][] = []
    live(
        createElement(VectorField, {
            id: 'v',
            label: 'Position',
            step: 1,
            defaultValue: [1, 2, 3],
            onValueChange: (value) => told.push(value),
        }),
        (box) => {
            const input = box.querySelectorAll('input')[1]
            act(() => {
                input.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true }))
            })
        },
    )
    return told
}

const vectorTag = () => draw(VectorField, { id: 'v', label: 'Position' }).find((element) => element.attrs['data-axis'] === 'x')

const VECTOR_FIELD_ADAPTER: Adapter = {
    wordObjects: { VECTOR_FIELD_WORDS },
    complete: ['VECTOR_FIELD_WORDS'],
    words: { x: 'VECTOR_FIELD_WORDS.x', y: 'VECTOR_FIELD_WORDS.y', z: 'VECTOR_FIELD_WORDS.z', w: 'VECTOR_FIELD_WORDS.w' },
    options: {
        axes: [...(/export type VectorAxes = ([^\n]+)/.exec(VECTOR_FIELD)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
        size: FIELD_SIZES,
    },
    size: (size, key) =>
        typedSizeWhere((props) => draw(VectorField, { id: 'v', label: 'Position', defaultValue: [1, 2, 3], ...props }), size, key),
    paint: (group, name, state) => {
        if (group !== 'variants' || state !== 'rest') return undefined
        const drawn = draw(VectorField, { id: 'v', label: 'Position', axes: 'xyzw', defaultValue: [1, 2, 3, 4] })
        return pieceWhere(drawn.find((element) => element.attrs['data-axis'] === name))
    },
    effect: (state) => {
        if (state !== 'disabled') return undefined
        return typedFrameWhere(() => draw(VectorField, { id: 'v', label: 'Position', defaultValue: [1, 2, 3], disabled: true }), state)
    },
    keys: {
        "ArrowUp, ArrowDown (an axis's field has focus)": () => {
            const up = vectorAfter('ArrowUp', true).at(-1)?.join(' ')
            return up === '1 12 3' ? true : `ArrowUp with Shift told ${String(up)}`
        },
        "PageUp, PageDown (an axis's field has focus)": () => {
            const down = vectorAfter('PageDown').at(-1)?.join(' ')
            return down === '1 -8 3' ? true : `PageDown told ${String(down)}`
        },
        // Each axis is a native input in the order shown: a browser moves between them on Tab.
        Tab: () =>
            live(createElement(VectorField, { id: 'v', label: 'Position' }), (box) => box.querySelectorAll('input').length) === 3
                ? true
                : 'not one input an axis',
    },
    more: () => [
        check('options.axes.default', 'xyz', /axes = '(\w+)'/.exec(VECTOR_FIELD)?.[1]),
        check('options.step.default', '0.1', /step = ([\d.]+)/.exec(VECTOR_FIELD)?.[1]),
        check('options.size.default', 'md', /size = '(\w+)'/.exec(VECTOR_FIELD)?.[1]),
        ...layoutChecks('vector-field', {
            gap: () => lengthOn(draw(VectorField, { id: 'v', label: 'Position' })[0], READ.gap),
            tagWidth: () => lengthOn(vectorTag(), READ.width),
            scrubSlop: () => /SCRUB_SLOP = (\d+)/.exec(source('hooks/use-scrub.shared.ts'))?.[1],
            phoneTagWidth: () => resolve(under([classesOf(vectorTag())], 'max-md'), ['max-md'], READ.width),
        }),
    ],
}

// Tags field

const TAGS_FIELD_PROPS: TagsFieldProps = { id: 'tags', label: 'Labels', defaultValue: ['harbor'], suggestions: ['juniper', 'larkspur'] }
/** A tags field drawn in the page, a key pressed in its input after typing `text`, and the tags it told. */
const tagsAfter = (text: string, key: string, props: Partial<TagsFieldProps> = {}) => {
    let told: string[] | undefined
    return live(createElement(TagsField, { ...TAGS_FIELD_PROPS, ...props, onValueChange: (tags) => (told = tags) }), (box) => {
        const input = box.querySelector<HTMLInputElement>('input')
        if (input === null) return 'no input'
        if (text !== '')
            act(() => {
                const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
                set?.call(input, text)
                input.dispatchEvent(new Event('input', { bubbles: true }))
            })
        act(() => {
            input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
        })
        return told === undefined ? 'nothing' : told.join(' ')
    })
}

const TAGS_FIELD = source('components/TagsField.tsx')
const tagsFieldPiece = (slot: 'tags-frame' | 'input') =>
    draw(TagsField, TAGS_FIELD_PROPS).find((element) => (slot === 'input' ? element.tag === 'input' : element.attrs['data-slot'] === slot))

/** A suggestion's classes: at rest, and the highlight it takes while marked. */
const tagsOption = (state: 'rest' | 'marked') =>
    state === 'rest'
        ? literalAfter(TAGS_FIELD, 'role="option"', 'className={cn(')
        : (/index === marked && '([^']*)'/.exec(TAGS_FIELD)?.[1] ?? '')

/** The suggestion a tags field marks after typing `r` (juniper and larkspur offered) and pressing each key in turn. */
const tagsMarkedAfter = (keys: readonly string[]) =>
    live(createElement(TagsField, { ...TAGS_FIELD_PROPS }), (box) => {
        const input = box.querySelector<HTMLInputElement>('input')
        if (input === null) return 'no input'
        act(() => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, 'r')
            input.dispatchEvent(new Event('input', { bubbles: true }))
        })
        for (const key of keys)
            act(() => {
                input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
            })
        return box.querySelector('[role="option"][aria-selected="true"]')?.textContent ?? 'none'
    })

const TAGS_FIELD_ADAPTER: Adapter = {
    wordObjects: { TAGS_FIELD_WORDS },
    complete: [],
    words: {
        remove: ['TAGS_FIELD_WORDS.remove', (said: (tag: string) => string, fill) => said(String(fill.tag))],
        duplicate: ['TAGS_FIELD_WORDS.duplicate', (said: (tag: string) => string, fill) => said(String(fill.tag))],
        full: ['TAGS_FIELD_WORDS.full', (said: (count: number) => string, fill) => said(Number(fill.count))],
        suggestions: 'TAGS_FIELD_WORDS.suggestions',
    },
    options: {},
    size: (size) => {
        if (size === 'option') return { layers: [tagsOption('rest')], on: [] }
        return pieceWhere(tagsFieldPiece(size === 'frame' ? 'tags-frame' : 'input'))
    },
    paint: (_, name, state) => {
        if (name === 'suggestions')
            return { layers: [POPUP_LOOK, literalAfter(TAGS_FIELD, 'data-slot="tags-suggestions"', 'className={cn(', 'POPUP,')], on: [] }
        if (name === 'option')
            return { layers: state === 'marked' ? [tagsOption('rest'), tagsOption('marked')] : [tagsOption('rest')], on: [] }
        if (name !== 'frame') return undefined
        const props: Partial<TagsFieldProps> =
            state === 'refused' ? { error: 'harbor is in already' } : state === 'disabled' ? { disabled: true } : {}
        const frame = draw(TagsField, { ...TAGS_FIELD_PROPS, ...props }).find((element) => element.attrs['data-slot'] === 'tags-frame')
        return pieceWhere(frame, state === 'focus' ? ['focus-within'] : [])
    },
    effect: () => skip('the tags field states no effects'),
    keys: {
        'Enter (the input has focus)': () => {
            const said = tagsAfter('orders', 'Enter')
            return said === 'harbor orders' ? true : `typing orders and Enter told ${said}`
        },
        ', (the input has focus)': () => {
            const said = tagsAfter('orders', ',')
            return said === 'harbor orders' ? true : `typing orders and a comma told ${said}`
        },
        'Backspace (the input is empty)': () => {
            const said = tagsAfter('', 'Backspace')
            return said === '' ? true : `Backspace in the empty input told ${said}`
        },
        'ArrowDown, ArrowUp (suggestions are open)': () => {
            const down = tagsMarkedAfter(['ArrowDown'])
            const end = tagsMarkedAfter(['ArrowDown', 'ArrowDown', 'ArrowDown'])
            const start = tagsMarkedAfter(['ArrowDown', 'ArrowUp', 'ArrowUp'])
            const up = tagsMarkedAfter(['ArrowUp'])
            const said = `${down} ${end} ${start} ${up}`
            return said === 'juniper larkspur juniper larkspur'
                ? true
                : `ArrowDown, past the last, past the first and ArrowUp alone marked ${said}`
        },
        'Home, End (suggestions are open)': () => {
            const said = `${tagsMarkedAfter(['End'])} ${tagsMarkedAfter(['End', 'Home'])}`
            return said === 'larkspur juniper' ? true : `End, then Home, marked ${said}`
        },
        'Escape (suggestions are open)': () => {
            const said = live(createElement(TagsField, { ...TAGS_FIELD_PROPS }), (box) => {
                const input = box.querySelector<HTMLInputElement>('input')
                if (input === null) return 'no input'
                act(() => {
                    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, 'jun')
                    input.dispatchEvent(new Event('input', { bubbles: true }))
                })
                act(() => {
                    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
                })
                return box.querySelector('[role="listbox"]') === null ? 'closed' : 'open'
            })
            return said === 'closed' ? true : 'Escape left the suggestions open'
        },
    },
}

// Meter

const METER = source('components/ui/meter.tsx')
const meterDrawn = (props: Partial<MeterProps> = {}) =>
    draw(Meter, { value: 50, ...props }, createElement(MeterLabel, null, 'Disk'), createElement(MeterValue, null))
const meterTone = (props: Partial<MeterProps>) =>
    meterDrawn(props).find((element) => element.attrs['data-slot'] === 'meter')?.attrs['data-tone']

/** The props that draw a meter in each tone. */
const METER_TONES: Record<string, Partial<MeterProps>> = {
    rest: {},
    good: { value: 40, low: 70, high: 90 },
    warning: { value: 80, low: 70, high: 90 },
    critical: { value: 95, low: 70, high: 90 },
}
const meterPiece = (piece: string, state = 'rest') =>
    pieceWhere(meterDrawn(METER_TONES[state]).find((element) => element.attrs['data-slot'] === `meter-${piece}`))

const METER_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: { optimum: unionIn(METER, 'MeterOptimum') },
    size: (size) => meterPiece(size),
    paint: (_, name, state) => (state in METER_TONES ? meterPiece(name, state) : undefined),
    effect: () => skip('the meter states no effects'),
    keys: {},
    more: () => [
        check(
            'states (rest, good, warning, critical)',
            'none good warning critical',
            [
                meterTone({}),
                meterTone({ value: 40, low: 70, high: 90 }),
                meterTone({ value: 80, low: 70, high: 90 }),
                meterTone({ value: 95, low: 70, high: 90 }),
            ].join(' '),
        ),
        check('options.optimum (high turns the scale around)', 'critical', meterTone({ value: 10, low: 20, high: 50, optimum: 'high' })),
        check(
            'anatomy.value (a whole percent without a format)',
            '50%',
            meterDrawn().find((element) => element.attrs['data-slot'] === 'meter-value')?.text,
        ),
    ],
}

// Rating

const RATING = source('components/Rating.tsx')

/** A star as a choice draws it: its icon, inside the label that rings it. */
const ratingStar = (props: Partial<RatingProps> = {}) => {
    const drawn = draw(Rating, { label: 'Export', defaultValue: 3, onValueChange: noop, ...props })
    const label = drawn.find((element) => element.tag === 'label')
    const icon = drawn.find((element) => element.tag === 'svg' && element.parent === label)
    return { label, icon }
}

const RATING_ADAPTER: Adapter = {
    wordObjects: { RATING_WORDS },
    complete: ['RATING_WORDS'],
    words: {
        star: ['RATING_WORDS.star', (said: (count: number, total: number) => string, fill) => said(Number(fill.count), Number(fill.total))],
        rated: [
            'RATING_WORDS.rated',
            (said: (stars: string, total: number) => string, fill) => said(String(fill.stars), Number(fill.total)),
        ],
    },
    options: { size: propValues(RATING, 'RatingProps', 'size') },
    size: (size, key) => {
        const star = ratingStar({ size: size as RatingProps['size'] })
        // The hit area is the label's, which holds the star and its pad.
        return pieceWhere(key === 'phoneHitArea' ? star.label : star.icon)
    },
    paint: (_, name, state) => {
        if (name !== 'star') return undefined
        const { label, icon } = ratingStar()
        return state === 'focus' ? pieceWhere(label, ['has-focus-visible']) : pieceWhere(icon)
    },
    effect: () => skip('the rating states no effects'),
    keys: {
        Tab: () => {
            const radios = draw(Rating, { label: 'Export', defaultValue: 3, onValueChange: noop }).filter(
                (element) => element.attrs.type === 'radio',
            )
            return radios.length === 5 && radios.every((radio) => radio.tag === 'input') ? true : 'the stars are not five radio inputs'
        },
        'ArrowRight, ArrowLeft (a star has focus)': () => {
            const drawn = draw(Rating, { label: 'Export', defaultValue: 3, onValueChange: noop })
            const names = new Set(drawn.filter((element) => element.attrs.type === 'radio').map((radio) => radio.attrs.name))
            // Radios sharing one name: a browser moves the choice along them with the arrow keys.
            return names.size === 1 ? true : 'the stars are not one radio group'
        },
    },
    more: () => {
        const told: number[] = []
        const pressed = live(
            createElement(Rating, { label: 'Export', defaultValue: 3, onValueChange: (value) => told.push(value) }),
            (box) => {
                const radios = [...box.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
                act(() => radios[4].click())
                act(() => radios[4].click())
                return told.join(' ')
            },
        )
        const shown = draw(Rating, { label: 'Average', value: 3.6 })[0]
        return [
            check('options.onValueChange (a star picks, the picked again takes it to none)', '5 0', pressed),
            check(
                'anatomy.fraction (shown as one image)',
                'img Rated 3.6 of 5',
                `${String(shown?.attrs.role)} ${String(shown?.attrs['aria-label'])}`,
            ),
            ...layoutChecks('rating', {
                // Below md, each star of a choice, its pad and the room after it: a finger at each size.
                phonePitch: () => {
                    const pitches = (['sm', 'md'] as const).map((size) => {
                        const { label, icon } = ratingStar({ size })
                        const drawn = Number(lengthOn(icon, READ.square)) + 2 * Number(lengthOn(label, READ.pad))
                        const row = draw(Rating, { label: 'Export', onValueChange: noop, size }).find(
                            (element) => element.attrs.role === 'radiogroup',
                        )
                        const gap = row === undefined ? undefined : resolve(under([classesOf(row)], 'max-md'), ['max-md'], READ.gap)
                        return drawn + Number(gap)
                    })
                    return pitches.every((pitch) => pitch === 44) ? 'spacing-finger' : pitches.join(' and ')
                },
            }),
        ]
    },
}

// Tour

const TOUR_STEPS = [
    { title: 'Welcome', body: 'A short look around.' },
    { title: 'Start a job', body: 'New starts a job now.' },
]
/** A tour drawn in the page, with the steps and ends it told. */
const liveTour = <T>(look: (box: HTMLElement, told: string[]) => T) => {
    const told: string[] = []
    return live(
        createElement(Tour, {
            steps: TOUR_STEPS,
            open: true,
            onOpenChange: (open) => told.push(open ? 'open' : 'end'),
            onStepChange: (step) => told.push(`step ${String(step)}`),
        }),
        (box) => look(box, told),
    )
}

const TOUR = source('components/Tour.tsx')

const TOUR_ADAPTER: Adapter = {
    wordObjects: { TOUR_WORDS },
    complete: ['TOUR_WORDS'],
    words: {
        progress: [
            'TOUR_WORDS.progress',
            (said: (step: number, steps: number) => string, fill) => said(Number(fill.step), Number(fill.steps)),
        ],
        back: 'TOUR_WORDS.back',
        next: 'TOUR_WORDS.next',
        done: 'TOUR_WORDS.done',
        skip: 'TOUR_WORDS.skip',
    },
    options: {},
    size: (size) =>
        size === 'card'
            ? {
                  layers: [
                      literalAfter(TOUR, 'data-slot="tour-step"', 'className='),
                      literalAfter(TOUR, 'data-slot="tour-step"', '<div className='),
                  ],
                  on: [],
              }
            : undefined,
    paint: (_, name) => (name === 'spotlight' ? { layers: [literalAfter(TOUR, 'box !== null && ')], on: [] } : undefined),
    effect: () => skip('the tour states no effects'),
    keys: {
        'Enter (the card is open)': () =>
            liveTour((_, told) => {
                const next = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="tour-step"] button')].find(
                    (button) => button.textContent === 'Next',
                )
                // A native button: a browser presses it on Enter, and the press is a click.
                if (next === undefined) return 'there is no Next button'
                act(() => next.click())
                return told.join(', ') === 'step 1' ? true : `Next told ${told.join(', ')}`
            }),
        'Tab (the card is open)': () =>
            /modal="trap-focus"/.test(TOUR) && /if \(opener\?\.isConnected === true\) opener\.focus\(/.test(TOUR)
                ? true
                : 'focus is not trapped in the card, or not put back when the tour ends',
        'Escape (the card is open)': () =>
            liveTour((_, told) => {
                const card = document.querySelector<HTMLElement>('[data-slot="tour-step"]')
                if (card === null) return 'there is no card'
                act(() => {
                    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
                })
                return told.includes('end') ? true : `Escape told ${told.join(', ') || 'nothing'}`
            }),
    },
}

// Notification inbox

const INBOX_PROPS: NotificationInboxProps = {
    notices: [
        { id: 'n-1', title: 'nightly-export failed', when: '4 min ago', tone: 'critical', unread: true },
        { id: 'n-2', title: 'rebuild-index succeeded', when: 'Yesterday', tone: 'good' },
    ],
}

const NOTIFICATION_INBOX = source('components/NotificationInbox.tsx')
/** A notice's classes in a state, read from its source: the row, the unread wash, and the press's hover and focus. */
const noticeWhere = (state: string): Where => ({
    layers: [
        literalAfter(NOTIFICATION_INBOX, 'data-slot="notice"', 'cn('),
        state === 'unread' ? literalAfter(NOTIFICATION_INBOX, 'data-slot="notice"', 'notice.unread === true && ') : '',
        literalAfter(NOTIFICATION_INBOX, 'data-slot="notice"', 'onOpen !== undefined &&'),
    ],
    on: state === 'hover' ? ['hover'] : state === 'focus' ? ['focus-visible'] : [],
})

const NOTIFICATION_INBOX_ADAPTER: Adapter = {
    wordObjects: { NOTIFICATION_INBOX_WORDS },
    complete: ['NOTIFICATION_INBOX_WORDS'],
    words: {
        bell: ['NOTIFICATION_INBOX_WORDS.bell', (said: (count: number) => string, fill) => said(Number(fill.count))],
        title: 'NOTIFICATION_INBOX_WORDS.title',
        markAllRead: 'NOTIFICATION_INBOX_WORDS.markAllRead',
        empty: 'NOTIFICATION_INBOX_WORDS.empty',
        unread: 'NOTIFICATION_INBOX_WORDS.unread',
    },
    options: {},
    size: (size) =>
        size === 'panel'
            ? { layers: [literalAfter(NOTIFICATION_INBOX, '<PopoverContent', 'className=')], on: [] }
            : size === 'notice'
              ? noticeWhere('rest')
              : undefined,
    paint: (_, name, state) => (name === 'notice' ? noticeWhere(state) : undefined),
    effect: () => skip('the notification inbox states no effects'),
    keys: {
        'Enter (the bell or a notice has focus)': () => {
            const opened: string[] = []
            return live(createElement(NotificationInbox, { ...INBOX_PROPS, defaultOpen: true, onOpen: (id) => opened.push(id) }), () => {
                const notices = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="notice"]')]
                // A native button: a browser presses it on Enter, and the press is a click.
                if (notices.length !== 2 || notices.some((notice) => notice.tagName !== 'BUTTON'))
                    return 'the notices are not native buttons'
                act(() => notices[0].click())
                return opened.join(' ') === 'n-1' ? true : `pressing the first notice opened ${opened.join(', ')}`
            })
        },
        'Escape (the inbox is open)': () => {
            const told: boolean[] = []
            return live(
                createElement(NotificationInbox, { ...INBOX_PROPS, defaultOpen: true, onOpenChange: (open) => told.push(open) }),
                () => {
                    const panel = document.querySelector<HTMLElement>('[data-slot="notification-inbox"]')
                    if (panel === null) return 'there is no panel'
                    act(() => {
                        panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
                    })
                    return told.includes(false) ? true : 'Escape did not close the inbox'
                },
            )
        },
    },
    more: () => {
        const bell = draw(NotificationInbox, INBOX_PROPS).find((element) => element.attrs['data-slot'] === 'notification-bell')
        return [check('anatomy.bell (named by the unread)', 'Notifications, 1 unread', bell?.attrs['aria-label'])]
    },
}

// Playback timeline

const PLAYBACK_PROPS: PlaybackTimelineProps = {
    from: NOON - 2 * HOURS,
    to: NOON,
    value: NOON - HOURS,
    onValueChange: noop,
    activity: [4, 8, 2, 6],
    timeZone: 'UTC',
}
const playback = (props: Partial<PlaybackTimelineProps> = {}) => draw(PlaybackTimeline, { ...PLAYBACK_PROPS, ...props })
const PLAYBACKS = once(() => ({
    back: playback(),
    live: playback({ value: null }),
}))
const playbackPieces = (elements: El[]): Record<string, El | undefined> => {
    const head = bySlotIn(elements, 'playback-head')
    const rects = elements.filter((element) => element.tag === 'rect')
    return {
        container: bySlotIn(elements, 'playback-timeline'),
        bar: bySlotIn(elements, 'playback-readout')?.parent,
        readout: bySlotIn(elements, 'playback-readout'),
        strip: bySlotIn(elements, 'playback-strip'),
        head,
        line: elements.find((element) => element.parent === head),
        liveChip: bySlotIn(elements, 'time-mark'),
        barPlayed: rects[0],
        barAhead: rects.at(-1),
    }
}
/** What a playback timeline hands out when `act` presses on it, drawn in the page from `props`. */
function playbackHears(act_: (box: HTMLElement) => void, props: Partial<PlaybackTimelineProps> = {}): (number | null)[] {
    const heard: (number | null)[] = []
    live(
        createElement(PlaybackTimeline, {
            ...PLAYBACK_PROPS,
            ...props,
            onValueChange: (value) => heard.push(value),
        }),
        act_,
    )
    return heard
}
const headKeys = (keys: [string, KeyboardEventInit?][], props: Partial<PlaybackTimelineProps> = {}) =>
    playbackHears((box) => {
        const head = box.querySelector('[role="slider"]')
        for (const [key, init] of keys) press(head, key, init)
    }, props)
/** A move from the time shown, in minutes, or live. */
const minutes = (heard: (number | null)[], from = PLAYBACK_PROPS.value ?? NOON) =>
    heard.map((value) => (value === null ? 'live' : String((value - from) / 60_000))).join(' ')
/** How often playing moves the time on, in ms: what a second of playing hands out. */
function playFrame(): string {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    try {
        const heard = playbackHears(() => act(() => vi.advanceTimersByTime(1_000)), { playing: true })
        return heard.length === 0 ? 'never' : String(1_000 / heard.length)
    } finally {
        vi.useRealTimers()
    }
}

const PLAYBACK_TIMELINE_ADAPTER: Adapter = {
    wordObjects: { PLAYBACK_TIMELINE_WORDS },
    complete: ['PLAYBACK_TIMELINE_WORDS'],
    words: Object.fromEntries(Object.keys(PLAYBACK_TIMELINE_WORDS).map((key) => [key, `PLAYBACK_TIMELINE_WORDS.${key}`])),
    options: {},
    size: () => skip('the playback timeline states no sizes: its strip height is a layout length'),
    paint: (_, name, state) => {
        if (name === 'barPlayed' || name === 'barAhead') return skip('a bar is an svg rect filled at an opacity: read in more')
        const pieces = playbackPieces(state === 'live' ? PLAYBACKS().live : PLAYBACKS().back)
        if (name === 'playhead') return state === 'focus' ? pieceWhere(pieces.head, ['focus-visible']) : pieceWhere(pieces.line)
        if (name === 'readout') return withPart(pieces.container, pieces.readout)
        return pieceWhere(pieces[name])
    },
    effect: () => skip('the playback timeline states no effects'),
    keys: {
        'ArrowLeft, ArrowDown (the playhead has focus)': () => {
            const tick = timelineTicks(NOON - 2 * HOURS, NOON, 640, 'UTC').step / 60_000
            const heard = minutes(headKeys([['ArrowLeft'], ['ArrowDown'], ['ArrowLeft', { shiftKey: true }]]))
            return heard === `-1 -1 ${String(-tick)}` ? true : `back a step, a step and a tick moves ${heard}`
        },
        'ArrowRight, ArrowUp (the playhead has focus)': () => {
            const tick = timelineTicks(NOON - 2 * HOURS, NOON, 640, 'UTC').step / 60_000
            const heard = minutes(headKeys([['ArrowRight'], ['ArrowUp'], ['ArrowRight', { shiftKey: true }]]))
            const atEdge = minutes(headKeys([['ArrowRight']], { value: NOON - 30_000 }))
            return heard === `1 1 ${String(tick)}` && atEdge === 'live'
                ? true
                : `on a step, a step and a tick moves ${heard}; at the edge ${atEdge}`
        },
        'PageDown, PageUp (the playhead has focus)': () => {
            const heard = minutes(headKeys([['PageDown'], ['PageUp']]))
            return heard === '-10 10' ? true : `ten steps back and on moves ${heard}`
        },
        'Home (the playhead has focus)': () => {
            const heard = minutes(headKeys([['Home']]))
            return heard === '-60' ? true : `Home moves ${heard}`
        },
        'End (the playhead has focus)': () => {
            const heard = minutes(headKeys([['End']]))
            return heard === 'live' ? true : `End moves ${heard}`
        },
    },
    more: () => {
        const { back, live: atLive } = PLAYBACKS()
        const pieces = playbackPieces(back)
        const bar = (rect: El | undefined) =>
            `${String(resolve([classesOf(rect)], [], READ.ink))}/${String(Math.round(Number(rect?.attrs['fill-opacity']) * 100))}`
        const shut = (elements: El[]) =>
            elements
                .filter((element) => element.tag === 'button' && 'disabled' in element.attrs)
                .map((element) => element.attrs['aria-label'] ?? element.text)
                .join(', ')
        const height = (rect: El | undefined) => rect?.attrs.height
        return [
            ...(['barPlayed', 'barAhead'] as const).map((name) =>
                check(`pieces.${name}.rest.ground`, String(SPECS.get('playback-timeline')?.pieces?.[name]?.rest.ground), bar(pieces[name])),
            ),
            check(
                'states.live (the readout says Live; Play and Step forward are shut)',
                'Live | Play, Step forward',
                `${String(playbackPieces(atLive).readout?.text)} | ${shut(atLive)}`,
            ),
            check(
                'states.back (the readout says the time shown; nothing shut)',
                'Nov 17, 11:00:00 | ',
                `${String(pieces.readout?.text)} | ${shut(back)}`,
            ),
            check(
                'states.back (a bar as tall as its count of the tallest, 80 percent of its bin)',
                '4 8 2 6 0.8',
                [
                    ...back.filter((element) => element.tag === 'rect').map(height),
                    back.find((element) => element.tag === 'rect')?.attrs.width,
                ].join(' '),
            ),
            check(
                'states.playing (playing up to the live edge returns to live)',
                'live',
                (() => {
                    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
                    try {
                        return minutes(
                            playbackHears(() => act(() => vi.advanceTimersByTime(250)), {
                                playing: true,
                                value: NOON - 10_000,
                            }),
                        )
                    } finally {
                        vi.useRealTimers()
                    }
                })(),
            ),
            ...layoutChecks('playback-timeline', {
                liveSnap: () => {
                    // The nearest a drag lets go and still plays back, on an axis 800 wide.
                    let x = 800
                    while (x > 0 && scrubTime(x, 800, NOON - 2 * HOURS, NOON, NOON) === null) x -= 1
                    return String(800 - x - 1)
                },
                frame: playFrame,
                stripHeight: () => lengthOn(pieces.strip, READ.height),
            }),
        ]
    },
}

// Status wall

const STATUS_WALL = source('components/StatusWall.tsx')
const TILE_PROPS: StatusTileProps = {
    name: 'api',
    status: 'up',
    caption: 'Service',
    icon: createElement(Server),
    value: '214',
    unit: 'ms',
    detail: 'Answering in time',
    series: [4, 8, 2, 6],
    flag: 'Simulated',
    updatedAt: NOON - 3_000,
    now: NOON,
}
const statusTile = (props: Partial<StatusTileProps> = {}) => draw(StatusTile, { ...TILE_PROPS, ...props })
const STATUS_TILES = once(() => ({
    ...(Object.fromEntries(WALL_STATUSES.map((status) => [status, statusTile({ status })])) as Record<WallStatus, El[]>),
    pressable: statusTile({ onSelect: noop }),
    selected: statusTile({ onSelect: noop, selected: true }),
    linked: statusTile({ href: 'https://example.org/sources/api' }),
}))
const statusTilePieces = (elements: El[]) => {
    const head = bySlotIn(elements, 'status-tile-head')
    const status = bySlotIn(elements, 'status-tile-status')
    const figure = bySlotIn(elements, 'status-tile-figure')
    const series = bySlotIn(elements, 'status-tile-series')
    const inside = (root: El | undefined, found: (element: El) => boolean) =>
        root === undefined ? undefined : elements.find((element) => within(element, root) && found(element))
    const row = inside(head, (element) => /\btext-label\b/.test(classesOf(element)))
    return {
        tile: bySlotIn(elements, 'status-tile'),
        glow: bySlotIn(elements, 'status-tile-glow'),
        cover: bySlotIn(elements, 'status-tile-cover'),
        head,
        caption: inside(head, (element) => /\btext-xs\b/.test(classesOf(element))),
        flag: inside(head, (element) => element.attrs['data-slot'] === 'chip'),
        row,
        name: inside(row, (element) => element.tag === 'span'),
        status,
        dot: inside(status, (element) => element.attrs['aria-hidden'] === 'true' && /\brounded-full\b/.test(classesOf(element))),
        figure,
        value: inside(figure, (element) => /\btext-statistic\b/.test(classesOf(element))),
        unit: inside(figure, (element) => !/\btext-statistic\b/.test(classesOf(element))),
        detail: bySlotIn(elements, 'status-tile-detail'),
        foot: bySlotIn(elements, 'status-tile-foot'),
        series,
        chart: inside(series, (element) => element.tag === 'svg'),
        area: inside(series, (element) => element.tag === 'path' && element.attrs.fill === 'currentColor'),
        line: inside(series, (element) => element.tag === 'path' && element.attrs.stroke === 'currentColor'),
    }
}
/** The token a tile's status color is: what its `--wall-tone` names. */
const wallTone = (elements: El[]) => /--wall-tone:\s*var\(--([a-z0-9-]+)\)/.exec(statusTilePieces(elements).tile?.attrs.style ?? '')?.[1]
/** The rule along a tile's top, in px, where it is drawn in the tile's status color. */
const wallRule = (elements: El[]) =>
    /(?:^|\s)shadow-\[inset_0_(\d+)px_0_var\(--wall-tone\)\]/.exec(classesOf(statusTilePieces(elements).tile))?.[1]
/** The narrowest a wall's tile gets, in px: the least its columns take. */
const wallTile = (tile?: StatusWallProps['tile']) =>
    numberIn(draw(StatusWall, { label: 'Sources', tile, children: null })[0]?.attrs.style ?? '', /minmax\(min\(([\d.]+)rem,/, 'rem')
const WALL_STATUS_SKIP = "the status color is the tile's --wall-tone, which a style sets: read in more"
/** Three tiles on a wall drawn in the page: a button, a plain tile and a link; `look` gets how often the button was pressed. */
const liveWall = <T>(look: (box: HTMLElement, selected: () => number) => T) => {
    let selected = 0
    return live(
        createElement(StatusWall, {
            label: 'Sources',
            children: [
                createElement(StatusTile, { ...TILE_PROPS, key: 'api', onSelect: () => (selected += 1) }),
                createElement(StatusTile, { ...TILE_PROPS, key: 'worker', name: 'worker' }),
                createElement(StatusTile, {
                    ...TILE_PROPS,
                    key: 'scheduler',
                    name: 'scheduler',
                    href: 'https://example.org/sources/scheduler',
                }),
            ],
        }),
        (box) => look(box, () => selected),
    )
}

const STATUS_WALL_ADAPTER: Adapter = {
    wordObjects: { STATUS_WALL_WORDS },
    complete: ['STATUS_WALL_WORDS'],
    words: Object.fromEntries(Object.keys(STATUS_WALL_WORDS).map((key) => [key, `STATUS_WALL_WORDS.${key}`])),
    options: {
        tile: [...(/const TILE = \{([^}]+)\}/.exec(STATUS_WALL)?.[1] ?? '').matchAll(/(\w+):/g)].map((match) => match[1]),
        status: [...WALL_STATUSES],
    },
    size: (size, key) => {
        const pieces = statusTilePieces(STATUS_TILES().up)
        if (size === 'wall') return pieceWhere(draw(StatusWall, { label: 'Sources', children: null })[0])
        if (size === 'head') return pieceWhere(key === 'gap' ? pieces.head : pieces.row)
        if (size === 'status') return pieceWhere(key === 'icon' ? pieces.dot : pieces.status)
        if (size === 'figure') return pieceWhere(key === 'text' ? pieces.value : pieces.figure)
        if (size === 'tile' || size === 'series') return pieceWhere(pieces[size])
        return undefined
    },
    paint: (_, name, state) => {
        const tiles = STATUS_TILES()
        const known = (WALL_STATUSES as readonly string[]).includes(state) && state !== 'unknown'
        if (name === 'tile') {
            if (known) return skip(WALL_STATUS_SKIP)
            if (state === 'unknown') return pieceWhere(statusTilePieces(tiles.unknown).tile)
            if (state === 'hover') return pieceWhere(statusTilePieces(tiles.pressable).tile, ['hover'])
            if (state === 'selected') return pieceWhere(statusTilePieces(tiles.selected).tile)
            if (state === 'focus') return pieceWhere(statusTilePieces(tiles.pressable).cover, ['focus-visible'])
            return pieceWhere(statusTilePieces(tiles.up).tile)
        }
        if (name === 'glow') return skip("the glow is a gradient of the tile's --wall-tone, which a style sets: read in more")
        if (name === 'series') return skip(WALL_STATUS_SKIP)
        if (name === 'status' && state !== 'rest')
            return skip('the dot is painted by a style its color sets: its ink and mark are read in more')
        const pieces = statusTilePieces(tiles.up)
        if (name === 'name') return withPart(pieces.row, pieces.name)
        if (name === 'caption' || name === 'status' || name === 'value' || name === 'unit' || name === 'detail')
            return pieceWhere(pieces[name])
        return undefined
    },
    effect: () => skip('the status wall states no effects'),
    keys: {
        Tab: () =>
            liveWall((box) => {
                const tiles = [...box.querySelectorAll('[data-slot="status-tile"]')]
                const stops = tiles.map((tile) => {
                    const cover = tile.querySelector<HTMLElement>('[data-slot="status-tile-cover"]')
                    if (cover === null) return 'none'
                    return cover.tabIndex < 0 || cover.hasAttribute('disabled') ? 'out of the tab order' : cover.tagName.toLowerCase()
                })
                // The cover is the tile's only stop, and the covers stand in the tiles' order.
                const others = box.querySelectorAll('button, a, [tabindex]').length - stops.filter((stop) => stop !== 'none').length
                return stops.join(' ') === 'button none a' && others === 0
                    ? true
                    : `a button, a plain and a linked tile stop at ${stops.join(', ')}, with ${String(others)} other stops`
            }),
        'Enter (a tile has focus)': () =>
            liveWall((box, selected) => {
                const [button, link] = [...box.querySelectorAll<HTMLElement>('[data-slot="status-tile-cover"]')]
                // A native button and a native link: a browser presses the one and follows the other on Enter.
                if (button?.tagName !== 'BUTTON') return 'a tile with onSelect is not a native button, which Enter presses'
                if (link?.tagName !== 'A' || link.getAttribute('href') !== 'https://example.org/sources/scheduler')
                    return 'a tile with href is not a native link to it, which Enter follows'
                act(() => button.click())
                return selected() === 1 ? true : `a press of the tile calls onSelect ${String(selected())} times`
            }),
        'Space (a tile with onSelect has focus)': () =>
            liveWall((box, selected) => {
                const button = box.querySelector<HTMLElement>('[data-slot="status-tile-cover"]')
                // A native button: a browser presses it on Space, and the press is a click.
                if (button?.tagName !== 'BUTTON' || button.getAttribute('type') !== 'button')
                    return 'a tile with onSelect is not a native button, which Space presses'
                act(() => button.click())
                return selected() === 1 ? true : `a press of the tile calls onSelect ${String(selected())} times`
            }),
    },
    more: () => {
        const tiles = STATUS_TILES()
        const spec = SPECS.get('status-wall')
        const up = statusTilePieces(tiles.up)
        const lone = statusTilePieces(draw(StatusTile, { name: 'api', status: 'up' }))
        const pulses = (element: El | undefined) => /\banimate-live\b/.test(classesOf(element))
        const wall = draw(StatusWall, { label: 'Sources', children: null })[0]
        return [
            ...WALL_STATUSES.flatMap((status) => {
                const pieces = statusTilePieces(tiles[status])
                const tone = wallTone(tiles[status])
                const named = (value: string | undefined) => value?.replace('wall-tone', String(tone))
                const dot = dotPaint(pieces.dot)
                const rule = wallRule(tiles[status])
                const glow = /color-mix\(in oklab, var\(--wall-tone\) (\d+)%, transparent\), transparent\)/.exec(
                    pieces.glow?.attrs.style ?? '',
                )
                const checks: Check[] = []
                if (status !== 'unknown') {
                    checks.push(
                        check(
                            `pieces.tile.${status}.edge`,
                            spec?.pieces?.tile[status].edge,
                            named(resolve([classesOf(pieces.tile)], [], READ.edge)),
                        ),
                        check(`pieces.tile.${status}.rule`, spec?.pieces?.tile[status].rule, rule === undefined ? undefined : tone),
                        check(
                            `pieces.glow.${status}.ground`,
                            spec?.pieces?.glow[status].ground,
                            glow === null ? undefined : `${String(tone)}/${glow[1]}`,
                        ),
                    )
                }
                checks.push(
                    check(
                        `pieces.status.${status}.ink`,
                        spec?.pieces?.status[status].ink,
                        resolve([classesOf(pieces.status)], [], READ.ink),
                    ),
                    // A hollow dot's mark is its edge.
                    check(`pieces.status.${status}.mark`, spec?.pieces?.status[status].mark, status === 'unknown' ? dot.edge : dot.ground),
                    check(
                        `pieces.series.${status}.mark`,
                        spec?.pieces?.series[status].mark,
                        /color:\s*var\(--wall-tone\)/.test(pieces.series?.attrs.style ?? '') ? tone : undefined,
                    ),
                )
                return checks
            }),
            check(
                'states.rest (each status says its word beside its dot)',
                'Up Degraded Down Unknown',
                WALL_STATUSES.map((status) => statusTilePieces(tiles[status]).status?.text).join(' '),
            ),
            check(
                'states.down (the dot and the glow breathe with the live pulse, and in no other status)',
                'down',
                WALL_STATUSES.filter((status) => {
                    const pieces = statusTilePieces(tiles[status])
                    return pulses(pieces.glow) && pulses(pieces.dot?.parent)
                }).join(' '),
            ),
            check(
                'states.unknown (a dashed edge, no rule, no glow and a hollow dot)',
                'dashed | no rule | no glow | hollow',
                (() => {
                    const pieces = statusTilePieces(tiles.unknown)
                    const dot = dotPaint(pieces.dot)
                    return [
                        /\bborder-dashed\b/.test(classesOf(pieces.tile)) ? 'dashed' : 'solid',
                        wallRule(tiles.unknown) === undefined ? 'no rule' : 'a rule',
                        pieces.glow === undefined ? 'no glow' : 'a glow',
                        dot.ground === undefined && /\bborder\b/.test(classesOf(pieces.dot)) ? 'hollow' : 'filled',
                    ].join(' | ')
                })(),
            ),
            check(
                'states.selected (a tile that is a button says whether it is pressed; a link says nothing)',
                'false true none',
                [tiles.pressable, tiles.selected, tiles.linked]
                    .map((elements) => statusTilePieces(elements).cover?.attrs['aria-pressed'] ?? 'none')
                    .join(' '),
            ),
            check(
                'states.hover (only a tile that is a control washes; a plain tile has no cover)',
                'none | no cover',
                `${resolve([classesOf(up.tile)], ['hover'], READ.ground) === 'hover' ? 'washed' : 'none'} | ${up.cover === undefined ? 'no cover' : 'a cover'}`,
            ),
            check(
                'states.rest (the series: a line at 70 percent over an area at 12 percent, both in the status color)',
                'currentColor 0.7 | currentColor 0.12',
                `${String(up.line?.attrs.stroke)} ${String(up.line?.attrs['stroke-opacity'])} | ${String(up.area?.attrs.fill)} ${String(up.area?.attrs['fill-opacity'])}`,
            ),
            check(
                'states.rest (equal values, or one, are a level line through the middle)',
                'M0.0 16.0 L50.0 16.0 L100.0 16.0 | M0 16.0 L100.0 16.0',
                `${wallSeriesPath([5, 5, 5])} | ${wallSeriesPath([5])}`,
            ),
            check(
                'states.rest (the series is decoration without seriesLabel, an image named by it with one)',
                'true | img Latency',
                (() => {
                    const named = statusTilePieces(statusTile({ seriesLabel: 'Latency' })).chart
                    return `${String(up.chart?.attrs['aria-hidden'])} | ${String(named?.attrs.role)} ${String(named?.attrs['aria-label'])}`
                })(),
            ),
            check(
                'states.rest (the figure, the detail, the freshness, the series and the caption line only with their options)',
                'none',
                (['caption', 'flag', 'figure', 'detail', 'foot', 'series'] as const).filter((name) => lone[name] !== undefined).join(' ') ||
                    'none',
            ),
            check(
                'states.rest (the freshness at the foot, No data for a source never heard from)',
                'live Live | lost No data',
                [tiles.up, statusTile({ updatedAt: null })]
                    .map((elements) => {
                        const fresh = bySlotIn(elements, 'freshness')
                        return `${String(fresh?.attrs['data-state'])} ${String(fresh?.text)}`
                    })
                    .join(' | '),
            ),
            check('states.rest (the flag is a chip at the end of the caption line)', 'Simulated', up.flag?.text),
            check(
                'states.rest (the wall is a group named by label, each tile an article)',
                'group Sources | article',
                `${String(wall?.attrs.role)} ${String(wall?.attrs['aria-label'])} | ${String(up.tile?.tag)}`,
            ),
            ...layoutChecks('status-wall', {
                tileSm: () => wallTile('sm'),
                // The default: no tile named.
                tileMd: () =>
                    wallTile() === wallTile('md') ? wallTile() : `${String(wallTile())} by default, ${String(wallTile('md'))} at md`,
                tileLg: () => wallTile('lg'),
                topRule: () => wallRule(tiles.up),
                glowHeight: () => lengthOn(up.glow, READ.height),
                seriesLine: () => up.line?.attrs['stroke-width'],
            }),
        ]
    },
}

// Alert ticker

const TICKER_ITEMS: AlertTickerItem[] = [
    { id: 'export', text: 'nightly-export failed at upload', tone: 'critical', when: '14:28', icon: createElement(Server) },
    { id: 'inventory', text: 'sync-inventory is running late', tone: 'warning', when: '14:21' },
    { id: 'index', text: 'rebuild-index succeeded' },
]
const ticker = (props: Partial<AlertTickerProps> = {}) => draw(AlertTicker, { items: TICKER_ITEMS, label: 'Alerts', ...props })
const TICKERS = once(() => ({
    plain: ticker(),
    pressable: ticker({ onSelect: noop }),
    empty: ticker({ items: [] }),
}))
const tickerPieces = (elements: El[]): Record<string, El | undefined> => {
    const item = bySlotIn(elements, 'alert-ticker-item')
    return {
        container: bySlotIn(elements, 'alert-ticker'),
        item,
        dot: elements.find((element) => element.attrs['aria-hidden'] === 'true' && /\brounded-full\b/.test(classesOf(element))),
        icon: elements.find((element) => element.parent === item && element.attrs['data-slot'] !== 'dot' && iconOf(elements, element)),
        when: bySlotIn(elements, 'alert-ticker-when'),
        position: bySlotIn(elements, 'alert-ticker-position'),
        empty: bySlotIn(elements, 'alert-ticker-empty'),
    }
}
/** The tone a ticker's shown alert has, by the state that names it; `rest` is an alert that names none. */
const TICKER_TONES: Record<string, AlertTickerItem['tone']> = {
    rest: undefined,
    critical: 'critical',
    warning: 'warning',
    good: 'good',
    quiet: 'quiet',
}
const tickerOf = (tone: AlertTickerItem['tone']) => ticker({ items: [{ id: 'one', text: 'send-digest queued', tone }] })
/**
 * A ticker drawn in the page on a clock the test moves: `look` gets the indexes it moved on to, and
 * `pass`, which lets that many ms go by.
 */
function tickerRuns<T>(props: Partial<AlertTickerProps>, look: (box: HTMLElement, moved: number[], pass: (ms: number) => void) => T): T {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
        const moved: number[] = []
        return live(
            createElement(AlertTicker, { items: TICKER_ITEMS, label: 'Alerts', ...props, onIndexChange: (index) => moved.push(index) }),
            (box) => look(box, moved, (ms) => act(() => vi.advanceTimersByTime(ms))),
        )
    } finally {
        vi.useRealTimers()
    }
}
const tickerItem = (box: HTMLElement) => box.querySelector<HTMLElement>('[data-slot="alert-ticker-item"]')
/** Whether the alert shown is sliding in, and from how far below, in px, over which motion token. */
const tickerSlide = (box: HTMLElement) => {
    const classes = tickerItem(box)?.className ?? ''
    return {
        moving: /(?:^|\s)animate-in(?:\s|$)/.test(classes) && /(?:^|\s)fade-in-0(?:\s|$)/.test(classes),
        from: numberIn(classes, /(?:^|\s)slide-in-from-bottom-([\d.]+)(?:\s|$)/, 'step'),
        over: durationIn(classes, /(?:^|\s)duration-(\w+)(?:\s|$)/),
        eased: /(?:^|\s)ease-motion(?:\s|$)/.test(classes),
    }
}
/** A pointer event as a browser sends it over the strip: React hears a pointer entering and leaving from these. */
const pointer = (target: Element | null, type: 'pointerover' | 'pointerout') =>
    act(() => {
        target?.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }))
    })
/** The first alert shown, held, then a newer alert put before it: whether the new one slides in. */
function tickerTakesPlace(): string {
    let put: (items: AlertTickerItem[]) => void = noop
    const Held = () => {
        const [items, setItems] = useState(TICKER_ITEMS)
        put = setItems
        return createElement(AlertTicker, { items, label: 'Alerts', paused: true })
    }
    return live(createElement(Held), (box) => {
        const first = tickerSlide(box).moving ? 'moving' : 'still'
        act(() => put([{ id: 'digest', text: 'send-digest failed at notify', tone: 'critical' }, ...TICKER_ITEMS]))
        return `${first} | ${tickerItem(box)?.textContent ?? 'nothing'} ${tickerSlide(box).moving ? 'moving' : 'still'}`
    })
}

const ALERT_TICKER_ADAPTER: Adapter = {
    wordObjects: { ALERT_TICKER_WORDS },
    complete: ['ALERT_TICKER_WORDS'],
    words: {
        empty: 'ALERT_TICKER_WORDS.empty',
        position: [
            'ALERT_TICKER_WORDS.position',
            (said: (index: number, count: number) => string, fill) => said(Number(fill.index), Number(fill.count)),
        ],
    },
    options: {},
    size: (size, key) => {
        const pieces = tickerPieces(TICKERS().plain)
        if (size === 'item' && key === 'icon') return pieceWhere(pieces.icon)
        return pieceWhere(pieces[size])
    },
    paint: (_, name, state) => {
        const tickers = TICKERS()
        if (name === 'dot') return skip('the dot is painted by a style its color sets: read in more')
        if (name === 'item') {
            const button = tickerPieces(tickers.pressable).item
            if (state === 'hover') return pieceWhere(button, ['hover'])
            if (state === 'focus') return pieceWhere(button, ['focus-visible'])
            const pieces = tickerPieces(tickers.plain)
            return withPart(pieces.container, pieces.item)
        }
        if (name === 'empty') {
            const pieces = tickerPieces(tickers.empty)
            return withPart(pieces.container, pieces.empty)
        }
        return pieceWhere(tickerPieces(tickers.plain)[name])
    },
    effect: () => skip('the alert ticker states no effects'),
    keys: {
        Tab: () => {
            const { item } = tickerPieces(TICKERS().pressable)
            if (item?.tag !== 'button' || !focusable(item)) return 'the alert shown is not a button in the tab order with onSelect'
            if (tickerPieces(TICKERS().plain).item?.tag === 'button') return 'the alert shown takes focus with no onSelect'
            return tickerRuns({ onSelect: noop }, (box, moved, pass) => {
                act(() => tickerItem(box)?.focus())
                pass(20_000)
                const held = moved.length
                act(() => tickerItem(box)?.blur())
                pass(5_000)
                return held === 0 && moved.join(' ') === '1'
                    ? true
                    : `with focus in it the ticker moves ${String(held)} times in 20 s; once focus leaves it moves to ${moved.slice(held).join(' ') || 'nothing'}`
            })
        },
        ...Object.fromEntries(
            ['Enter', 'Space'].map((key) => [
                `${key} (the alert has focus)`,
                () => {
                    const picked: string[] = []
                    return live(
                        createElement(AlertTicker, {
                            items: TICKER_ITEMS,
                            label: 'Alerts',
                            defaultIndex: 1,
                            paused: true,
                            onSelect: (id) => picked.push(id),
                        }),
                        (box) => {
                            const button = tickerItem(box)
                            // A native button: a browser presses it on Enter and Space, and the press is a click.
                            if (button?.tagName !== 'BUTTON' || button.getAttribute('type') !== 'button')
                                return `the alert shown is not a native button, which ${key} presses`
                            act(() => button.click())
                            return picked.join(' ') === 'inventory'
                                ? true
                                : `a press of the second alert picks ${picked.join(' ') || 'nothing'}`
                        },
                    )
                },
            ]),
        ),
    },
    more: () => {
        const tickers = TICKERS()
        const spec = SPECS.get('alert-ticker')
        const pieces = tickerPieces(tickers.plain)
        const button = tickerPieces(tickers.pressable).item
        /** Whether the ticker stays on its alert for 20 s, drawn with `props` and after `before`. */
        const holds_ = (props: Partial<AlertTickerProps>, before: (box: HTMLElement) => void = noop) =>
            tickerRuns(props, (box, moved, pass) => {
                before(box)
                pass(20_000)
                return moved.length === 0 ? 'held' : 'moves'
            })
        // Where motion is reduced: whether it moves on, and whether the alert it moves to slides in.
        const reduced = () => {
            document.documentElement.setAttribute('data-motion', 'off')
            try {
                return tickerRuns({}, (box, moved, pass) => {
                    pass(5_000)
                    const slides = tickerItem(box)?.className.includes('animate-in') === true
                    return `${moved.length === 0 ? 'held' : 'moves'} ${slides ? 'sliding' : 'swapped'}`
                })
            } finally {
                document.documentElement.removeAttribute('data-motion')
            }
        }
        return [
            ...Object.entries(TICKER_TONES).flatMap(([state, tone]) => {
                const paint = spec?.pieces?.dot[state]
                const found = dotPaint(tickerPieces(tickerOf(tone)).dot)
                return [
                    ...(paint?.mark === undefined ? [] : [check(`pieces.dot.${state}.mark`, paint.mark, found.ground)]),
                    ...(paint?.edge === undefined ? [] : [check(`pieces.dot.${state}.edge`, paint.edge, found.edge)]),
                ]
            }),
            check(
                'pieces.dot.rest.mark (info for an alert that says so, as for one with no tone)',
                String(spec?.pieces?.dot.rest.mark),
                dotPaint(tickerPieces(tickerOf('info')).dot).ground,
            ),
            check(
                'pieces.dot.quiet (hollow: an edge and no ground)',
                'hollow',
                (() => {
                    const dot = tickerPieces(tickerOf('quiet')).dot
                    return dotPaint(dot).ground === undefined && /\bborder\b/.test(classesOf(dot)) ? 'hollow' : 'filled'
                })(),
            ),
            check(
                'pieces.item.focus.ring.inset',
                String(spec?.pieces?.item.focus.ring?.inset),
                resolve([classesOf(button)], ['focus-visible'], READ.ringInset),
            ),
            check(
                'states.critical (the strip says the tone of the alert shown, info for one that names none; only a critical dot breathes)',
                'info critical warning good quiet | critical',
                `${Object.values(TICKER_TONES)
                    .map((tone) => tickerPieces(tickerOf(tone)).container?.attrs['data-tone'])
                    .join(' ')} | ${Object.values(TICKER_TONES)
                    .filter((tone) => /\banimate-live\b/.test(classesOf(tickerPieces(tickerOf(tone)).dot?.parent)))
                    .join(' ')}`,
            ),
            check(
                'states.rest (the first alert stands still, with when it happened and its place among the alerts)',
                'still | nightly-export failed at upload | 14:28 | 1 of 3',
                tickerRuns({}, (box) =>
                    [
                        tickerSlide(box).moving ? 'moving' : 'still',
                        tickerItem(box)?.textContent,
                        box.querySelector('[data-slot="alert-ticker-when"]')?.textContent,
                        box.querySelector('[data-slot="alert-ticker-position"]')?.textContent,
                    ].join(' | '),
                ),
            ),
            check(
                'states.moving (the interval passing: the next alert slides in, and the first again after the last)',
                'sync-inventory is running late moving 2 of 3 | 1 2 0',
                tickerRuns({}, (box, moved, pass) => {
                    pass(5_000)
                    const second = `${String(tickerItem(box)?.textContent)} ${tickerSlide(box).moving ? 'moving' : 'still'} ${String(
                        box.querySelector('[data-slot="alert-ticker-position"]')?.textContent,
                    )}`
                    pass(5_000)
                    pass(5_000)
                    return `${second} | ${moved.join(' ')}`
                }),
            ),
            check(
                "states.moving (the app's index: the ticker asks for the next and waits for it)",
                '1 | nightly-export failed at upload',
                tickerRuns({ index: 0 }, (box, moved, pass) => {
                    pass(20_000)
                    return `${moved.join(' ')} | ${String(tickerItem(box)?.textContent)}`
                }),
            ),
            check(
                "states.moving (a new alert taking the shown one's place slides in)",
                'still | send-digest failed at notify moving',
                tickerTakesPlace(),
            ),
            check(
                'states.moving (where motion is reduced it still moves on, the new alert swapped in place without the slide)',
                'moves swapped',
                reduced(),
            ),
            check(
                'states.held (paused, the pointer over the strip, focus in it, fewer than two alerts)',
                'held held held held',
                [
                    holds_({ paused: true }),
                    holds_({}, (box) => pointer(box.querySelector('[data-slot="alert-ticker"]'), 'pointerover')),
                    holds_({ onSelect: noop }, (box) => act(() => tickerItem(box)?.focus())),
                    holds_({ items: TICKER_ITEMS.slice(0, 1) }),
                ].join(' '),
            ),
            check(
                'states.held (it moves on once the pointer leaves)',
                '1',
                tickerRuns({}, (box, moved, pass) => {
                    const strip = box.querySelector('[data-slot="alert-ticker"]')
                    pointer(strip, 'pointerover')
                    pass(20_000)
                    pointer(strip, 'pointerout')
                    pass(5_000)
                    return moved.join(' ')
                }),
            ),
            check(
                'states.empty (the strip keeps its height and says so, with no place)',
                'No alerts | 40 | no place',
                (() => {
                    const empty = tickerPieces(tickers.empty)
                    return `${String(empty.empty?.text)} | ${String(lengthOn(empty.container, READ.height))} | ${empty.position === undefined ? 'no place' : 'a place'}`
                })(),
            ),
            check(
                'states.rest (the place only with two alerts or more; a region named by label; the words cut to one line)',
                'no place | section Alerts | truncate',
                [
                    tickerPieces(ticker({ items: TICKER_ITEMS.slice(0, 1) })).position === undefined ? 'no place' : 'a place',
                    `${String(pieces.container?.tag)} ${String(pieces.container?.attrs['aria-label'])}`,
                    tickers.plain.some((element) => element.parent === pieces.item && /\btruncate\b/.test(classesOf(element)))
                        ? 'truncate'
                        : 'not cut',
                ].join(' | '),
            ),
            ...layoutChecks('alert-ticker', {
                // How long the first alert stands with no interval given, to a tenth of a second.
                interval: () =>
                    tickerRuns({}, (_, moved, pass) => {
                        let waited = 0
                        while (moved.length === 0 && waited < 60_000) {
                            pass(100)
                            waited += 100
                        }
                        return moved.length === 0 ? 'never' : String(waited)
                    }),
                slide: () =>
                    tickerRuns({}, (box, _, pass) => {
                        pass(5_000)
                        const slide = tickerSlide(box)
                        return slide.eased ? slide.over : `${String(slide.over)}, not eased by motion-ease`
                    }),
                slideFrom: () =>
                    tickerRuns({}, (box, _, pass) => {
                        pass(5_000)
                        return tickerSlide(box).from
                    }),
            }),
        ]
    },
}

// Kiosk

const KIOSK = source('components/Kiosk.tsx')
const KIOSK_PROPS: KioskProps = {
    mark: createElement('span', { 'data-mark': '' }, 'Tidevann'),
    title: 'Harbor',
    clock: '14:32',
    actions: createElement(Button, { variant: 'ghost', size: 'sm' }, 'Leave'),
    figures: createElement(
        Fragment,
        {},
        createElement(Stat, { label: 'Sources', value: '12' }),
        createElement(Stat, { label: 'Tracks', value: '248' }),
    ),
    children: createElement('div', { 'data-stage': '' }, 'Map'),
    aside: createElement(Button, { variant: 'outline', size: 'sm' }, 'Sources'),
    foot: createElement(AlertTicker, { items: TICKER_ITEMS, label: 'Alerts', paused: true, onSelect: noop }),
    label: 'Harbor wall',
}
const kiosk = (props: Partial<KioskProps> = {}) => draw(Kiosk, { ...KIOSK_PROPS, ...props })

/**
 * What a kiosk drawn in the page scrolls when a key is pressed on a stop: `frame <top>`, `aside
 * <top>` or `nothing`. The frame is 800 tall holding 2000 (or 800 with `fits`), the aside 400 holding
 * 1000, both scrolled to `from`; the stops are Leave (an action), Sources (a button in the aside)
 * and a search field in it.
 */
function kioskScrolls(key: string, on: 'Leave' | 'Sources' | 'search', fits = false, from = 0): string {
    const aside = createElement(
        Fragment,
        {},
        createElement(Button, {}, 'Sources'),
        createElement('input', { type: 'search', 'aria-label': 'search' }),
    )
    return live(createElement(Kiosk, { ...KIOSK_PROPS, aside }), (box) => {
        const frame = box.querySelector<HTMLElement>('[data-slot="kiosk"]')
        const side = box.querySelector<HTMLElement>('[data-slot="kiosk-aside"]')
        if (frame === null || side === null) return 'no frame or aside'
        const room = (element: HTMLElement, held: number, tall: number) => {
            Object.defineProperty(element, 'scrollHeight', { configurable: true, value: held })
            Object.defineProperty(element, 'clientHeight', { configurable: true, value: tall })
            element.scrollTop = from
        }
        room(frame, fits ? 800 : 2000, 800)
        room(side, 1000, 400)
        const stop =
            on === 'search'
                ? box.querySelector<HTMLElement>('input')
                : [...box.querySelectorAll<HTMLElement>('button')].find((button) => button.textContent === on)
        press(stop, key)
        if (frame.scrollTop !== from) return `frame ${String(frame.scrollTop)}`
        if (side.scrollTop !== from) return `aside ${String(side.scrollTop)}`
        return 'nothing'
    })
}
const KIOSKS = once(() => ({
    full: kiosk(),
    bare: draw(Kiosk, { title: 'Harbor', children: 'Map' }),
}))
const kioskPieces = (elements: El[]): Record<string, El | undefined> => {
    const frame = bySlotIn(elements, 'kiosk')
    const head = bySlotIn(elements, 'kiosk-head')
    const stage = bySlotIn(elements, 'kiosk-stage')
    return {
        frame,
        // The column the frame's pieces stand in, which holds its padding and its gaps.
        column: elements.find((element) => element.parent === frame),
        head,
        mark: elements.find((element) => element.parent === head && element.tag === 'span' && element.attrs['data-slot'] === undefined),
        title: elements.find((element) => element.tag === 'h1'),
        actions: bySlotIn(elements, 'kiosk-actions'),
        clock: bySlotIn(elements, 'kiosk-clock'),
        figures: bySlotIn(elements, 'kiosk-figures'),
        body: bySlotIn(elements, 'kiosk-body'),
        stage,
        over: elements.find((element) => element.parent === stage),
        aside: bySlotIn(elements, 'kiosk-aside'),
        foot: bySlotIn(elements, 'kiosk-foot'),
    }
}
/** The variants the frame's wide room turns on: its own width from 48rem. */
const KIOSK_WIDE = ['@3xl']
/** The aside's width beside the stage, in px, at one of its widths. */
const kioskAside = (asideWidth?: KioskProps['asideWidth']) =>
    numberIn(classesOf(kioskPieces(kiosk({ asideWidth })).body), /(?:^|\s)@3xl:grid-cols-\[minmax\(0,1fr\)_([\d.]+)rem\]/, 'rem')

/** The kiosk is a frame: what stands in it (stats, a map, an alert ticker) has specs of its own. */
const KIOSK_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: { asideWidth: unionIn(KIOSK, 'KioskAsideWidth'), scale: unionIn(KIOSK, 'KioskScale') },
    size: (size, key) => {
        const pieces = kioskPieces(KIOSKS().full)
        if (size === 'frame') return pieceWhere(pieces.column)
        if (size === 'head') return pieceWhere(key === 'text' ? pieces.title : pieces.head)
        if (size === 'clock') return pieceWhere(pieces.clock, KIOSK_WIDE)
        return pieceWhere(pieces[size])
    },
    paint: (_, name, state) => {
        const pieces = kioskPieces(KIOSKS().full)
        if (state !== 'rest' && state !== 'stacked') return undefined
        return pieceWhere(pieces[name], state === 'rest' ? KIOSK_WIDE : [])
    },
    effect: () => skip('the kiosk states no effects'),
    keys: {
        Tab: () =>
            live(
                createElement(Kiosk, {
                    ...KIOSK_PROPS,
                    children: createElement(Button, {}, 'Map'),
                }),
                (box) => {
                    const frame = box.querySelector('[data-slot="kiosk"]')
                    const stops = [...(frame?.querySelectorAll<HTMLElement>('button, a, [tabindex]') ?? [])]
                    const places = stops.map((stop) => {
                        const piece = stop.closest('[data-slot^="kiosk-"]:not([data-slot="kiosk-head"])')
                        return piece?.getAttribute('data-slot')?.replace('kiosk-', '') ?? 'the frame'
                    })
                    // The frame adds no stop of its own, and its pieces stand in the order Tab walks them.
                    return places.join(' ') === 'actions stage aside foot' && stops.every((stop) => stop.tabIndex >= 0)
                        ? true
                        : `Tab stops at ${places.join(', ') || 'nothing'}`
                },
            ),
        'PageUp, PageDown': () => {
            // A page is the room less an eighth; the frame on an action, the aside in it, the aside when the frame fits, never in a field.
            const found = [
                kioskScrolls('PageDown', 'Leave'),
                kioskScrolls('PageDown', 'Sources'),
                kioskScrolls('PageDown', 'Leave', true),
                kioskScrolls('PageDown', 'search'),
                kioskScrolls('PageUp', 'Leave', false, 900),
            ].join(', ')
            return found === 'frame 700, aside 350, aside 350, nothing, frame 200' ? true : `PageDown and PageUp scrolled ${found}`
        },
        'Home, End': () => {
            const found = [
                kioskScrolls('End', 'Leave'),
                kioskScrolls('End', 'Sources'),
                kioskScrolls('End', 'search'),
                kioskScrolls('Home', 'Leave', false, 900),
            ].join(', ')
            return found === 'frame 2000, aside 1000, nothing, frame 0' ? true : `Home and End scrolled ${found}`
        },
    },
    more: () => {
        const { full, bare } = KIOSKS()
        const pieces = kioskPieces(full)
        const without = kioskPieces(bare)
        const wide = (element: El | undefined, read: Reader) => resolve([classesOf(element)], KIOSK_WIDE, read)
        const has = (element: El | undefined, name: string) => classesOf(element).split(/\s+/).includes(name)
        const rows = (element: El | undefined) => /(?:^|\s)grid-rows-\[minmax\(([\d.]+)rem,1fr\)(_auto)?\]/.exec(classesOf(element))
        return [
            check(
                'sizes.frame (16, 16 and 16 from a room 768 wide, the stage and the aside 16 apart too)',
                '16 16 16 | 16',
                `${[READ.pad, READ.pad, READ.gap].map((read) => wide(pieces.column, read)).join(' ')} | ${String(wide(pieces.body, READ.gap))}`,
            ),
            check(
                'states.rest (the frame as tall as its room on a column that grows to it; the aside beside the stage, as tall as it and scrolling by itself)',
                'h-full | beside | one row | scrolls by itself',
                [
                    has(pieces.frame, 'h-full') && has(pieces.column, 'grow') ? 'h-full' : 'its own height',
                    kioskAside() === undefined ? 'under' : 'beside',
                    has(pieces.body, '@3xl:grid-rows-[minmax(0,1fr)]') ? 'one row' : 'two rows',
                    has(pieces.aside, '@3xl:overflow-y-auto') && has(pieces.aside, 'min-h-0') ? 'scrolls by itself' : 'grows',
                ].join(' | '),
            ),
            check(
                'states.stacked (one column, the aside under the stage at its own height, the frame scrolling down and never sideways)',
                'one column | under at its own height | scrolls down | never sideways',
                [
                    has(pieces.body, 'grid-cols-1') ? 'one column' : 'columns',
                    rows(pieces.body)?.[2] === '_auto' ? 'under at its own height' : 'no row of its own',
                    has(pieces.frame, 'overflow-y-auto') ? 'scrolls down' : 'does not scroll',
                    has(pieces.frame, 'overflow-x-hidden') ? 'never sideways' : 'sideways',
                ].join(' | '),
            ),
            check(
                'states.stacked (the frame pads and spaces 12, the stage and the aside 12 apart)',
                '12 12 | 12',
                `${String(lengthOn(pieces.column, READ.pad))} ${String(lengthOn(pieces.column, READ.gap))} | ${String(lengthOn(pieces.body, READ.gap))}`,
            ),
            check(
                'states.rest (a region named by label, its title the heading cut to one line, its clock in tabular figures on one line)',
                'section Harbor wall | h1 truncate | tabular-nums whitespace-nowrap',
                [
                    `${String(pieces.frame?.tag)} ${String(pieces.frame?.attrs['aria-label'])}`,
                    `${String(pieces.title?.tag)} ${has(pieces.title, 'truncate') ? 'truncate' : 'wraps'}`,
                    ['tabular-nums', 'whitespace-nowrap'].filter((name) => has(pieces.clock, name)).join(' '),
                ].join(' | '),
            ),
            check(
                "states.rest (what is on the stage is laid over the stage's box and fills it; the head, the counters and the foot never shrink)",
                'absolute inset-0 | *:flex-1 | shrink-0 shrink-0 shrink-0',
                [
                    ['absolute', 'inset-0'].filter((name) => has(pieces.over, name)).join(' '),
                    has(pieces.over, '*:flex-1') ? '*:flex-1' : 'at its own height',
                    [pieces.head, pieces.figures, pieces.foot]
                        .map((element) => (has(element, 'shrink-0') ? 'shrink-0' : 'shrinks'))
                        .join(' '),
                ].join(' | '),
            ),
            check(
                'states.rest (the mark, the actions, the clock, the counters, the aside and the foot only with their options)',
                'none',
                (['mark', 'actions', 'clock', 'figures', 'aside', 'foot'] as const)
                    .filter((name) => without[name] !== undefined)
                    .join(' ') || 'none',
            ),
            check(
                'states.rest (the counters in as many equal columns as fit, each row filled to its ends)',
                'repeat(auto-fit, minmax(min(9rem, 100%), 1fr))',
                /grid-template-columns:\s*([^;]+)/.exec(pieces.figures?.attrs.style ?? '')?.[1],
            ),
            ...layoutChecks('kiosk', {
                // The frame is the container its pieces ask: `@3xl` is its own width, not the window's.
                wide: () =>
                    has(pieces.frame, '@container') && /(?:^|\s)@3xl:/.test(classesOf(pieces.column))
                        ? tailwind('container', '3xl')
                        : undefined,
                // The stage's row while stacked, and the body's least height beside the aside.
                stageMinHeight: () => {
                    const stacked = [rows(pieces.body), rows(without.body)].map((found) =>
                        found === null ? undefined : String(Number(found[1]) * 16),
                    )
                    const beside = wide(pieces.body, READ.minHeight)
                    return new Set([...stacked, beside]).size === 1 ? beside : `${stacked.join(' and ')} stacked, ${String(beside)} wide`
                },
                figureMinWidth: () => numberIn(pieces.figures?.attrs.style ?? '', /minmax\(min\(([\d.]+)rem,/, 'rem'),
                asideSm: () => kioskAside('sm'),
                // The default: no width named.
                asideMd: () =>
                    kioskAside() === kioskAside('md')
                        ? kioskAside()
                        : `${String(kioskAside())} by default, ${String(kioskAside('md'))} at md`,
                asideLg: () => kioskAside('lg'),
                headRowGap: () => lengthOn(pieces.head, lengthOf('gap-y-')),
            }),
        ]
    },
}

// Line badge, departure board and service notice

const LINE_BADGE = source('components/LineBadge.tsx')
const DEPARTURE_BOARD = source('components/DepartureBoard.tsx')

const CALL_STAGE = source('components/CallStage.tsx')
/** A filled stage takes focus, so the browser's own scrolling keys move its tiles. */
const callStageScrolls = (): true | string =>
    /tabIndex=\{fill \? 0 : undefined\}/.test(CALL_STAGE) && /overflow-y-auto/.test(CALL_STAGE)
        ? true
        : 'the filled stage does not take focus to scroll'

/** A stage of two people and a bar, held or filled, and its pieces: the stage, its scrolling box, the tiles' grid and the bar's room. */
function callStagePieces(fill = false) {
    const drawn = draw(CallStage, {
        fill,
        bar: createElement('span', {}, 'bar'),
        children: [createElement('span', { key: 'ada' }, 'ada'), createElement('span', { key: 'grace' }, 'grace')],
    })
    const scroll = drawn.find((element) => element.attrs['data-slot'] === 'call-stage-scroll')
    return {
        stage: drawn.find((element) => element.attrs['data-slot'] === 'call-stage'),
        scroll,
        tiles: drawn.find((element) => element.parent === scroll && /\bgrid\b/.test(classesOf(element))),
        bar: drawn.find((element) => element.attrs['data-slot'] === 'call-stage-bar'),
    }
}

const CALL_STAGE_ADAPTER: Adapter = {
    wordObjects: { CALL_STAGE_WORDS },
    complete: ['CALL_STAGE_WORDS'],
    words: { label: 'CALL_STAGE_WORDS.label' },
    options: {},
    size: (size, key) => {
        const pieces = callStagePieces()
        if (size === 'column') return skip("the least width is in the grid's track, a style: read in more")
        // The bar stands in the stage's padding, so its distance from the sides and the foot is the stage's own.
        if (size === 'bar') return pieceWhere(pieces.scroll)
        if (key === 'radius') return pieceWhere(pieces.stage)
        return pieceWhere(key === 'gap' ? pieces.tiles : pieces.scroll)
    },
    paint: (_, name, state) => {
        if (name !== 'container') return undefined
        if (state === 'focus') return pieceWhere(callStagePieces(true).scroll, ['focus-visible'])
        return pieceWhere(callStagePieces().stage)
    },
    effect: () => skip('the call stage states no effects'),
    keys: {
        'Tab (fill)': callStageScrolls,
        'ArrowUp, ArrowDown (the filled stage has focus)': callStageScrolls,
        'PageUp, PageDown, Space (the filled stage has focus)': callStageScrolls,
        'Home, End (the filled stage has focus)': callStageScrolls,
    },
    more: () => {
        const held = callStagePieces()
        const filled = callStagePieces(true)
        return [
            check(
                'sizes.column.width (the least width of a column, in the grid track)',
                '160',
                numberIn(held.tiles?.attrs.style ?? '', /minmax\(max\(min\(([\d.]+)rem/, 'rem'),
            ),
            check('sizes.bar.padY (12 between the last row and the bar)', '12', lengthOn(held.bar, lengthOf('pt-'))),
            check('sizes.bar.padY (12 above the foot while the tiles scroll)', '12', lengthOn(held.bar, lengthOf('bottom-'))),
            check('sizes.stage.radius (none with fill)', 'none', resolve([classesOf(filled.stage)], [], READ.radius) ?? 'none'),
            check('anatomy.container (the dark scheme in either scheme)', 'true', String(/(^|\s)dark(\s|$)/.test(classesOf(held.stage)))),
        ]
    },
}

/** A badge for line R10, drawn with the props given. */
const lineBadge = (props: Partial<Parameters<typeof LineBadge>[0]> = {}) => draw(LineBadge, { code: 'R10', ...props })[0]
const isLineSize = (size: string): size is 'sm' | 'md' | 'lg' => size === 'sm' || size === 'md' || size === 'lg'
const LINE_BADGE_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        hue: [
            ...(/export type LineHue = ([^\n]+)/.exec(LINE_BADGE)?.[1] ?? '')
                .split('|')
                .flatMap((one) => (/^\s*(\d)\s*$/.exec(one) ?? []).slice(1)),
            ...[...(/export type KindColor = ([^\n]+)/.exec(KIND_SOURCE)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
        ],
        size: [...(/export type LineBadgeSize = ([^\n]+)/.exec(LINE_BADGE)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
    },
    size: (size, key) => {
        if (!isLineSize(size)) return undefined
        if (key === 'text') return skip('the code at 500, a plain size at a weight of its own: checked under more')
        return pieceWhere(lineBadge({ size }))
    },
    paint: (_, name, state) => {
        if (state !== 'rest') return undefined
        if (name === 'none') return pieceWhere(lineBadge())
        const hue = /^hue-(.+)$/.exec(name)?.[1]
        if (hue === undefined) return undefined
        return pieceWhere(lineBadge({ hue: (/^\d$/.test(hue) ? Number(hue) : hue) as LineHue }))
    },
    effect: () => skip('the line badge states no effects'),
    keys: {},
    more: () => [
        ...(['sm', 'md', 'lg'] as const).map((size) => {
            const badge = lineBadge({ size })
            const where = pieceWhere(badge)
            const wanted = String(SPECS.get('line-badge')?.sizes?.[size]?.text)
            return check(`sizes.${size}.text (at 500)`, wanted, where === undefined ? undefined : roleOf(where, [], wanted, '500'))
        }),
        check('anatomy.container (its code at 500)', '500', resolve([classesOf(lineBadge())], [], READ.weight)),
    ],
}

/** A board of a departure on time, one cancelled, one in the critical tone and more left out, and its pieces. */
function departureBoardPieces(size: 'md' | 'lg' = 'md') {
    const drawn = draw(DepartureBoard, {
        size,
        clock: '12:04',
        more: 3,
        departures: [
            { id: 'one', time: '12:05', line: { code: 'R10', hue: 1 }, destination: 'Harbor', via: ['Juniper', 'Larkspur'], track: '2' },
            { id: 'two', time: '12:10', line: { code: 'R11', hue: 2 }, destination: 'Juniper', status: 'cancelled', note: 'Bus instead' },
            { id: 'three', time: '12:15', destination: 'Larkspur', status: 'changed', tone: 'critical', track: '4' },
        ],
    })
    const row = (id: number) => drawn.filter((element) => element.attrs['data-slot'] === 'departure')[id]
    const inRow = (index: number, found: (element: El) => boolean) => {
        const at = row(index)
        return at === undefined ? undefined : drawn.find((element) => within(element, at) && found(element))
    }
    const rows = drawn.find((element) => element.attrs['data-slot'] === 'departure-board-rows')
    return {
        board: drawn.find((element) => element.attrs['data-slot'] === 'departure-board'),
        grid: drawn.find((element) => element.parent?.attrs['data-slot'] === 'departure-board'),
        head: drawn.find((element) => element.attrs['data-slot'] === 'departure-board-head'),
        rows,
        row: row(0),
        time: inRow(0, (element) => element.parent === row(0) && element.tag === 'span'),
        via: inRow(
            0,
            (element) => element.text.startsWith(DEPARTURE_BOARD_WORDS.via) && /\btext-muted-foreground\b/.test(classesOf(element)),
        ),
        status: inRow(1, (element) => element.attrs['aria-hidden'] !== undefined && element.text === DEPARTURE_BOARD_WORDS.cancelled),
        statusCritical: inRow(2, (element) => element.attrs['aria-hidden'] !== undefined && element.text === DEPARTURE_BOARD_WORDS.changed),
        mark: inRow(1, (element) => element.attrs['data-slot'] === 'departure-mark'),
        markCritical: inRow(2, (element) => element.attrs['data-slot'] === 'departure-mark'),
        more: drawn.find((element) => element.attrs['data-slot'] === 'departure-board-more'),
        empty: draw(DepartureBoard, { departures: [] }).find((element) => element.tag === 'p'),
    }
}

const DEPARTURE_BOARD_ADAPTER: Adapter = {
    wordObjects: { DEPARTURE_BOARD_WORDS },
    complete: ['DEPARTURE_BOARD_WORDS'],
    words: {
        title: 'DEPARTURE_BOARD_WORDS.title',
        track: 'DEPARTURE_BOARD_WORDS.track',
        cancelled: 'DEPARTURE_BOARD_WORDS.cancelled',
        replaced: 'DEPARTURE_BOARD_WORDS.replaced',
        changed: 'DEPARTURE_BOARD_WORDS.changed',
        delayed: ['DEPARTURE_BOARD_WORDS.delayed', (said: (time: string) => string, fill) => said(String(fill.time))],
        via: 'DEPARTURE_BOARD_WORDS.via',
        empty: 'DEPARTURE_BOARD_WORDS.empty',
        more: ['DEPARTURE_BOARD_WORDS.more', (said: (count: number) => string, fill) => said(Number(fill.count))],
    },
    options: {
        size: [...(/export type DepartureBoardSize = ([^\n]+)/.exec(DEPARTURE_BOARD)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(
            (match) => match[1],
        ),
    },
    size: (size, key) => {
        if (size !== 'md' && size !== 'lg') return undefined
        const pieces = departureBoardPieces(size)
        return pieceWhere(key === 'gap' ? pieces.grid : key === 'text' ? pieces.time : pieces.row)
    },
    paint: (_, name, state) => {
        const pieces = departureBoardPieces()
        const critical = state === 'critical'
        switch (name) {
            case 'container':
                return pieceWhere(pieces.board)
            case 'head':
                return pieceWhere(pieces.head)
            case 'row':
                return pieceWhere(pieces.rows)
            case 'status':
                return pieceWhere(critical ? pieces.statusCritical : pieces.status)
            case 'mark':
                return pieceWhere(critical ? pieces.markCritical : pieces.mark)
            case 'via':
                return pieceWhere(pieces.via)
            case 'empty':
                return pieceWhere(pieces.empty)
            case 'more':
                return pieceWhere(pieces.more)
            default:
                return undefined
        }
    },
    effect: () => skip('the departure board states no effects'),
    keys: {},
    more: () => {
        const pieces = departureBoardPieces()
        return [check('states.critical (its mark pulsing)', 'true', String(/\banimate-live\b/.test(classesOf(pieces.markCritical))))]
    },
}

/** A notice of each kind, and its pieces: the mark, the folded times, a section's head and a link out. */
function serviceNoticePieces(kind: 'incident' | 'work' | 'planned' = 'planned') {
    const base = { title: 'Harbor – Juniper', kind, from: '12:00', to: '18:00', children: 'Closed.' }
    const folded = draw(ServiceNotice, base)
    const open = draw(ServiceNotice, {
        ...base,
        defaultOpen: true,
        stations: ['Harbor', 'Juniper'],
        links: [{ label: 'Trains', href: 'https://example.org/trains' }],
    })
    const notice = folded.find((element) => element.attrs['data-slot'] === 'service-notice')
    return {
        mark: folded.find((element) => element.parent === notice && element.attrs['aria-hidden'] !== undefined),
        times: folded.find((element) => element.attrs['data-slot'] === 'unfoldable-summary'),
        head: open.find((element) => element.tag === 'h3'),
        link: open.find((element) => element.tag === 'a'),
    }
}

const SERVICE_NOTICE_ADAPTER: Adapter = {
    wordObjects: { SERVICE_NOTICE_WORDS },
    complete: ['SERVICE_NOTICE_WORDS'],
    words: Object.fromEntries(Object.keys(SERVICE_NOTICE_WORDS).map((key) => [key, `SERVICE_NOTICE_WORDS.${key}`])),
    options: { kind: ['incident', 'work', 'planned'] },
    size: () => skip('the service notice has no sizes'),
    paint: (_, name, state) => {
        if (name === 'mark') {
            const pieces = serviceNoticePieces(state === 'incident' ? 'incident' : state === 'work' ? 'work' : 'planned')
            const where = pieceWhere(pieces.mark)
            return where === undefined ? undefined : { ...where, mark: markOf(pieces.mark) }
        }
        const pieces = serviceNoticePieces()
        if (name === 'link') return pieceWhere(pieces.link, state === 'hover' ? ['hover'] : [])
        return pieceWhere(name === 'times' ? pieces.times : name === 'head' ? pieces.head : undefined)
    },
    effect: () => skip('the service notice states no effects'),
    keys: {
        'Enter, Space (its row has focus)': () => {
            const row = draw(ServiceNotice, { title: 'Harbor – Juniper', kind: 'planned', children: 'Closed.' }).find(
                (element) => element.tag === 'button',
            )
            // A native button: a browser presses it on Enter and Space.
            return row === undefined ? 'its row is not a button' : true
        },
        Tab: () => {
            const drawn = draw(ServiceNotice, {
                title: 'Harbor – Juniper',
                kind: 'planned',
                defaultOpen: true,
                links: [{ label: 'Trains', href: 'https://example.org/trains' }],
            })
            const button = drawn.some((element) => element.tag === 'button')
            const link = drawn.some((element) => element.tag === 'a' && element.attrs.href === 'https://example.org/trains')
            return button && link ? true : 'its row is not a button, or its link not a link'
        },
    },
}

// Asset grid

const ASSETS: AssetGridProps['items'] = [
    { id: 'planks', name: 'Planks', kind: 'material' },
    { id: 'foghorn', name: 'foghorn', kind: 'audio' },
    { id: 'beam', name: 'beam.lua', kind: 'script' },
]

/** What an asset grid hears as `steps` run on its tiles: each choice, and each asset opened as `open <id>`. */
const assetGridHears = (steps: (tile: (id: string) => HTMLElement | null) => void, props: Partial<AssetGridProps> = {}) => {
    const said: string[] = []
    live(
        createElement(AssetGrid, {
            label: 'Harbor',
            items: ASSETS,
            onSelectedChange: (ids: string[]) => said.push(ids.join()),
            onOpen: (item) => said.push(`open ${item.id}`),
            ...props,
        }),
        (box) => steps((id) => box.querySelector<HTMLElement>(`[role="option"][data-id="${id}"]`)),
    )
    return said.join(' | ')
}
const tileClick = (tile: HTMLElement | null, init: MouseEventInit = {}) =>
    act(() => tile?.dispatchEvent(new MouseEvent('click', { bubbles: true, ...init })))
const tileKey = (tile: HTMLElement | null, key: string, init: KeyboardEventInit = {}) => {
    act(() => tile?.focus())
    press(tile, key, init)
}
const ASSET_GRID = source('components/AssetGrid.tsx')

/** A grid of the assets with planks chosen and a toolbar over it: its bar, grid, a tile, the chosen tile, a thumb and a name. */
function assetGridPieces() {
    const drawn = draw(AssetGrid, { label: 'Harbor', items: ASSETS, defaultSelected: ['planks'], toolbar: 'Kinds' })
    const tile = drawn.find((element) => element.attrs.role === 'option' && element.attrs['aria-selected'] === 'false')
    return {
        bar: bySlot(drawn, 'asset-bar'),
        grid: drawn.find((element) => element.attrs.role === 'listbox'),
        tile,
        chosen: drawn.find((element) => element.attrs.role === 'option' && element.attrs['aria-selected'] === 'true'),
        thumb: drawn.find((element) => element.tag === 'span' && element.parent === tile && classesOf(element).includes('aspect-square')),
        name: drawn.find((element) => element.tag === 'span' && element.parent === tile && element.text === 'foghorn'),
    }
}

const ASSET_GRID_ADAPTER: Adapter = {
    wordObjects: { ASSET_GRID_WORDS },
    complete: ['ASSET_GRID_WORDS'],
    words: {
        ...Object.fromEntries((['view', 'grid', 'list', 'name', 'kind', 'empty'] as const).map((key) => [key, `ASSET_GRID_WORDS.${key}`])),
        drag: ['ASSET_GRID_WORDS.drag', (said: (name: string) => string, fill) => said(String(fill.name))],
        ...Object.fromEntries(
            Object.keys(ASSET_GRID_WORDS.kinds).map((kind) => [
                `kinds.${kind}`,
                ['ASSET_GRID_WORDS.kinds', (said: Record<string, string>) => said[kind]] as WordSource,
            ]),
        ),
    },
    options: {
        view: [...(/export type AssetView = ([^\n]+)/.exec(ASSET_GRID)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
        defaultView: [...(/export type AssetView = ([^\n]+)/.exec(ASSET_GRID)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]),
    },
    size: (size, key) => {
        if (size !== 'md') return undefined
        const pieces = assetGridPieces()
        return pieceWhere(key === 'text' ? pieces.name : pieces.tile)
    },
    paint: (_, name, state) => {
        const pieces = assetGridPieces()
        const on = state.endsWith('hover') ? ['hover'] : []
        if (name === 'thumb') return pieceWhere(pieces.thumb)
        if (name === 'tile') return pieceWhere(state.startsWith('selected') ? pieces.chosen : pieces.tile, on)
        return undefined
    },
    effect: (state) => {
        const pieces = assetGridPieces()
        if (state === 'focus') return pieceWhere(pieces.tile, ['focus-visible'])
        if (state === 'dragging')
            return pieces.tile === undefined
                ? undefined
                : { layers: [classesOf(pieces.tile), literalAfter(ASSET_GRID, 'source.dragging && ')], on: [] }
        return undefined
    },
    more: () => {
        const pieces = assetGridPieces()
        return layoutChecks('asset-grid', {
            tileSize: () => String(ASSET_TILE_SIZE),
            gridGap: () => lengthOn(pieces.grid, READ.gap),
            barGap: () => {
                const gap = lengthOn(pieces.bar, READ.gap)
                return gap === lengthOn(pieces.bar, lengthOf('pb-')) ? gap : undefined
            },
            thumbRadius: () => resolve([classesOf(pieces.thumb)], [], READ.radius),
        })
    },
    keys: {
        Click: () =>
            assetGridHears((tile) => tileClick(tile('beam')), { defaultSelected: ['planks'] }) === 'beam'
                ? true
                : 'a press does not choose its tile alone',
        'Shift+Click': () => {
            const said = assetGridHears((tile) => {
                tileClick(tile('planks'))
                tileClick(tile('beam'), { shiftKey: true })
            })
            return said === 'planks | planks,foghorn,beam' ? true : `a press, then Shift with a press, chose ${said}`
        },
        'Mod+Click': () => {
            const said = assetGridHears((tile) => {
                tileClick(tile('planks'))
                tileClick(tile('beam'), { metaKey: true })
            })
            return said === 'planks | planks,beam' ? true : `a press, then Cmd with a press, chose ${said}`
        },
        DoubleClick: () =>
            assetGridHears((tile) => act(() => tile('foghorn')?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })))) ===
            'open foghorn'
                ? true
                : 'a double-click does not open its tile',
        'ArrowLeft, ArrowRight (a tile has focus)': () =>
            gridStep('ArrowRight', 0, 3, 3) === 1 && gridStep('ArrowLeft', 0, 3, 3) === 0 && /gridStep\(event\.key/.test(ASSET_GRID)
                ? true
                : 'the arrows do not move a tile',
        'ArrowUp, ArrowDown (a tile has focus)': () =>
            gridStep('ArrowDown', 1, 10, 4) === 5 && gridStep('ArrowUp', 1, 10, 4) === 1 ? true : 'Up and Down do not move a row',
        'Home, End (a tile has focus)': () => (gridStep('Home', 2, 3, 3) === 0 && gridStep('End', 0, 3, 3) === 2 ? true : 'no Home or End'),
        'Shift+ArrowLeft, Shift+ArrowRight, Shift+ArrowUp, Shift+ArrowDown, Shift+Home, Shift+End (a tile has focus)': () => {
            const said = assetGridHears((tile) => tileKey(tile('planks'), 'ArrowRight', { shiftKey: true }), {
                defaultSelected: ['planks'],
            })
            return said === 'planks,foghorn' ? true : `Shift with ArrowRight chose ${said}`
        },
        'Space (a tile has focus)': () => {
            const said = assetGridHears((tile) => tileKey(tile('foghorn'), ' '), { defaultSelected: ['planks'] })
            return said === 'planks,foghorn' ? true : `Space chose ${said}`
        },
        'Enter (a tile has focus)': () =>
            assetGridHears((tile) => tileKey(tile('planks'), 'Enter')) === 'open planks' ? true : 'Enter does not open',
        'Mod+A (a tile has focus)': () => {
            const said = assetGridHears((tile) => tileKey(tile('planks'), 'a', { metaKey: true }))
            return said === 'planks,foghorn,beam' ? true : `Cmd+A chose ${said}`
        },
    },
}

// Agenda, repeat field and series scope dialog

/** A sample's `YYYY-MM-DD` as that day's local midnight; the spec's own words are said of Thursday 3 December 2026. */
const sampleDay = (fill: Record<string, string | number>) => new Date(`${String(fill.date ?? '2026-12-03')}T00:00`)

/** An agenda of today and tomorrow, and its pieces: a day's head, today's date, and the empty line. */
function agendaPieces() {
    const today = new Date(2026, 10, 16)
    const drawn = draw(Agenda, {
        days: [today, new Date(2026, 10, 17)],
        now: new Date(2026, 10, 16, 9),
        emptyDays: 'show',
        events: [{ id: 'export', title: 'nightly-export', start: new Date(2026, 10, 16, 2), end: new Date(2026, 10, 16, 3) }],
    })
    const heads = drawn.filter((element) => element.tag === 'h3')
    return {
        head: heads[1],
        todayHead: heads[0],
        todayDate: drawn.find((element) => element.parent === heads[0] && element.tag === 'span'),
        empty: draw(Agenda, { days: [today], events: [] }).find((element) => element.tag === 'p'),
    }
}

const AGENDA_ADAPTER: Adapter = {
    wordObjects: { AGENDA_WORDS },
    complete: ['AGENDA_WORDS'],
    words: {
        day: ['AGENDA_WORDS.day', (said: (date: Date) => string, fill) => said(sampleDay(fill))],
        today: 'AGENDA_WORDS.today',
        tomorrow: 'AGENDA_WORDS.tomorrow',
        empty: 'AGENDA_WORDS.empty',
    },
    options: { emptyDays: ['hide', 'show'] },
    size: () => skip('the agenda has no sizes'),
    paint: (_, name, state) => {
        const pieces = agendaPieces()
        if (name === 'empty') return pieceWhere(pieces.empty)
        if (name !== 'head') return undefined
        if (state !== 'today') return pieceWhere(pieces.head)
        // Today's date wears the primary ink, in the head's own classes.
        return pieces.todayHead === undefined || pieces.todayDate === undefined
            ? undefined
            : { layers: [classesOf(pieces.todayHead), classesOf(pieces.todayDate)], on: [], around: ancestors(pieces.todayDate) }
    },
    effect: () => skip('the agenda states no effects'),
    keys: {
        Tab: () => {
            const day = new Date(2026, 10, 16)
            const drawn = draw(Agenda, {
                days: [day],
                events: [{ id: 'export', title: 'nightly-export', start: new Date(2026, 10, 16, 2), end: new Date(2026, 10, 16, 3) }],
                renderDetail: () => 'nightly-export',
            })
            // A native button: a browser reaches it with Tab and presses it on Enter and Space.
            return drawn.some((element) => element.tag === 'button') ? true : 'its events are not buttons'
        },
    },
}

/** A custom weekly rule: every two weeks on Monday and Thursday, ten times. */
const CUSTOM_RULE: RepeatRule = { frequency: 'weekly', interval: 2, weekdays: [1, 4], count: 10 }

const REPEAT_FIELD_ADAPTER: Adapter = {
    wordObjects: { REPEAT_FIELD_WORDS },
    complete: ['REPEAT_FIELD_WORDS'],
    words: {
        ...Object.fromEntries(Object.keys(REPEAT_FIELD_WORDS).map((key) => [key, `REPEAT_FIELD_WORDS.${key}`])),
        weekly: ['REPEAT_FIELD_WORDS.weekly', (said: (date: Date) => string, fill) => said(sampleDay(fill))],
        yearly: ['REPEAT_FIELD_WORDS.yearly', (said: (date: Date) => string, fill) => said(sampleDay(fill))],
        monthly: ['REPEAT_FIELD_WORDS.monthly', (said: (day: number) => string, fill) => said(Number(fill.day ?? 3))],
        weekday: ['REPEAT_FIELD_WORDS.weekday', (said: (day: number) => string, fill) => said(Number(fill.day ?? 1))],
        weekdayName: ['REPEAT_FIELD_WORDS.weekdayName', (said: (day: number) => string, fill) => said(Number(fill.day ?? 1))],
        days: ['REPEAT_FIELD_WORDS.days', (said: (count: number) => string, fill) => said(Number(fill.count))],
        weeks: ['REPEAT_FIELD_WORDS.weeks', (said: (count: number) => string, fill) => said(Number(fill.count))],
        months: ['REPEAT_FIELD_WORDS.months', (said: (count: number) => string, fill) => said(Number(fill.count))],
        years: ['REPEAT_FIELD_WORDS.years', (said: (count: number) => string, fill) => said(Number(fill.count))],
        endsCount: ['REPEAT_FIELD_WORDS.endsCount', (said: (count: number) => string, fill) => said(Number(fill.count ?? 2))],
        endsUntil: ['REPEAT_FIELD_WORDS.endsUntil', (said: (day: string) => string, fill) => said(String(fill.day ?? 'March 3, 2027'))],
        lastDay: [
            'REPEAT_FIELD_WORDS.lastDay',
            (said: (date: Date) => string, fill) => said(sampleDay({ date: String(fill.date ?? '2027-03-03') })),
        ],
        withEnd: [
            'REPEAT_FIELD_WORDS.withEnd',
            (said: (line: string, end: string) => string, fill) =>
                fill.line === undefined
                    ? said('Every 2 weeks on Monday and Thursday', '10 times')
                    : said(String(fill.line), String(fill.end)),
        ],
        describe: [
            'REPEAT_FIELD_WORDS.describe',
            (said: RepeatFieldWords['describe'], fill) =>
                fill.frequency === undefined
                    ? sayRepeat(
                          { ...REPEAT_FIELD_WORDS, describe: said, withEnd: (line) => line },
                          CUSTOM_RULE,
                          sampleDay({ date: '2026-12-03' }),
                      )
                    : said(
                          String(fill.frequency) as RepeatFrequency | 'weekdays',
                          Number(fill.every),
                          String(fill.days ?? ''),
                          sampleDay({ date: String(fill.date ?? '2026-12-03') }),
                          Number(fill.day ?? 3),
                      ),
        ],
    },
    options: { weekStartsOn: ['0', '1'] },
    size: () => skip('the repeat field has no sizes'),
    paint: (_, name, state) => {
        const drawn = draw(RepeatField, { id: 'repeat', value: CUSTOM_RULE, onValueChange: () => undefined, first: new Date(2026, 11, 3) })
        if (name === 'summary') return pieceWhere(drawn.find((element) => element.tag === 'p' && element.attrs['aria-live'] === 'polite'))
        if (name !== 'weekdays') return undefined
        return pieceWhere(
            drawn.find((element) => element.tag === 'button' && element.attrs['aria-pressed'] === (state === 'pressed' ? 'true' : 'false')),
        )
    },
    effect: () => skip('the repeat field states no effects'),
    keys: {
        Tab: () => {
            const drawn = draw(RepeatField, {
                id: 'repeat',
                value: CUSTOM_RULE,
                onValueChange: () => undefined,
                first: new Date(2026, 11, 3),
            })
            const toggles = drawn.filter((element) => element.tag === 'button' && element.attrs['aria-pressed'] !== undefined)
            return toggles.length === 7 ? true : `${String(toggles.length)} weekday toggles, not 7`
        },
        'Enter, Space (a weekday toggle has focus)': () => {
            const drawn = draw(RepeatField, {
                id: 'repeat',
                value: CUSTOM_RULE,
                onValueChange: () => undefined,
                first: new Date(2026, 11, 3),
            })
            // Native buttons: a browser presses them on Enter and Space.
            return drawn.some((element) => element.tag === 'button' && element.attrs['aria-pressed'] === 'true')
                ? true
                : 'no weekday toggle is a pressed button'
        },
    },
    more: () => {
        const drawn = draw(RepeatField, { id: 'repeat', value: CUSTOM_RULE, onValueChange: () => undefined, first: new Date(2026, 11, 3) })
        const field = drawn.find((element) => element.attrs['data-slot'] === 'repeat-field')
        const toggle = drawn.find((element) => element.tag === 'button' && element.attrs['aria-pressed'] !== undefined)
        const group = drawn.find((element) => element.attrs.role === 'group')
        return layoutChecks('repeat-field', {
            gap: () => lengthOn(field, READ.gap),
            toggle: () => lengthOn(toggle, READ.square),
            toggleGap: () => lengthOn(group, READ.gap),
        })
    },
}

const SERIES_SCOPE_DIALOG_ADAPTER: Adapter = {
    wordObjects: { SERIES_SCOPE_DIALOG_WORDS },
    complete: ['SERIES_SCOPE_DIALOG_WORDS'],
    words: {
        ...Object.fromEntries(Object.keys(SERIES_SCOPE_DIALOG_WORDS).map((key) => [key, `SERIES_SCOPE_DIALOG_WORDS.${key}`])),
        title: [
            'SERIES_SCOPE_DIALOG_WORDS.title',
            (said: (action: SeriesAction, event: string) => string, fill) => said('change', String(fill.event)),
        ],
        titleDelete: [
            'SERIES_SCOPE_DIALOG_WORDS.title',
            (said: (action: SeriesAction, event: string) => string, fill) => said('delete', String(fill.event)),
        ],
    },
    options: { action: ['change', 'delete'], defaultScope: ['this', 'following', 'all'] },
    size: () => skip('the series scope dialog has no sizes'),
    paint: () => skip('the series scope dialog paints nothing of its own'),
    effect: () => skip('the series scope dialog states no effects'),
    keys: {
        'ArrowDown, ArrowUp (the choices have focus)': skip(
            "Base UI's radio group moves its choice on the arrows in a browser; the server draws the dialog closed",
        ),
        'Enter (the choices have focus, in a change)': () =>
            /action !== 'change' \|\| press\.key !== 'Enter'[^}]*onSelect\(scope\)/s.test(
                source('components/calendar/SeriesScopeDialog.tsx'),
            )
                ? true
                : 'Enter on a choice does not confirm a change alone',
        Escape: skip("Base UI's dialog closes on Escape in a browser; the server draws it closed"),
    },
}

// Component section

/** A component section drawn in the page: what `look` reads of it, the folds and turns it heard said as `open`/`shut` and `on`/`off`. */
const liveSection = <T>(props: Partial<ComponentSectionProps>, look: (box: HTMLElement, said: string[]) => T) => {
    const said: string[] = []
    return live(
        createElement(ComponentSection, {
            title: 'Audio source',
            onOpenChange: (open: boolean) => said.push(open ? 'open' : 'shut'),
            onEnabledChange: (on: boolean) => said.push(on ? 'on' : 'off'),
            defaultEnabled: true,
            children: createElement('p', {}, 'foghorn'),
            ...props,
        }),
        (box) => look(box, said),
    )
}

/** An open component section with a box, an icon and a menu, and its pieces. */
function componentSectionPieces(props: Partial<ComponentSectionProps> = {}) {
    const drawn = draw(ComponentSection, {
        title: 'Audio source',
        icon: createElement(Eye),
        defaultEnabled: true,
        menu: [{ id: 'reset', label: 'Reset', onSelect: () => undefined }],
        children: createElement('p', {}, 'foghorn'),
        ...props,
    })
    const section = bySlot(drawn, 'component-section')
    const chevron = drawn.find((element) => element.tag === 'button' && element.attrs['aria-expanded'] !== undefined)
    return {
        drawn,
        section,
        header: chevron?.parent,
        chevron,
        icon: drawn.find(
            (element) => element.tag === 'span' && element.attrs['aria-hidden'] === 'true' && element.parent === chevron?.parent,
        ),
        title: drawn.find((element) => element.tag === 'span' && element.text === 'Audio source'),
        body: drawn.find((element) => element.parent === section && element !== chevron?.parent),
    }
}

const COMPONENT_SECTION_ADAPTER: Adapter = {
    wordObjects: { COMPONENT_SECTION_WORDS },
    complete: ['COMPONENT_SECTION_WORDS'],
    words: { menu: 'COMPONENT_SECTION_WORDS.menu', enabled: 'COMPONENT_SECTION_WORDS.enabled' },
    options: {},
    size: (size, key) => {
        const pieces = componentSectionPieces()
        switch (size) {
            case 'header':
                return pieceWhere(pieces.header)
            case 'chevron':
                return pieceWhere(key === 'icon' ? iconOf(pieces.drawn, pieces.chevron) : pieces.chevron)
            case 'icon':
                // The app's icon, sized by the span that holds it.
                return pieceWhere(pieces.icon, ['[&_svg]'])
            case 'body':
                if (key === 'padY') return skip('6 over and 8 under: checked under more')
                return pieceWhere(pieces.body)
            default:
                return undefined
        }
    },
    paint: (_, name, state) => {
        const pieces = state === 'off' ? componentSectionPieces({ defaultEnabled: false }) : componentSectionPieces()
        const on = state === 'focus' ? ['focus-visible'] : []
        const element =
            name === 'header'
                ? pieces.header
                : name === 'chevron'
                  ? pieces.chevron
                  : name === 'icon'
                    ? pieces.icon
                    : name === 'title'
                      ? pieces.title
                      : name === 'section'
                        ? pieces.section
                        : undefined
        return pieceWhere(element, on)
    },
    effect: () => skip('it states no effects'),
    more: () => {
        const { body } = componentSectionPieces()
        return [
            check('sizes.body.padY (over)', '6', lengthOn(body, lengthOf('pt-'))),
            check('sizes.body.padY (under)', '8', lengthOn(body, lengthOf('pb-'))),
        ]
    },
    keys: {
        'Click (on the header)': () =>
            liveSection({}, (box, said) => {
                const title = [...box.querySelectorAll('span')].find((span) => span.textContent === 'Audio source')
                act(() => title?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
                act(() => box.querySelector('[role="checkbox"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
                return said.join(' ') === 'shut off' ? true : `a press on the title, then on the box, said ${said.join(' ')}`
            }),
        'Enter, Space (the chevron has focus)': () =>
            liveSection({}, (box) => {
                const chevron = box.querySelector('button[aria-expanded]')
                return chevron?.tagName === 'BUTTON' && chevron.getAttribute('aria-expanded') === 'true'
                    ? true
                    : 'the chevron is not a button that says whether the body shows'
            }),
        'Space (the box has focus)': () =>
            liveSection({}, (box) => {
                const tick = box.querySelector('[role="checkbox"]')
                return tick?.getAttribute('aria-label') === COMPONENT_SECTION_WORDS.enabled && tick.getAttribute('aria-checked') === 'true'
                    ? true
                    : 'the box is not a checkbox named by the enabled word'
            }),
    },
}

// Swatch picker

const SWATCHES: SwatchPickerProps['options'] = [
    { value: 'dusk', label: 'Dusk', image: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' },
    { value: 'clear', label: 'Clear', image: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' },
    { value: 'night', label: 'Night', image: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' },
]
const oneRadioGroup = (radios: HTMLElement[]) =>
    radios.length === SWATCHES.length &&
    new Set(radios.map((radio) => radio.closest('[role="radiogroup"]'))).size === 1 &&
    radios[0].closest('[role="radiogroup"]') !== null
const SWATCH_PICKER = source('components/SwatchPicker.shared.ts')

const liveSwatches = <T>(look: (radios: HTMLElement[], said: string[]) => T) => {
    const said: string[] = []
    return live(
        createElement(SwatchPicker, { label: 'Sky', options: SWATCHES, defaultValue: 'dusk', onValueChange: (value) => said.push(value) }),
        (box) => look([...box.querySelectorAll<HTMLElement>('[role="radio"]')], said),
    )
}

/** A swatch picker at a size with dusk chosen, and its pieces: the grid, a tile not chosen, the chosen tile, and each tile's image. */
function swatchPieces(size: 'sm' | 'md' | 'lg' = 'md', disabled = false) {
    const drawn = draw(SwatchPicker, { label: 'Sky', options: SWATCHES, defaultValue: 'dusk', size, disabled })
    const tiles = drawn.filter((element) => element.attrs['data-slot'] === 'swatch')
    const chosen = tiles.find((tile) => tile.attrs['aria-checked'] === 'true')
    const other = tiles.find((tile) => tile.attrs['aria-checked'] !== 'true')
    const imageOf = (tile: El | undefined) => drawn.find((element) => element.parent === tile && element.tag === 'span')
    return {
        grid: drawn.find((element) => element.attrs['data-slot'] === 'swatch-picker'),
        tile: other,
        chosen,
        image: imageOf(other),
        chosenImage: imageOf(chosen),
    }
}

const SWATCH_ON: Record<string, string[]> = { rest: [], hover: ['hover'], focus: ['focus-visible'], chosen: [] }

const SWATCH_PICKER_ADAPTER: Adapter = {
    wordObjects: {},
    complete: [],
    words: {},
    options: {
        size: [...(/export type SwatchPickerSize = ([^\n]+)/.exec(SWATCH_PICKER)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(
            (match) => match[1],
        ),
    },
    size: (size, key) => {
        if (size !== 'sm' && size !== 'md' && size !== 'lg') return undefined
        // The least width is the grid's column (checked under more).
        if (key === 'width') return skip("a grid column's least width, read from its template under more")
        return pieceWhere(swatchPieces(size).tile)
    },
    paint: (_, name, state) => {
        const on = SWATCH_ON[state]
        if (on === undefined) return undefined
        const pieces = swatchPieces()
        const chosen = state === 'chosen'
        if (name === 'tile') return pieceWhere(chosen ? pieces.chosen : pieces.tile, on)
        if (name === 'image') return pieceWhere(chosen ? pieces.chosenImage : pieces.image, on)
        return undefined
    },
    effect: (state) => {
        if (state !== 'disabled') return undefined
        // The grid fades every tile; each tile takes the cursor.
        const { grid, tile } = swatchPieces('md', true)
        return tile === undefined
            ? undefined
            : { layers: [classesOf(grid), classesOf(tile)], on: ['data-disabled'], around: ancestors(tile) }
    },
    more: () => {
        const pieces = swatchPieces()
        return [
            ...(['sm', 'md', 'lg'] as const).map((size) =>
                check(
                    `sizes.${size}.width (the grid's least column)`,
                    String(SPECS.get('swatch-picker')?.sizes?.[size]?.width),
                    numberIn(classesOf(swatchPieces(size).grid), /minmax\(--spacing\((\d+(?:\.\d+)?)\),1fr\)/, 'step'),
                ),
            ),
            ...layoutChecks('swatch-picker', {
                gridGap: () => lengthOn(pieces.grid, READ.gap),
                imageRadius: () => resolve([classesOf(pieces.image)], [], READ.radius),
            }),
            check('pieces.tile.chosen.weight (the name at 450)', '450', resolve([classesOf(pieces.chosen)], [], READ.weight)),
        ]
    },
    keys: {
        Tab: () =>
            liveSwatches((radios) =>
                radios.map((radio) => radio.tabIndex).join() === '0,-1,-1'
                    ? true
                    : `the tiles' tab stops are ${radios.map((radio) => radio.tabIndex).join()}`,
            ),
        // Base UI's radio group moves along its radios and chooses with the arrow keys; happy-dom lays nothing out, so the group is read.
        'ArrowRight, ArrowDown (a tile has focus)': () =>
            liveSwatches((radios) => (oneRadioGroup(radios) ? true : 'the tiles are not radios of one group')),
        'ArrowLeft, ArrowUp (a tile has focus)': () =>
            liveSwatches((radios) => (oneRadioGroup(radios) ? true : 'the tiles are not radios of one group')),
        Click: () =>
            liveSwatches((radios, said) => {
                act(() => radios[2].click())
                return said.join() === 'night' ? true : `a press chose ${said.join()}`
            }),
    },
}

// Reference field

const COOKIE = { id: 'beam-cookie', label: 'beam_cookie', kind: 'texture' }

const REFERENCE_FIELD = source('components/ReferenceField.tsx')

/** A reference field at a size pointing at the cookie, with its kind's icon, and its pieces: the field, the icon, the clear and pick buttons. */
function referencePieces(size: 'xs' | 'sm' | 'md' = 'md', disabled = false) {
    const drawn = draw(ReferenceField, { defaultValue: COOKIE, size, disabled, renderIcon: () => createElement('svg') })
    const field = drawn.find((element) => element.attrs['data-slot'] === 'reference-field')
    return {
        field,
        icon: drawn.find((element) => element.parent === field && element.attrs['aria-hidden'] !== undefined && element.tag === 'span'),
        clear: byLabel(drawn, REFERENCE_FIELD_WORDS.clear),
        pick: byLabel(drawn, REFERENCE_FIELD_WORDS.pick),
    }
}

/** The start's inset of a field's classes read as the padX the spec gives (8 in at the start); its end is checked under more. */
const startPad = (classes: string) =>
    classes
        .split(/\s+/)
        .filter((token) => utility(token).name.startsWith('pl-'))
        .map((token) => token.replace(/\bpl-/, 'px-'))
        .join(' ')

const REFERENCE_FIELD_ADAPTER: Adapter = {
    wordObjects: { REFERENCE_FIELD_WORDS, ASYNC_SELECT_WORDS },
    complete: ['REFERENCE_FIELD_WORDS'],
    words: {
        none: 'REFERENCE_FIELD_WORDS.none',
        pick: 'REFERENCE_FIELD_WORDS.pick',
        clear: 'REFERENCE_FIELD_WORDS.clear',
        drop: ['REFERENCE_FIELD_WORDS.drop', (said: (item: string) => string, fill) => said(String(fill.item))],
        // The search's lines are the AsyncSelect's own words, which the field searches through.
        loading: 'ASYNC_SELECT_WORDS.loading',
        loadingMore: 'ASYNC_SELECT_WORDS.loadingMore',
        empty: 'ASYNC_SELECT_WORDS.empty',
        failed: 'ASYNC_SELECT_WORDS.failed',
        retry: 'ASYNC_SELECT_WORDS.retry',
    },
    options: { size: FIELD_SIZES },
    more: () => [
        check('options.size.default', 'md', /size = '(\w+)'/.exec(REFERENCE_FIELD)?.[1]),
        ...(['xs', 'sm', 'md'] as const).map((size) =>
            check(`sizes.${size}.padX (at the end)`, size === 'xs' ? '1' : '2', lengthOn(referencePieces(size).field, lengthOf('pr-'))),
        ),
        check(
            'sizes.pick (the clear and pick buttons 16 square at xs)',
            '16',
            resolve([classesOf(referencePieces('xs').field)], ['[&>button]'], READ.square),
        ),
        check('sizes.pick (the clear button as the pick button)', 'density.control-xs', lengthOn(referencePieces().clear, READ.square)),
        check(
            'pieces.field.dropOver (the edge dashed)',
            'true',
            String(/\bborder-dashed\b/.test(literalAfter(REFERENCE_FIELD, 'coming !== null && '))),
        ),
    ],
    size: (size, key) => {
        if (size === 'pick') {
            const { pick } = referencePieces()
            return pieceWhere(pick, key === 'icon' ? ['[&_svg]'] : [])
        }
        if (size !== 'xs' && size !== 'sm' && size !== 'md') return undefined
        const { field, icon } = referencePieces(size)
        if (key === 'icon') return pieceWhere(icon, ['[&_svg]'])
        if (field === undefined) return undefined
        return { layers: [key === 'padX' ? startPad(classesOf(field)) : classesOf(field)], on: [], around: ancestors(field) }
    },
    paint: (_, name, state) => {
        const pieces = referencePieces()
        if (name === 'field') {
            if (pieces.field === undefined) return undefined
            if (state === 'rest') return pieceWhere(pieces.field)
            if (state === 'disabled') return pieceWhere(referencePieces('md', true).field)
            // The drop's look is drawn only while a drag is over the field, inside a drag area.
            if (state === 'dropOver')
                return { layers: [classesOf(pieces.field), literalAfter(REFERENCE_FIELD, 'coming !== null && ')], on: [], around: [] }
            return undefined
        }
        if (name === 'icon') return state === 'rest' ? pieceWhere(pieces.icon) : undefined
        const button = name === 'clear' ? pieces.clear : name === 'pick' ? pieces.pick : undefined
        if (state === 'rest') return pieceWhere(button)
        if (state === 'hover') return pieceWhere(button, ['hover'])
        if (state === 'focus') return pieceWhere(button, ['focus-visible'])
        return undefined
    },
    effect: (state) => (state === 'disabled' ? pieceWhere(referencePieces('md', true).field) : undefined),
    keys: {
        'Enter, Space (the pick button has focus)': () => {
            const pick = draw(ReferenceField, { defaultValue: COOKIE }).find(
                (element) => element.attrs['aria-label'] === REFERENCE_FIELD_WORDS.pick,
            )
            return pick?.tag === 'button' && pick.attrs['aria-haspopup'] !== undefined
                ? true
                : 'the pick button is not a button that opens a list'
        },
        'Enter, Space (the clear button has focus)': () => {
            const told: string[] = []
            return live(
                createElement(ReferenceField, { defaultValue: COOKIE, onValueChange: (value) => told.push(String(value?.id ?? null)) }),
                (box) => {
                    const clear = box.querySelector<HTMLButtonElement>(`button[aria-label="${REFERENCE_FIELD_WORDS.clear}"]`)
                    act(() => clear?.click())
                    return clear?.tagName === 'BUTTON' && told.join() === 'null' ? true : `the clear button said ${told.join()}`
                },
            )
        },
    },
}

const SCHEMA_FORM = source('components/schema/SchemaForm.tsx')
const FIELD_SOURCE = source('components/Field.tsx')

/** A schema form over a job's name (with a description), its retries and its owner, an object, in a layout. */
function SchemaFormDrawn({ layout }: { layout: 'grid' | 'inline' }) {
    const form = useSchemaForm(
        {
            type: 'object',
            properties: {
                name: { type: 'string', title: 'Name', description: 'What the job is called' },
                retries: { type: 'integer' },
                owner: { type: 'object', title: 'Owner', properties: { email: { type: 'string' } } },
            },
            required: ['name'],
        },
        { initial: { name: 'nightly-export', retries: 2, owner: { email: 'ada@example.org' } } },
    )
    return createElement(SchemaForm, { form, marks: false, layout })
}

/** A schema form's pieces in a layout: the form, the grid, the object's box, the name's label, its help and its input. */
function schemaFormPieces(layout: 'grid' | 'inline' = 'grid') {
    const drawn = draw(SchemaFormDrawn, { layout })
    return {
        form: drawn[0],
        grid: drawn.find((element) => /\bgrid\b/.test(classesOf(element)) && /@lg:grid-cols-2/.test(classesOf(element))),
        section: drawn.find((element) => element.tag === 'fieldset'),
        label: drawn.find((element) => element.tag === 'label' && element.text.startsWith('Name')),
        help: drawn.find((element) => element.tag === 'p' && element.text === 'What the job is called')?.parent,
        input: drawn.find((element) => element.tag === 'input' && element.attrs.value === 'nightly-export'),
    }
}

const SCHEMA_FORM_ADAPTER: Adapter = {
    wordObjects: { SCHEMA_FORM_WORDS },
    complete: [],
    words: {
        use: ['SCHEMA_FORM_WORDS.use', (said: (fix: string) => string, fill) => said(String(fill.fix))],
        add: 'SCHEMA_FORM_WORDS.add',
        remove: 'SCHEMA_FORM_WORDS.remove',
        choose: 'SCHEMA_FORM_WORDS.choose',
        none: 'SCHEMA_FORM_WORDS.none',
        notJson: 'SCHEMA_FORM_WORDS.notJson',
        item: ['SCHEMA_FORM_WORDS.item', (said: (place: number) => string, fill) => said(Number(fill.place))],
        itemAction: [
            'SCHEMA_FORM_WORDS.itemAction',
            (said: (action: string, item: string) => string, fill) => said(String(fill.action), String(fill.item)),
        ],
        moveUp: 'SCHEMA_FORM_WORDS.moveUp',
        moveDown: 'SCHEMA_FORM_WORDS.moveDown',
        first: 'SCHEMA_FORM_WORDS.first',
        last: 'SCHEMA_FORM_WORDS.last',
        required: 'SCHEMA_FORM_WORDS.required',
        fallback: ['SCHEMA_FORM_WORDS.fallback', (said: (value: string) => string, fill) => said(String(fill.value))],
        default: 'SCHEMA_FORM_WORDS.default',
        key: 'SCHEMA_FORM_WORDS.key',
        value: 'SCHEMA_FORM_WORDS.value',
        mapKey: [
            'SCHEMA_FORM_WORDS.mapKey',
            (said: (field: string, row: number) => string, fill) => said(String(fill.field), fill.row as number),
        ],
        mapValue: [
            'SCHEMA_FORM_WORDS.mapValue',
            (said: (field: string, row: number) => string, fill) => said(String(fill.field), fill.row as number),
        ],
        removeEntry: [
            'SCHEMA_FORM_WORDS.removeEntry',
            (said: (field: string, key: string) => string, fill) => said(String(fill.field), String(fill.key)),
        ],
        removeRow: [
            'SCHEMA_FORM_WORDS.removeRow',
            (said: (field: string, row: number) => string, fill) => said(String(fill.field), fill.row as number),
        ],
        useDefault: ['SCHEMA_FORM_WORDS.useDefault', (said: (value: string) => string, fill) => said(String(fill.value))],
        repeatedKey: 'SCHEMA_FORM_WORDS.repeatedKey',
        more: ['SCHEMA_FORM_WORDS.more', (said: (count: number) => string, fill) => said(Number(fill.count))],
        fewer: 'SCHEMA_FORM_WORDS.fewer',
        marks: 'SCHEMA_FORM_WORDS.marks',
    },
    options: { layout: unionOf(SCHEMA_FORM, 'SchemaFormLayout'), requiredMark: unionOf(FIELD_SOURCE, 'RequiredMark') },
    size: (size, key) => {
        if (size !== 'row') return undefined
        // Its text from md up: below it every input's is 16, as a phone needs.
        return pieceWhere(schemaFormPieces('inline').input, key === 'text' ? ['md'] : [])
    },
    paint: (_, name, state) => {
        if (state !== 'rest') return undefined
        const pieces = schemaFormPieces()
        return pieceWhere(name === 'section' ? pieces.section : name === 'label' ? pieces.label : name === 'help' ? pieces.help : undefined)
    },
    effect: () => skip('the schema form states no effects'),
    keys: {},
    more: () => {
        const grid = schemaFormPieces()
        const inline = schemaFormPieces('inline')
        return layoutChecks('schema-form', {
            gridRowGap: () => lengthOn(grid.grid, lengthOf('gap-y-')),
            gridColumnGap: () => lengthOn(grid.grid, READ.gapX),
            // Tailwind's @lg container is 32rem.
            twoColumnsFrom: () => (/(?:^|\s)@lg:grid-cols-2(?:\s|$)/.test(classesOf(grid.grid)) ? '512' : classesOf(grid.grid)),
            formGap: () => lengthOn(grid.form, READ.gap),
            inlineFormGap: () => lengthOn(inline.form, READ.gap),
            objectPad: () => lengthOn(grid.section, READ.pad),
        })
    },
}

const ADAPTERS: Record<string, Adapter> = {
    'schema-form': SCHEMA_FORM_ADAPTER,
    'component-section': COMPONENT_SECTION_ADAPTER,
    'swatch-picker': SWATCH_PICKER_ADAPTER,
    'reference-field': REFERENCE_FIELD_ADAPTER,
    agenda: AGENDA_ADAPTER,
    'repeat-field': REPEAT_FIELD_ADAPTER,
    'series-scope-dialog': SERIES_SCOPE_DIALOG_ADAPTER,
    button: BUTTON_ADAPTER,
    'text-field': TEXT_FIELD_ADAPTER,
    table: TABLE_ADAPTER,
    rail: RAIL_ADAPTER,
    'top-bar': TOP_BAR_ADAPTER,
    'status-line': STATUS_LINE_ADAPTER,
    'page-header': PAGE_HEADER_ADAPTER,
    section: SECTION_ADAPTER,
    'page-state': PAGE_STATE_ADAPTER,
    select: SELECT_ADAPTER,
    'dropdown-menu': DROPDOWN_MENU_ADAPTER,
    toast: TOAST_ADAPTER,
    tooltip: TOOLTIP_ADAPTER,
    dialog: DIALOG_ADAPTER,
    'settings-dialog': SETTINGS_DIALOG_ADAPTER,
    'command-palette': COMMAND_PALETTE_ADAPTER,
    shell: SHELL_ADAPTER,
    'run-timeline': RUN_TIMELINE_ADAPTER,
    'clip-timeline': CLIP_TIMELINE_ADAPTER,
    'emoji-picker': EMOJI_PICKER_ADAPTER,
    'reaction-bar': REACTION_BAR_ADAPTER,
    composer: COMPOSER_ADAPTER,
    'message-composer': MESSAGE_COMPOSER_ADAPTER,
    'call-bar': CALL_BAR_ADAPTER,
    'call-tile': CALL_TILE_ADAPTER,
    'call-stage': CALL_STAGE_ADAPTER,
    letter: LETTER_ADAPTER,
    'detail-pane': DETAIL_PANE_ADAPTER,
    'board-item-panel': BOARD_ITEM_PANEL_ADAPTER,
    chart: CHART_ADAPTER,
    'dashboard-panel': DASHBOARD_PANEL_ADAPTER,
    'stat-panel': STAT_PANEL_ADAPTER,
    'time-series-panel': TIME_SERIES_PANEL_ADAPTER,
    'dashboard-grid': DASHBOARD_GRID_ADAPTER,
    'dashboard-row': DASHBOARD_ROW_ADAPTER,
    'dashboard-arrange': DASHBOARD_ARRANGE_ADAPTER,
    'variables-bar': VARIABLES_BAR_ADAPTER,
    'time-range-picker': TIME_RANGE_PICKER_ADAPTER,
    'refresh-control': REFRESH_ADAPTER,
    'gauge-panel': GAUGE_PANEL_ADAPTER,
    'bar-gauge': BAR_GAUGE_ADAPTER,
    'heatmap-panel': HEATMAP_PANEL_ADAPTER,
    'code-editor': CODE_EDITOR_ADAPTER,
    'date-field': DATE_FIELD_ADAPTER,
    banner: BANNER_ADAPTER,
    board: BOARD_ADAPTER,
    problem: PROBLEM_ADAPTER,
    'side-panel': SIDE_PANEL_ADAPTER,
    'pane-tabs': PANE_TABS_ADAPTER,
    'dock-layout': DOCK_LAYOUT_ADAPTER,
    'scene-canvas': SCENE_CANVAS_ADAPTER,
    'viewport-overlay': VIEWPORT_OVERLAY_ADAPTER,
    'axis-gizmo': AXIS_GIZMO_ADAPTER,
    'transform-tools': TRANSFORM_TOOLS_ADAPTER,
    'transform-space': TRANSFORM_SPACE_ADAPTER,
    'json-tree': JSON_TREE_ADAPTER,
    'secret-field': SECRET_FIELD_ADAPTER,
    'yes-no-field': YES_NO_FIELD_ADAPTER,
    segmented: SEGMENTED_ADAPTER,
    'time-field': TIME_FIELD_ADAPTER,
    'computed-field': COMPUTED_FIELD_ADAPTER,
    'repeated-group': REPEATED_GROUP_ADAPTER,
    'period-picker': PERIOD_PICKER_ADAPTER,
    'tree-select': TREE_SELECT_ADAPTER,
    tree: TREE_ADAPTER,
    prompt: PROMPT_ADAPTER,
    'group-label': GROUP_LABEL_ADAPTER,
    unfoldable: UNFOLDABLE_ADAPTER,
    'choice-list': CHOICE_LIST_ADAPTER,
    'checkbox-field': CHECKBOX_FIELD_ADAPTER,
    'switch-field': SWITCH_FIELD_ADAPTER,
    badge: BADGE_ADAPTER,
    chip: CHIP_ADAPTER,
    'filter-chip': FILTER_CHIP_ADAPTER,
    'filter-bar': FILTER_BAR_ADAPTER,
    stat: STAT_ADAPTER,
    'description-list': DESCRIPTION_LIST_ADAPTER,
    'api-link': API_LINK_ADAPTER,
    'issue-count': ISSUE_COUNT_ADAPTER,
    'server-menu': SERVER_MENU_ADAPTER,
    'item-card': ITEM_CARD_ADAPTER,
    'sortable-grid': SORTABLE_GRID_ADAPTER,
    'markdown-view': MARKDOWN_VIEW_ADAPTER,
    'track-layer': TRACK_LAYER_ADAPTER,
    'map-ruler': MAP_RULER_ADAPTER,
    'map-coordinates': MAP_COORDINATES_ADAPTER,
    'map-go-to': MAP_GO_TO_ADAPTER,
    'map-follow': MAP_FOLLOW_ADAPTER,
    'map-compass': MAP_COMPASS_ADAPTER,
    'map-layer-toggle': MAP_LAYER_TOGGLE_ADAPTER,
    'map-note': MAP_NOTE_ADAPTER,
    'map-area': MAP_AREA_ADAPTER,
    'map-search': MAP_SEARCH_ADAPTER,
    'zone-layer': ZONE_LAYER_ADAPTER,
    'coverage-layer': COVERAGE_LAYER_ADAPTER,
    'link-layer': LINK_LAYER_ADAPTER,
    'track-glyph': TRACK_GLYPH_ADAPTER,
    freshness: FRESHNESS_ADAPTER,
    'track-card': TRACK_CARD_ADAPTER,
    'track-roster': TRACK_ROSTER_ADAPTER,
    'detection-overlay': DETECTION_OVERLAY_ADAPTER,
    'video-follow': VIDEO_FOLLOW_ADAPTER,
    'camera-wall': CAMERA_WALL_ADAPTER,
    'detection-timeline': DETECTION_TIMELINE_ADAPTER,
    'detection-gallery': DETECTION_GALLERY_ADAPTER,
    'picture-zones': PICTURE_ZONES_ADAPTER,
    'camera-control': CAMERA_CONTROL_ADAPTER,
    'color-field': COLOR_FIELD_ADAPTER,
    'tags-field': TAGS_FIELD_ADAPTER,
    meter: METER_ADAPTER,
    rating: RATING_ADAPTER,
    'line-badge': LINE_BADGE_ADAPTER,
    'departure-board': DEPARTURE_BOARD_ADAPTER,
    'service-notice': SERVICE_NOTICE_ADAPTER,
    'asset-grid': ASSET_GRID_ADAPTER,
    'property-row': PROPERTY_ROW_ADAPTER,
    'vector-field': VECTOR_FIELD_ADAPTER,
    'number-field': NUMBER_FIELD_ADAPTER,
    'money-field': MONEY_FIELD_ADAPTER,
    'money-choice-field': MONEY_CHOICE_FIELD_ADAPTER,
    money: MONEY_ADAPTER,
    'line-items': LINE_ITEMS_ADAPTER,
    'one-time-code-field': ONE_TIME_CODE_FIELD_ADAPTER,
    'phone-number': PHONE_NUMBER_ADAPTER,
    'code-readout': CODE_READOUT_ADAPTER,
    countdown: COUNTDOWN_ADAPTER,
    'lower-third': LOWER_THIRD_ADAPTER,
    'chapter-badge': CHAPTER_BADGE_ADAPTER,
    kicker: KICKER_ADAPTER,
    'title-slide': TITLE_SLIDE_ADAPTER,
    'statement-slide': STATEMENT_SLIDE_ADAPTER,
    'quote-slide': QUOTE_SLIDE_ADAPTER,
    slide: SLIDE_ADAPTER,
    'steps-slide': STEPS_SLIDE_ADAPTER,
    'comparison-slide': COMPARISON_SLIDE_ADAPTER,
    'picture-slide': PICTURE_SLIDE_ADAPTER,
    deck: DECK_ADAPTER,
    'deck-player': DECK_PLAYER_ADAPTER,
    'shell-panel': SHELL_PANEL_ADAPTER,
    'slider-field': SLIDER_FIELD_ADAPTER,
    tour: TOUR_ADAPTER,
    'notification-inbox': NOTIFICATION_INBOX_ADAPTER,
    'task-card': TASK_CARD_ADAPTER,
    'playback-timeline': PLAYBACK_TIMELINE_ADAPTER,
    'status-wall': STATUS_WALL_ADAPTER,
    'alert-ticker': ALERT_TICKER_ADAPTER,
    kiosk: KIOSK_ADAPTER,
}

// The checks, walked from each spec

const pathOf = (where: WordSource) => (typeof where === 'string' ? where : where[0])

/** The sources a spec word is said from: one, or a list of them. */
function sourcesOf(given: WordSource | WordSource[]): WordSource[] {
    if (typeof given === 'string') return [given]
    return typeof given[1] === 'function' ? [given as WordSource] : (given as WordSource[])
}

function wordChecks(spec: Spec, adapter: Adapter): Check[] {
    const checks: Check[] = []
    const lookup = (path: string): unknown => {
        const [object, key] = path.split('.')
        return (adapter.wordObjects[object] as Record<string, unknown> | undefined)?.[key]
    }
    for (const [key, wanted] of Object.entries(spec.words)) {
        const given = adapter.words[key]
        if (given === undefined) {
            checks.push(check(`words.${key}`, wanted, 'no word in sokkel-ui that parts.test knows of'))
            continue
        }
        const sources = sourcesOf(given)
        for (const where of sources) {
            const say = (fill: Record<string, string | number>): string | undefined => {
                if (typeof where === 'string') {
                    const said = lookup(where)
                    return typeof said === 'string' ? said : undefined
                }
                const [path, turn] = where
                return turn(lookup(path) as never, fill)
            }
            // A word several parts say is checked in each, under the part's own name after the first.
            const name = where === sources[0] ? `words.${key}` : `words.${key} (${pathOf(where)})`
            if (typeof wanted === 'string') checks.push(check(name, filled(wanted, {}), say(FILL)))
            else {
                checks.push(check(`${name}.one`, filled(wanted.one, { count: 1 }), say({ ...FILL, count: 1 })))
                checks.push(check(`${name}.other`, filled(wanted.other, {}), say(FILL)))
            }
            // A word said as a function is called with each sample's values: zero, one and many, and what it interpolates.
            for (const sample of spec.samples?.[key] ?? []) {
                const values = Object.fromEntries(
                    Object.entries(sample.with).map(([slot, value]) => [slot, typeof value === 'boolean' ? String(value) : value]),
                )
                checks.push(check(`${name} with ${JSON.stringify(sample.with)}`, sample.says, say({ ...FILL, ...values })))
            }
        }
    }
    const named = new Set(Object.values(adapter.words).flatMap((given) => sourcesOf(given).map(pathOf)))
    for (const object of adapter.complete) {
        for (const key of Object.keys(adapter.wordObjects[object])) {
            if (!named.has(`${object}.${key}`))
                checks.push(check(`words.${object}.${key}`, 'a word in the spec', 'a word the spec does not list'))
        }
    }
    return checks
}

function optionChecks(spec: Spec, adapter: Adapter): Check[] {
    return Object.entries(spec.options ?? {})
        .filter(([, option]) => option.values !== undefined && option.context === undefined)
        .flatMap(([name, option]) => {
            const found = adapter.options[name]
            if (isSkip(found)) return []
            if (found === undefined || found.length === 0) return [check(`options.${name}`, option.values, 'no values parts.test can read')]
            // An optional prop left out is the default, so the spec's default need not be a value of its own.
            const wanted = (option.values ?? []).filter((value) => found.includes(value) || value !== option.default)
            return [check(`options.${name}`, [...wanted].sort().join(', '), [...found].sort().join(', '))]
        })
}

/** The variants a length is drawn under: inside an icon, on the hit area drawn after the part below md. */
const SIZE_ON: Record<string, string[]> = {
    icon: ["[&_svg:not([class*='size-'])]"],
    phoneHitArea: ['max-md', 'after'],
    phoneHitHeight: ['max-md', 'after'],
}

const SIZE_READERS: Record<string, Reader> = {
    height: READ.height,
    width: READ.width,
    minWidth: READ.minWidth,
    padX: READ.padX,
    padY: READ.padY,
    gap: READ.gap,
    icon: READ.square,
    radiusMax: READ.radiusMax,
    phoneHitArea: READ.square,
    phoneHitHeight: READ.height,
}

/** What a phone size reads below md: a least length, or an exact one, which is at least itself. */
const PHONE_READERS: Record<string, Reader> = {
    phoneMinHeight: (name) => READ.minHeight(name) ?? READ.height(name),
    phoneMinWidth: (name) => READ.minWidth(name) ?? READ.width(name),
}

/** Only the classes drawn under a variant, such as `max-md`, so a length drawn at every width is not taken for the phone's. */
const under = (layers: readonly string[], mod: string) =>
    layers.map((classes) =>
        classes
            .split(/\s+/)
            .filter((token) => utility(token).mods.includes(mod))
            .join(' '),
    )

function sizeChecks(spec: Spec, adapter: Adapter): Check[] {
    const checks: Check[] = []
    for (const [size, lengths] of Object.entries(spec.sizes ?? {})) {
        const keys = new Set([...Object.keys(lengths), ...('radius' in lengths ? ['radiusMax'] : [])])
        for (const key of keys) {
            if (key === 'note') continue
            const wanted = lengths[key]
            const where = adapter.size(size, key)
            if (isSkip(where)) continue
            if (where === undefined) {
                checks.push(check(`sizes.${size}.${key}`, wanted, 'not drawn'))
                continue
            }
            const expected =
                wanted === null || wanted === undefined ? 'nothing' : typeof wanted === 'object' ? JSON.stringify(wanted) : String(wanted)
            let found: string | undefined
            if (key === 'text') {
                // A size with its own text below md states its role from md up.
                const on = 'textBelowMd' in lengths ? ['md'] : where.on
                found = roleOf({ ...where, on }, on, String(wanted))
            } else if (key === 'textBelowMd') {
                const name = resolve(where.layers, [], READ.size)
                const rem = name === undefined ? undefined : /^([\d.]+)rem$/.exec(TEXT.get(name)?.size ?? '')?.[1]
                found = rem === undefined ? undefined : String(Number(rem) * 16)
            } else if (key === 'radius') found = resolve(where.layers, where.on, READ.radius)
            else if (key === 'padXWithIcon') {
                const start = resolve(where.layers, ['has-data-[icon=inline-start]'], READ.padStart)
                const end = resolve(where.layers, ['has-data-[icon=inline-end]'], READ.padEnd)
                found = start === end ? start : `${String(start)} at the start, ${String(end)} at the end`
            } else if (key in PHONE_READERS) found = resolve(under(where.layers, 'max-md'), [...where.on, 'max-md'], PHONE_READERS[key])
            else if (key === 'height')
                found = resolve(where.layers, where.on, READ.height) ?? resolve(where.layers, where.on, READ.minHeight)
            else if (key === 'width') found = resolve(where.layers, where.on, READ.width) ?? resolve(where.layers, where.on, READ.minWidth)
            else if (key === 'padX') {
                // Across: px, else the same pl and pr, else a pad all round.
                found =
                    resolve(where.layers, where.on, READ.padX) ??
                    (resolve(where.layers, where.on, READ.padStart) === resolve(where.layers, where.on, READ.padEnd)
                        ? resolve(where.layers, where.on, READ.padStart)
                        : undefined) ??
                    resolve(where.layers, where.on, READ.pad)
            } else if (key === 'padY') found = resolve(where.layers, where.on, READ.padY) ?? resolve(where.layers, where.on, READ.pad)
            // A gap across: gap, else gap-x where the row's gap down differs, else the space between children.
            else if (key === 'gap')
                found =
                    resolve(where.layers, where.on, READ.gap) ??
                    resolve(where.layers, where.on, READ.gapX) ??
                    resolve(where.layers, where.on, lengthOf('space-y-', 'space-x-'))
            else {
                const read = SIZE_READERS[key]
                if (read === undefined) {
                    checks.push(check(`sizes.${size}.${key}`, wanted, 'a length parts.test cannot read'))
                    continue
                }
                found = resolve(where.layers, [...where.on, ...(SIZE_ON[key] ?? [])], read)
            }
            checks.push(check(`sizes.${size}.${key}`, expected, found))
        }
    }
    return checks
}

function paintMapChecks(spec: Spec, adapter: Adapter): Check[] {
    const checks: Check[] = []
    for (const group of ['variants', 'pieces'] as const) {
        for (const [name, map] of Object.entries(spec[group] ?? {})) {
            for (const [state, paint] of Object.entries(map)) {
                const { note: _, ...painted } = paint
                if (Object.keys(painted).length === 0) continue
                if (state.split('+').some((one) => spec.states[one]?.status === 'proposed')) continue
                const key = `${group}.${name}.${state}`
                const where = adapter.paint(group, name, state)
                if (isSkip(where)) continue
                if (where === undefined) checks.push(check(key, 'drawn', 'not drawn'))
                else checks.push(...paintChecks(key, paint, where))
            }
        }
    }
    return checks
}

function effectChecksOf(spec: Spec, adapter: Adapter): Check[] {
    return Object.entries(spec.states).flatMap(([state, entry]) => {
        if (entry.effect === undefined || entry.status === 'proposed') return []
        const where = adapter.effect(state, entry.effect.piece)
        if (isSkip(where)) return []
        if (where === undefined) return [check(`states.${state}.effect`, 'drawn', 'not drawn')]
        return effectChecks(`states.${state}.effect`, entry.effect, where)
    })
}

async function keyChecks(spec: Spec, adapter: Adapter): Promise<Check[]> {
    const checks: Check[] = []
    // One probe at a time: each draws in the same page.
    for (const binding of spec.keyboard) {
        const name = keyName(binding)
        const probe = adapter.keys[name]
        if (probe === undefined) {
            checks.push(
                check(`keyboard.${name}`, binding.does, 'no probe in parts.test: say where sokkel-ui handles it, or why it cannot be read'),
            )
            continue
        }
        if (isSkip(probe)) continue
        const found = await probe()
        checks.push(check(`keyboard.${name}`, binding.does, found === true ? binding.does : found))
    }
    return checks
}

// Message ids: each word's id and its English in the catalogs every package writes (`bun run messages`)

const CATALOG: Record<string, string> = Object.assign(
    {},
    ...readdirSync(join(ROOT, 'packages')).flatMap((pkg) => {
        try {
            return [JSON.parse(readFileSync(join(ROOT, 'packages', pkg, 'messages', 'en.json'), 'utf8')) as Record<string, string>]
        } catch {
            return []
        }
    }),
) as Record<string, string>

function messageChecks(spec: Spec): Check[] {
    const checks: Check[] = []
    for (const [key, message] of Object.entries(spec.messages ?? {})) {
        if (message === null) continue
        const held = CATALOG[message.id]
        checks.push(check(`messages.${key}`, `${message.id}: ${message.en}`, held === undefined ? 'no such id' : `${message.id}: ${held}`))
        if (held === undefined) continue
        const word = spec.words[key]
        const say = (values: Record<string, unknown>) => {
            try {
                return formatMessage(held, { ...message.with, ...values })
            } catch (error) {
                return `a message that cannot be read: ${(error as Error).message}`
            }
        }
        // A plain word whose braces the part fills itself is the message as it reads.
        if (typeof word === 'string' && say({}) === word) continue
        const samples = spec.samples?.[key]
        if (samples !== undefined) {
            for (const sample of samples)
                checks.push(check(`messages.${key} with ${JSON.stringify(sample.with)}`, sample.says, say(sample.with)))
        } else if (typeof word === 'string') checks.push(check(`messages.${key} says`, word, say({})))
        else {
            checks.push(check(`messages.${key} says one`, filled(word.one, { count: 1 }), say({ count: 1 })))
            checks.push(check(`messages.${key} says other`, filled(word.other, { count: 5 }), say({ count: 5 })))
        }
    }
    for (const key of Object.keys(spec.words)) {
        if (spec.messages !== undefined && !(key in spec.messages)) checks.push(check(`messages.${key}`, 'its message id', 'no entry'))
    }
    return checks
}

/** Every check of a part, made once. */
const made = new Map<string, Check[]>()
async function checksOf(id: string): Promise<Check[]> {
    const known = made.get(id)
    if (known !== undefined) return known
    const spec = SPECS.get(id)
    const adapter = ADAPTERS[id]
    if (spec === undefined || adapter === undefined) return []
    const all = [
        ...wordChecks(spec, adapter),
        ...messageChecks(spec),
        ...optionChecks(spec, adapter),
        ...sizeChecks(spec, adapter),
        ...paintMapChecks(spec, adapter),
        ...effectChecksOf(spec, adapter),
        ...(await keyChecks(spec, adapter)),
        ...((await adapter.more?.()) ?? []),
    ]
    made.set(id, all)
    return all
}

/** The checks a part's drift entries and pending spec changes allow to differ. */
function allowed(id: string): Set<string> {
    const covered = Object.values(DRIFT[id] ?? {}).flatMap((entry) => (typeof entry === 'function' ? [] : entry))
    return new Set([...covered, ...Object.keys(PENDING[id] ?? {})])
}

const said = (id: string, one: Check) => `${id} ${one.key}: the spec says ${one.spec}, sokkel-ui has ${one.found}`

/** Fails on every check of the aspects that differs, unless the spec's drift or a pending spec change allows it. */
async function holds(id: string, ...aspects: string[]) {
    const allow = allowed(id)
    const differing = (await checksOf(id)).filter(
        (one) => aspects.some((aspect) => one.key.startsWith(aspect)) && !one.same && !allow.has(one.key),
    )
    expect(differing.map((one) => said(id, one))).toEqual([])
}

describe('the design pin', () => {
    it('has an adapter for every part and pattern in the contract', () => {
        expect([...SPECS.keys()].filter((id) => ADAPTERS[id] === undefined)).toEqual([])
    })
})

for (const id of SPECS.keys()) {
    // A preview spec's sizes, paints and layout may still move, so only its words, options, keys and routes are held.
    const preview = SPECS.get(id)?.status === 'preview'
    describe(id, () => {
        it('says the words the spec lists, and no word it does not', () => holds(id, 'words.'))
        it("keys its words by the catalogs' message ids", () => holds(id, 'messages.'))
        it('takes the values each option lists', () => holds(id, 'options.'))
        it.skipIf(preview)('draws each size at the lengths the spec gives', () => holds(id, 'sizes.'))
        it.skipIf(preview)('paints each state as the spec does', () => holds(id, 'variants.', 'pieces.', 'states.'))
        it('handles the keys the spec binds', () => holds(id, 'keyboard.'))
        it('meets the rest of the spec', () => (preview ? holds(id, 'routes.') : holds(id, 'routes.', 'layout.')))
        it("states its drift: each of sokkel-ui's drift entries still differs, and nothing else is allowed to", async () => {
            const spec = SPECS.get(id)
            const checks = await checksOf(id)
            const problems: string[] = []
            for (const entry of spec?.drift ?? []) {
                if (entry.renderer !== 'sokkel-ui') continue
                const covers = DRIFT[id]?.[entry.what]
                if (covers === undefined) {
                    problems.push(`${id} drift "${entry.what}" is not known to parts.test: name the checks it covers in DRIFT`)
                } else if (typeof covers === 'function') {
                    if (!covers()) problems.push(`${id} drift "${entry.what}" no longer differs: drop it from the spec`)
                } else {
                    for (const key of covers) {
                        const found = checks.find((one) => one.key === key)
                        if (found === undefined)
                            problems.push(`${id} drift "${entry.what}" covers ${key}, which parts.test no longer checks`)
                        else if (found.same) problems.push(`${id} drift "${entry.what}" no longer differs at ${key}: drop it from the spec`)
                    }
                }
            }
            for (const what of Object.keys(DRIFT[id] ?? {})) {
                if (!(spec?.drift ?? []).some((entry) => entry.renderer === 'sokkel-ui' && entry.what === what)) {
                    problems.push(`${id} DRIFT names "${what}", which the spec no longer lists: drop it here`)
                }
            }
            for (const key of Object.keys(PENDING[id] ?? {})) {
                const found = checks.find((one) => one.key === key)
                if (found === undefined || found.same)
                    problems.push(`${id} ${key} is pending a spec change that has landed: drop it from PENDING`)
            }
            expect(problems).toEqual([])
        })
    })
}
