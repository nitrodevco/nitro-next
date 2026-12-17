/**
 * `Canvas.averageColor` over a bitmap's RGBA bytes: the mean colour of the pixels that are not fully
 * transparent, as `0xRRGGBB`, and white for a bitmap with none. `premultiplied` bytes, as WebGL reads
 * them back, are taken as the colours they were before their alpha, which is what Flash reads.
 */
export const averageColor = (pixels: ArrayLike<number>, premultiplied: boolean = false): number => {
    let red = 0;
    let green = 0;
    let blue = 0;
    let count = 0;

    for (let i = 0; i < pixels.length; i += 4) {
        const alpha = pixels[i + 3];

        if (!alpha) continue;

        const scale = premultiplied ? (255 / alpha) : 1;

        red += pixels[i] * scale;
        green += pixels[i + 1] * scale;
        blue += pixels[i + 2] * scale;
        count++;
    }

    if (!count) return 0xFFFFFF;

    return (Math.trunc(red / count) << 16) | (Math.trunc(green / count) << 8) | Math.trunc(blue / count);
};
