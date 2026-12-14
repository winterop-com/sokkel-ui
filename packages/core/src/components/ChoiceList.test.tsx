import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ChoiceList } from './ChoiceList'

describe('ChoiceList', () => {
    it('draws a choice’s aside at the row’s end in tabular figures', () => {
        const html = renderToStaticMarkup(
            <ChoiceList
                label="Plan"
                value="team"
                onValueChange={() => undefined}
                options={[
                    { value: 'starter', label: 'Starter', aside: '$19.00' },
                    { value: 'team', label: 'Team' },
                ]}
            />,
        )
        expect(html).toMatch(/<span class="[^"]*tabular-nums[^"]*">\$19\.00<\/span><\/label>/)
        expect(html.match(/tabular-nums/g)).toHaveLength(1)
    })
})
