import { ButtonVariant, TextStyleKey, themeVariantOf } from '../../utils';
import { knownTemplateTextStyle, measureEmptyTemplateText } from '../measureTemplateText';
import { TemplateElement } from '../templateData';
import { TemplateButtonLabel } from '../templateLayout';

/** The theme component each caption-sized button type draws as. */
const BUTTON_CASCADE_KEYS: Readonly<Record<string, string>> = {
    button: 'button',
    button_thick: 'buttonThick',
    button_group_left: 'buttonGroupLeft',
    button_group_center: 'buttonGroupCenter',
    button_group_right: 'buttonGroupRight',
    tab_button: 'tabButton',
};

/**
 * A button's window layout as the theme's variant carries it: the layout size is the minimum, the
 * `_BTN_TEXT` label's `margins` the padding and its style the text style. The button's own
 * `text_style` (`ButtonController` hands it to the label) or the code's `codeStyle` wins.
 */
export const buttonLabelOf = (element: TemplateElement, codeStyle?: TextStyleKey): TemplateButtonLabel | undefined => {
    const variant = themeVariantOf<ButtonVariant>(BUTTON_CASCADE_KEYS[element.tag] ?? 'button', element.style ?? '0');
    const layout = variant?.layout;

    if (!variant?.textStyle || !layout || typeof layout !== 'object') return undefined;

    const size = (value: unknown) => (typeof value === 'number' ? value : 0);
    const textStyle = codeStyle ?? ((element.tag !== 'tab_button') ? knownTemplateTextStyle(element.vars.text_style) : undefined) ?? variant.textStyle;
    const margins = { left: size(layout.paddingLeft), top: size(layout.paddingTop), right: size(layout.paddingRight), bottom: size(layout.paddingBottom) };
    // As `ButtonWindow.setCaption` measures its caption, empty here.
    const field = measureEmptyTemplateText({ tag: 'label', x: 0, y: 0, width: 0, height: 0, vars: { text_style: textStyle }, children: [], style: element.style });

    return {
        width: size(layout.minWidth),
        height: size(layout.minHeight),
        textStyle,
        margins,
        empty: field && { width: field.width + margins.left + margins.right, height: field.height + margins.top + margins.bottom },
    };
};
