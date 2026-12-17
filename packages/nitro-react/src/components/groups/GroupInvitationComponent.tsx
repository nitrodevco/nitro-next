/**
 * Mounts the invitation popup - build 140's `UnknownClass_aa2927`: one invitation at a time, the next
 * once it is answered or put off.
 */
import { postponeGroupInvitation, respondGroupInvitation, silenceGroupInvitations } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useGroupStore } from '#base/context/groups';
import { GroupInvitationView } from '#base/views/groups/GroupInvitationView';

export const GroupInvitationComponent = () => {
    const popup = useGroupStore(x => x.groupInvitationPopup);
    const errorCode = useGroupStore(x => x.groupInvitationPopupError);
    const isAnswered = useGroupStore(x => x.isRejectingAllGroupInvitations || (!!x.groupInvitationPopup && x.sentGroupInvitationIds.includes(x.groupInvitationPopup.invitationId)));
    const { send } = useWebSocketContext();

    if (!popup) return null;

    return (
        <GroupInvitationView
            key={popup.invitationId}
            group={popup.group}
            errorCode={errorCode}
            isAnswered={isAnswered}
            onRespond={accept => respondGroupInvitation(send, popup.invitationId, accept)}
            onLater={postponeGroupInvitation}
            onSilence={silenceGroupInvitations}
        />
    );
};
