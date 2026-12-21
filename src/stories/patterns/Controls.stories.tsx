import { Blend, CloudSun, FileMusic, FileTerminal, LayoutGrid, Link2, List, Package } from 'lucide-react'
import { Field } from '@winterop-com/sokkel-ui/Field'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { CopyButton } from '@winterop-com/sokkel-ui/CopyButton'
import { Segmented, type Segment, type SegmentedOptionWidth, type SegmentedVariant } from '@winterop-com/sokkel-ui/Segmented'
import { Card, CardContent, CardHeader, CardTitle } from '@winterop-com/sokkel-ui/primitives/card'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { Columns, Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { Surface } from '@winterop-com/sokkel-ui/Section'

/** The small controls a settings row or a code line carries: a segmented choice and a copy button. */
function Ground({ children }: { children: React.ReactNode }) {
    return (
        <TooltipProvider>
            <Stack gap="xl" className="max-w-5xl">
                {children}
            </Stack>
        </TooltipProvider>
    )
}

function ControlRow({
    label,
    hint,
    fill,
    stacked = false,
    children,
}: {
    label: string
    hint?: string
    fill: boolean
    stacked?: boolean
    children: React.ReactNode
}) {
    if (stacked) {
        return (
            <Stack gap="xs" className="w-full max-w-80">
                <Stack as="span" gap="none">
                    <span className="text-sm font-medium whitespace-nowrap">{label}</span>
                    {hint !== undefined && <span className="font-mono text-xs text-faint">{hint}</span>}
                </Stack>
                {children}
            </Stack>
        )
    }
    return (
        <Row gap="md" justify="between" wrap className="border-b border-border pb-4">
            <Stack gap="none">
                <span className="text-sm font-medium">{label}</span>
                {hint !== undefined && <span className="font-mono text-xs text-faint">{hint}</span>}
            </Stack>
            {fill ? <div className="w-full sm:w-56">{children}</div> : children}
        </Row>
    )
}

function Settings({ fill, variant, stacked = false }: { fill: boolean; variant: SegmentedVariant; stacked?: boolean }) {
    const [scheme, setScheme] = useState<'system' | 'light' | 'dark'>('system')
    const [clock, setClock] = useState<'utc' | 'local'>('utc')
    const [density, setDensity] = useState<'regular' | 'compact'>('regular')
    return (
        <Stack gap="lg">
            <ControlRow stacked={stacked} fill={fill} label="Appearance">
                <Segmented
                    fill={fill}
                    variant={variant}
                    label="Appearance"
                    value={scheme}
                    onValueChange={setScheme}
                    options={[
                        { value: 'system', label: 'System' },
                        { value: 'light', label: 'Light' },
                        { value: 'dark', label: 'Dark' },
                    ]}
                />
            </ControlRow>
            <ControlRow stacked={stacked} fill={fill} label="Schedule clock" hint="schedule.timezone">
                <Segmented
                    fill={fill}
                    variant={variant}
                    label="Schedule clock"
                    value={clock}
                    onValueChange={setClock}
                    options={[
                        { value: 'utc', label: 'UTC' },
                        { value: 'local', label: 'Server time' },
                    ]}
                />
            </ControlRow>
            <ControlRow stacked={stacked} fill={fill} label="Density" hint="disabled">
                <Segmented
                    fill={fill}
                    variant={variant}
                    label="Density"
                    value={density}
                    onValueChange={setDensity}
                    disabled
                    options={[
                        { value: 'regular', label: 'Regular' },
                        { value: 'compact', label: 'Compact' },
                    ]}
                />
            </ControlRow>
        </Stack>
    )
}

const VARIANTS: { variant: SegmentedVariant; name: string; from: string }[] = [
    {
        variant: 'track',
        name: 'Track and thumb (default)',
        from: 'as the Tabs primitive, Apple, Radix Themes, GitHub Primer and Vercel draw it',
    },
    { variant: 'tint', name: 'Tint', from: 'no frame, the chosen option on an accent tint' },
    { variant: 'outline', name: 'Outline, neutral', from: 'a bordered group with dividers, as the shadcn toggle group' },
    { variant: 'solid', name: 'Solid accent', from: 'the chosen option filled with the accent' },
]

function SegmentedOptions() {
    return (
        <Ground>
            <Columns count={2} min="xl" gap="3xl" rowGap="2xl">
                {VARIANTS.map((entry, index) => (
                    <Stack key={entry.variant} as="section">
                        <div>
                            <h3 className="text-sm font-medium">
                                {String.fromCharCode(65 + index)}. {entry.name}
                            </h3>
                            <p className="text-xs text-muted-foreground">{entry.from}</p>
                        </div>
                        <Settings fill={false} variant={entry.variant} />
                    </Stack>
                ))}
            </Columns>
        </Ground>
    )
}

function SegmentedStacked() {
    return (
        <Ground>
            <p className="text-xs text-muted-foreground">Labels above, each control the column's width, up to 320px.</p>
            <Columns count={4} min="sm" gap="3xl" rowGap="2xl">
                {VARIANTS.map((entry, index) => (
                    <Stack key={entry.variant} as="section">
                        <h3 className="text-sm font-medium">
                            {String.fromCharCode(65 + index)}. {entry.name}
                        </h3>
                        <Settings fill stacked variant={entry.variant} />
                    </Stack>
                ))}
            </Columns>
        </Ground>
    )
}

function SegmentedSettings({ fill }: { fill: boolean }) {
    return (
        <Ground>
            <Settings fill={fill} variant="track" />
        </Ground>
    )
}

type WorkerSize = 'xs' | 'standard' | 'memory'

const WORKER_SIZES: Segment<WorkerSize>[] = [
    { value: 'xs', label: 'XS' },
    { value: 'standard', label: 'Standard' },
    { value: 'memory', label: 'High memory' },
]

function SegmentedWidths() {
    const [size, setSize] = useState<WorkerSize>('standard')
    return (
        <Ground>
            {(['equal', 'content'] as const).map((width: SegmentedOptionWidth) => (
                <Stack key={width} gap="sm">
                    <span className="font-mono text-xs text-faint">optionWidth="{width}"</span>
                    <Segmented label="Worker size" optionWidth={width} value={size} onValueChange={setSize} options={WORKER_SIZES} />
                    <div className="w-full max-w-96">
                        <Segmented
                            label="Worker size"
                            optionWidth={width}
                            fill
                            value={size}
                            onValueChange={setSize}
                            options={WORKER_SIZES}
                        />
                    </div>
                    <Segmented
                        label="Worker size"
                        optionWidth={width}
                        size="md"
                        variant="outline"
                        value={size}
                        onValueChange={setSize}
                        options={WORKER_SIZES}
                    />
                </Stack>
            ))}
        </Ground>
    )
}

function SegmentedOff() {
    const [region, setRegion] = useState<'europe' | 'americas' | 'asia' | 'oceania'>('europe')
    return (
        <Ground>
            <Segmented
                label="Region"
                value={region}
                onValueChange={setRegion}
                options={[
                    { value: 'europe', label: 'Europe' },
                    { value: 'americas', label: 'Americas' },
                    { value: 'asia', label: 'Asia', disabled: true, hint: 'No sites in Asia yet' },
                    { value: 'oceania', label: 'Oceania', disabled: true, hint: 'The Oceania sites are paused' },
                ]}
            />
        </Ground>
    )
}

type RunState = 'all' | 'succeeded' | 'failed' | 'running' | 'cancelled'

const RUN_STATES: Segment<RunState>[] = [
    { value: 'all', label: 'All', count: 42 },
    { value: 'succeeded', label: 'Succeeded', count: 31, dot: 'var(--status-succeeded)' },
    { value: 'failed', label: 'Failed', count: 4, dot: 'var(--status-failed)' },
    { value: 'running', label: 'Running', count: 7, dot: 'var(--status-running)' },
    { value: 'cancelled', label: 'Cancelled', count: 0, dot: 'var(--status-cancelled)' },
]

function SegmentedCounts() {
    const [state, setState] = useState<RunState>('all')
    const [sort, setSort] = useState<'jobs' | 'steps' | 'services'>('jobs')
    return (
        <Ground>
            <Segmented label="Run state" value={state} onValueChange={setState} options={RUN_STATES} />
            <Segmented
                label="Sort"
                variant="tint"
                value={sort}
                onValueChange={setSort}
                options={[
                    { value: 'jobs', label: 'Jobs', count: 18 },
                    { value: 'steps', label: 'Steps', count: 64 },
                    { value: 'services', label: 'Services', count: 3 },
                ]}
            />
        </Ground>
    )
}

/** Icons before labels, and icons alone, each still named by its label: kind filters and a view switch. */
function SegmentedIcons() {
    const [kind, setKind] = useState('all')
    const [view, setView] = useState<'grid' | 'list'>('grid')
    const [shown, setShown] = useState<'materials' | 'scripts'>('materials')
    return (
        <Ground>
            <Segmented
                label="Kind"
                value={kind}
                onValueChange={setKind}
                options={[
                    { value: 'all', label: 'All' },
                    { value: 'material', label: 'Materials', icon: Blend, iconOnly: true },
                    { value: 'audio', label: 'Audio', icon: FileMusic, iconOnly: true },
                    { value: 'script', label: 'Scripts', icon: FileTerminal, iconOnly: true },
                    { value: 'prefab', label: 'Prefabs', icon: Package, iconOnly: true },
                    { value: 'sky', label: 'Skies', icon: CloudSun, iconOnly: true },
                ]}
            />
            <Segmented
                label="View"
                value={view}
                onValueChange={setView}
                options={[
                    { value: 'grid', label: 'Grid', icon: LayoutGrid, iconOnly: true },
                    { value: 'list', label: 'List', icon: List, iconOnly: true },
                ]}
            />
            <Segmented
                label="Show"
                variant="tint"
                value={shown}
                onValueChange={setShown}
                options={[
                    { value: 'materials', label: 'Materials', icon: Blend },
                    { value: 'scripts', label: 'Scripts', icon: FileTerminal },
                ]}
            />
        </Ground>
    )
}

const STEPS = [
    { value: 'all', label: 'All' },
    { value: 'fetch', label: 'Fetch' },
    { value: 'transform', label: 'Transform' },
    { value: 'validate', label: 'Validate' },
    { value: 'upload', label: 'Upload' },
    { value: 'notify', label: 'Notify' },
    { value: 'retry', label: 'Retry' },
    { value: 'cleanup', label: 'Clean up' },
] as const

function SegmentedWrapping() {
    const [step, setStep] = useState<(typeof STEPS)[number]['value']>('transform')
    return (
        <Ground>
            <Columns count={3} min="lg" gap="lg">
                {(['track', 'outline', 'solid'] as const).map((variant) => (
                    <Card key={variant}>
                        <CardHeader>
                            <CardTitle>Step</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Segmented fill variant={variant} label="Step" value={step} onValueChange={setStep} options={STEPS} />
                        </CardContent>
                    </Card>
                ))}
            </Columns>
        </Ground>
    )
}

function SegmentedInForm() {
    const [on, setOn] = useState<'success' | 'failure' | 'always'>('failure')
    return (
        <Ground>
            <Field id="notify-on" label="Notify on">
                <Segmented
                    id="notify-on"
                    size="md"
                    label="Notify on"
                    value={on}
                    onValueChange={setOn}
                    options={[
                        { value: 'success', label: 'Success' },
                        { value: 'failure', label: 'Failure' },
                        { value: 'always', label: 'Every run' },
                    ]}
                />
            </Field>
        </Ground>
    )
}

function CopyLines() {
    const lines = [
        { label: 'Run', value: 'run_01JCF8Q2T7W4M3' },
        { label: 'Webhook', value: 'https://example.org/hooks/nightly-export' },
        { label: 'Trace', value: '4bf92f3577b34da6a3ce929d0e0e4736' },
    ]
    return (
        <Ground>
            <Surface>
                {lines.map((line) => (
                    <Row key={line.label} gap="md" className="border-b border-border px-3 py-1.5 last:border-b-0">
                        <span className="w-20 shrink-0 text-xs text-muted-foreground">{line.label}</span>
                        <span className="min-w-0 flex-1 truncate font-mono text-sm">{line.value}</span>
                        <CopyButton value={line.value} />
                    </Row>
                ))}
            </Surface>
            <Row gap="md">
                <CopyButton value="xs" size="xs" />
                <CopyButton value="sm" size="sm" />
                <CopyButton value="md" size="md" />
                <CopyButton
                    value="https://tidevann.example.org/harbor"
                    showLabel
                    icon={<Link2 aria-hidden />}
                    words={{ copy: 'Copy link', copied: 'Copied' }}
                />
            </Row>
        </Ground>
    )
}

const meta: Meta = { title: 'Patterns/Forms/Controls', parameters: { frame: 'padded' } }
export default meta

/** Every prop of a segmented control, to try live. */
export const Playground: StoryObj<{
    variant: SegmentedVariant
    size: 'sm' | 'md'
    optionWidth: SegmentedOptionWidth
    fill: boolean
    disabled: boolean
    options: number
}> = {
    parameters: { controls: { disable: false } },
    args: { variant: 'track', size: 'sm', optionWidth: 'equal', fill: false, disabled: false, options: 3 },
    argTypes: {
        variant: { control: 'inline-radio', options: ['track', 'tint', 'outline', 'solid'] },
        optionWidth: { control: 'inline-radio', options: ['equal', 'content'] },
        size: { control: 'inline-radio', options: ['sm', 'md'] },
        options: { control: { type: 'range', min: 2, max: 5 } },
    },
    render: (args) => {
        const all = [
            { value: 'hour', label: 'Hour' },
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
            { value: 'year', label: 'Year' },
        ]
        return (
            <div className="w-full max-w-80">
                <Segmented
                    label="Period"
                    value="day"
                    onValueChange={() => undefined}
                    options={all.slice(0, args.options)}
                    variant={args.variant}
                    size={args.size}
                    optionWidth={args.optionWidth}
                    fill={args.fill}
                    disabled={args.disabled}
                />
            </div>
        )
    },
}

/** Each variant of Segmented in the same three settings rows, at its natural width, lettered to pick from. */
export const SegmentedVariants: StoryObj = { name: 'Segmented, options', render: () => <SegmentedOptions /> }
/** The same settings with each label above its control, every control as wide as its column. */
export const SegmentedStackedLayout: StoryObj = { name: 'Segmented, stacked', render: () => <SegmentedStacked /> }
/** Settings rows whose controls fill one shared column, so every choice lines up under the others. */
export const SegmentedAligned: StoryObj = { name: 'Segmented, aligned', render: () => <SegmentedSettings fill /> }
/** Settings rows whose controls keep their natural width, each as wide as its own options. */
export const SegmentedChoice: StoryObj = { name: 'Segmented, natural width', render: () => <SegmentedSettings fill={false} /> }
/** Labels of very different lengths: equal options beside options as wide as their labels, each with the same padding; natural, filled and md. */
export const SegmentedOptionWidths: StoryObj = { name: 'Segmented, label widths', render: () => <SegmentedWidths /> }
/** Two options off on their own, each with a tooltip on hover and focus that says why. */
export const SegmentedOffOptions: StoryObj = { name: 'Segmented, off options', render: () => <SegmentedOff /> }
/** Options that filter a list: each says how many it holds, and a state's option wears that state's dot. */
export const SegmentedCountsStory: StoryObj = { name: 'Segmented, counts', render: () => <SegmentedCounts /> }
/** Kind filters drawn as icons alone, named by their labels; a view switch; and icons before labels. */
export const SegmentedIconsStory: StoryObj = { name: 'Segmented, icons', render: () => <SegmentedIcons /> }
/** Eight options in cards a third of the width: they wrap onto more lines rather than overflow, each line shared out evenly. */
export const SegmentedWrap: StoryObj = { name: 'Segmented, wrapping', render: () => <SegmentedWrapping /> }
/** Segmented as a form field, labeled by its Field: when a job notifies. */
export const SegmentedField: StoryObj = { name: 'Form field', render: () => <SegmentedInForm /> }
/** Copy buttons beside an id, an address and a trace on their lines, at each size, and one that says Copy link. */
export const Copy: StoryObj = { name: 'Copy button', render: () => <CopyLines /> }
