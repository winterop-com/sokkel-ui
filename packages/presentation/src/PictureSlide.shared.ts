/** How a picture slide fits its picture to the stage: filling it, cut at the edges, or whole, with the ground around it. */
export type PictureSlideFit = 'cover' | 'contain'

/** The ways a picture slide fits its picture, in order. */
export const PICTURE_SLIDE_FITS: readonly PictureSlideFit[] = ['cover', 'contain']
