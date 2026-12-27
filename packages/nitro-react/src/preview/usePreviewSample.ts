/**
 * A design window's samples (`designSamples.ts`). `fill` runs in a layout effect and its put-back in
 * that effect's cleanup, so one view's put-back comes before the next view fills. React runs a new
 * view's layout effects before an old view's passive cleanups: put back there, the purse's user
 * store landed over the room screen's samples, and the room screen's put-back then restored the
 * purse's. Not a Flash feature.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';

export const usePreviewSample = (fill: () => () => void) => {
    const putBack = useRef<(() => void) | undefined>(undefined);

    useLayoutEffect(() => () => {
        putBack.current?.();
        putBack.current = undefined;
    }, []);

    useEffect(() => {
        putBack.current = fill();
    }, []);
};
