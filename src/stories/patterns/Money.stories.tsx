import type { Meta, StoryObj } from '@storybook/react-vite'

import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { Columns, Stack } from '@winterop-com/sokkel-ui/Layout'
import { Money } from '@winterop-com/sokkel-ui/Money'
import { Stat } from '@winterop-com/sokkel-ui/Stat'

/**
 * A sum of money given in minor units, written in the locale with its currency's decimals and mark,
 * a negative one with the minus sign, in tabular figures so a column of sums lines up.
 */
const meta: Meta = { title: 'Patterns/Money', parameters: { frame: 'padded' } }
export default meta

/** One sum, a negative one and a change written with its sign. */
export const Plain: StoryObj = {
    render: () => (
        <Stack gap="sm">
            <Money value={124950} currency="USD" />
            <Money value={-2500} currency="USD" />
            <Money value={400} currency="USD" sign="always" />
        </Stack>
    ),
}

/** The same sum in locales and currencies of their own, and by its code and its name. */
export const Locales: StoryObj = {
    render: () => (
        <DescriptionList
            items={[
                { term: 'en-US', value: <Money value={-124950} currency="USD" /> },
                { term: 'nb-NO', value: <Money value={-124950} currency="NOK" locale="nb-NO" /> },
                { term: 'de-DE', value: <Money value={-124950} currency="EUR" locale="de-DE" /> },
                { term: 'ja-JP', value: <Money value={124950} currency="JPY" locale="ja-JP" /> },
                { term: 'Code', value: <Money value={124950} currency="NOK" display="code" /> },
                { term: 'Name', value: <Money value={124950} currency="NOK" display="name" /> },
                { term: 'Whole', value: <Money value={5000} currency="NOK" locale="nb-NO" trim /> },
            ]}
        />
    ),
}

/** Sums as the values of stat tiles: this month's spend on each project. */
export const Stats: StoryObj = {
    render: () => (
        <Columns count={3} min="sm" gap="md">
            <Stat variant="tile" label="harbor" value={<Money value={482075} currency="USD" />} change="+12%" note="vs last month" />
            <Stat variant="tile" label="juniper" value={<Money value={129400} currency="USD" />} change="−4%" note="vs last month" />
            <Stat
                variant="tile"
                label="larkspur"
                value={<Money value={8800} currency="USD" />}
                change="+0%"
                direction="flat"
                note="vs last month"
            />
        </Columns>
    ),
}
