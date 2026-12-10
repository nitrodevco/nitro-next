import { CheckBox } from '../../../CheckBox';
import { Droplist } from '../../../Droplist';
import { Dropmenu } from '../../../Dropmenu';
import { RadioButton } from '../../../RadioButton';
import { TemplateBinding } from '../../templateBindings';
import { TemplateElement } from '../../templateData';
import { FILL } from '../templateRects';
import { tooltipOf } from '../templateValues';
import { TemplateFace } from './TemplateFace';

/**
 * The checkbox and radio button styles whose `habbo_element_description` entry has a `window_layout`
 * with a `_CAPTION_TEXT` field (`CheckBoxController.set caption` writes the caption there): the
 * illumina switch (100) and basic checkbox (101), and the illumina radio button (100). The Habbo
 * styles (0-2) are only their skin, so their caption is not drawn.
 */
const CAPTIONED_CHECKBOX_STYLES = new Set([ 100, 101 ]);
const CAPTIONED_RADIO_STYLES = new Set([ 100 ]);

/** A drop menu's entries: the code's, or the layout's `item_array` (`DropMenuController` populates from it). */
const optionsOf = (element: TemplateElement, binding: TemplateBinding | undefined): readonly string[] | undefined => binding?.options
    ?? (Array.isArray(element.vars.item_array) ? element.vars.item_array.filter((item): item is string => typeof item === 'string') : undefined);

/**
 * `ISelectableWindow`: selected and disabled as its code sets them; a click is its code's to
 * handle (`WE_SELECT` / `WE_UNSELECT`), which decides whether it changes.
 */
const checkBoxFace: TemplateFace = ({ element, binding, variant, text }) => (
    <CheckBox
        variant={variant}
        selected={binding?.selected}
        disabled={binding?.disabled}
        onPointerTap={binding?.onPointerTap}
        layout={{ position: 'absolute', left: 0, top: 0 }}
    >
        {CAPTIONED_CHECKBOX_STYLES.has(Number(element.style)) ? text : undefined}
    </CheckBox>
);

const radioButtonFace: TemplateFace = ({ element, binding, variant, text }) => (
    <RadioButton
        variant={variant}
        selected={binding?.selected}
        disabled={binding?.disabled}
        onPointerTap={binding?.onPointerTap}
        layout={{ position: 'absolute', left: 0, top: 0 }}
    >
        {CAPTIONED_RADIO_STYLES.has(Number(element.style)) ? text : undefined}
    </RadioButton>
);

const dropMenuFace: TemplateFace = ({ element, context, binding, variant, tintColor, text }) => {
    const options = optionsOf(element, binding);
    const selection = binding?.selection ?? 0;

    return options
        ? (
                // `DropMenuController`: the entries its code populates, the selected one its caption - unless
                // its code sets the caption after selecting (a long entry cut short, `CollectionsTab.activeWallet`).
                // A colour its code sets tints it (`walletSelection.color`).
                <Dropmenu
                    variant={variant}
                    tintColor={binding?.color !== undefined ? tintColor : undefined}
                    tooltip={tooltipOf(element, context, binding)}
                    disabled={binding?.disabled}
                    caption={context.resolveText(binding?.caption ?? options[selection])}
                    options={options.map((option, index) => ({
                        key: index,
                        label: context.resolveText(option),
                        selected: index === selection,
                        onSelect: () => binding?.onSelect?.(index),
                    }))}
                    openRequest={binding?.openRequest}
                    layout={FILL}
                />
            )
        : (
                <Droplist
                    variant={variant}
                    layout={FILL}
                >
                    {text}
                </Droplist>
            );
};

/** The windows that hold a choice: the selectables (`ISelectableWindow`) and the drop menus. */
export const CHOICE_FACES: Readonly<Record<string, TemplateFace>> = {
    checkbox: checkBoxFace,
    radiobutton: radioButtonFace,
    droplist: dropMenuFace,
    dropmenu: dropMenuFace,
};
