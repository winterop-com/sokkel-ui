import type { SokkelPlugin } from '@winterop-com/sokkel-ui/lib/plugins'

import { dhis2ExpressionLanguage } from './expression'
import type { Dhis2Names } from './names'
import { dhis2RuleLanguage } from './rule'

declare module '@winterop-com/sokkel-ui/lib/plugins' {
    interface PluginLanguageNames {
        'dhis2-expression': true
        'dhis2-rule': true
    }
}

/**
 * The expression languages of DHIS2 as a plugin, with the given functions and program variables.
 *
 * - A `CodeEditor` accepts `language="dhis2-expression"` (indicators, validation rules, predictors) and
 *   `language="dhis2-rule"` (program rules, program indicators).
 * - `languageForMediaType` reads `text/x-dhis2-expression` and `text/x-dhis2-rule` as these languages.
 *
 * An app gives the names of its server, from its own data layer. The default is the names of the latest
 * server.
 */
export function dhis2Plugin(names: Dhis2Names = {}): SokkelPlugin {
    return { name: 'dhis2', languages: [dhis2ExpressionLanguage(names), dhis2RuleLanguage(names)] }
}

/**
 * The expression languages of DHIS2 as a plugin, with the functions and variables of the latest server:
 * `registerPlugins([dhis2])`.
 */
export const dhis2: SokkelPlugin = dhis2Plugin()
