import type { PictureRegion } from './video-picture'

/**
 * The area of a picture of `natural` size that is contained in `room`, as `object-fit: contain`
 * draws it. It is centered and as large as possible, with bars on two sides. Without a natural
 * size, it is the full room.
 */
export function containedRect(
    room: { width: number; height: number },
    natural: { width: number; height: number },
): { left: number; top: number; width: number; height: number } {
    if (natural.width <= 0 || natural.height <= 0 || room.width <= 0 || room.height <= 0)
        return { left: 0, top: 0, width: room.width, height: room.height }
    const scale = Math.min(room.width / natural.width, room.height / natural.height)
    const width = natural.width * scale
    const height = natural.height * scale
    return { left: (room.width - width) / 2, top: (room.height - height) / 2, width, height }
}

/**
 * The CSS transform that fills `room` with `region` of a picture that is drawn at `picture` in the
 * room. It scales the picture up, never down, from the top left corner, and moves the middle of the
 * region to the middle of the room. The picture still covers each edge that it covered before. On
 * an axis that it does not fill, it is centered.
 */
export function viewTransform(
    room: { width: number; height: number },
    picture: { left: number; top: number; width: number; height: number },
    region: PictureRegion,
): string {
    if (picture.width <= 0 || picture.height <= 0 || region.w <= 0 || region.h <= 0) return ''
    const scale = Math.max(1, Math.min(room.width / (region.w * picture.width), room.height / (region.h * picture.height)))
    const axis = (size: number, start: number, length: number, at: number, extent: number) => {
        const wanted = size / 2 - scale * (start + (at + extent / 2) * length)
        if (scale * length <= size) return (size - scale * length) / 2 - scale * start
        return Math.min(-scale * start, Math.max(size - scale * (start + length), wanted))
    }
    const x = axis(room.width, picture.left, picture.width, region.x, region.w)
    const y = axis(room.height, picture.top, picture.height, region.y, region.h)
    return `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)})`
}
