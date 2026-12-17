/**
 * `conditions/ActorIsGroupMember.buildInputs` and the identical `selectors/UsersInGroup.buildInputs` -
 * the `groupselection` section alone (`GroupSelectionSection`).
 */
import { ACTOR_IS_GROUP_MEMBER_REQUEST_TIMEOUT, actorIsGroupMemberCondition, type ActorIsGroupMemberConditionForm, USERS_IN_GROUP_REQUEST_TIMEOUT, usersInGroupSelector, type WiredElementView } from '#base/wired';

import { GroupSelectionSection } from '../shared/GroupSelectionSection';

export const ActorIsGroupMemberView: WiredElementView<ActorIsGroupMemberConditionForm> = ({ form, setForm, ctx }) => (
    <GroupSelectionSection
        form={form}
        setForm={setForm}
        ctx={ctx}
        definition={actorIsGroupMemberCondition}
        requestTimeout={ACTOR_IS_GROUP_MEMBER_REQUEST_TIMEOUT}
    />
);

export const UsersInGroupView: WiredElementView<ActorIsGroupMemberConditionForm> = ({ form, setForm, ctx }) => (
    <GroupSelectionSection
        form={form}
        setForm={setForm}
        ctx={ctx}
        definition={usersInGroupSelector}
        requestTimeout={USERS_IN_GROUP_REQUEST_TIMEOUT}
    />
);
