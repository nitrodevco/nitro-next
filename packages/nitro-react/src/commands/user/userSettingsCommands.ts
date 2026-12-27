/**
 * The account switches of the toolbar's "other settings" window (`OtherSettingsView`): each is saved
 * at once.
 */
import { ResetPhoneNumberStateComposer, SetIgnoreRoomInvitesComposer, SetKeyboardLayoutComposer, SetOnlineIndicatorPreferenceComposer, SetRoomCameraPreferencesComposer, SetUIFlagsComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { UiFlagEnum, userStore } from '#base/context/user';

export const setRoomInvitesIgnored = (send: Send, roomInvitesIgnored: boolean) => {
    userStore.getState().setRoomInvitesIgnored(roomInvitesIgnored);

    send(new SetIgnoreRoomInvitesComposer({ roomInvitesIgnored }));
};

/** Kept in the browser's storage; nothing is sent. */
export const setAvatarActionsCollapsed = (avatarActionsCollapsed: boolean) => userStore.getState().setAvatarActionsCollapsed(avatarActionsCollapsed);

export const setRoomCameraFollowDisabled = (send: Send, cameraFollowDisabled: boolean) => {
    send(new SetRoomCameraPreferencesComposer({ cameraFollowDisabled }));

    userStore.getState().setRoomCameraFollowDisabled(cameraFollowDisabled);
};

/** No selection is ignored. */
export const setOnlineIndicatorPreference = (send: Send, selection: number) => {
    if (selection < 0) return;

    userStore.getState().setOnlineIndicatorPreference(selection);

    send(new SetOnlineIndicatorPreferenceComposer({ selection }));
};

/** No selection is ignored. */
export const setKeyboardLayout = (send: Send, keyboardLayout: number) => {
    if (keyboardLayout < 0) return;

    userStore.getState().setKeyboardLayout(keyboardLayout);

    send(new SetKeyboardLayoutComposer({ layout: keyboardLayout }));
};

/** Bit 4 of the account's UI flags, which are sent whole, and only when the bit changes. */
export const setWiredUiWarningIgnored = (send: Send, ignored: boolean) => {
    const { uiFlags, setUiFlag } = userStore.getState();

    if (((uiFlags & UiFlagEnum.WiredUiWarningIgnored) !== 0) === ignored) return;

    send(new SetUIFlagsComposer({ flags: setUiFlag(UiFlagEnum.WiredUiWarningIgnored, ignored) }));
};

/** The phone number collection starts over. */
export const resetPhoneNumberCollection = (send: Send) => send(new ResetPhoneNumberStateComposer({}));
