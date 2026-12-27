import type { UserEffectForm, WiredElementView } from '#base/wired';

import { UserEffectSection } from '../shared/UserEffectSection';

export const HasUserEffectView: WiredElementView<UserEffectForm> = ({ form, setForm, triggerable }) => (
    <UserEffectSection
        triggerable={triggerable}
        selected={form.selected}
        onSelect={selected => setForm({ selected })}
    />
);
