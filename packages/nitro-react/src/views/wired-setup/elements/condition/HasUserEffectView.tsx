/**
 * `UnknownDefaultConditionType_e4c7cb.buildInputs` (build 140, "wears an effect") - the effect, in the
 * section the "give effect" action has too.
 */
import type { UserEffectForm, WiredElementView } from '#base/wired';

import { UserEffectSection } from '../shared/UserEffectSection';

export const HasUserEffectView: WiredElementView<UserEffectForm> = ({ form, setForm, triggerable }) => (
    <UserEffectSection
        triggerable={triggerable}
        selected={form.selected}
        onSelect={selected => setForm({ selected })}
    />
);
