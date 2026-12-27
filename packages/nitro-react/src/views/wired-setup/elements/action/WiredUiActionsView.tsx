/** Showing a wired UI furni's window, and closing it. */
import type { WiredElementView, WiredUiOptionForm } from '#base/wired';

import { WiredUiOptionSection } from '../shared/WiredUiOptionSection';

export const ShowWiredUiView: WiredElementView<WiredUiOptionForm> = ({ form, setForm }) => (
    <WiredUiOptionSection
        title="${wired.ui.replacement}"
        label="${wiredfurni.params.open_ui.option}"
        selected={form.selected}
        onToggle={selected => setForm({ selected })}
    />
);

export const HideWiredUiView: WiredElementView<WiredUiOptionForm> = ({ form, setForm }) => (
    <WiredUiOptionSection
        title="${wired.ui.window_id}"
        label="${wiredfurni.params.close_ui.option}"
        collapsed
        selected={form.selected}
        onToggle={selected => setForm({ selected })}
    />
);
