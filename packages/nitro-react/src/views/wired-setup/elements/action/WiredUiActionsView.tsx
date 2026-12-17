/**
 * `UnknownDefaultActionType_de9cfa.buildInputs` and `UnknownDefaultActionType_cd59a2.buildInputs`
 * (build 140) - showing a wired UI furni's window ("close the existing window") and closing it ("close
 * the window of the same Window Group", folded).
 */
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
