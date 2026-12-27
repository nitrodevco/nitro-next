import { RefObject, useLayoutEffect, useRef } from 'react';

/**
 * A ref to the value of the last committed render, so a listener registered once (room event,
 * ticker, Pixi or window event) reads the latest handler or props. A caller may write a value ahead
 * of its commit (a keystroke the next key must see).
 *
 * Written in a layout effect: a passive effect can run after a frame is drawn, and a ticker or room
 * frame in that gap would call the previous render's handler.
 */
export const useLatest = <T>(value: T): RefObject<T> => {
    const ref = useRef(value);

    useLayoutEffect(() => {
        ref.current = value;
    });

    return ref;
};
