/**
 * The account switches of the toolbar's "other settings" window (`toolbar/extensions/settings/OtherSettingsView`):
 * each is kept where Flash kept it (the messenger, the session data manager, the wired menu) and
 * saved at once.
 */
import { ResetPhoneNumberStateComposer, SetIgnoreRoomInvitesComposer, SetKeyboardLayoutComposer, SetOnlineIndicatorPreferenceComposer, SetRoomCameraPreferencesComposer, SetUIFlagsComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { UiFlagEnum, userStore } from '#base/context/user';

/** `ignore_room_invites_checkbox`: `messenger.setRoomInvitesIgnored` + `SetIgnoreRoomInvitesMessageComposer`. */
export const setRoomInvitesIgnored = (send: Send, roomInvitesIgnored: boolean) => {
    userStore.getState().setRoomInvitesIgnored(roomInvitesIgnored);

    send(new SetIgnoreRoomInvitesComposer({ roomInvitesIgnored }));
};

/** `collapse_avatar_actions_checkbox` (build 116): kept in the browser's storage, nothing is sent. */
export const setAvatarActionsCollapsed = (avatarActionsCollapsed: boolean) => userStore.getState().setAvatarActionsCollapsed(avatarActionsCollapsed);

/** `disable_room_camera_follow_checkbox`: `SetRoomCameraPreferencesMessageComposer` + `sessionDataManager.setRoomCameraFollowDisabled`. */
export const setRoomCameraFollowDisabled = (send: Send, cameraFollowDisabled: boolean) => {
    send(new SetRoomCameraPreferencesComposer({ cameraFollowDisabled }));

    userStore.getState().setRoomCameraFollowDisabled(cameraFollowDisabled);
};

/** `onOnlineIndicatorPreferenceChanged`: `messenger.setOnlineIndicatorPreference` + `SetOnlineIndicatorPreferenceMessageComposer`; no selection is ignored. */
export const setOnlineIndicatorPreference = (send: Send, selection: number) => {
    if (selection < 0) return;

    userStore.getState().setOnlineIndicatorPreference(selection);

    send(new SetOnlineIndicatorPreferenceComposer({ selection }));
};

/** `keyboard_layout` (build 140): `sessionDataManager.keyboardLayout` + its composer; no selection is ignored. */
export const setKeyboardLayout = (send: Send, keyboardLayout: number) => {
    if (keyboardLayout < 0) return;

    userStore.getState().setKeyboardLayout(keyboardLayout);

    send(new SetKeyboardLayoutComposer({ layout: keyboardLayout }));
};

/**
 * Build 147's `ignore_wired_ui_warning_checkbox`: `sessionDataManager.setWiredUIWarningIgnored`, bit 4
 * of the account's UI flags, which `setUIFlag` sends whole - and only when the bit changes.
 */
export const setWiredUiWarningIgnored = (send: Send, ignored: boolean) => {
    const { uiFlags, setUiFlag } = userStore.getState();

    if (((uiFlags & UiFlagEnum.WiredUiWarningIgnored) !== 0) === ignored) return;

    send(new SetUIFlagsComposer({ flags: setUiFlag(UiFlagEnum.WiredUiWarningIgnored, ignored) }));
};

/** `btn_reset_phone_number_collection`: the phone number collection starts over (`§_-7V§`). */
export const resetPhoneNumberCollection = (send: Send) => send(new ResetPhoneNumberStateComposer({}));
