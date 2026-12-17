/** The design system's parts from docs/components.md's Primitives: Inputs, Layout and Media. */
import type { Part } from '../parts'

export const parts: Part[] = [
    {
        name: 'Calendar',
        module: 'ui/calendar',
        group: 'Inputs',
        height: 320,
        shows: 'November 2026 three ways: one day picked, a week picked as a range, and month and year menus in the caption.',
        preview: `
var month = new Date(2026, 10, 1), day = new Date(2026, 10, 4), today = new Date(2026, 10, 4);
function spec(label, element) { return h('div', { className: 'flex flex-col items-start gap-2' }, h('p', { className: 'text-xs text-muted-foreground' }, label), element) }
render(h('div', { className: 'flex flex-wrap items-start gap-6' },
    spec('single', h(S.Calendar, { mode: 'single', defaultMonth: month, selected: day, today: today, className: 'rounded-lg border' })),
    spec('range', h(S.Calendar, { mode: 'range', defaultMonth: month, selected: { from: new Date(2026, 10, 2), to: new Date(2026, 10, 8) }, today: today, className: 'rounded-lg border' })),
    spec('dropdown caption', h(S.Calendar, { mode: 'single', captionLayout: 'dropdown', defaultMonth: month, selected: day, today: today, startMonth: new Date(2024, 0), endMonth: new Date(2027, 11), className: 'rounded-lg border' }))))`,
    },
    {
        name: 'Checkbox',
        module: 'ui/checkbox',
        group: 'Inputs',
        height: 284,
        shows: 'The box unchecked, checked, indeterminate and beside its label, then alert events under an All row that stands indeterminate while only some are checked.',
        preview: `
var events = [
    { id: 'failed', label: 'A run fails', detail: 'Any step ends failed and retries are spent.', on: true },
    { id: 'recovered', label: 'A run recovers', detail: 'The first success after a failure.', on: true },
    { id: 'slow', label: 'A run is slow', detail: 'It takes more than twice its median duration.', on: false },
];
render(h('div', { className: 'flex flex-col gap-6' },
    h('div', { className: 'flex flex-wrap items-center gap-8' },
        h(S.Checkbox, { 'aria-label': 'Select run' }),
        h(S.Checkbox, { 'aria-label': 'Select run', defaultChecked: true }),
        h(S.Checkbox, { 'aria-label': 'Select all runs', indeterminate: true }),
        h('div', { className: 'flex items-center gap-2' }, h(S.Checkbox, { id: 'cb-notify', defaultChecked: true }), h(S.Label, { htmlFor: 'cb-notify' }, 'Email me when a job fails'))),
    h(S.FieldSet, { className: 'max-w-md' },
        h(S.FieldLegend, null, 'Alert on import-orders when'),
        h(S.FieldPrimitive, { orientation: 'horizontal' }, h(S.Checkbox, { id: 'ev-all', checked: false, indeterminate: true }), h(S.FieldLabel, { htmlFor: 'ev-all' }, 'All events')),
        h('div', { className: 'flex flex-col gap-3 pl-6' }, events.map(function (e) {
            return h(S.FieldPrimitive, { key: e.id, orientation: 'horizontal' },
                h(S.Checkbox, { id: 'ev-' + e.id, defaultChecked: e.on }),
                h(S.FieldContent, null, h(S.FieldLabel, { htmlFor: 'ev-' + e.id }, e.label), h(S.FieldDescription, null, e.detail)));
        })))));`,
    },
    {
        name: 'Combobox',
        module: 'ui/combobox',
        group: 'Inputs',
        height: 264,
        shows: 'A job finder empty, with a job picked and a clear button, and tags picked as chips, beside one open on its list with the picked job marked.',
        preview: `
var jobs = ['import-orders', 'nightly-export', 'sync-inventory', 'rebuild-index', 'send-digest'];
function JobCombobox(props) {
    return h(S.Combobox, { items: jobs, defaultValue: props.defaultValue, defaultOpen: props.defaultOpen },
        h(S.ComboboxInput, { placeholder: 'Find a job', showClear: props.showClear, 'aria-label': 'Job', className: 'w-full' }),
        h(S.ComboboxContent, null,
            h(S.ComboboxEmpty, null, 'No job matches.'),
            h(S.ComboboxList, null, function (item) { return h(S.ComboboxItem, { key: item, value: item }, h('span', { className: 'font-mono' }, item)) })));
}
function TagChips() {
    var anchor = React.useRef(null);
    return h(S.Combobox, { multiple: true, items: ['orders', 'inventory', 'nightly', 'export', 'staging'], defaultValue: ['orders', 'nightly'] },
        h(S.ComboboxChips, { ref: anchor, className: 'w-full' },
            h(S.ComboboxValue, null, function (values) {
                return h(React.Fragment, null,
                    values.map(function (v) { return h(S.ComboboxChip, { key: v }, v) }),
                    h(S.ComboboxChipsInput, { placeholder: 'Add a tag', 'aria-label': 'Tags' }));
            })),
        h(S.ComboboxContent, { anchor: anchor },
            h(S.ComboboxEmpty, null, 'No tag matches.'),
            h(S.ComboboxList, null, function (item) { return h(S.ComboboxItem, { key: item, value: item }, item) })));
}
render(h('div', { className: 'grid max-w-2xl grid-cols-2 items-start gap-8' },
    h('div', { className: 'flex flex-col gap-4' },
        h(JobCombobox, null),
        h(JobCombobox, { defaultValue: 'import-orders', showClear: true }),
        h(TagChips, null)),
    h(JobCombobox, { defaultValue: 'import-orders', defaultOpen: true })))`,
    },
    {
        name: 'FieldPrimitive',
        module: 'ui/field',
        group: 'Forms',
        height: 250,
        shows: 'Fields laid down with a description, across with a switch, a fieldset with a legend over radios, and a choice card.',
        preview: `
render(h('div', { className: 'grid max-w-3xl grid-cols-2 items-start gap-x-10 gap-y-8' },
    h(S.FieldPrimitive, null,
        h(S.FieldLabel, { htmlFor: 'f-code' }, 'Code'),
        h(S.Input, { id: 'f-code', defaultValue: 'import-orders' }),
        h(S.FieldDescription, null, 'Lowercase letters, digits and dashes.')),
    h(S.FieldPrimitive, { orientation: 'horizontal' },
        h(S.FieldContent, null, h(S.FieldLabel, { htmlFor: 'f-paused' }, 'Paused'), h(S.FieldDescription, null, 'Schedules stay in place but start no runs.')),
        h(S.Switch, { id: 'f-paused' })),
    h(S.FieldSet, null,
        h(S.FieldLegend, null, 'Run when'),
        h(S.FieldDescription, null, 'Pick what starts this job.'),
        h(S.RadioGroup, { defaultValue: 'schedule' },
            h(S.FieldPrimitive, { orientation: 'horizontal' }, h(S.RadioGroupItem, { id: 'f-schedule', value: 'schedule' }), h(S.FieldLabel, { htmlFor: 'f-schedule' }, 'On a schedule')),
            h(S.FieldPrimitive, { orientation: 'horizontal' }, h(S.RadioGroupItem, { id: 'f-webhook', value: 'webhook' }), h(S.FieldLabel, { htmlFor: 'f-webhook' }, 'On a webhook')))),
    h(S.FieldLabel, { htmlFor: 'f-card' },
        h(S.FieldPrimitive, { orientation: 'horizontal' },
            h(S.FieldContent, null, h(S.FieldTitle, null, 'Keep run outputs'), h(S.FieldDescription, null, "Store each step's output for 30 days.")),
            h(S.Checkbox, { id: 'f-card', defaultChecked: true })))))`,
    },
    {
        name: 'Input',
        module: 'ui/input',
        group: 'Inputs',
        height: 170,
        shows: 'An input with its label, then empty with a placeholder, filled, as a URL, a password, invalid and disabled.',
        preview: `
function spec(label, element) { return h('div', { className: 'flex flex-col gap-2' }, h('p', { className: 'text-xs text-muted-foreground' }, label), element) }
render(h('div', { className: 'grid max-w-3xl grid-cols-3 gap-x-6 gap-y-5' },
    spec('text', h(S.Input, { 'aria-label': 'Code', placeholder: 'import-orders' })),
    spec('filled', h(S.Input, { 'aria-label': 'Code', defaultValue: 'import-orders' })),
    spec('url', h(S.Input, { 'aria-label': 'Base URL', type: 'url', defaultValue: 'https://api.example.org' })),
    spec('password', h(S.Input, { 'aria-label': 'Token', type: 'password', defaultValue: 'tok_abcdefghijklm' })),
    spec('invalid', h(S.Input, { 'aria-label': 'Code', 'aria-invalid': true, defaultValue: 'Import Orders' })),
    spec('disabled', h(S.Input, { 'aria-label': 'Code', disabled: true, defaultValue: 'import-orders' }))))`,
    },
    {
        name: 'InputGroup',
        module: 'ui/input-group',
        group: 'Inputs',
        height: 330,
        shows: 'Inputs with an icon, text, a key or a button inside them, a read-only webhook address with Copy and Rotate, and a text area with a bar under it.',
        preview: `
render(h('div', { className: 'flex max-w-3xl flex-col gap-4' },
    h('div', { className: 'grid grid-cols-3 gap-4' },
        h(S.InputGroup, null, h(S.InputGroupInput, { 'aria-label': 'Search', placeholder: 'Search' }), h(S.InputGroupAddon, null, h(S.Icons.Search)), h(S.InputGroupAddon, { align: 'inline-end' }, h(S.Kbd, null, 'Ctrl K'))),
        h(S.InputGroup, null, h(S.InputGroupInput, { 'aria-label': 'Host', defaultValue: 'api.example.org' }), h(S.InputGroupAddon, null, h(S.InputGroupText, null, 'https://'))),
        h(S.InputGroup, null, h(S.InputGroupInput, { 'aria-label': 'Timeout', defaultValue: '30' }), h(S.InputGroupAddon, { align: 'inline-end' }, h(S.InputGroupText, null, 'seconds'))),
        h(S.InputGroup, null, h(S.InputGroupInput, { 'aria-label': 'Token', type: 'password', defaultValue: 'tok_abcdefghijklm' }), h(S.InputGroupAddon, { align: 'inline-end' }, h(S.InputGroupButton, { size: 'xs', square: true, 'aria-label': 'Show token' }, h(S.Icons.Eye)))),
        h(S.InputGroup, null, h(S.InputGroupInput, { 'aria-label': 'Timeout', 'aria-invalid': true, defaultValue: 'thirty' }), h(S.InputGroupAddon, { align: 'inline-end' }, h(S.InputGroupText, null, 'seconds'))),
        h(S.InputGroup, { 'data-disabled': 'true' }, h(S.InputGroupInput, { 'aria-label': 'Host', disabled: true, defaultValue: 'api.example.org' }), h(S.InputGroupAddon, null, h(S.Icons.Globe)))),
    h(S.InputGroup, null,
        h(S.InputGroupAddon, null, h(S.InputGroupText, null, 'POST')),
        h(S.InputGroupInput, { 'aria-label': 'Webhook URL', readOnly: true, defaultValue: 'https://api.example.org/hooks/import-orders' }),
        h(S.InputGroupAddon, { align: 'inline-end' },
            h(S.InputGroupButton, { size: 'xs', square: true, 'aria-label': 'Copy URL' }, h(S.Icons.Copy)),
            h(S.InputGroupButton, { size: 'xs', square: true, 'aria-label': 'Rotate URL' }, h(S.Icons.RefreshCw)))),
    h(S.InputGroup, null,
        h(S.InputGroupTextarea, { 'aria-label': 'Filter', defaultValue: '.rows | map(select(.amount > 0))' }),
        h(S.InputGroupAddon, { align: 'block-end' }, h(S.InputGroupText, null, 'jq'), h(S.InputGroupButton, { className: 'ml-auto', variant: 'default' }, 'Apply')))))`,
        icons: ['Search', 'Eye', 'Globe', 'Copy', 'RefreshCw'],
    },
    {
        name: 'InputOTP',
        module: 'ui/input-otp',
        group: 'Inputs',
        height: 96,
        shows: 'A six-digit code split in two, empty and filled, and a four-digit code.',
        preview: `
function Otp(props) {
    var state = React.useState(props.initial || '');
    return h(S.InputOTP, { value: state[0], onChange: state[1], maxLength: props.maxLength, 'aria-label': 'Code' }, props.children);
}
function slots(from, to) { var out = []; for (var i = from; i < to; i++) out.push(h(S.InputOTPSlot, { key: i, index: i })); return out }
function six() { return [h(S.InputOTPGroup, { key: 'a' }, slots(0, 3)), h(S.InputOTPSeparator, { key: 's' }), h(S.InputOTPGroup, { key: 'b' }, slots(3, 6))] }
function spec(label, element) { return h('div', { className: 'flex flex-col items-start gap-2' }, h('p', { className: 'text-xs text-muted-foreground' }, label), element) }
render(h('div', { className: 'flex flex-wrap items-start gap-10' },
    spec('six digits, split', h(Otp, { maxLength: 6 }, six())),
    spec('filled', h(Otp, { maxLength: 6, initial: '482913' }, six())),
    spec('four digits', h(Otp, { maxLength: 4 }, h(S.InputOTPGroup, null, slots(0, 4))))))`,
    },
    {
        name: 'Label',
        module: 'ui/label',
        group: 'Inputs',
        height: 96,
        shows: 'A label over an input, beside a checkbox, and with a quiet hint.',
        preview: `
render(h('div', { className: 'grid max-w-3xl grid-cols-3 items-start gap-8' },
    h('div', { className: 'flex flex-col gap-2' }, h(S.Label, { htmlFor: 'label-code' }, 'Code'), h(S.Input, { id: 'label-code', defaultValue: 'import-orders' })),
    h('div', { className: 'flex items-center gap-2 pt-7' }, h(S.Checkbox, { id: 'label-notify', defaultChecked: true }), h(S.Label, { htmlFor: 'label-notify' }, 'Notify on failure')),
    h('div', { className: 'pt-7' }, h(S.Label, null, 'Timeout ', h('span', { className: 'font-normal text-muted-foreground' }, '(optional)')))))`,
    },
    {
        name: 'NativeSelect',
        module: 'ui/native-select',
        group: 'Inputs',
        height: 92,
        shows: "The browser's own select at the ordinary and small sizes, on its placeholder, and with options in groups.",
        preview: `
function States3(props) {
    return h(S.NativeSelect, Object.assign({ 'aria-label': 'State', defaultValue: 'failed' }, props),
        h(S.NativeSelectOption, { value: '' }, 'Any state'),
        h(S.NativeSelectOption, { value: 'succeeded' }, 'succeeded'),
        h(S.NativeSelectOption, { value: 'failed' }, 'failed'),
        h(S.NativeSelectOption, { value: 'running' }, 'running'));
}
function spec(label, element) { return h('div', { className: 'flex flex-col items-start gap-2' }, h('p', { className: 'text-xs text-muted-foreground' }, label), element) }
render(h('div', { className: 'flex flex-wrap items-end gap-8' },
    spec('md', h(States3, null)),
    spec('sm', h(States3, { size: 'sm' })),
    spec('placeholder', h(States3, { defaultValue: '' })),
    spec('option groups', h(S.NativeSelect, { 'aria-label': 'Destination', defaultValue: 'api' },
        h(S.NativeSelectOptGroup, { label: 'Services' }, h(S.NativeSelectOption, { value: 'api' }, 'api'), h(S.NativeSelectOption, { value: 'worker' }, 'worker')),
        h(S.NativeSelectOptGroup, { label: 'Storage' }, h(S.NativeSelectOption, { value: 'harbor-exports' }, 'harbor-exports'))))))`,
    },
    {
        name: 'RadioGroup',
        module: 'ui/radio-group',
        group: 'Inputs',
        height: 290,
        shows: 'A schedule picked from three, down and across, beside what a failed step does, each choice a card with its title and description.',
        preview: `
function Choices(props) {
    return h(S.RadioGroup, { defaultValue: 'daily', orientation: props.orientation }, ['hourly', 'daily', 'weekly'].map(function (v) {
        return h('div', { key: v, className: 'flex items-center gap-2' }, h(S.RadioGroupItem, { id: props.prefix + '-' + v, value: v }), h(S.Label, { htmlFor: props.prefix + '-' + v }, v));
    }));
}
var policies = [
    { value: 'stop', title: 'Stop the run', detail: 'Later steps are skipped and the run ends failed.' },
    { value: 'continue', title: 'Continue', detail: 'Later steps run; the run ends completed with errors.' },
    { value: 'retry', title: 'Retry the step', detail: 'Up to 3 times, 10s apart, then stop.' },
];
render(h('div', { className: 'flex flex-wrap items-start gap-12' },
    h('div', { className: 'flex flex-col gap-6' }, h(Choices, { prefix: 'v' }), h(Choices, { prefix: 'h', orientation: 'horizontal' })),
    h(S.FieldSet, { className: 'max-w-md' },
        h(S.FieldLegend, null, 'When the step upload fails'),
        h(S.FieldDescription, null, 'Applies to every run of nightly-export.'),
        h(S.RadioGroup, { defaultValue: 'retry' }, policies.map(function (p) {
            return h(S.FieldLabel, { key: p.value, htmlFor: 'p-' + p.value },
                h(S.FieldPrimitive, { orientation: 'horizontal' },
                    h(S.FieldContent, null, h(S.FieldTitle, null, p.title), h(S.FieldDescription, null, p.detail)),
                    h(S.RadioGroupItem, { id: 'p-' + p.value, value: p.value })));
        })))))`,
    },
    {
        name: 'Select',
        module: 'ui/select',
        group: 'Inputs',
        height: 330,
        shows: 'A run state select at the ordinary and small sizes, on its placeholder and as a quiet trigger, beside one open on its sources in labeled groups.',
        preview: `
var states = ['succeeded', 'failed', 'running', 'queued', 'cancelled'].map(function (s) { return { value: s, label: s } });
function StateSelect(props) {
    var placeholder = props.placeholder || 'Any state';
    return h(S.Select, { items: states, defaultValue: props.defaultValue },
        h(S.SelectTrigger, { size: props.size, widest: [placeholder].concat(states.map(function (s) { return s.label })), 'aria-label': 'Run state' }, h(S.SelectValue, { placeholder: placeholder })),
        h(S.SelectContent, null, states.map(function (s) { return h(S.SelectItem, { key: s.value, value: s.value }, s.label) })));
}
var orders = [{ value: 'newest', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' }, { value: 'slowest', label: 'Slowest first' }];
var sources = [
    { value: 'api', label: 'api', kind: 'service' },
    { value: 'worker', label: 'worker', kind: 'service' },
    { value: 'orders-feed', label: 'orders-feed', kind: 'webhook' },
    { value: 'harbor-exports', label: 'harbor-exports', kind: 'bucket' },
];
function spec(label, element) { return h('div', { className: 'flex flex-col items-start gap-2' }, h('p', { className: 'text-xs text-muted-foreground' }, label), element) }
render(h('div', { className: 'grid max-w-3xl grid-cols-2 items-start gap-10' },
    h('div', { className: 'flex flex-col gap-4' },
        spec('md', h(StateSelect, { defaultValue: 'failed' })),
        spec('sm', h(StateSelect, { size: 'sm', defaultValue: 'failed' })),
        spec('placeholder', h(StateSelect, null)),
        spec('quiet', h(S.Select, { items: orders, defaultValue: 'newest' },
            h(S.SelectTrigger, { variant: 'quiet', 'aria-label': 'Order' }, h(S.SelectValue, null)),
            h(S.SelectContent, null, orders.map(function (o) { return h(S.SelectItem, { key: o.value, value: o.value }, o.label) }))))),
    h('div', { className: 'flex flex-col gap-2' },
        h('p', { className: 'text-sm font-medium' }, 'Source for step fetch'),
        h(S.Select, { items: sources, defaultValue: 'api', defaultOpen: true },
            h(S.SelectTrigger, { className: 'w-full', 'aria-label': 'Source' }, h(S.SelectValue, null)),
            h(S.SelectContent, { alignItemWithTrigger: false },
                h(S.SelectGroup, null, h(S.SelectLabel, null, 'Services'), sources.filter(function (c) { return c.kind === 'service' }).map(function (c) {
                    return h(S.SelectItem, { key: c.value, value: c.value }, h('span', { className: 'font-mono' }, c.label));
                })),
                h(S.SelectSeparator, null),
                h(S.SelectGroup, null, h(S.SelectLabel, null, 'Other'), sources.filter(function (c) { return c.kind !== 'service' }).map(function (c) {
                    return h(S.SelectItem, { key: c.value, value: c.value }, h('span', { className: 'font-mono' }, c.label), h('span', { className: 'text-xs text-muted-foreground' }, c.kind));
                })),
                h(S.SelectSeparator, null),
                h(S.SelectItem, { value: 'disabled', disabled: true }, 'scheduler (unreachable)'))))))`,
    },
    {
        name: 'Slider',
        module: 'ui/slider',
        group: 'Inputs',
        height: 176,
        shows: 'A slider with one value, a range and steps of one, then a field setting how many runs may go at once, its value beside the label.',
        preview: `
function spec(label, element) { return h('div', { className: 'flex flex-col gap-3' }, h('p', { className: 'text-xs text-muted-foreground' }, label), element) }
function Concurrency() {
    var state = React.useState(4);
    return h(S.FieldPrimitive, { className: 'max-w-md' },
        h('div', { className: 'flex items-center justify-between' }, h(S.FieldLabel, null, 'Concurrent runs'), h('span', { className: 'font-mono text-sm tabular-nums' }, state[0])),
        h(S.Slider, { 'aria-label': 'Concurrent runs', value: [state[0]], min: 1, max: 16, step: 1, onValueChange: function (next) { state[1](Array.isArray(next) ? next[0] : next) } }),
        h(S.FieldDescription, null, 'How many runs of sync-inventory may be running at once. Further runs queue until one finishes.'));
}
render(h('div', { className: 'flex max-w-3xl flex-col gap-8' },
    h('div', { className: 'grid grid-cols-3 gap-8' },
        spec('single', h(S.Slider, { 'aria-label': 'Concurrency', defaultValue: [40] })),
        spec('range', h(S.Slider, { 'aria-label': 'Duration range', defaultValue: [20, 70] })),
        spec('stepped', h(S.Slider, { 'aria-label': 'Retries', defaultValue: [3], min: 0, max: 10, step: 1 }))),
    h(Concurrency, null)))`,
    },
    {
        name: 'Switch',
        module: 'ui/switch',
        group: 'Inputs',
        height: 318,
        shows: "Switches off and on at the ordinary and small sizes, then a job's schedules and webhooks, each a switch beside its label and description.",
        preview: `
var schedules = [
    { code: 'nightly', detail: 'Cron 0 2 * * *, next at 2026-11-05 02:00', on: true },
    { code: 'on-upload', detail: 'Webhook, last called 2026-11-04 14:02', on: true },
    { code: 'backfill', detail: 'Cron 0 4 * * 0, last run 2026-10-25 04:00', on: false },
];
render(h('div', { className: 'flex max-w-lg flex-col gap-6' },
    h('div', { className: 'flex items-center gap-8' },
        h(S.Switch, { 'aria-label': 'Paused' }), h(S.Switch, { 'aria-label': 'Paused', defaultChecked: true }),
        h(S.Switch, { 'aria-label': 'Paused', size: 'sm' }), h(S.Switch, { 'aria-label': 'Paused', size: 'sm', defaultChecked: true }),
        h(S.Switch, { 'aria-label': 'Paused', disabled: true, defaultChecked: true })),
    h('div', { className: 'flex flex-col gap-3' },
        h('p', { className: 'text-sm font-medium' }, 'Schedules and webhooks of sync-inventory'),
        h(S.Surface, null, h('div', { className: 'flex flex-col divide-y divide-border' }, schedules.map(function (s) {
            return h(S.FieldPrimitive, { key: s.code, orientation: 'horizontal', className: 'px-3 py-3' },
                h(S.FieldContent, null, h(S.FieldLabel, { htmlFor: 's-' + s.code, className: 'font-mono' }, s.code), h(S.FieldDescription, null, s.detail)),
                h(S.Switch, { id: 's-' + s.code, defaultChecked: s.on }));
        }))))))`,
    },
    {
        name: 'Textarea',
        module: 'ui/textarea',
        group: 'Inputs',
        height: 186,
        shows: 'A text area empty with a placeholder, filled, and in the code face.',
        preview: `
function spec(label, element) { return h('div', { className: 'flex flex-col gap-2' }, h('p', { className: 'text-xs text-muted-foreground' }, label), element) }
render(h('div', { className: 'grid max-w-4xl grid-cols-3 items-start gap-6' },
    spec('empty', h(S.Textarea, { 'aria-label': 'Description', placeholder: 'What this job does, in a sentence or two.' })),
    spec('filled', h(S.Textarea, { 'aria-label': 'Description', defaultValue: "Fetches the day's orders, validates each row, and uploads the rows that pass." })),
    spec('mono', h(S.Textarea, { 'aria-label': 'Filter', className: 'font-mono', defaultValue: '.rows\\n| map(select(.amount > 0))\\n| length' }))))`,
    },
    {
        name: 'Carousel',
        module: 'ui/carousel',
        group: 'Layout',
        height: 156,
        shows: 'The jobs run most recently as cards to page through, with buttons either side.',
        preview: `
var jobs = [
    { code: 'import-orders', name: 'Import orders', status: 'failed', at: '2026-11-04 14:02', took: '0.3s' },
    { code: 'nightly-export', name: 'Nightly export', status: 'succeeded', at: '2026-11-04 14:00', took: '1.2s' },
    { code: 'rebuild-index', name: 'Rebuild index', status: 'succeeded', at: '2026-11-04 09:21', took: '3.8s' },
    { code: 'sync-inventory', name: 'Sync inventory', status: 'running', at: '2026-11-04 14:04', took: '-' },
    { code: 'send-digest', name: 'Send digest', status: 'queued', at: '2026-11-04 14:05', took: '-' },
];
function JobCard(props) {
    var job = props.job;
    return h(S.Surface, { pad: true, className: 'h-full' }, h(S.Stack, { gap: 'sm' },
        h(S.Row, { align: 'start', justify: 'between' },
            h('div', { className: 'min-w-0' }, h('p', { className: 'truncate text-sm font-medium' }, job.name), h('p', { className: 'truncate font-mono text-xs text-muted-foreground' }, job.code)),
            h(S.StatusChip, { status: job.status })),
        h('p', { className: 'mt-auto text-xs text-muted-foreground tabular-nums' }, job.at + ', ' + job.took)));
}
render(h('div', { className: 'flex flex-col gap-3 px-12' },
    h('h2', { className: 'text-sm font-medium' }, 'Recently run'),
    h(S.Carousel, { opts: { align: 'start' }, className: 'w-full' },
        h(S.CarouselContent, null, jobs.map(function (job) { return h(S.CarouselItem, { key: job.code, className: 'sm:basis-1/2 lg:basis-1/3' }, h(JobCard, { job: job })) })),
        h(S.CarouselPrevious, null),
        h(S.CarouselNext, null))))`,
    },
    {
        name: 'Collapsible',
        module: 'ui/collapsible',
        group: 'Layout',
        height: 200,
        shows: "A job's steps, each opening to show what it was given, the validate step open.",
        preview: `
var steps = [
    { code: 'fetch', uses: 'http.get', with: 'url: https://files.example.org/orders-2026-10.csv', took: '0.2s' },
    { code: 'validate', uses: 'rows.check', with: 'rules: orders, on_invalid: fail', took: '0.1s' },
    { code: 'upload', uses: 'bucket.put', with: 'bucket: harbor-exports', took: '-' },
];
function JobSteps() {
    var state = React.useState('validate');
    return h(S.Surface, { className: 'w-full max-w-xl' }, h('div', { className: 'flex flex-col divide-y divide-border' }, steps.map(function (step) {
        return h(S.Collapsible, { key: step.code, open: state[0] === step.code, onOpenChange: function (next) { state[1](next ? step.code : null) } },
            h(S.CollapsibleTrigger, { render: h(S.Button, { variant: 'ghost', className: 'group w-full justify-start rounded-none' }) },
                h(S.Icons.ChevronRight, { className: 'transition-transform group-data-panel-open:rotate-90' }),
                h('span', { className: 'font-mono' }, step.code),
                h('span', { className: 'text-xs text-muted-foreground' }, step.uses),
                h('span', { className: 'ml-auto text-xs text-muted-foreground tabular-nums' }, step.took)),
            h(S.CollapsibleContent, { className: 'px-3 py-2 font-mono text-xs text-muted-foreground' }, step.with));
    })));
}
render(h('div', { className: 'flex flex-col gap-3' },
    h('h2', { className: 'text-sm font-medium' }, 'Steps of ', h('span', { className: 'font-mono' }, 'import-orders')),
    h(JobSteps, null)))`,
        icons: ['ChevronRight'],
    },
    {
        name: 'ResizablePanelGroup',
        module: 'ui/resizable',
        group: 'Layout',
        height: 400,
        shows: 'A list of runs beside the chosen run, split again into its summary and its log, each split with a grip that drags.',
        preview: `
var runs = [
    { id: '01a1a5c6', status: 'succeeded', took: '1.2s' },
    { id: '01a1a5c2', status: 'failed', took: '0.3s' },
    { id: '01a1a5b9', status: 'succeeded', took: '1.4s' },
    { id: '01a1a5b1', status: 'running', took: '-' },
];
var columns = [
    { id: 'id', header: 'Run', width: '6rem', cell: function (r) { return h('span', { className: 'font-mono' }, r.id) } },
    { id: 'status', header: 'Status', width: 'minmax(0,1fr)', cell: function (r) { return h(S.StatusChip, { status: r.status }) } },
    { id: 'took', header: 'Took', width: '4rem', align: 'end', cell: function (r) { return h('span', { className: 'text-muted-foreground tabular-nums' }, r.took) } },
];
var log = [
    { at: '14:02:07', level: 'info', source: 'fetch', text: 'succeeded in 0.2s' },
    { at: '14:02:07', level: 'error', source: 'validate', text: 'failed: 37 of 2,184 rows have an amount that is not a number' },
    { at: '14:02:07', level: 'info', source: 'upload', text: 'skipped' },
];
render(h(S.Surface, { className: 'h-[360px]' },
    h(S.ResizablePanelGroup, { orientation: 'horizontal' },
        h(S.ResizablePanel, { defaultSize: '35', minSize: '20' },
            h(S.DataTable, { variant: 'list', columns: columns, rows: runs, rowKey: function (r) { return r.id }, opened: function (r) { return r.id === '01a1a5c2' } })),
        h(S.ResizableHandle, { withHandle: true }),
        h(S.ResizablePanel, { defaultSize: '65' },
            h(S.ResizablePanelGroup, { orientation: 'vertical' },
                h(S.ResizablePanel, { defaultSize: '55' },
                    h('div', { className: 'flex flex-col gap-1 p-4' },
                        h('p', { className: 'font-mono text-sm' }, '01a1a5c2'),
                        h('p', { className: 'text-sm text-muted-foreground' }, 'import-orders, started 2026-11-04 14:02, failed at validate after 0.3s'))),
                h(S.ResizableHandle, { withHandle: true }),
                h(S.ResizablePanel, { defaultSize: '45' }, h(S.LogView, { lines: log, framed: false, className: 'h-full' })))))))`,
    },
    {
        name: 'ScrollArea',
        module: 'ui/scroll-area',
        group: 'Layout',
        height: 330,
        shows: 'Runs in a region that scrolls down with a thin drawn scrollbar, actions in one that scrolls sideways, and content short enough to need none.',
        preview: `
var states = ['succeeded', 'succeeded', 'failed', 'succeeded', 'running', 'succeeded', 'cancelled', 'succeeded'];
var runs = [];
for (var at = 0; at < 24; at++) runs.push({ id: '01a1a5' + (0xc6 - at).toString(16), status: states[at % states.length], took: (1 + ((at * 7) % 10) / 10).toFixed(1) + 's' });
var actions = ['http.get', 'rows.check', 'rows.map', 'rows.filter', 'csv.read', 'json.parse', 'parquet.write', 'bucket.put', 'chat.post'];
function spec(label, element) { return h('div', { className: 'flex w-full max-w-xs flex-col gap-2' }, h('p', { className: 'text-xs text-muted-foreground' }, label), element) }
render(h('div', { className: 'flex items-start gap-6' },
    spec('vertical', h(S.ScrollArea, { className: 'h-64 rounded-lg border border-border' },
        h('ul', { className: 'flex flex-col p-2 text-sm' }, runs.map(function (r) {
            return h('li', { key: r.id, className: 'flex items-center gap-2 px-2 py-1.5' }, h('span', { className: 'font-mono' }, r.id), h('span', { className: 'ml-auto text-muted-foreground tabular-nums' }, r.took));
        })))),
    spec('horizontal', h(S.ScrollArea, { className: 'w-full rounded-lg border border-border' },
        h('div', { className: 'flex w-max gap-2 p-3' }, actions.map(function (a) { return h('span', { key: a, className: 'rounded-md border border-border px-2 py-1 font-mono text-xs' }, a) })),
        h(S.ScrollBar, { orientation: 'horizontal' }))),
    spec('short content, no scrollbar', h(S.ScrollArea, { className: 'h-64 rounded-lg border border-border' },
        h('p', { className: 'p-3 text-sm text-muted-foreground' }, 'No runs of rebuild-index today.')))))`,
    },
    {
        name: 'Sidebar',
        module: 'ui/sidebar',
        group: 'Navigation',
        height: 600,
        shows: "The sidebar framing a page: the workspace, search, navigation in groups with a badge and the jobs under Jobs, and the account, beside a job's runs.",
        preview: `
var groups = [
    { title: 'Operate', entries: [{ label: 'Runs', icon: S.Icons.Play, badge: '2' }, { label: 'Schedules', icon: S.Icons.CalendarClock }] },
    { title: 'Build', entries: [{ label: 'Jobs', icon: S.Icons.Workflow, active: true }, { label: 'Services', icon: S.Icons.Server }, { label: 'Webhooks', icon: S.Icons.Webhook }] },
];
var jobs = ['import-orders', 'nightly-export', 'sync-inventory', 'rebuild-index'];
var runs = [
    { id: '01a1a5c6', status: 'succeeded', at: '2026-11-04 15:02', took: '1.2s' },
    { id: '01a1a5c2', status: 'failed', at: '2026-11-04 14:02', took: '0.3s' },
    { id: '01a1a5b9', status: 'succeeded', at: '2026-11-04 13:02', took: '1.4s' },
    { id: '01a1a5b1', status: 'running', at: '2026-11-04 15:04', took: '-' },
];
var columns = [
    { id: 'run', header: 'Run', width: '6rem', cell: function (r) { return h('span', { className: 'font-mono' }, r.id) } },
    { id: 'state', header: 'State', width: '7rem', cell: function (r) { return h(S.StatusChip, { status: r.status }) } },
    { id: 'started', header: 'Started', width: 'minmax(0,1fr)', cell: function (r) { return h('span', { className: 'tabular-nums' }, r.at) } },
    { id: 'took', header: 'Took', width: '4rem', align: 'end', cell: function (r) { return h('span', { className: 'tabular-nums' }, r.took) } },
];
var workspace = h(S.SidebarMenu, null, h(S.SidebarMenuItem, null,
    h(S.SidebarMenuButton, { size: 'lg', tooltip: 'Tidevann' },
        h(S.Center, { as: 'span', className: 'size-8 shrink-0 rounded-md bg-sidebar-primary text-sidebar-primary-foreground' }, h(S.Icons.Workflow)),
        h(S.Stack, { as: 'span', gap: 'none', className: 'leading-tight' }, h('span', { className: 'truncate font-medium' }, 'Tidevann'), h('span', { className: 'truncate font-mono text-xs text-muted-foreground' }, 'api.example.org')),
        h(S.Icons.ChevronsUpDown, { className: 'ml-auto' }))));
var navigation = groups.map(function (group) {
    return h(S.SidebarGroup, { key: group.title },
        h(S.SidebarGroupLabel, null, group.title),
        group.title === 'Build' ? h(S.SidebarGroupAction, { title: 'New job' }, h(S.Icons.Plus)) : null,
        h(S.SidebarGroupContent, null, h(S.SidebarMenu, null, group.entries.map(function (entry) {
            return h(S.SidebarMenuItem, { key: entry.label },
                h(S.SidebarMenuButton, { isActive: entry.active, tooltip: entry.label, render: h('a', { href: '#' }) }, h(entry.icon), h('span', null, entry.label)),
                entry.badge ? h(S.SidebarMenuBadge, null, entry.badge) : null,
                entry.active ? h(S.SidebarMenuSub, null, jobs.map(function (code) {
                    return h(S.SidebarMenuSubItem, { key: code }, h(S.SidebarMenuSubButton, { href: '#', isActive: code === 'import-orders' }, h('span', { className: 'font-mono' }, code)));
                })) : null);
        }))));
});
var account = h(S.SidebarMenu, null,
    h(S.SidebarMenuItem, null, h(S.SidebarMenuButton, { tooltip: 'Settings' }, h(S.Icons.Settings), h('span', null, 'Settings'))),
    h(S.SidebarMenuItem, null,
        h(S.SidebarMenuButton, { size: 'lg', tooltip: 'ada' },
            h(S.PersonAvatar, { name: 'ada', initials: 'AL', size: 'md' }),
            h(S.Stack, { as: 'span', gap: 'none', className: 'leading-tight' }, h('span', { className: 'truncate font-medium' }, 'Ada Lovelace'), h('span', { className: 'truncate font-mono text-xs text-muted-foreground' }, 'ada'))),
        h(S.SidebarMenuAction, { 'aria-label': 'Account menu' }, h(S.Icons.MoreHorizontal))));
render(h('div', { className: '-m-4' }, h(S.SidebarProvider, { defaultOpen: true },
    h(S.Sidebar, null,
        h(S.SidebarHeader, null, workspace, h(S.SidebarInput, { placeholder: 'Search', 'aria-label': 'Search' })),
        h(S.SidebarContent, null, navigation),
        h(S.SidebarSeparator, null),
        h(S.SidebarFooter, null, account),
        h(S.SidebarRail, null)),
    h(S.SidebarInset, null,
        h(S.Row, { as: 'header', className: 'h-12 border-b border-border px-4' },
            h(S.SidebarTrigger, null),
            h('span', { className: 'text-sm text-muted-foreground' }, 'Jobs'),
            h('span', { className: 'text-sm text-muted-foreground' }, '/'),
            h('span', { className: 'font-mono text-sm' }, 'import-orders')),
        h(S.Stack, { gap: 'lg', className: 'p-6' },
            h(S.PageHeader, { title: 'Import orders', code: 'import-orders' }),
            h(S.DataTable, { variant: 'list', columns: columns, rows: runs, rowKey: function (r) { return r.id } }))))))`,
        icons: ['Play', 'CalendarClock', 'Workflow', 'Server', 'Webhook', 'ChevronsUpDown', 'Plus', 'Settings', 'MoreHorizontal'],
    },
    {
        name: 'BarVisualizer',
        module: 'ui/bar-visualizer',
        group: 'Media',
        height: 196,
        shows: 'The level bars of a voice input beside a microphone mark, at rest: with no microphone in a static page they stand at their floor; a live source moves them.',
        preview: `
render(h('div', { className: 'flex max-w-3xl flex-col gap-4' },
    h(S.Surface, { pad: true }, h(S.Row, { gap: 'md' },
        h(S.Icons.Mic, { className: 'size-4 text-destructive', 'aria-hidden': true }),
        h(S.BarVisualizer, { state: 'listening', barCount: 32, minHeight: 12, centerAlign: true, className: 'h-10 flex-1 bg-transparent p-0' }),
        h('span', { className: 'text-sm text-muted-foreground' }, 'Listening'))),
    h(S.Surface, { pad: true }, h(S.Row, { gap: 'md' },
        h(S.Icons.Mic, { className: 'size-4 text-muted-foreground', 'aria-hidden': true }),
        h(S.BarVisualizer, { state: 'thinking', barCount: 32, minHeight: 12, centerAlign: true, className: 'h-10 flex-1 bg-transparent p-0' }),
        h('span', { className: 'text-sm text-muted-foreground' }, 'Thinking')))))`,
        icons: ['Mic'],
    },
    {
        name: 'Waveform',
        module: 'ui/waveform',
        group: 'Media',
        height: 316,
        shows: "A recording's waveform drawn from levels, a static one drawn from a seed, and a voice note with a scrubber over its waveform and its time.",
        preview: `
var levels = [];
for (var i = 0; i < 96; i++) levels.push(0.2 + 0.7 * Math.abs(Math.sin(i / 5) * Math.cos(i / 13)));
function VoiceNote() {
    var state = React.useState(14);
    return h(S.Surface, { pad: true }, h(S.Row, { gap: 'md' },
        h(S.IconButton, { label: 'Pause', variant: 'secondary' }, h(S.Icons.Pause, { 'aria-hidden': true })),
        h(S.AudioScrubber, { data: levels, currentTime: state[0], duration: 42, onSeek: state[1], height: 36, className: 'min-w-0 flex-1' }),
        h('span', { className: 'font-mono text-xs text-muted-foreground tabular-nums' }, '0:' + String(Math.round(state[0])).padStart(2, '0') + ' / 0:42')));
}
function spec(label, element) { return h('div', { className: 'flex flex-col gap-2' }, h('p', { className: 'text-xs text-muted-foreground' }, label), element) }
render(h('div', { className: 'flex max-w-3xl flex-col gap-4' },
    spec('waveform from levels', h(S.Waveform, { data: levels, height: 56, barWidth: 3, barGap: 2 })),
    spec('static, seeded', h(S.StaticWaveform, { bars: 64, seed: 7, height: 40 })),
    spec('voice note', h(VoiceNote, null))))`,
        icons: ['Pause'],
    },
]
