import { createContext, useContext } from 'react';

import type { TemplateRect } from './templateLayout';

export const TemplateWindowRectContext = createContext<TemplateRect | undefined>(undefined);

/**
 * The rect the layout gives the window a binding's `children` are drawn in, available in the same
 * pass, as code reads off its window (`CatalogViewer.showCatalogPage`'s `container.height`).
 */
export const useTemplateWindowRect = () => useContext(TemplateWindowRectContext);
