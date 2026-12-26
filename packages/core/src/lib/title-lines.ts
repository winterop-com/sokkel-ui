/** The maximum number of lines for the title of a card. A longer title is cut. */
export type TitleLines = 1 | 2 | 3

/** The classes that limit a title to its lines. One line ends in an ellipsis, and more lines have a line clamp. */
export const TITLE_LINES: Record<TitleLines, string> = {
    1: 'truncate',
    2: 'line-clamp-2 break-words',
    3: 'line-clamp-3 break-words',
}
