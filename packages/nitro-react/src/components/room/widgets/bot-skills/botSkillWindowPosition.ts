import { PointData } from 'pixi.js';

interface Size {
    width: number;
    height: number;
}

/**
 * Where a bot skill window opens: its bottom centre on `point`, the bottom centre of the menu it was
 * opened from, then moved back by what hangs over the screen's edges. A window's `x` and `y` are
 * integers.
 */
export const getBotSkillWindowPosition = (point: PointData, window: Size, desktop: Size): PointData => {
    let x = Math.trunc(point.x - (window.width / 2));
    let y = Math.trunc(point.y - window.height);
    const right = x + window.width;
    const bottom = y + window.height;

    if (y < 0) y = 0;
    if (x < 0) x = 0;
    if (right > desktop.width) x -= right - desktop.width;
    if (bottom > desktop.height) y -= bottom - desktop.height;

    return { x, y };
};
