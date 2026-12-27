/**
 * A tab's `type_picker_container` (`VariableTypePicker`): a button per variable target, named
 * `type_<target>_button` with the target's type as its `id`. The selected button stays pressed
 * (Flash keeps its pressed state, not its selected one). The overview tab's layout has all four
 * targets, the inspection tab's the first three; a binding for a button the layout lacks finds
 * nothing.
 */
import { TemplateBindings } from '#base/theme';

const TYPE_BUTTONS = [
    { type: 0, name: 'furni' },
    { type: 1, name: 'user' },
    { type: -10, name: 'global' },
    { type: -20, name: 'context' },
];

export const wiredMenuTypePickerBindings = (selected: number, onSelect: (type: number) => void, count = TYPE_BUTTONS.length): TemplateBindings => Object.fromEntries(
    TYPE_BUTTONS.slice(0, count).map(({ type, name }) => [
        `type_${name}_button`,
        {
            pressed: type === selected,
            onPointerTap: () => {
                if (type !== selected) onSelect(type);
            },
        },
    ]),
);
