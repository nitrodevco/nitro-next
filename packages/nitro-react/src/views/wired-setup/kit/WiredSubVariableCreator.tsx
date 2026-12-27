/**
 * The "also create these sub-variables" list of the addons that make variables, such as level-up and
 * time utility (`SubVariableCreatorPreset`): a checkbox per sub-variable with its name in a
 * read-only field and, when it has one, an explanation under it.
 *
 * Controlled: `mask` is the form's int param, bit `id` set for a ticked sub-variable. Bits of ids
 * the list does not name are dropped, as in Flash.
 */
import { isSubVariableSelected, setSubVariableSelected, subVariableMask, WiredSubVariableParam } from '#base/wired';

import { WiredAlignRight } from './WiredAlignRight';
import { WiredCheckboxGroup } from './WiredCheckboxGroup';
import { useWiredStyle } from './WiredStyleContext';
import { WiredText } from './WiredText';
import { WiredTextInput } from './WiredTextInput';

/** The name field's width. */
const NAME_FIELD_WIDTH = 85;

export interface WiredSubVariableCreatorProps {
    /** The caption prefix, e.g. `wiredfurni.params.variables.levelup.subvariable.`. */
    keyPrefix: string;
    subVariables: readonly WiredSubVariableParam[];
    mask: number;
    onChange: (mask: number) => void;
}

export const WiredSubVariableCreator = ({ keyPrefix, subVariables, mask, onChange }: WiredSubVariableCreatorProps) => {
    const style = useWiredStyle();

    return (
        <WiredCheckboxGroup
            options={subVariables.map(subVariable => ({
                id: subVariable.id,
                label: `\${${keyPrefix}${subVariable.id}}`,
                selected: isSubVariableSelected(mask, subVariable.id),
                extra: (
                    <WiredAlignRight>
                        <WiredTextInput
                            value={subVariable.name}
                            onChange={() => undefined}
                            maxCharacters={-1}
                            width={NAME_FIELD_WIDTH}
                            editable={false}
                        />
                    </WiredAlignRight>
                ),
                extraUnder: subVariable.hasExtraText
                    ? (
                            <WiredText
                                text={`\${${keyPrefix}${subVariable.id}.extra}`}
                                color={style.softTextColor}
                            />
                        )
                    : undefined,
            }))}
            onToggle={(id, selected) => onChange(subVariableMask(subVariables, setSubVariableSelected(mask, id, selected)))}
        />
    );
};
