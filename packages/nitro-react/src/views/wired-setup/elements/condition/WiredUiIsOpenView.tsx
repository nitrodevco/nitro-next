import type { WiredElementView, WiredUiOptionForm } from '#base/wired';

import { WiredUiOptionSection } from '../shared/WiredUiOptionSection';

export const WiredUiIsOpenView: WiredElementView<WiredUiOptionForm> = ({ form, setForm }) => (
    <WiredUiOptionSection
        title="${wired.ui.window_id}"
        label="${wiredfurni.params.ui_is_open.option}"
        collapsed
        selected={form.selected}
        onToggle={selected => setForm({ selected })}
    />
);
