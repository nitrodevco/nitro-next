import { Rectangle } from 'pixi.js';

/**
 * `BitmapData.getColorBoundsRect(0xFF000000, 0, false)` (build 147's `unk_983da4`): the smallest
 * rectangle holding every pixel of an RGBA picture that is not fully transparent - empty when there is none.
 */
export const drawnBounds = (pixels: ArrayLike<number>, width: number, height: number): Rectangle => {
    let left = width;
    let top = height;
    let right = -1;
    let bottom = -1;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (!pixels[(((y * width) + x) * 4) + 3]) continue;

            if (x < left) left = x;
            if (x > right) right = x;
            if (y < top) top = y;
            if (y > bottom) bottom = y;
        }
    }

    return (right < 0) ? new Rectangle() : new Rectangle(left, top, (right - left) + 1, (bottom - top) + 1);
};
