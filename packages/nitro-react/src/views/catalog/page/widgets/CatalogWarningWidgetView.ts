import { useState } from 'react';

import { CatalogWidgetEventEnum } from '#base/context/catalog';
import { useCatalogWidgetEvent } from '#base/hooks';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

/**
 * A warning line under a page's product (`WarningCatalogWidget`): blank until a
 * `CWE_SHOW_WARNING_TEXT` event sets the text. A `${key}` in it is read through the texts.
 */
export const CatalogWarningWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ text, setText ] = useState('');

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SHOW_WARNING_TEXT, event => setText(event.text));

    useCatalogWidgetView({ bindings: { warning_text: { caption: text } } });

    return null;
};
