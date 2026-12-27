import { FriendListWindowRect } from '#base/context/friend';

/** Where an alert opens without the friend list window. */
const NO_WINDOW_POSITION = { x: 300, y: 200 };

/**
 * Centres an alert on the friend list window. Half of an odd difference is cut off, as Flash's `x`
 * and `y` do: a half pixel left the alert drawn blurred until a drag snapped it to whole pixels.
 */
export const friendListAlertPosition = (window: FriendListWindowRect | null, width: number, height: number) => {
    if (!window) return NO_WINDOW_POSITION;

    return { x: Math.trunc(window.x + (0.5 * (window.width - width))), y: Math.trunc(window.y + (0.5 * (window.height - height))) };
};
