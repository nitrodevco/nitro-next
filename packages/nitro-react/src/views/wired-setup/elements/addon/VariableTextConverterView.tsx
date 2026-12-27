import { VARIABLE_TEXT_CONVERTER_HEIGHT, VARIABLE_TEXT_CONVERTER_MAX_LENGTH, VARIABLE_TEXT_CONVERTER_MAX_LINES, VariableTextConverterAddonForm, WiredElementView } from '#base/wired';

import { WiredSection } from '../../kit/WiredSection';
import { WiredTextArea } from '../../kit/WiredTextArea';

export const VariableTextConverterView: WiredElementView<VariableTextConverterAddonForm> = ({ form, setForm }) => (
    <WiredSection title="${wiredfurni.params.variables.connect_text.title}">
        <WiredTextArea
            value={form.text}
            onChange={text => setForm({ text })}
            height={VARIABLE_TEXT_CONVERTER_HEIGHT}
            maxLines={VARIABLE_TEXT_CONVERTER_MAX_LINES}
            maxCharacters={VARIABLE_TEXT_CONVERTER_MAX_LENGTH}
            placeholder="${wiredfurni.params.variables.connect_text.caption}"
        />
    </WiredSection>
);
