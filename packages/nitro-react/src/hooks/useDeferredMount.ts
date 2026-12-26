/**
 * Whether to draw a window that is too large to build in one go: false in the render that mounts it,
 * then true in a deferred one, which React works through a few milliseconds at a time between frames
 * instead of holding the room and the pointer up until it is done.
 *
 * React starts a deferred render over at every other update and never hurries one along, so in a
 * client that keeps updating the window would not come up at all. Past `MOUNT_DEADLINE_MS` it is
 * built in one go.
 *
 * What a render had built when React started it over is garbage collected, except its layout nodes
 * (Yoga's own memory, some 600 bytes each), which only a destroyed container frees. That suits a
 * window opened now and then, not something that mounts all the time.
 *
 * `ready` is whether what the window draws from (its template) is in.
 */
import { useDeferredValue, useEffect, useState } from 'react';

const MOUNT_DEADLINE_MS = 1000;

export const useDeferredMount = (ready: boolean): boolean => {
    const isDrawn = useDeferredValue(ready, false);
    const [ isOverdue, setIsOverdue ] = useState(false);
    const isWaiting = ready && !isDrawn && !isOverdue;

    useEffect(() => {
        if (!isWaiting) return;

        const timer = setTimeout(() => setIsOverdue(true), MOUNT_DEADLINE_MS);

        return () => clearTimeout(timer);
    }, [ isWaiting ]);

    return ready && (isDrawn || isOverdue);
};
