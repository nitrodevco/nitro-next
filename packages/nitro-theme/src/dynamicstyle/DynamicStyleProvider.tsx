import { ReactNode, useMemo } from 'react';

import { InteractionState } from '../hooks/useInteractionState';
import { DynamicStyleName } from '../utils/dynamicStyles';
import { DynamicStyleContext } from './DynamicStyleContext';

/**
 * Makes a `dynamicStyle` host's `#icon` / `#bg` tagged children (`dynamicRole`) follow its hover,
 * press and disabled state. Without a style name it is a plain fragment.
 */
export const DynamicStyleProvider = ({ name, state, children }: { name: DynamicStyleName | undefined; state: InteractionState; children: ReactNode }) => {
    const value = useMemo(() => (name ? { name, state } : undefined), [ name, state ]);

    if (!value) return <>{children}</>;

    return <DynamicStyleContext.Provider value={value}>{children}</DynamicStyleContext.Provider>;
};
