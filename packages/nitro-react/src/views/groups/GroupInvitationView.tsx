/**
 * An invitation to a group, popped up - build 140's `UnknownClass_aa2927`, `group_invitation`: the
 * group, accept and reject (disabled while an answer is on its way), and later, which the close
 * button is too. "Do not show again" keeps the invitations that follow to notifications, from this
 * room or from any, as its dropmenu says; each popup starts with it unchecked.
 */
import { IGroupOverview } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { GROUP_INVITATION_FRAME_ID } from '#base/context/groups';
import { useGroupBadgeImageUrl } from '#base/context/system';
import { TemplateWindow, useTemplateFrame } from '#base/theme';

export interface GroupInvitationViewProps {
    group: IGroupOverview;
    /** Why it could not be answered (`groups.result.<n>`); 0 while nothing is wrong. */
    errorCode: number;
    isAnswered: boolean;
    onRespond: (accept: boolean) => void;
    onLater: () => void;
    /** Whether this room's invitations, and all of them, are only notified from now on. */
    onSilence: (room: boolean, all: boolean) => void;
}

/** The `suppression_scope` options. */
const SCOPE_OPTIONS = [ '${groups.invitation.suppress.scope.room}', '${groups.invitation.suppress.scope.all}' ];
const SCOPE_ROOM = 0;
const SCOPE_ALL = 1;

export const GroupInvitationView = ({ group, errorCode, isAnswered, onRespond, onLater, onSilence }: GroupInvitationViewProps) => {
    const groupBadgeUrl = useGroupBadgeImageUrl();
    const frame = useTemplateFrame({ id: GROUP_INVITATION_FRAME_ID, centered: true, rememberPosition: false, onClose: onLater });
    const [ isSilenced, setIsSilenced ] = useState(false);
    const [ scope, setScope ] = useState(SCOPE_ROOM);

    const silence = (silenced: boolean, picked: number) => {
        setIsSilenced(silenced);
        setScope(picked);
        onSilence(silenced && (picked === SCOPE_ROOM), silenced && (picked === SCOPE_ALL));
    };
    const toggle = () => silence(!isSilenced, scope);

    return (
        <TemplateWindow
            id="habbo-groups-com/group_invitation"
            frame={frame}
            bindings={{
                group_name: { caption: group.name },
                group_description: { caption: group.description },
                group_badge: { asset: group.badgeCode ? groupBadgeUrl(group.badgeCode) : undefined },
                error_text: { visible: errorCode !== 0, caption: errorCode ? `\${groups.result.${errorCode}}` : '' },
                accept: { disableSection: isAnswered, onPointerTap: () => onRespond(true) },
                reject: { disableSection: isAnswered, onPointerTap: () => onRespond(false) },
                later: { onPointerTap: onLater },
                suppress_session: { selected: isSilenced, onPointerTap: toggle },
                suppress_session_label: { onPointerTap: toggle },
                suppression_scope: { options: SCOPE_OPTIONS, selection: scope, disableSection: !isSilenced, onSelect: picked => silence(isSilenced, picked) },
            }}
        />
    );
};
