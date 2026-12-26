/**
 * How a picture slide fits its picture to the stage. `cover` fills the stage and cuts the edges of the
 * picture. `contain` shows the full picture, with the background around it.
 */
export type PictureSlideFit = 'cover' | 'contain'

/** The ways in which a picture slide fits its picture, in order. */
export const PICTURE_SLIDE_FITS: readonly PictureSlideFit[] = ['cover', 'contain']
