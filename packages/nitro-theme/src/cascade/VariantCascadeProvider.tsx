import { ReactNode, useContext, useMemo } from 'react';

import { VariantCascadeContext } from './VariantCascadeContext';
import { VariantCascadeMap } from './VariantCascadeMap';

/** Hands a component's own cascade (`map`) down to its children, over what its ancestors cascaded. */
export const VariantCascadeProvider = ({ map, children }: { map: VariantCascadeMap | undefined; children: ReactNode }) => {
    const inherited = useContext(VariantCascadeContext);

    // Memoized so that consumers do not re-render each time this provider does; `inherited` and
    // `map` are stable across renders in normal use.
    const value = useMemo(() => ({ ...inherited, ...map }), [ inherited, map ]);

    if (!children) return null;

    if (!map || Object.keys(map).length === 0) return <>{children}</>;

    return <VariantCascadeContext.Provider value={value}>{children}</VariantCascadeContext.Provider>;
};
