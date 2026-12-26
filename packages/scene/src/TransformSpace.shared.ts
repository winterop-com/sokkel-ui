import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

import type { TransformSpaceWords } from './TransformSpace'

/** The axes along which a handle moves: those of the world, or those of the object, which turn with it. */
export type TransformSpaceValue = 'world' | 'local'

export const TRANSFORM_SPACE_WORDS: TransformSpaceWords = { label: 'Space', world: 'World', local: 'Local' }

/** Where a catalog holds a space toggle's words. */
export const TRANSFORM_SPACE_PART: WordsPart<TransformSpaceWords> = { id: 'transformSpace', words: TRANSFORM_SPACE_WORDS }
