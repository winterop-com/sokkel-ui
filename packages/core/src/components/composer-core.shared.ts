/** The files a paste carries, such as a screenshot or files copied from the desktop. */
export function pastedFiles(data: DataTransfer): File[] {
    if (data.items === undefined) return [...(data.files ?? [])]
    return [...data.items]
        .filter((item) => item.kind === 'file')
        .map((item) => item.getAsFile())
        .filter((file): file is File => file !== null)
}

/** Whether a paste carries text of its own beside any files. */
export function pastesText(data: DataTransfer): boolean {
    return [...data.types].includes('text/plain')
}
