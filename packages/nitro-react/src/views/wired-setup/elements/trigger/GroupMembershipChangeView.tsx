/**
 * `UnknownDefaultTriggerConf_b795cd.buildInputs` (build 140, "joins or leaves a group") - the group
 * (`GroupSelectionSection`) and whether the user joins or leaves it.
 */
import { GROUP_MEMBERSHIP_CHANGE_REQUEST_TIMEOUT, groupMembershipChangeTrigger, type GroupMembershipChangeTriggerForm, type WiredElementView } from '#base/wired';

import { WiredRadioGroup } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';
import { GroupSelectionSection } from '../shared/GroupSelectionSection';

const CHANGES = [ 'join', 'leave' ].map((change, id) => ({ id, label: `\${wiredfurni.params.group_membership_change.${change}}` }));

export const GroupMembershipChangeView: WiredElementView<GroupMembershipChangeTriggerForm> = ({ form, setForm, ctx }) => (
    <>
        <GroupSelectionSection
            form={form}
            setForm={setForm}
            ctx={ctx}
            definition={groupMembershipChangeTrigger}
            requestTimeout={GROUP_MEMBERSHIP_CHANGE_REQUEST_TIMEOUT}
        />
        <WiredSection title="${wiredfurni.params.group_membership_change}">
            <WiredRadioGroup
                options={CHANGES}
                selected={form.change}
                onSelect={change => setForm({ change })}
            />
        </WiredSection>
    </>
);
