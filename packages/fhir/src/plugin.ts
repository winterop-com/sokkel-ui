import type { SokkelPlugin } from '@winterop-com/sokkel-ui/lib/plugins'

import { cqlLanguage } from './cql'
import { fhirpathLanguage } from './fhirpath'

declare module '@winterop-com/sokkel-ui/lib/plugins' {
    interface PluginLanguageNames {
        fhirpath: true
        cql: true
    }
}

/**
 * The languages of the health-data standards as a plugin. Install it with `registerPlugins([fhir])`.
 *
 * - A `CodeEditor` then accepts `language="fhirpath"` and `language="cql"`.
 * - `languageForMediaType` reads `text/fhirpath`, `application/fhirpath`, `text/cql`, `text/cql-expression`
 *   and `application/cql` as these languages.
 */
export const fhir: SokkelPlugin = {
    name: 'fhir',
    languages: [fhirpathLanguage, cqlLanguage],
}
