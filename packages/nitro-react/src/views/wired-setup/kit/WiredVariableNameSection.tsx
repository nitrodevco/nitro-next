/**
 * The "variable name" section of the boxes that create a variable (`VariableNameSection`): a text
 * input rewritten on every change to lower case with spaces as underscores.
 *
 * Controlled: `onChange` gets the name already normalised, so the form holds exactly what is sent.
 */
import { normalizeWiredVariableName, VARIABLE_NAME_MAX_CHARACTERS } from '#base/wired';

import { WiredSection } from './WiredSection';
import { WiredTextInput } from './WiredTextInput';

export interface WiredVariableNameSectionProps {
    value: string;
    onChange: (name: string) => void;
}

export const WiredVariableNameSection = ({ value, onChange }: WiredVariableNameSectionProps) => (
    <WiredSection title="${wiredfurni.params.variables.variable_name}">
        <WiredTextInput
            value={value}
            onChange={text => onChange(normalizeWiredVariableName(text))}
            maxCharacters={VARIABLE_NAME_MAX_CHARACTERS}
        />
    </WiredSection>
);
