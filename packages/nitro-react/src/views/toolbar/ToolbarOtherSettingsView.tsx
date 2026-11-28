/**
 * The toolbar's "other settings" window - `toolbar/extensions/settings/OtherSettingsView`, drawn from
 * its `me_menu_other_settings` template as build 116 has it: ignore room invites, disable the room
 * camera's follow (its row shown only with `room.camera.follow_user`), turn wired whispers off
 * (`WiredMenuController.wiredWhisperDisabled`), click through avatars (kept in the browser's storage:
 * a plain click on a user goes to what is behind them, `RoomEventHandler`), who is told when this user
 * comes online, and the phone number collection reset (only while `sms.identity.verification.*` and
 * the phone statuses say it applies). Every switch is saved the moment it is flipped - a click on the
 * checkbox itself, as `onButtonClicked` reads it. Opened from the settings list under the purse.
 *
 * The options list is as high as the rows it shows, `back_btn` sits 12 under it and the window ends
 * 12 under the button (`OtherSettingsView`'s layout pass after `createWindow`). The graphics renderer
 * block this window had until build 110, which held the theme chooser here, is in the sound settings
 * window since build 116 (`ToolbarSoundSettingsView`).
 */
import { useState } from 'react';

import { resetPhoneNumberCollection, setAvatarActionsCollapsed, setOnlineIndicatorPreference, setRoomCameraFollowDisabled, setRoomInvitesIgnored, setWiredWhisperDisabled } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigBoolean, useConfigValue, useTranslation } from '#base/context/system';
import { useUserStore } from '#base/context/user';
import { useWiredStore } from '#base/context/wired';
import { findTemplateChild, useTemplate } from '#base/theme';

import { ToolbarSettingsWindow } from './ToolbarSettingsWindow';

const TEMPLATE_ID = 'habbo-toolbar-com/me_menu_other_settings_xml';

/** The gap `OtherSettingsView` leaves under the options list and under `back_btn`. */
const MARGIN = 12;

/** `phone.verification.status` / `phone.collection.status` values the reset button tests. */
const PHONE_STATUS_DONE = 2;
const PHONE_STATUS_NONE = 0;

export const ToolbarOtherSettingsView = ({ onClose }: { onClose: () => void }) => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const roomInvitesIgnored = useUserStore(x => x.roomInvitesIgnored);
    const cameraFollowDisabled = useUserStore(x => x.isRoomCameraFollowDisabled);
    const onlineIndicatorPreference = useUserStore(x => x.onlineIndicatorPreference);
    const wiredWhisperDisabled = useWiredStore(x => x.wiredWhisperDisabled);
    const cameraFollowEnabled = useConfigBoolean('room.camera.follow_user');
    const smsVerificationEnabled = useConfigBoolean('sms.identity.verification.enabled');
    const smsButtonEnabled = useConfigBoolean('sms.identity.verification.button.enabled');
    const phoneVerificationStatus = useConfigValue<number>('phone.verification.status') ?? 0;
    const phoneCollectionStatus = useConfigValue<number>('phone.collection.status') ?? 0;
    const avatarActionsCollapsed = useUserStore(x => x.avatarActionsCollapsed);
    const template = useTemplate(TEMPLATE_ID);
    // Flash hides the button on the click and never shows it again for this window.
    const [ phoneResetSent, setPhoneResetSent ] = useState(false);

    const showPhoneReset = !phoneResetSent && smsVerificationEnabled && (phoneVerificationStatus !== PHONE_STATUS_DONE)
        && ((phoneCollectionStatus === PHONE_STATUS_DONE) || (smsButtonEnabled && (phoneCollectionStatus === PHONE_STATUS_NONE)));

    // The list's height as its rows arrange it: the shown ones, its `spacing` between them.
    const options = template && findTemplateChild(template.elements, 'other_settings_options');
    const backButton = template && findTemplateChild(template.elements, 'back_btn');
    const rows = (options?.children ?? []).filter(row => !row.hidden
        && ((row.name !== 'disable_room_camera_follow') || cameraFollowEnabled)
        && ((row.name !== 'btn_reset_phone_number_collection') || showPhoneReset));
    const optionsHeight = rows.reduce((height, row) => height + row.height, 0) + (Math.max(0, rows.length - 1) * Number(options?.vars.spacing ?? 0));
    const backY = (options?.y ?? 0) + optionsHeight + MARGIN;

    return (
        <ToolbarSettingsWindow
            windowId="toolbar_other_settings"
            templateId={TEMPLATE_ID}
            height={backButton ? (backY + backButton.height + MARGIN) : undefined}
            arrange={({ find }) => find('back_btn')?.setY(backY)}
            bindings={{
                ignore_room_invites_checkbox: { selected: roomInvitesIgnored, onPointerTap: () => setRoomInvitesIgnored(send, !roomInvitesIgnored) },
                disable_room_camera_follow: { visible: cameraFollowEnabled },
                disable_room_camera_follow_checkbox: { selected: cameraFollowDisabled, onPointerTap: () => setRoomCameraFollowDisabled(send, !cameraFollowDisabled) },
                disable_wired_whisper_checkbox: { selected: wiredWhisperDisabled, onPointerTap: () => setWiredWhisperDisabled(send, !wiredWhisperDisabled) },
                collapse_avatar_actions_checkbox: { selected: avatarActionsCollapsed, onPointerTap: () => setAvatarActionsCollapsed(!avatarActionsCollapsed) },
                collapse_avatar_actions_label: { caption: t('memenu.settings.other.avatar.clickthrough', 'Click through avatars') },
                online_indicator_preference: {
                    options: [
                        t('memenu.settings.other.friend.online.notification.0', 'Everyone'),
                        t('memenu.settings.other.friend.online.notification.1', 'Users in my relationship status'),
                        t('memenu.settings.other.friend.online.notification.2', 'Nobody'),
                    ],
                    selection: onlineIndicatorPreference,
                    onSelect: (index) => {
                        if (index !== onlineIndicatorPreference) setOnlineIndicatorPreference(send, index);
                    },
                },
                btn_reset_phone_number_collection: {
                    visible: showPhoneReset,
                    onPointerTap: () => {
                        setPhoneResetSent(true);
                        resetPhoneNumberCollection(send);
                    },
                },
                back_btn: { onPointerTap: onClose },
            }}
        />
    );
};
