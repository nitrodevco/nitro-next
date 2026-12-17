/**
 * `UnknownDefaultActionType_614c90.buildInputs` (build 140) - the group to invite to or remove from,
 * and for the removal "cancel group invitation", which stands under the section, not in it.
 */
import { type GroupMembershipActionForm, groupMembershipActionOptions, type WiredElementView, type WiredElementViewProps } from '#base/wired';

import { WiredCheckboxOption } from '../../kit/WiredCheckboxOption';
import { WiredDropdown } from '../../kit/WiredDropdown';
import { WiredFrameListItem } from '../../kit/WiredFrameListItem';
import { WiredPaddedContainer } from '../../kit/WiredPaddedContainer';
import { WiredSection } from '../../kit/WiredSection';
import { useWiredStyle } from '../../kit/WiredStyleContext';

const OwnedGroupSection = ({ form, setForm, triggerable }: WiredElementViewProps<GroupMembershipActionForm>) => (
    <WiredSection title="${wiredfurni.params.group.owned}">
        <WiredDropdown
            options={groupMembershipActionOptions(triggerable)}
            selected={form.groupId}
            onSelect={groupId => setForm({ groupId })}
            caption="${wiredfurni.params.group.select}"
        />
    </WiredSection>
);

export const InviteToGroupView: WiredElementView<GroupMembershipActionForm> = props => <OwnedGroupSection {...props} />;

export const RemoveFromGroupView: WiredElementView<GroupMembershipActionForm> = (props) => {
    const { sectionLeftRightMargin } = useWiredStyle();
    const { form, setForm } = props;

    return (
        <>
            <OwnedGroupSection {...props} />
            <WiredFrameListItem>
                {() => (
                    <WiredPaddedContainer
                        left={sectionLeftRightMargin}
                        top={0}
                        right={sectionLeftRightMargin}
                        bottom={0}
                    >
                        <WiredCheckboxOption
                            label="${wiredfurni.params.group.cancel_invitation}"
                            selected={form.cancelInvitation}
                            onToggle={cancelInvitation => setForm({ cancelInvitation })}
                            last={false}
                        />
                    </WiredPaddedContainer>
                )}
            </WiredFrameListItem>
        </>
    );
};
