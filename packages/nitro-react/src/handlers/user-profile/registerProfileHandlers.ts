/** The extended profile response and its follow-up requests. */
import { CloseConnectionMessage, ExtendedProfileChangedMessage, ExtendedProfileMessage, GetExtendedProfileComposer, GetRelationshipStatusInfoComposer, GetSelectedBadgesComposer, HabboUserBadgesMessage, RelationshipStatusInfoEventMessage } from '@nitrodevco/nitro-packets';

import { requestGroupDetails } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { systemStore } from '#base/context/system';
import { profileStore } from '#base/context/user-profile';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerProfileHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { setProfile, setBadges, setRelationships, clearProfile } = profileStore.getState();

    return subscribeAll(subscribe, [
        on(ExtendedProfileMessage, (data) => {
            // Opens only when the response asks for it.
            if (!data.openProfileWindow) return;

            setProfile(data);
            systemStore.getState().showWindow('user_profile', { userId: data.userId });

            // The selected group's details (the kept one on a refresh), then the relationships and
            // badges, both for the visible profile.
            const { selectedGroupId } = profileStore.getState();

            if (selectedGroupId > 0) requestGroupDetails(send, selectedGroupId);
            send(new GetRelationshipStatusInfoComposer({ userId: data.userId }));
            send(new GetSelectedBadgesComposer({ userId: data.userId }));
        }),

        on(ExtendedProfileChangedMessage, (data) => {
            const { visibleWindows } = systemStore.getState();

            if ((visibleWindows.user_profile?.userId !== data.userId) || (profileStore.getState().profile?.userId !== data.userId)) return;

            send(new GetExtendedProfileComposer({ userId: data.userId, openProfile: true }));
        }),

        on(HabboUserBadgesMessage, data => setBadges(data.userId, data.selectedBadges)),
        on(RelationshipStatusInfoEventMessage, data => setRelationships(data.userId, data.relationships)),

        on(CloseConnectionMessage, () => {
            clearProfile();
            systemStore.getState().hideWindow('user_profile');
        }),
    ]);
};
