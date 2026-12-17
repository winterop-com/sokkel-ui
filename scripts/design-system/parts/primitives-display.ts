/** The design system's parts from docs/components.md's Primitives: Actions, Chat, Code, Display and Feedback. */
import type { Part } from '../parts'

export const parts: Part[] = [
    {
        name: 'Button',
        module: 'ui/button',
        group: 'Actions',
        height: 136,
        shows: 'Every variant at the ordinary size, then the four sizes, a busy button and one shut with a reason.',
        preview: `
var variants = ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'];
render(h('div', { className: 'flex flex-col gap-4' },
    h('div', { className: 'flex flex-wrap items-center gap-3' }, variants.map(function (v) { return h(S.Button, { key: v, variant: v }, v === 'default' ? 'Run now' : v === 'destructive' ? 'Delete' : v === 'link' ? 'View logs' : v === 'outline' ? 'New job' : v === 'secondary' ? 'Export' : 'Cancel') })),
    h('div', { className: 'flex flex-wrap items-center gap-3' },
        ['xs', 'sm', 'md', 'lg'].map(function (s) { return h(S.Button, { key: s, size: s, variant: 'outline' }, 'Size ' + s) }),
        h(S.Button, { busy: true }, 'Saving'),
        h(S.Button, { reason: 'The worker is not answering' }, 'Run now'))))`,
    },
    {
        name: 'Badge',
        module: 'ui/badge',
        group: 'Status',
        height: 72,
        shows: 'Each variant with a short value.',
        preview: `
render(h('div', { className: 'flex flex-wrap items-center gap-3' },
    h(S.Badge, null, 'new'), h(S.Badge, { variant: 'secondary' }, 'v0.41.5'), h(S.Badge, { variant: 'outline' }, 'harbor'),
    h(S.Badge, { variant: 'destructive' }, 'blocked'), h(S.Badge, { variant: 'secondary', kind: 'violet' }, 'juniper')))`,
    },
    {
        name: 'Progress',
        module: 'ui/progress',
        group: 'Status',
        height: 140,
        shows: 'An upload part way and an export nearly done, each with its label and value.',
        preview: `
render(h('div', { className: 'grid max-w-md gap-5' },
    h(S.Progress, { value: 35 }, h(S.ProgressLabel, null, 'Uploading orders.csv'), h(S.ProgressValue, null)),
    h(S.Progress, { value: 92 }, h(S.ProgressLabel, null, 'nightly-export'), h(S.ProgressValue, null))))`,
    },
    {
        name: 'Meter',
        module: 'ui/meter',
        group: 'Status',
        height: 168,
        shows: "The worker's disk at three fills against bounds of 70 and 90 percent: good, the warning tone, critical.",
        preview: `
render(h('div', { className: 'grid max-w-md gap-5' }, [46, 82, 96].map(function (v) {
    return h(S.Meter, { key: v, value: v, low: 70, high: 90 }, h(S.MeterLabel, null, 'Disk on worker'), h(S.MeterValue, null));
})))`,
    },
    {
        name: 'Card',
        module: 'ui/card',
        group: 'Layout',
        height: 232,
        shows: 'A job as a card: its title and line, an action in the header, a sentence of content and the actions in the footer.',
        preview: `
render(h('div', { className: 'max-w-md' }, h(S.Card, null,
    h(S.CardHeader, null, h(S.CardTitle, null, 'nightly-export'), h(S.CardDescription, null, 'Every day at 02:00 on the worker'), h(S.CardAction, null, h(S.StatusChip, { status: 'succeeded' }))),
    h(S.CardContent, null, 'Exports the day\\u2019s orders from harbor to api.example.org and sends the digest to ada.'),
    h(S.CardFooter, { className: 'gap-2' }, h(S.Button, { variant: 'outline', size: 'sm' }, 'View runs'), h(S.Button, { size: 'sm' }, 'Run now')))))`,
    },
    {
        name: 'ButtonGroup',
        module: 'ui/button-group',
        group: 'Actions',
        height: 72,
        shows: 'Buttons joined into one control: tabs of a page, a main action with its menu split off, a pager with its word, an address with its copy button, and Pause and Cancel for a running run.',
        icons: ['ChevronDown', 'ChevronLeft', 'ChevronRight', 'Copy', 'Pause', 'Square'],
        preview: `
var I = S.Icons;
render(h('div', { className: 'flex flex-wrap items-start gap-6' },
    h(S.ButtonGroup, null,
        h(S.Button, { variant: 'outline' }, 'Runs'), h(S.Button, { variant: 'outline' }, 'Schedules'), h(S.Button, { variant: 'outline' }, 'Alerts')),
    h(S.ButtonGroup, null,
        h(S.Button, null, 'Run now'), h(S.ButtonGroupSeparator, null),
        h(S.Button, { square: true, 'aria-label': 'More run options' }, h(I.ChevronDown))),
    h(S.ButtonGroup, null,
        h(S.ButtonGroupText, null, 'Page'),
        h(S.Button, { variant: 'outline', square: true, 'aria-label': 'Previous page' }, h(I.ChevronLeft)),
        h(S.Button, { variant: 'outline', square: true, 'aria-label': 'Next page' }, h(I.ChevronRight))),
    h(S.ButtonGroup, null,
        h(S.Input, { readOnly: true, defaultValue: 'https://api.example.org', 'aria-label': 'Base URL' }),
        h(S.Button, { variant: 'outline', square: true, 'aria-label': 'Copy base URL' }, h(I.Copy))),
    h(S.ButtonGroup, null,
        h(S.Button, { variant: 'outline', size: 'sm' }, h(I.Pause, { 'data-icon': 'inline-start' }), 'Pause'),
        h(S.Button, { variant: 'outline', size: 'sm' }, h(I.Square, { 'data-icon': 'inline-start' }), 'Cancel'))))`,
    },
    {
        name: 'Kbd',
        module: 'ui/kbd',
        group: 'Actions',
        height: 264,
        shows: 'Keys alone, as a word and as an icon, then a list of shortcuts, each beside its keys.',
        icons: ['Command', 'CornerDownLeft'],
        preview: `
var shortcuts = [
    { keys: ['Ctrl', 'K'], does: 'Search jobs, runs and services' },
    { keys: ['G', 'R'], does: 'Go to runs' },
    { keys: ['G', 'J'], does: 'Go to jobs' },
    { keys: ['Ctrl', 'Enter'], does: 'Run the open job' },
    { keys: ['Esc'], does: 'Close the side panel' },
];
render(h(S.Stack, { gap: 'lg', className: 'max-w-md' },
    h(S.Row, { gap: 'lg', wrap: true },
        h(S.Kbd, null, 'K'), h(S.Kbd, null, 'Esc'), h(S.Kbd, null, h(S.Icons.Command)),
        h(S.KbdGroup, null, h(S.Kbd, null, 'Ctrl'), h(S.Kbd, null, 'K')),
        h(S.KbdGroup, null, h(S.Kbd, null, 'Shift'), h('span', { className: 'text-xs text-muted-foreground' }, '+'), h(S.Kbd, null, h(S.Icons.CornerDownLeft)))),
    h(S.Surface, null, h('ul', { className: 'divide-y divide-border' }, shortcuts.map(function (s) {
        return h(S.Row, { key: s.does, as: 'li', gap: 'md', justify: 'between', className: 'px-3 py-2 text-sm' },
            h('span', null, s.does),
            h(S.KbdGroup, null, s.keys.map(function (k) { return h(S.Kbd, { key: k }, k) })));
    })))))`,
    },
    {
        name: 'Toggle',
        module: 'ui/toggle',
        group: 'Actions',
        height: 132,
        shows: 'An icon toggle in both variants at the three sizes, then Wrap lines off and on, and the bar over a log with Wrap on and Follow off.',
        icons: ['Bold', 'WrapText', 'Pin'],
        preview: `
var I = S.Icons;
var icons = [];
['default', 'outline'].forEach(function (v) { ['sm', 'md', 'lg'].forEach(function (s) { icons.push(h(S.Toggle, { key: v + s, variant: v, size: s, 'aria-label': 'Bold', defaultPressed: s === 'md' }, h(I.Bold))) }) });
render(h(S.Stack, { gap: 'lg' },
    h(S.Row, { gap: 'lg', wrap: true }, icons),
    h(S.Row, { gap: 'lg', wrap: true },
        h(S.Toggle, { variant: 'outline' }, h(I.WrapText, { 'data-icon': 'inline-start' }), 'Wrap lines'),
        h(S.Toggle, { variant: 'outline', defaultPressed: true }, h(I.WrapText, { 'data-icon': 'inline-start' }), 'Wrap lines'),
        h(S.Toggle, { variant: 'outline', disabled: true }, 'Wrap lines'),
        h(S.Row, { gap: '2xs' },
            h(S.Toggle, { size: 'sm', defaultPressed: true }, h(I.WrapText, { 'data-icon': 'inline-start' }), 'Wrap'),
            h(S.Toggle, { size: 'sm' }, h(I.Pin, { 'data-icon': 'inline-start' }), 'Follow')))))`,
    },
    {
        name: 'ToggleGroup',
        module: 'ui/toggle-group',
        group: 'Actions',
        height: 128,
        shows: 'A view switch (list, table, grid) plain, outlined, joined and down the side, then a filter of run states with two pressed at once.',
        icons: ['List', 'Rows3', 'LayoutGrid'],
        preview: `
var I = S.Icons;
function Views(props) {
    return h(S.ToggleGroup, Object.assign({ defaultValue: ['list'] }, props),
        h(S.ToggleGroupItem, { value: 'list', 'aria-label': 'List' }, h(I.List)),
        h(S.ToggleGroupItem, { value: 'table', 'aria-label': 'Table' }, h(I.Rows3)),
        h(S.ToggleGroupItem, { value: 'grid', 'aria-label': 'Grid' }, h(I.LayoutGrid)));
}
render(h(S.Row, { gap: 'xl', align: 'start', wrap: true },
    h(Views, null),
    h(Views, { variant: 'outline' }),
    h(Views, { variant: 'outline', spacing: 0 }),
    h(Views, { variant: 'outline', orientation: 'vertical', spacing: 0 }),
    h(S.ToggleGroup, { variant: 'outline', multiple: true, defaultValue: ['succeeded', 'failed'] },
        h(S.ToggleGroupItem, { value: 'succeeded' }, 'Succeeded'),
        h(S.ToggleGroupItem, { value: 'failed' }, 'Failed'),
        h(S.ToggleGroupItem, { value: 'running' }, 'Running'))))`,
    },
    {
        name: 'Attachment',
        module: 'ui/attachment',
        group: 'Chat',
        height: 176,
        shows: 'Files on a message in each state: uploading, being checked and failed with Retry, then two done with Remove, grouped as they sit above a message.',
        icons: ['FileSpreadsheet', 'FileText', 'RotateCcw', 'X'],
        preview: `
var I = S.Icons;
function File(props) {
    return h(S.Attachment, { state: props.state, size: props.size },
        h(S.AttachmentMedia, null, props.media || h(props.icon || I.FileSpreadsheet)),
        h(S.AttachmentContent, null, h(S.AttachmentTitle, null, props.title), h(S.AttachmentDescription, null, props.detail)),
        props.action ? h(S.AttachmentActions, null, h(S.AttachmentAction, { 'aria-label': props.action[0] }, h(props.action[1]))) : null);
}
render(h(S.Stack, { gap: 'lg' },
    h(S.Row, { gap: 'lg', align: 'start', wrap: true },
        h(File, { state: 'uploading', media: h(S.Spinner), title: 'orders-2026-10.csv', detail: '2.1 of 4.2 KB' }),
        h(File, { state: 'processing', title: 'orders-2026-10.csv', detail: 'Checking against the orders rules' }),
        h(File, { state: 'error', title: 'orders-2026-09.csv', detail: 'Larger than the 16 MB limit', action: ['Retry', I.RotateCcw] })),
    h(S.AttachmentGroup, null,
        h(File, { state: 'done', title: 'orders-2026-10.csv', detail: 'CSV, 4.2 KB', action: ['Remove', I.X] }),
        h(File, { state: 'done', icon: I.FileText, title: 'import-orders.yaml', detail: 'Job, 0.6 KB', action: ['Remove', I.X] }))))`,
    },
    {
        name: 'Bubble',
        module: 'ui/bubble',
        group: 'Chat',
        height: 344,
        shows: "A short exchange about a schedule: the person's two bubbles grouped at the end, the answer's muted and tinted bubbles at the start, and one with a reaction on its corner.",
        icons: ['Check'],
        preview: `
render(h(S.Stack, { gap: 'lg', className: 'max-w-2xl' },
    h(S.Message, { align: 'end' }, h(S.MessageContent, null, h(S.BubbleGroup, null,
        h(S.Bubble, { align: 'end' }, h(S.BubbleContent, null, 'Is the schedule on nightly-export still active?')),
        h(S.Bubble, { align: 'end' }, h(S.BubbleContent, null, 'It ran at 14:02 and I did not expect that.'))))),
    h(S.Message, null, h(S.MessageContent, null, h(S.BubbleGroup, null,
        h(S.Bubble, { variant: 'muted' }, h(S.BubbleContent, null, 'Yes. The schedule every-hour fires at minute 2, so the next run is at 15:02.')),
        h(S.Bubble, { variant: 'tinted' }, h(S.BubbleContent, null, 'Pause it from the Schedules page, or say so here and I will.'))))),
    h(S.Message, { align: 'end' }, h(S.MessageContent, null,
        h(S.Bubble, { align: 'end', variant: 'outline' }, h(S.BubbleContent, null, 'Thanks, that is what I needed.'),
            h(S.BubbleReactions, null, h(S.Icons.Check, { className: 'size-3.5' })))))))`,
    },
    {
        name: 'Marker',
        module: 'ui/marker',
        group: 'Chat',
        height: 216,
        shows: 'Markers between messages: the day as a separator line, and a schedule paused as an event with its icon.',
        icons: ['Pause'],
        preview: `
render(h(S.Stack, { gap: 'lg', className: 'max-w-2xl' },
    h(S.Marker, { variant: 'separator' }, h(S.MarkerContent, null, '2026-11-04')),
    h(S.Message, { align: 'end' }, h(S.MessageContent, null,
        h(S.Bubble, { align: 'end' }, h(S.BubbleContent, null, 'Pause sync-inventory until the api service is back.')))),
    h(S.Marker, null, h(S.MarkerIcon, null, h(S.Icons.Pause)), h(S.MarkerContent, null, 'Schedule every-hour on sync-inventory paused at 14:06')),
    h(S.Message, null, h(S.MessageContent, null,
        h(S.Bubble, { variant: 'muted' }, h(S.BubbleContent, null, 'Paused. It will not run until you resume the schedule.'))))))`,
    },
    {
        name: 'Message',
        module: 'ui/message',
        group: 'Chat',
        height: 380,
        shows: "The assistant's message at the start with its avatar and header, the person's at the end with a footer, a running tool call, and the person's two messages grouped.",
        icons: ['Bot'],
        preview: `
function Assistant() { return h(S.MessageAvatar, { className: 'size-8 text-muted-foreground' }, h(S.Icons.Bot, { className: 'size-4' })) }
render(h(S.Stack, { gap: 'xl', className: 'max-w-2xl' },
    h(S.Message, null, h(Assistant), h(S.MessageContent, null,
        h(S.MessageHeader, null, 'Assistant'),
        h(S.Bubble, { variant: 'muted' }, h(S.BubbleContent, null, 'The last run of nightly-export succeeded in 1.2s.')))),
    h(S.Message, { align: 'end' }, h(S.MessageAvatar, { className: 'size-8 text-xs font-medium' }, 'AL'), h(S.MessageContent, null,
        h(S.Bubble, { align: 'end' }, h(S.BubbleContent, null, 'Show me the runs that failed today.')),
        h(S.MessageFooter, null, '2026-11-04 14:05'))),
    h(S.Message, null, h(Assistant), h(S.MessageContent, null,
        h(S.Trace, null, h(S.TraceLine, { status: 'running' }, h(S.TraceTitle, null, 'Reading runs of import-orders'))))),
    h(S.MessageGroup, null,
        h(S.Message, { align: 'end' }, h(S.MessageContent, null, h(S.Bubble, { align: 'end' }, h(S.BubbleContent, null, 'Pause the schedule on import-orders.')))),
        h(S.Message, { align: 'end' }, h(S.MessageContent, null, h(S.Bubble, { align: 'end' }, h(S.BubbleContent, null, 'Only until tomorrow morning.')))))))`,
    },
    {
        name: 'MessageScroller',
        module: 'ui/message-scroller',
        group: 'Chat',
        height: 416,
        shows: 'A conversation about the morning runs in its scrolling column, opened at its end, with the button that scrolls back to the start.',
        icons: ['Bot'],
        preview: `
var turns = [
    { id: 'm1', from: 'person', text: 'Which jobs ran this morning?', at: '2026-11-04 09:12' },
    { id: 'm2', from: 'assistant', text: 'Four: nightly-export, sync-inventory, rebuild-index and send-digest. Three succeeded; sync-inventory failed at 09:41.', at: '2026-11-04 09:12' },
    { id: 'm3', from: 'person', text: 'Why did sync-inventory fail?', at: '2026-11-04 09:13' },
    { id: 'm4', from: 'assistant', text: 'The step transform rejected an item of inventory.json without a SKU. The rules for inventory require one.', at: '2026-11-04 09:13' },
    { id: 'm5', from: 'person', text: 'Rerun it with the fixed export.', at: '2026-11-04 09:20' },
    { id: 'm6', from: 'assistant', text: 'Run 01a1a4f0 of sync-inventory succeeded in 3.8s.', at: '2026-11-04 09:21' },
    { id: 'm7', from: 'person', text: 'Why did import-orders fail at 14:02?', at: '2026-11-04 14:03' },
    { id: 'm8', from: 'assistant', text: 'The validate step found 37 rows of orders-2026-10.csv whose amount is not a number, so it stopped the run before upload.', at: '2026-11-04 14:03' },
];
function Turn(props) {
    var mine = props.turn.from === 'person';
    return h(S.Message, { align: mine ? 'end' : 'start' },
        mine ? null : h(S.MessageAvatar, { className: 'size-8 text-muted-foreground' }, h(S.Icons.Bot, { className: 'size-4' })),
        h(S.MessageContent, null,
            h(S.Bubble, { align: mine ? 'end' : 'start', variant: mine ? 'default' : 'muted' }, h(S.BubbleContent, null, props.turn.text)),
            h(S.MessageFooter, null, props.turn.at)));
}
render(h(S.Surface, { className: 'h-96 w-full max-w-xl' },
    h(S.MessageScrollerProvider, { defaultScrollPosition: 'end' },
        h(S.MessageScroller, null,
            h(S.MessageScrollerViewport, { 'aria-label': 'Conversation' },
                h(S.MessageScrollerContent, { className: 'p-4' }, turns.map(function (t) {
                    return h(S.MessageScrollerItem, { key: t.id, messageId: t.id, scrollAnchor: t.from === 'person' }, h(Turn, { turn: t }));
                }))),
            h(S.MessageScrollerButton, { direction: 'start' }),
            h(S.MessageScrollerButton, { direction: 'end' })))))`,
    },
    {
        name: 'Questionnaire',
        module: 'ui/questionnaire',
        group: 'Chat',
        height: 336,
        shows: 'Questions the assistant asks back in its message, at the second of three: the progress above, two lettered choices with descriptions, and Previous, Skip and Next.',
        icons: ['Bot'],
        preview: `
var steps = [
    { name: 'action', choices: [{ value: 'rerun' }, { value: 'pause' }, { value: 'edit' }] },
    { name: 'source', choices: [{ value: 'api' }, { value: 'upload' }] },
    { name: 'note' },
];
render(h('div', { className: 'max-w-2xl' }, h(S.Message, null,
    h(S.MessageAvatar, { className: 'size-8 text-muted-foreground' }, h(S.Icons.Bot, { className: 'size-4' })),
    h(S.MessageContent, null, h(S.Surface, { pad: true },
        h(S.Questionnaire, { shortcuts: 'letters', items: steps, defaultItem: 'source' },
            h(S.QuestionnaireProgress, null),
            h(S.QuestionnaireItem, { name: 'action' },
                h(S.QuestionnaireTitle, null, 'What should happen to import-orders?'),
                h(S.QuestionnaireChoices, null,
                    h(S.QuestionnaireChoice, { value: 'rerun' }, 'Rerun it now'),
                    h(S.QuestionnaireChoice, { value: 'pause' }, 'Pause its schedule'),
                    h(S.QuestionnaireChoice, { value: 'edit', defaultChecked: true }, 'Change the validate step'))),
            h(S.QuestionnaireItem, { name: 'source' },
                h(S.QuestionnaireTitle, null, 'Which rows should validate check?'),
                h(S.QuestionnaireDescription, null, 'The api had no orders for 2026-10 at 14:02; your uploaded CSV has 2,184.'),
                h(S.QuestionnaireChoices, null,
                    h(S.QuestionnaireChoice, { value: 'api' }, 'The orders from the api', h(S.QuestionnaireChoiceDescription, null, 'As it is configured now')),
                    h(S.QuestionnaireChoice, { value: 'upload', defaultChecked: true }, 'The uploaded orders-2026-10.csv', h(S.QuestionnaireChoiceDescription, null, 'Checked against the orders rules')))),
            h(S.QuestionnaireItem, { name: 'note' },
                h(S.QuestionnaireTitle, null, 'Anything to add to the change?'),
                h(S.QuestionnaireInput, { placeholder: 'A note for the run log' })),
            h(S.QuestionnaireActions, null,
                h(S.QuestionnairePrevious, null), h(S.QuestionnaireSkip, null), h(S.QuestionnaireNext, null), h(S.QuestionnaireSubmit, null))))))))`,
    },
    {
        name: 'Trace',
        module: 'ui/trace',
        group: 'Chat',
        height: 288,
        shows: 'The steps an assistant took to answer: a search, a run read and opened to its facts, a failed log read opened to its line, and a file read.',
        icons: ['Search', 'FileText', 'TriangleAlert', 'Check'],
        preview: `
var I = S.Icons;
function Line(props) {
    return h(S.TraceLine, { status: props.status },
        h(S.TraceIcon, null, h(props.icon)), h(S.TraceTitle, null, props.title), h(S.TraceDescription, null, props.took));
}
render(h('div', { className: 'max-w-2xl' }, h(S.Trace, null,
    h(Line, { icon: I.Search, title: 'Found the last failed run of import-orders', took: '0.1s' }),
    h(S.TraceCollapsible, { defaultOpen: true },
        h(S.TraceCollapsibleTrigger, null, h(Line, { icon: I.FileText, title: 'Read run 01a1a5c2', took: '0.2s' })),
        h(S.TraceCollapsibleContent, null, h(S.DescriptionList, { items: [
            { term: 'started', value: '2026-11-04 14:02', code: true },
            { term: 'state', value: 'failed', code: true },
            { term: 'step', value: 'validate', code: true },
            { term: 'took', value: '0.3s', code: true },
        ] }))),
    h(S.TraceCollapsible, { defaultOpen: true },
        h(S.TraceCollapsibleTrigger, null, h(Line, { status: 'error', icon: I.TriangleAlert, title: 'Read the log of step validate', took: '0.1s' })),
        h(S.TraceCollapsibleContent, null, h('p', { className: 'font-mono text-xs' }, '14:02:07 validate failed: 37 of 2,184 rows have an amount that is not a number'))),
    h(Line, { icon: I.Check, title: 'Read jobs/import-orders.yaml', took: '0.1s' }))))`,
    },
    {
        name: 'CodeBlock',
        module: 'ui/code-block',
        group: 'Code and documents',
        height: 544,
        shows: "A job's file with line numbers under its header and copy button, the line where validate failed marked and a footer saying so; shown plain, without the highlighter's colors.",
        icons: ['FileText'],
        preview: `
var job = [
    'code: import-orders',
    'name: Import orders',
    'schedule: "0 2 * * *"',
    'steps:',
    '  fetch:',
    '    uses: http.get',
    '    with:',
    '      service: api',
    '      path: /v1/orders/export?month=2026-10',
    '  validate:',
    '    uses: rows.check',
    '    with:',
    '      input: $' + '{{ steps.fetch.output }}',
    '      expression: .amount | type == "number"',
    '      message: amount is not a number in orders-2026-10.csv',
    '  upload:',
    '    uses: bucket.put',
    '    with:',
    '      bucket: harbor-exports',
];
render(h(S.CodeBlock, null,
    h(S.CodeBlockHeader, null,
        h(S.CodeBlockTitle, null, h(S.Icons.FileText), 'jobs/import-orders.yaml'),
        h(S.CodeBlockActions, null, h(S.CodeBlockCopyButton, { value: job.join('\\n') }))),
    h(S.CodeBlockContent, { lineNumbers: true }, job.map(function (line, at) {
        return h(S.CodeBlockLine, { key: at, variant: at + 1 === 14 ? 'highlighted' : 'default' }, line);
    })),
    h(S.CodeBlockFooter, { className: 'text-xs' }, 'The validate step stopped run 01a1a5c2 on line 14.')))`,
    },
    {
        name: 'Accordion',
        module: 'ui/accordion',
        group: 'Layout',
        height: 240,
        shows: "A run's steps as an accordion: the failed validate step open with what happened, and upload, which never ran, disabled.",
        preview: `
function Step(props) {
    return h(S.AccordionTrigger, null, h(S.Row, { as: 'span', gap: 'md', justify: 'between', className: 'flex-1 pr-3' },
        h('span', { className: 'font-mono' }, props.code),
        h('span', { className: 'text-xs tabular-nums ' + (props.tone || 'text-muted-foreground') }, props.detail)));
}
render(h(S.Stack, { gap: 'sm', className: 'max-w-2xl' },
    h('h2', { className: 'text-sm font-medium' }, 'Run ', h('span', { className: 'font-mono' }, '01a1a5c2'), ' of ', h('span', { className: 'font-mono' }, 'nightly-export')),
    h(S.Accordion, { defaultValue: ['validate'] },
        h(S.AccordionItem, { value: 'fetch' }, h(Step, { code: 'fetch', detail: '0.8s' }),
            h(S.AccordionContent, null, h('p', { className: 'text-muted-foreground' }, 'Read 312 orders at 2026-11-04 14:02.'))),
        h(S.AccordionItem, { value: 'validate' }, h(Step, { code: 'validate', detail: 'failed, 0.3s', tone: 'text-status-failed-ink' }),
            h(S.AccordionContent, null, h('p', { className: 'text-muted-foreground' }, 'Order 41 has no customer. The run stopped here.'))),
        h(S.AccordionItem, { value: 'upload', disabled: true }, h(Step, { code: 'upload', detail: 'skipped' }),
            h(S.AccordionContent, null, 'Not reached.')))))`,
    },
    {
        name: 'Alert',
        module: 'ui/alert',
        group: 'Feedback',
        height: 216,
        shows: 'A notice with its icon, a refused upload in the destructive variant, a failed run with Retry as its action, and a title alone.',
        icons: ['Info', 'CircleAlert', 'RefreshCw'],
        preview: `
var I = S.Icons;
render(h(S.Stack, { gap: 'md', className: 'max-w-xl' },
    h(S.Alert, null, h(I.Info),
        h(S.AlertTitle, null, 'The harbor project moves to a new region tonight'),
        h(S.AlertDescription, null, 'Jobs keep running; expect a short pause at 02:00.')),
    h(S.Alert, { variant: 'destructive' }, h(I.CircleAlert),
        h(S.AlertTitle, null, 'Run 01a1a5c2 failed'),
        h(S.AlertDescription, null, 'Step ', h('span', { className: 'font-mono' }, 'validate'), ' stopped the run at 2026-11-04 14:02.'),
        h(S.AlertAction, null, h(S.Button, { size: 'xs', variant: 'outline' }, h(I.RefreshCw, { 'data-icon': 'inline-start' }), 'Retry'))),
    h(S.Alert, null, h(S.AlertTitle, null, 'Runs are paused for nightly-export.'))))`,
    },
    {
        name: 'AspectRatio',
        module: 'ui/aspect-ratio',
        group: 'Layout',
        height: 208,
        shows: 'Boxes held at 16 / 9, 4 / 3, 1 / 1 and 21 / 9 across four columns, each named.',
        preview: `
var ratios = [['16 / 9', 16 / 9], ['4 / 3', 4 / 3], ['1 / 1', 1], ['21 / 9', 21 / 9]];
render(h(S.Columns, { count: 4, min: '2xs', className: 'max-w-2xl' }, ratios.map(function (r) {
    return h(S.Stack, { key: r[0], gap: 'sm' },
        h(S.AspectRatio, { ratio: r[1], className: 'rounded-lg border bg-muted' },
            h(S.Row, { as: 'span', gap: 'none', justify: 'center', className: 'absolute inset-0 font-mono text-xs text-muted-foreground' }, r[0])),
        h('p', { className: 'text-xs text-muted-foreground' }, r[0]));
})))`,
    },
    {
        name: 'Avatar',
        module: 'ui/avatar',
        group: 'Data',
        height: 224,
        shows: 'Avatars at three sizes with initials, a picture and a badge, a group with a count for the rest, and the people who changed a job, each beside their change.',
        icons: ['Check'],
        preview: `
var picture = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#5b7a99"/><circle cx="20" cy="16" r="7" fill="#dbe4ee"/><rect x="8" y="26" width="24" height="14" rx="7" fill="#dbe4ee"/></svg>');
var changes = [
    ['AL', 'ada', 'changed the schedule of nightly-export', '2026-11-04 14:02'],
    ['GH', 'grace', 'added the validate step', '2026-11-03 09:15'],
    ['LT', 'linus', 'renamed the job to nightly-export', '2026-11-02 17:40'],
];
render(h(S.Stack, { gap: 'xl' },
    h(S.Row, { gap: 'xl', align: 'end', wrap: true },
        ['sm', 'md', 'lg'].map(function (s) { return h(S.Avatar, { key: 'f' + s, size: s }, h(S.AvatarFallback, null, 'AL')) }),
        ['sm', 'md', 'lg'].map(function (s) { return h(S.Avatar, { key: 'i' + s, size: s }, h(S.AvatarImage, { src: picture, alt: 'ada' }), h(S.AvatarFallback, null, 'AL')) }),
        h(S.Avatar, { size: 'lg' }, h(S.AvatarFallback, null, 'GH'), h(S.AvatarBadge, null, h(S.Icons.Check))),
        h(S.AvatarGroup, null,
            h(S.Avatar, { size: 'lg' }, h(S.AvatarFallback, null, 'AL')),
            h(S.Avatar, { size: 'lg' }, h(S.AvatarFallback, null, 'MH')),
            h(S.AvatarGroupCount, null, '+4'))),
    h(S.Stack, { className: 'max-w-md' },
        h('p', { className: 'text-sm font-medium' }, 'Who changed nightly-export'),
        changes.map(function (c) {
            return h(S.Row, { key: c[1], gap: 'md', wrap: true },
                h(S.Avatar, { size: 'sm' }, h(S.AvatarFallback, null, c[0])),
                h('p', { className: 'min-w-0 flex-1 text-sm' }, h('span', { className: 'font-mono' }, c[1]), ' ' + c[2]),
                h('span', { className: 'text-xs text-muted-foreground tabular-nums' }, c[3]));
        }))))`,
    },
    {
        name: 'Empty',
        module: 'ui/empty',
        group: 'Feedback',
        height: 256,
        shows: 'An empty folder that says how files get there, led by its icon, with Upload a file.',
        icons: ['FileUp', 'Upload'],
        preview: `
render(h(S.Empty, { className: 'border' },
    h(S.EmptyHeader, null,
        h(S.EmptyMedia, { variant: 'icon' }, h(S.Icons.FileUp)),
        h(S.EmptyTitle, null, 'No files in harbor'),
        h(S.EmptyDescription, null, 'Upload a file, such as orders-2026-10.csv, or let a job write one here. ', h('a', { href: '#' }, 'Read about file formats'), '.')),
    h(S.EmptyContent, null, h(S.Button, null, h(S.Icons.Upload, { 'data-icon': 'inline-start' }), 'Upload a file'))))`,
    },
    {
        name: 'Item',
        module: 'ui/item',
        group: 'Data',
        height: 376,
        shows: 'An outlined item with its icon, title, line and action, then jobs as a flush list of linked items, each with its last state.',
        icons: ['ListChecks'],
        preview: `
var jobs = [
    { code: 'nightly-export', name: 'Nightly export', last: 'succeeded', when: '2026-11-04 14:02' },
    { code: 'sync-inventory', last: 'failed', when: '2026-11-04 13:45' },
    { code: 'rebuild-index', name: 'Rebuild search index', last: 'running', when: '2026-11-04 14:05' },
    { code: 'send-digest', name: 'Weekly digest', last: 'cancelled', when: '2026-11-03 08:00' },
];
render(h(S.Stack, { gap: 'xl', className: 'max-w-2xl' },
    h(S.Item, { variant: 'outline' },
        h(S.ItemMedia, { variant: 'icon' }, h(S.Icons.ListChecks)),
        h(S.ItemContent, null, h(S.ItemTitle, null, 'Nightly export'), h(S.ItemDescription, null, 'Exports the day\\u2019s orders every night at 02:00.')),
        h(S.ItemActions, null, h(S.Button, { variant: 'outline', size: 'sm' }, 'Open'))),
    h(S.ItemGroup, { flush: true }, jobs.map(function (job, at) {
        return h('div', { key: job.code, role: 'listitem' },
            at > 0 ? h(S.ItemSeparator, { className: 'my-0' }) : null,
            h(S.Item, { render: h('a', { href: '#' }) },
                h(S.ItemMedia, { variant: 'icon' }, h(S.Icons.ListChecks)),
                h(S.ItemContent, null,
                    h(S.ItemTitle, null, job.name || h('span', { className: 'font-mono' }, job.code)),
                    job.name ? h(S.ItemDescription, { className: 'font-mono text-xs' }, job.code) : null),
                h(S.ItemActions, null,
                    h(S.StatusChip, { status: job.last }),
                    h('span', { className: 'text-xs text-muted-foreground tabular-nums' }, job.when))));
    }))))`,
    },
    {
        name: 'ProgressRing',
        module: 'ui/progress-ring',
        group: 'Status',
        height: 120,
        shows: 'The ring empty, under way, nearly done and done, then at a larger size beside the upload it counts.',
        preview: `
render(h(S.Stack, { gap: 'xl', className: 'max-w-md' },
    h(S.Row, { gap: 'lg' }, [0, 0.25, 0.6, 0.95, 1].map(function (v) {
        return h(S.Stack, { key: v, gap: 'xs', align: 'center' },
            h(S.ProgressRing, { value: v, label: 'Upload progress' }),
            h('p', { className: 'text-xs text-muted-foreground' }, Math.round(v * 100) + '%'));
    })),
    h(S.Row, { gap: 'sm' },
        h(S.ProgressRing, { value: 0.42, label: 'orders-2026-08.csv', className: 'size-6' }),
        h('span', { className: 'text-sm' }, 'Uploading ', h('span', { className: 'font-mono' }, 'orders-2026-08.csv')))))`,
    },
    {
        name: 'Separator',
        module: 'ui/separator',
        group: 'Layout',
        height: 128,
        shows: "A job's header with a line under it, and a row of its facts with upright lines between them.",
        preview: `
render(h(S.Stack, { className: 'max-w-xl' },
    h(S.PageHeader, { title: 'Nightly export', code: 'nightly-export' }),
    h(S.Separator, null),
    h(S.Row, { gap: 'md', wrap: true, className: 'h-5 text-xs text-muted-foreground' },
        h('span', null, '3 steps'), h(S.Separator, { orientation: 'vertical' }),
        h('span', null, 'every night at 02:00'), h(S.Separator, { orientation: 'vertical' }),
        h('span', { className: 'tabular-nums' }, 'last run 2026-11-04 14:02'))))`,
    },
    {
        name: 'Skeleton',
        module: 'ui/skeleton',
        group: 'Feedback',
        height: 296,
        shows: 'A table of runs while it loads: its head drawn and its rows as lines and a chip-shaped bar.',
        preview: `
render(h(S.Surface, { className: 'max-w-3xl' }, h(S.Stack, { gap: 'none' },
    h(S.Row, { gap: 'lg', align: 'stretch', className: 'border-b px-3 py-2.5 text-sm font-medium' },
        h('span', { className: 'flex-1' }, 'Job'), h('span', { className: 'w-20' }, 'State'),
        h('span', { className: 'w-32' }, 'Started'), h('span', { className: 'w-14 text-right' }, 'Duration')),
    [0, 1, 2, 3, 4].map(function (row) {
        return h(S.Row, { key: row, gap: 'lg', className: 'border-b px-3 py-3 last:border-0' },
            h(S.Skeleton, { className: 'h-4 flex-1' }), h(S.Skeleton, { className: 'h-4 w-20 rounded-full' }),
            h(S.Skeleton, { className: 'h-4 w-32' }), h(S.Skeleton, { className: 'h-4 w-14' }));
    }))))`,
    },
    {
        name: 'Spinner',
        module: 'ui/spinner',
        group: 'Status',
        height: 104,
        shows: 'The spinner at three sizes, muted and in the running ink, then in a disabled button, in a badge and beside text.',
        preview: `
render(h(S.Stack, { gap: 'lg' },
    h(S.Row, { gap: 'xl', align: 'end', wrap: true },
        h(S.Spinner, { className: 'size-3' }), h(S.Spinner, null), h(S.Spinner, { className: 'size-6' }),
        h(S.Spinner, { className: 'text-muted-foreground' }), h(S.Spinner, { className: 'text-status-running-ink' })),
    h(S.Row, { gap: 'lg', wrap: true },
        h(S.Button, { disabled: true }, h(S.Spinner, { 'data-icon': 'inline-start' }), 'Running'),
        h(S.Badge, { className: 'bg-status-running/15 text-status-running-ink' }, h(S.Spinner, { 'data-icon': 'inline-start' }), 'running'),
        h(S.Row, { as: 'p', className: 'text-sm text-muted-foreground' }, h(S.Spinner, null), 'Running ', h('span', { className: 'font-mono' }, 'sync-inventory')))))`,
    },
    {
        name: 'Table',
        module: 'ui/table',
        group: 'Data',
        height: 320,
        shows: 'Runs in a plain table: the job in the code face, its state, who started it, when and how long it took.',
        preview: `
var runs = [
    ['rebuild-index', 'running', 'grace', '2026-11-04 14:05', ''],
    ['send-digest', 'queued', 'schedule', '2026-11-04 14:06', ''],
    ['nightly-export', 'succeeded', 'schedule', '2026-11-04 02:00', '1.2s'],
    ['sync-inventory', 'failed', 'ada', '2026-11-04 13:45', '0.3s'],
    ['rebuild-index', 'succeeded', 'linus', '2026-11-04 12:10', '48.7s'],
    ['sync-inventory', 'cancelled', 'margaret', '2026-11-04 11:30', '4.0s'],
];
render(h(S.Table, null,
    h(S.TableHeader, null, h(S.TableRow, null,
        h(S.TableHead, null, 'Job'), h(S.TableHead, null, 'State'), h(S.TableHead, null, 'Started by'),
        h(S.TableHead, null, 'Started'), h(S.TableHead, { className: 'text-right' }, 'Duration'))),
    h(S.TableBody, null, runs.map(function (r, at) {
        return h(S.TableRow, { key: at },
            h(S.TableCell, { className: 'font-mono' }, r[0]),
            h(S.TableCell, null, h(S.StatusChip, { status: r[1] })),
            h(S.TableCell, { className: 'text-muted-foreground' }, r[2]),
            h(S.TableCell, { className: 'text-muted-foreground tabular-nums' }, r[3]),
            h(S.TableCell, { className: 'text-right tabular-nums' }, r[4] === '' ? h('span', { className: 'text-muted-foreground' }, '-') : r[4]));
    }))))`,
    },
    {
        name: 'Toast',
        module: 'ui/toast',
        group: 'Feedback',
        height: 240,
        shows: 'Three toasts added on mount through a toast manager and stacked in the bottom corner: a paused schedule and a run that succeeded peek behind the front one, a failed run with View run and its close button.',
        helpers: { module: 'components/ui/toast.shared', names: ['createToastManager'] },
        preview: `
var manager = S.createToastManager();
var toasts = [
    { id: 'paused', type: 'info', title: 'Schedule paused', description: 'nightly-export starts no runs until resumed.' },
    { id: 'succeeded', type: 'success', title: 'nightly-export succeeded', description: 'Run 01a1a5c6 finished in 1.2s.' },
    { id: 'failed', type: 'error', title: 'import-orders failed', description: 'validate rejected 37 rows at 2026-11-04 14:02.', actionProps: { children: 'View run' } },
];
function Shown() {
    React.useEffect(function () {
        // A toast measures its height when it is added, so it waits for the typeface it is drawn in.
        var live = true;
        document.fonts.ready.then(function () {
            if (live) toasts.forEach(function (t) { manager.add(Object.assign({ timeout: 0 }, t)) });
        });
        return function () { live = false; toasts.forEach(function (t) { manager.close(t.id) }) };
    }, []);
    return h(S.Toaster, { toastManager: manager }, h('p', { className: 'text-sm text-muted-foreground' }, 'Toasts appear in the bottom corner.'));
}
render(h(Shown))`,
    },
]
