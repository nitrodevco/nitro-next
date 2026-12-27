/**
 * `WindowController.activate()` for a window that is not a `Frame`: it takes the top of the stack
 * when it opens and on every press. The toolbar's settings windows need it, as they are bare panels
 * at the same corner and would otherwise draw under one another.
 *
 * Spread the result (`zIndex`, `onPointerDown`) onto the window's root.
 */
import { useEffect } from 'react';

import { themeHost, useThemeWindowZIndex } from '../host';

export const useWindowActivation = (id: string) => {
    const zIndex = useThemeWindowZIndex(id);
    const { bringWindowToFront } = themeHost();

    useEffect(() => {
        bringWindowToFront(id);
    }, [ id, bringWindowToFront ]);

    return { zIndex, onPointerDown: () => bringWindowToFront(id) };
};
