import { SliderField } from '@winterop-com/sokkel-ui/SliderField'
import { TextField } from '@winterop-com/sokkel-ui/TextField'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { CopyButton } from '@winterop-com/sokkel-ui/CopyButton'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
    BookText,
    Columns3,
    Database,
    FileText,
    FlaskConical,
    Folder,
    FolderOpen,
    Gauge,
    History as HistoryIcon,
    KeyRound,
    ListChecks,
    Pencil,
    Play,
    Plus,
    RotateCcw,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import { CodeEditor } from '@winterop-com/sokkel-ui/CodeEditor'
import { DataTable, type DataColumn } from '@winterop-com/sokkel-ui/DataTable'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { Field } from '@winterop-com/sokkel-ui/Field'
import { FilterChip, type FilterOption } from '@winterop-com/sokkel-ui/FilterChip'
import { Inspector, InspectorSection } from '@winterop-com/sokkel-ui/Inspector'
import { Markdown } from '@winterop-com/sokkel-ui/Markdown'
import { AnswerColumn, type AnswerState } from '@winterop-com/sokkel-ui/AnswerColumn'
import { UsageLine } from '@winterop-com/sokkel-ui/UsageLine'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { Section, Surface } from '@winterop-com/sokkel-ui/Section'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { ShowMore } from '@winterop-com/sokkel-ui/ShowMore'
import { PanelSection, SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { StatusChip, type Status } from '@winterop-com/sokkel-ui/StatusChip'
import { TopBar, type Crumb } from '@winterop-com/sokkel-ui/TopBar'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { DropdownMenuItem } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { Kbd } from '@winterop-com/sokkel-ui/primitives/kbd'
import { NativeSelect, NativeSelectOption } from '@winterop-com/sokkel-ui/primitives/native-select'
import { Textarea } from '@winterop-com/sokkel-ui/primitives/textarea'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { moveItem } from '@winterop-com/sokkel-ui/lib/reorder'
import { SortableGrid, SortableGrip } from '@winterop-com/sokkel-ui/Sortable'
import { moveTreeNode, Tree, type TreeNode } from '@winterop-com/sokkel-ui/Tree'
import { PEOPLE_OPTIONS, PROJECT_OPTIONS, STATUS_OPTIONS } from '../fixtures/filters'
import { pictureOf } from '../fixtures/portraits'
import { TidevannMark } from '../fixtures/TidevannMark'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'

/**
 * A model playground in the library's frame: a prompt in the editor with its variables and the
 * answer under it, the parameters in the side panel, the same prompt answered by three models side
 * by side with one still streaming, the history of runs with the chosen one in an inspector, and
 * the saved prompts in their collections. The compared models and the saved prompts are put in
 * order by drag.
 */
type View = 'prompt' | 'compare' | 'history' | 'prompts'

const MODELS = [
    {
        id: 'tide-large',
        note: 'The most capable, and the slowest. 128k tokens of context.',
    },
    {
        id: 'tide-medium',
        note: 'Balanced for most prompts. 64k tokens of context.',
    },
    {
        id: 'tide-small',
        note: 'The fastest and cheapest. 32k tokens of context.',
    },
]

const PROMPT = `Write a short note to the team about why nightly-export failed last night.

Say which step failed, how many rows it rejected and why, and what we changed so it does not happen again. Keep it under a hundred words, and end with who to ask.

{{log}}`

const LOG = `02:00:05 fetch      read 2,184 rows in 0.9s
02:00:06 transform  currency missing on 12 rows; assumed EUR
02:00:08 validate   amount must be a number (37 rows), first at row 112
02:00:08 run        failed after 4.2s`

const SYSTEM =
    'You write for an operations team. Be plain and specific, name jobs and steps in code, and never guess at a cause the log does not show.'

const ANSWER = `**nightly-export failed at \`validate\` last night.** It read 2,184 rows, and 37 of them carried an \`amount\` that was not a number: most were written with a decimal comma, such as \`12,50\`.

We now parse amounts with the source's locale in \`transform\`, so those rows pass, and blanks are dropped before \`validate\`. Tonight's run should go through.

Ask ada if anything looks off.`

const ANSWERS: {
    model: string
    detail: string
    state: AnswerState
    text: string
    tokens: number
    latency: number
    first: number
    rate: number
}[] = [
    {
        model: 'tide-large',
        detail: '128k context',
        state: 'done',
        text: ANSWER,
        tokens: 112,
        latency: 2_310,
        first: 240,
        rate: 48.4,
    },
    {
        model: 'tide-medium',
        detail: '64k context',
        state: 'done',
        text: `nightly-export stopped at the \`validate\` step: **37 of 2,184 rows** had an \`amount\` that was not a number, mostly decimal commas like \`12,50\`.

- \`transform\` now parses amounts with the source's locale.
- Blank amounts are dropped before \`validate\`.

The next run is tonight at 02:00. Questions go to ada.`,
        tokens: 86,
        latency: 1_120,
        first: 130,
        rate: 76.8,
    },
    {
        model: 'tide-small',
        detail: '32k context',
        state: 'streaming',
        text: `Last night nightly-export failed in \`validate\`. 37 rows had amounts that were not numbers, because they used a comma as the decimal`,
        tokens: 31,
        latency: 620,
        first: 70,
        rate: 50.2,
    },
]

interface Run {
    id: string
    prompt: string
    model: string
    state: Status
    tokens: number
    latency: string
    when: string
    by: string
}

const RUNS: Run[] = [
    {
        id: 'run-0418',
        prompt: 'failure-note',
        model: 'tide-small',
        state: 'running',
        tokens: 31,
        latency: '0.6 s',
        when: '09:42',
        by: 'ada',
    },
    {
        id: 'run-0417',
        prompt: 'failure-note',
        model: 'tide-medium',
        state: 'succeeded',
        tokens: 86,
        latency: '1.1 s',
        when: '09:42',
        by: 'ada',
    },
    {
        id: 'run-0416',
        prompt: 'failure-note',
        model: 'tide-large',
        state: 'succeeded',
        tokens: 112,
        latency: '2.3 s',
        when: '09:42',
        by: 'ada',
    },
    {
        id: 'run-0415',
        prompt: 'digest-summary',
        model: 'tide-medium',
        state: 'succeeded',
        tokens: 248,
        latency: '2.9 s',
        when: '09:18',
        by: 'grace',
    },
    {
        id: 'run-0414',
        prompt: 'digest-summary',
        model: 'tide-medium',
        state: 'failed',
        tokens: 0,
        latency: '30.0 s',
        when: '09:16',
        by: 'grace',
    },
    {
        id: 'run-0413',
        prompt: 'order-tags',
        model: 'tide-small',
        state: 'succeeded',
        tokens: 14,
        latency: '0.3 s',
        when: '08:57',
        by: 'linus',
    },
    {
        id: 'run-0412',
        prompt: 'order-tags',
        model: 'tide-small',
        state: 'succeeded',
        tokens: 15,
        latency: '0.3 s',
        when: '08:57',
        by: 'linus',
    },
    {
        id: 'run-0411',
        prompt: 'index-report',
        model: 'tide-large',
        state: 'cancelled',
        tokens: 402,
        latency: '6.8 s',
        when: '08:31',
        by: 'margaret',
    },
    {
        id: 'run-0410',
        prompt: 'index-report',
        model: 'tide-large',
        state: 'succeeded',
        tokens: 1_204,
        latency: '18.4 s',
        when: 'yesterday',
        by: 'margaret',
    },
    {
        id: 'run-0409',
        prompt: 'failure-note',
        model: 'tide-large',
        state: 'succeeded',
        tokens: 104,
        latency: '2.2 s',
        when: 'yesterday',
        by: 'ada',
    },
]

const COLUMNS: DataColumn<Run>[] = [
    {
        id: 'prompt',
        header: 'Prompt',
        width: 'minmax(9rem,1fr)',
        cell: (run) => <span className="font-mono">{run.prompt}</span>,
        sortValue: (run) => run.prompt,
    },
    {
        id: 'model',
        header: 'Model',
        width: '7.5rem',
        cell: (run) => <span className="font-mono text-muted-foreground">{run.model}</span>,
        sortValue: (run) => run.model,
    },
    {
        id: 'state',
        header: 'State',
        width: '6.5rem',
        cell: (run) => <StatusChip status={run.state} />,
        sortValue: (run) => run.state,
    },
    {
        id: 'tokens',
        header: 'Tokens',
        width: '5rem',
        align: 'end',
        cell: (run) => <span className="tabular-nums">{run.tokens.toLocaleString('en-US')}</span>,
        sortValue: (run) => run.tokens,
    },
    {
        id: 'latency',
        header: 'Latency',
        width: '5.5rem',
        align: 'end',
        cell: (run) => <span className="tabular-nums">{run.latency}</span>,
        sortValue: (run) => Number.parseFloat(run.latency),
    },
    {
        id: 'when',
        header: 'When',
        width: '6rem',
        cell: (run) => <span className="text-muted-foreground tabular-nums">{run.when}</span>,
        sortValue: (run) => run.id,
    },
]

function groups(view: View): RailGroup[] {
    return [
        {
            id: 'try',
            entries: [
                {
                    id: 'prompt',
                    label: 'Playground',
                    icon: FlaskConical,
                    href: '#',
                    active: view === 'prompt',
                },
                {
                    id: 'compare',
                    label: 'Compare',
                    icon: Columns3,
                    href: '#',
                    active: view === 'compare',
                },
                {
                    id: 'history',
                    label: 'History',
                    icon: HistoryIcon,
                    href: '#',
                    active: view === 'history',
                },
            ],
        },
        {
            id: 'library',
            title: 'Library',
            entries: [
                {
                    id: 'prompts',
                    label: 'Prompts',
                    icon: BookText,
                    href: '#',
                    active: view === 'prompts',
                    entries: [
                        { id: 'failure-note', label: 'failure-note', href: '#' },
                        { id: 'digest-summary', label: 'digest-summary', href: '#' },
                        { id: 'order-tags', label: 'order-tags', href: '#' },
                        { id: 'index-report', label: 'index-report', href: '#' },
                    ],
                },
                { id: 'datasets', label: 'Datasets', icon: Database, href: '#' },
                {
                    id: 'evaluations',
                    label: 'Evaluations',
                    icon: ListChecks,
                    entries: [
                        { id: 'suites', label: 'Suites', href: '#' },
                        { id: 'scorers', label: 'Scorers', href: '#' },
                        { id: 'reports', label: 'Reports', href: '#', count: 2 },
                    ],
                },
            ],
        },
        {
            id: 'workspace',
            title: 'Workspace',
            entries: [
                { id: 'keys', label: 'API keys', icon: KeyRound, href: '#' },
                { id: 'usage', label: 'Usage', icon: Gauge, href: '#' },
            ],
        },
    ]
}

const TRAILS: Record<View, Crumb[]> = {
    prompt: [
        { label: 'Prompts', href: '#' },
        { label: 'failure-note', code: true },
    ],
    compare: [{ label: 'Prompts', href: '#' }, { label: 'failure-note', href: '#', code: true }, { label: 'Compare' }],
    history: [{ label: 'History' }],
    prompts: [{ label: 'Prompts' }],
}

/** A sampling setting, held here as the playground would hold it. */
function Tuning({
    id,
    label,
    value,
    max,
    step,
    help,
}: {
    id: string
    label: string
    value: number
    max: number
    step: number
    help: string
}) {
    const [current, setCurrent] = useState(value)
    return (
        <SliderField
            id={id}
            label={label}
            value={current}
            onValueChange={setCurrent}
            max={max}
            step={step}
            format={(number) => number.toFixed(1)}
            help={help}
        />
    )
}

function Parameters() {
    const [model, setModel] = useState('tide-large')
    return (
        <>
            <PanelSection title="Model">
                <Field id="model" label="Model" help={MODELS.find((one) => one.id === model)?.note}>
                    <NativeSelect id="model" value={model} onChange={(event) => setModel(event.target.value)} className="w-full font-mono">
                        {MODELS.map((one) => (
                            <NativeSelectOption key={one.id} value={one.id}>
                                {one.id}
                            </NativeSelectOption>
                        ))}
                    </NativeSelect>
                </Field>
            </PanelSection>
            <PanelSection title="Sampling">
                <Stack gap="lg">
                    <Tuning
                        id="temperature"
                        label="Temperature"
                        value={0.7}
                        max={2}
                        step={0.1}
                        help="Higher is more varied, lower more literal."
                    />
                    <Tuning
                        id="top-p"
                        label="Top p"
                        value={0.9}
                        max={1}
                        step={0.05}
                        help="Only the likeliest tokens up to this share are drawn from."
                    />
                </Stack>
            </PanelSection>
            <PanelSection title="Length">
                <Stack gap="lg">
                    <TextField id="max-tokens" label="Max tokens" hint="up to 8,192" type="number" defaultValue={1024} numeric />
                    <TextField id="stop" label="Stop sequences" hint="comma separated" placeholder="###, END" mono />
                </Stack>
            </PanelSection>
            <PanelSection title="System prompt">
                <Textarea aria-label="System prompt" rows={5} defaultValue={SYSTEM} className="text-sm" />
            </PanelSection>
        </>
    )
}

function PromptPage() {
    const [prompt, setPrompt] = useState(PROMPT)
    const [log, setLog] = useState(LOG)
    const answer = ANSWERS[0]
    return (
        <Page>
            <PageHeader
                title="Failure note"
                code="failure-note"
                actions={
                    <>
                        <Button size="sm" variant="outline">
                            Save
                        </Button>
                        <Button size="sm">
                            <Play className="fill-current" aria-hidden />
                            Run
                            <Kbd className="ml-1 bg-primary-foreground/15 text-primary-foreground max-md:hidden">⌘↵</Kbd>
                        </Button>
                    </>
                }
            />
            <Section title="Prompt" meta="184 tokens">
                <CodeEditor label="Prompt" value={prompt} onValueChange={setPrompt} wrap lineNumbers={false} className="h-48" />
            </Section>
            <Section title="Variables" meta="1">
                <Field id="log" label="log" mono hint="pasted, 4 lines">
                    <CodeEditor label="log" value={log} onValueChange={setLog} className="h-28" />
                </Field>
            </Section>
            <Section title="Parameters" flush className="lg:hidden">
                <Parameters />
            </Section>
            <Section
                title="Answer"
                meta={answer.model}
                actions={
                    <>
                        <CopyButton value={answer.text} words={{ copy: 'Copy the answer', copied: 'Copied' }} />
                        <IconButton label="Run again">
                            <RotateCcw aria-hidden />
                        </IconButton>
                    </>
                }
            >
                <Stack gap="lg">
                    <Markdown content={answer.text} />
                    <div className="border-t border-border pt-3">
                        <UsageLine
                            input={184}
                            output={answer.tokens}
                            firstToken={answer.first}
                            rate={answer.rate}
                            latency={answer.latency}
                        />
                    </div>
                </Stack>
            </Section>
        </Page>
    )
}

function ComparePage() {
    const [answers, setAnswers] = useState(ANSWERS)
    return (
        <Page>
            <PageHeader
                title="Compare"
                count="3 models"
                actions={
                    <>
                        <Button size="sm" variant="outline">
                            <Plus aria-hidden />
                            Add a model
                        </Button>
                        <Button size="sm">
                            <Play className="fill-current" aria-hidden />
                            Run all
                        </Button>
                    </>
                }
            />
            <Surface className="p-(--density-panel-pad)">
                <ShowMore
                    head={<p className="font-mono text-xs text-muted-foreground">failure-note, temperature 0.7, max 1,024 tokens</p>}
                    actions={
                        <Button size="sm" variant="ghost" className="text-muted-foreground">
                            <Pencil aria-hidden />
                            Edit
                        </Button>
                    }
                >
                    Write a short note to the team about why nightly-export failed last night. Say which step failed, how many rows it
                    rejected and why, and what we changed so it does not happen again. Keep it under two hundred words, plain and without
                    blame, and end with the one thing we are still watching.
                </ShowMore>
            </Surface>
            <SortableGrid
                label="Models"
                items={answers}
                itemKey={(answer) => answer.model}
                itemLabel={(answer) => answer.model}
                handle="grip"
                minItemWidth="18rem"
                onMove={(from, to) => setAnswers(moveItem(answers, from, to))}
                renderItem={(answer) => (
                    <AnswerColumn
                        model={answer.model}
                        detail={answer.detail}
                        state={answer.state}
                        content={answer.text}
                        usage={{
                            input: 184,
                            output: answer.tokens,
                            firstToken: answer.first,
                            rate: answer.rate,
                            latency: answer.latency,
                        }}
                        onStop={() => undefined}
                        onRetry={() => undefined}
                        actions={<SortableGrip />}
                    />
                )}
            />
        </Page>
    )
}

const MODEL_OPTIONS: FilterOption[] = ['tide-large', 'tide-medium', 'tide-small'].map((model) => ({ value: model }))

function HistoryPage() {
    const [query, setQuery] = useState('')
    const [chosen, setChosen] = useState<Run>(RUNS[2])
    const [models, setModels] = useState<string[]>([])
    const [states, setStates] = useState<string[]>([])
    const [people, setPeople] = useState<string[]>([])
    const rows = RUNS.filter(
        (run) =>
            (models.length === 0 || models.includes(run.model)) &&
            (states.length === 0 || states.includes(run.state)) &&
            (people.length === 0 || people.includes(run.by)) &&
            run.prompt.includes(query.trim()),
    )
    return (
        <Page className="h-full">
            <PageHeader title="History" count="1,284 runs" />
            <Row gap="inspector" align="start" className="min-h-0 flex-1">
                <DataTable
                    search={<SearchField value={query} onValueChange={setQuery} placeholder="Search prompts" />}
                    toolbar={
                        <>
                            <FilterChip facet="Model" options={MODEL_OPTIONS} multiple selected={models} onSelectedChange={setModels} />
                            <FilterChip facet="State" options={STATUS_OPTIONS} multiple selected={states} onSelectedChange={setStates} />
                            <FilterChip facet="Project" options={PROJECT_OPTIONS} defaultSelected={['larkspur']} />
                            <FilterChip facet="By" options={PEOPLE_OPTIONS} multiple selected={people} onSelectedChange={setPeople} />
                        </>
                    }
                    columns={COLUMNS}
                    rows={rows}
                    rowKey={(run) => run.id}
                    onOpen={setChosen}
                    opened={(run) => run.id === chosen.id}
                    total={1_284}
                    minWidth="40rem"
                    className="min-w-0 flex-1"
                />
                <Row gap="none" align="stretch" from="xl" className="self-stretch">
                    <Inspector
                        title={<span className="font-mono">{chosen.prompt}</span>}
                        code={chosen.id}
                        status={
                            <>
                                <StatusChip status={chosen.state} />
                                <span>
                                    by <span className="text-foreground">{chosen.by}</span> at {chosen.when}
                                </span>
                            </>
                        }
                        actions={
                            <>
                                <Button size="sm" variant="outline">
                                    <FlaskConical aria-hidden />
                                    Open in playground
                                </Button>
                                <Button size="sm" variant="ghost">
                                    <Columns3 aria-hidden />
                                    Compare
                                </Button>
                            </>
                        }
                        menu={
                            <>
                                <DropdownMenuItem>Copy the request</DropdownMenuItem>
                                <DropdownMenuItem>Add to a dataset</DropdownMenuItem>
                            </>
                        }
                    >
                        <InspectorSection title="Parameters">
                            <DescriptionList
                                termWidth="7rem"
                                items={[
                                    { term: 'Model', value: chosen.model, code: true },
                                    { term: 'Temperature', value: '0.7', code: true },
                                    { term: 'Top p', value: '0.9', code: true },
                                    { term: 'Max tokens', value: '1,024', code: true },
                                ]}
                            />
                        </InspectorSection>
                        <InspectorSection title="Usage">
                            <DescriptionList
                                termWidth="7rem"
                                items={[
                                    { term: 'Tokens in', value: '184' },
                                    {
                                        term: 'Tokens out',
                                        value: chosen.tokens.toLocaleString('en-US'),
                                    },
                                    { term: 'Latency', value: chosen.latency },
                                    { term: 'First token', value: '240 ms' },
                                ]}
                            />
                        </InspectorSection>
                        <InspectorSection title="Answer">
                            <Markdown content={ANSWER} className="text-muted-foreground" />
                        </InspectorSection>
                    </Inspector>
                </Row>
            </Row>
        </Page>
    )
}

const collection = (id: string, label: string, children: TreeNode[]): TreeNode => ({
    id,
    label,
    icon: Folder,
    openIcon: FolderOpen,
    meta: children.length,
    children,
})
const saved = (id: string): TreeNode => ({ id, label: id, icon: FileText })

const COLLECTIONS: TreeNode[] = [
    collection('exports', 'Exports', [saved('failure-note'), saved('export-check'), saved('index-report')]),
    collection('digests', 'Digests', [saved('digest-summary'), saved('digest-subject')]),
    collection('orders', 'Orders', [saved('order-tags')]),
    saved('scratch'),
]

/** Counts what each collection holds after a move. */
const counted = (nodes: TreeNode[]): TreeNode[] =>
    nodes.map((node) => (node.children === undefined ? node : { ...node, meta: node.children.length }))

/**
 * The saved prompts in their collections: a prompt dragged by its upper or lower edge goes beside
 * another, by its middle into a collection, and Alt (Option) with the arrows moves the focused one.
 */
function PromptsPage() {
    const [nodes, setNodes] = useState(COLLECTIONS)
    return (
        <Page>
            <PageHeader
                title="Prompts"
                count="7 prompts"
                actions={
                    <>
                        <Button size="sm" variant="outline">
                            New collection
                        </Button>
                        <Button size="sm">
                            <Plus aria-hidden />
                            New prompt
                        </Button>
                    </>
                }
            />
            <Section title="Collections" flush>
                <Tree
                    label="Prompts"
                    nodes={nodes}
                    selectionMode="none"
                    defaultExpanded={['exports', 'digests', 'orders']}
                    onMove={(id, into, index) => setNodes(counted(moveTreeNode(nodes, id, { into, index })))}
                    className="p-1"
                />
            </Section>
        </Page>
    )
}

function PlaygroundApp({ view, children }: { view: View; children: ReactNode }) {
    const [collapsed, setCollapsed] = useState(false)
    return (
        <TooltipProvider>
            <Shell
                rail={
                    <Rail
                        mark={<TidevannMark />}
                        name="Tidevann"
                        groups={groups(view)}
                        defaultExpanded={['prompts']}
                        collapsed={collapsed}
                        onCollapsedChange={setCollapsed}
                        foot={
                            <AccountMenu
                                name="ada"
                                image={pictureOf('ada')}
                                where="tidevann.example.org"
                                collapsed={collapsed}
                                onSettings={() => undefined}
                            />
                        }
                    />
                }
                top={<TopBar trail={TRAILS[view]} onSearch={() => undefined} />}
                panel={
                    view === 'prompt' ? (
                        <SidePanel
                            tabs={[
                                {
                                    id: 'parameters',
                                    label: 'Parameters',
                                    content: <Parameters />,
                                },
                            ]}
                        />
                    ) : undefined
                }
            >
                {children}
            </Shell>
        </TooltipProvider>
    )
}

const meta: Meta = { title: 'Apps/Playground' }
export default meta

/** A prompt in the editor with its variable and the answer under it, the model and sampling in the side panel. */
export const Prompt: StoryObj = {
    render: () => (
        <PlaygroundApp view="prompt">
            <PromptPage />
        </PlaygroundApp>
    ),
}

/**
 * The same prompt answered by three models side by side, the last still streaming, each with its
 * tokens and timing. A column's grip puts the models in another order; with it focused, the arrows
 * move its column a place.
 */
export const Compare: StoryObj = {
    render: () => (
        <PlaygroundApp view="compare">
            <ComparePage />
        </PlaygroundApp>
    ),
}

/** Every run with its model, tokens and latency, the chosen one in the inspector with its parameters and answer. */
export const History: StoryObj = {
    render: () => (
        <PlaygroundApp view="history">
            <HistoryPage />
        </PlaygroundApp>
    ),
}

/**
 * The saved prompts in their collections, put in order and moved between collections by drag: a
 * line shows where a prompt lands beside another, a ring the collection it goes into.
 */
export const Prompts: StoryObj = {
    render: () => (
        <PlaygroundApp view="prompts">
            <PromptsPage />
        </PlaygroundApp>
    ),
}
