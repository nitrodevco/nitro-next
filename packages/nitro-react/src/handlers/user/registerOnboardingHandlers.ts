/**
 * The new user flow's answers, taken while the flow is up.
 * - The name check's result is kept for the name box, which shows it only while it still holds that
 *   name.
 * - A room made for the player becomes their home and ends the flow. The server's `FlatCreated` that
 *   follows takes them into it.
 * - Not Flash's: Turbo's starter room camera (`starter.rooms`) opens for the room, and closes once
 *   its picture is drawn.
 * - A new gift offer is put up over one still up.
 *
 * `ChangeUserNameResult` needs nothing here: the flow does not wait for it, and the session is
 * renamed by its own listener.
 */
import { CheckUserNameResultMessage, NewUserExperienceGiftOfferMessage, SelectInitialRoomMessage, TurboStarterRoomCameraMessage, TurboStarterRoomPictureResultMessage, UpdateHomeRoomComposer } from '@nitrodevco/nitro-packets';

import { onNameChangeChecked } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { onboardingStore } from '#base/context/onboarding';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerOnboardingHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { setNameCheck, finish, openStarterRoomCamera, setStarterRoomCameraStatus, closeStarterRoomCamera, setGiftOffer } = onboardingStore.getState();

    return subscribeAll(subscribe, [
        on(CheckUserNameResultMessage, (data) => {
            if (data.paidNameChange) return;

            setNameCheck({ resultCode: data.resultCode, name: data.name });
            // The own avatar menu's name change, when it is open.
            onNameChangeChecked(data.resultCode, data.name, data.nameSuggestions);
        }),

        on(SelectInitialRoomMessage, (data) => {
            if (data.roomId > 0) send(new UpdateHomeRoomComposer({ roomId: data.roomId }));

            finish();
        }),

        on(NewUserExperienceGiftOfferMessage, data => setGiftOffer(data.giftOptions)),

        on(TurboStarterRoomCameraMessage, data => openStarterRoomCamera(data.roomId)),

        on(TurboStarterRoomPictureResultMessage, (data) => {
            if (onboardingStore.getState().starterRoomCamera?.roomId !== data.roomId) return;

            if (data.ok) closeStarterRoomCamera();
            else setStarterRoomCameraStatus('failed');
        }),
    ]);
};
