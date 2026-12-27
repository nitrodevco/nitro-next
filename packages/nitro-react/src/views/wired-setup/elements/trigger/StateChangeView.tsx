import { StateChangeTriggerForm, WiredElementView } from '#base/wired';

import { WiredRadioGroup } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';

export const StateChangeView: WiredElementView<StateChangeTriggerForm> = ({ form, setForm }) => (
    <WiredSection title="${wiredfurni.params.select_options}">
        <WiredRadioGroup
            options={[ { id: 1, label: '${wiredfurni.params.state_trigger.1}' }, { id: 0, label: '${wiredfurni.params.state_trigger.0}' } ]}
            selected={form.mode}
            onSelect={mode => setForm({ mode })}
        />
    </WiredSection>
);
