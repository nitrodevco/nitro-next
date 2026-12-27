/**
 * Whether to draw a window too large to build in one go: false in the render that mounts it, then
 * true in a deferred one, which React works through between frames without holding up the room and
 * the pointer.
 *
 * React starts a deferred render over at every other update and never hurries one along, so past
 * `MOUNT_DEADLINE_MS` the window is built in one go.
 *
 * A restarted render leaks its layout nodes (Yoga's own memory, some 600 bytes each), which only a
 * destroyed container frees. Fine for a window opened now and then, not for something that mounts
 * all the time.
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
