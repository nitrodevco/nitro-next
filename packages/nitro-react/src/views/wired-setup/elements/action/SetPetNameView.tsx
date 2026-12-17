/** `UnknownDefaultActionType_b4312b.buildInputs` (build 140) - the pet's name. */
import { PET_NAME_MAX_LENGTH, type SetPetNameActionForm, type WiredElementView } from '#base/wired';

import { WiredSection } from '../../kit/WiredSection';
import { WiredTextInput } from '../../kit/WiredTextInput';

export const SetPetNameView: WiredElementView<SetPetNameActionForm> = ({ form, setForm }) => (
    <WiredSection title="${wiredfurni.params.pet.name}">
        <WiredTextInput
            value={form.name}
            onChange={name => setForm({ name })}
            maxCharacters={PET_NAME_MAX_LENGTH}
            tooltip="${wiredfurni.tooltip.pet.name}"
        />
    </WiredSection>
);
