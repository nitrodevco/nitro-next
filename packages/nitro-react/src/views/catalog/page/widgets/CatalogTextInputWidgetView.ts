import { useState } from 'react';

import { CatalogWidgetEventEnum } from '#base/context/catalog';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

/**
 * The page's free text field (`TextInputCatalogWidget`). Every key sends the text as it stands,
 * which the trophy widget turns into the purchase's extra parameter.
 *
 * The field takes the focus when the widget mounts, as `CatalogPage.selectOffer` focuses it in
 * Flash, and is the user's once it loses it. Selecting on the page already on show does not focus it
 * again.
 */
export const CatalogTextInputWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ text, setText ] = useState('');
    // Focused until the field loses it.
    const [ focused, setFocused ] = useState<boolean | undefined>(true);

    const onChange = (value: string) => {
        setText(value);

        page.events.dispatchEvent({ type: CatalogWidgetEventEnum.TEXT_INPUT, text: value });
    };

    useCatalogWidgetView({ bindings: { input_text: { caption: text, onChange, focused, onBlur: () => setFocused(undefined) } } });

    return null;
};
