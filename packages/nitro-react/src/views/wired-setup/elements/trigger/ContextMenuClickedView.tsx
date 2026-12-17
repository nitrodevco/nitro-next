/**
 * `UnknownDefaultTriggerConf_ceb21a.buildInputs` (build 140) - the button, out of the room's for the
 * header's type.
 */
import { contextMenuClickedOptions, type ContextMenuClickedTriggerForm, type WiredElementView } from '#base/wired';

import { WiredDropdown } from '../../kit/WiredDropdown';
import { WiredSection } from '../../kit/WiredSection';

export const ContextMenuClickedView: WiredElementView<ContextMenuClickedTriggerForm> = ({ form, setForm }) => (
    <WiredSection title="${wiredfurni.context_menu.id}">
        <WiredDropdown
            options={contextMenuClickedOptions(form)}
            selected={form.selected}
            onSelect={selected => setForm({ selected })}
            caption="${wiredfurni.context_menu.choose}"
        />
    </WiredSection>
);
