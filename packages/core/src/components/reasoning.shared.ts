/** The number of words in a text, with the markdown marks included. */
export function wordCount(text: string): number {
    return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length
}
