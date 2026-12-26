import type { StreamParser } from '@codemirror/language'
import type { PluginLanguage } from '@winterop-com/sokkel-ui/lib/plugins'

import { DHIS2_FUNCTIONS, DHIS2_VARIABLES, type Dhis2Names } from './names'
import { expressionParser, type ExpressionState } from './tokens'

export type { ExpressionState } from './tokens'

/** The media types of `dhis2-rule`. */
export const RULE_MEDIA_TYPES = ['text/x-dhis2-rule', 'application/x-dhis2-rule'] as const

/**
 * The expression language of program rules and program indicators, as a CodeMirror stream parser. It reads:
 *
 * - program rule variables: `#{name}` and `A{name}`, with names that can contain spaces, dashes and dots
 * - program data: `#{stage.dataElement}`
 * - program variables: `V{event_date}`
 * - `PS_EVENTDATE:`
 * - program functions (`d2:hasValue`, `d2:daysBetween`), and the functions that every expression accepts
 * - operators, numbers, strings, booleans and block comments
 *
 * `names` gives the known functions and variables. The default is those of the latest server. The parser
 * reads any other name as a plain name.
 */
export function dhis2RuleParser(names: Dhis2Names = {}): StreamParser<ExpressionState> & { name: string } {
    return expressionParser('dhis2-rule', names.functions ?? DHIS2_FUNCTIONS, names.variables ?? DHIS2_VARIABLES)
}

/** The program language for a plugin: `language="dhis2-rule"`, with the media type `text/x-dhis2-rule`. */
export function dhis2RuleLanguage(names: Dhis2Names = {}): PluginLanguage {
    return {
        name: 'dhis2-rule',
        language: dhis2RuleParser(names) as StreamParser<unknown> & { name: string },
        mediaTypes: RULE_MEDIA_TYPES,
    }
}
