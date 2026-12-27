import { setWiredFlag, WALKS_ON_FURNI_OPTIONS, type WiredElementView, type WiredFlagsForm } from '#base/wired';

import { FlagsSection } from '../shared/FlagsSection';

export const WalksOnFurniView: WiredElementView<WiredFlagsForm> = ({ form, setForm }) => (
    <FlagsSection
        title="${wiredfurni.params.select_options}"
        labels={WALKS_ON_FURNI_OPTIONS}
        flags={form.flags}
        onToggle={(index, selected) => setForm(current => setWiredFlag(current, index, selected))}
    />
);
