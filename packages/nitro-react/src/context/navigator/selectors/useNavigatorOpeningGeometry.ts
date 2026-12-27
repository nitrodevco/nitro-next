import { useState } from 'react';

import { navigatorStore } from '../store/NavigatorStore';
import { NavigatorWindowGeometry } from '../store/NavigatorWindowSlice';

/**
 * Where the navigator window was when it was last up, read once as the window opens. Not subscribed
 * to: the window writes it on every step of a drag, and only needs it to open where it was.
 */
export const useNavigatorOpeningGeometry = (): NavigatorWindowGeometry | undefined => {
    const [ geometry ] = useState(() => navigatorStore.getState().windowGeometry);

    return geometry;
};
