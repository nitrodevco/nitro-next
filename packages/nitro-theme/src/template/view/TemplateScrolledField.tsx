import { ReactNode, useContext } from 'react';

import { TemplateElement } from '../templateData';
import { TemplateFieldScroll, TemplateScrollField } from '../TemplateScroll';
import { TemplateScrollStore } from '../templateScrollStore';
import { ScrollLinksContext } from './scrollLinks';

/** A text field, with the scroll it shares with the layout's scrollbars when any scroll it (`TemplateScrollField`). */
export const TemplateScrolledField = ({ element, store, scrollV, scrollH, children }: { element: TemplateElement; store: TemplateScrollStore; scrollV?: number; scrollH?: number; children: (scroll?: TemplateFieldScroll) => ReactNode }) => {
    const axes = useContext(ScrollLinksContext).scrollAxes.get(element);

    if (!axes) return children(undefined);

    return (
        <TemplateScrollField
            element={element}
            axes={axes}
            store={store}
            scrollV={scrollV}
            scrollH={scrollH}
        >
            {children}
        </TemplateScrollField>
    );
};
