/**
 * The toolbar's "other settings" window - `toolbar/extensions/settings/OtherSettingsView`, drawn from
 * its `me_menu_other_settings` template as build 140 has it: ignore room invites, disable the room
 * camera's follow (its row shown only with `room.camera.follow_user`), click through avatars (kept in
 * the browser's storage: a plain click on a user goes to what is behind them, `RoomEventHandler`), who
 * is told when this user comes online, the keyboard layout a wired window's keys are shown in (build
 * 140, which also dropped the wired whisper switch), and the phone number collection reset (only while `sms.identity.verification.*` and
 * the phone statuses say it applies). Every switch is saved the moment it is flipped - a click on the
 * checkbox itself, as `onButtonClicked` reads it. Opened from the settings list under the purse.
 *
 * Build 147 adds "Skip custom window warnings" (`ignore_wired_ui_warning`, shown unless the hotel sets
 * `wired.ui.safety.ignore.enabled` false): bit 4 of the account's UI flags, which leaves the warning
 * before a room's own windows down. Ticking it asks first, in the warning's own dialog
 * (`WiredUiSafetyWarningView` with `ignore`), and only its confirmation sets the bit; unticking clears
 * it at once. The dialog goes with this window.
 *
 * The options list is as high as the rows it shows, `back_btn` sits 12 under it and the window ends
 * 12 under the button (`OtherSettingsView`'s layout pass after `createWindow`).
 *
 * Not Flash's: while the hotel lets this player draw another theme than its default (`themeSession`),
 * the list ends in the theme chooser - the online notification's own label and menu, cloned. The menu
 * lists "Hotel default" and the themes they may choose, and a pick is kept the moment it is made, as
 * every setting here is (`turbo.theme.choose`). The server then sends the player their new look and
 * live reload draws it over what is open (`themeLive`), with no reload: the login used up the page's
 * ticket (a reusable one aside), so a reload would not log in again. A refused pick puts the menu back
 * and shows the server's reason under it, in the sound settings layout's own word-wrapped status line
 * (`graphics_renderer_status`) narrowed to the list. Until build 110 the chooser filled this window's
 * `graphics_settings` block; build 116 moved that block to the sound settings layout, 292 wide, wider
 * than this window's 222 list.
 */
import { useRef, useState } from 'react';

import { chooseTheme, useThemeSession } from '#base/client-modules/theme/themeSession';
import { resetPhoneNumberCollection, setAvatarActionsCollapsed, setKeyboardLayout, setOnlineIndicatorPreference, setRoomCameraFollowDisabled, setRoomInvitesIgnored, setWiredUiWarningIgnored } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useCinematicControlled } from '#base/context/room';
import { useConfigBoolean, useConfigValue, useTranslation } from '#base/context/system';
import { UiFlagEnum, useUserStore } from '#base/context/user';
import { findTemplateChild, TemplateItem, useTemplate } from '#base/theme';
import { WiredUiSafetyWarningView } from '#base/views/wired-ui/WiredUiSafetyWarningView';

import { ToolbarSettingsWindow } from './ToolbarSettingsWindow';

const TEMPLATE_ID = 'habbo-toolbar-com/me_menu_other_settings_xml';

/** Where the theme chooser's status line comes from: the graphics block's, under the renderer menu. */
const STATUS_TEMPLATE_ID = 'habbo-toolbar-com/me_menu_sound_settings_xml';

/** The gap `OtherSettingsView` leaves under the options list and under `back_btn`. */
const MARGIN = 12;

/** `phone.verification.status` / `phone.collection.status` values the reset button tests. */
const PHONE_STATUS_DONE = 2;
const PHONE_STATUS_NONE = 0;

/** Build 147's `OtherSettingsView.unk_3539d8`: the hotel's switch for the skip warnings row, on when unset. */
const WIRED_UI_WARNING_SKIP_ENABLED_KEY = 'wired.ui.safety.ignore.enabled';

/** The `keyboard_layout` menu, by `AccountPreferences.keyboardLayout`. */
const KEYBOARD_LAYOUTS = [ 'qwerty', 'azerty', 'qwertz' ] as const;

export const ToolbarOtherSettingsView = ({ onClose }: { onClose: () => void }) => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const roomInvitesIgnored = useUserStore(x => x.roomInvitesIgnored);
    const cameraFollowDisabled = useUserStore(x => x.isRoomCameraFollowDisabled);
    const onlineIndicatorPreference = useUserStore(x => x.onlineIndicatorPreference);
    const keyboardLayout = useUserStore(x => x.keyboardLayout);
    const cinematicControlled = useCinematicControlled();
    const cameraFollowEnabled = useConfigBoolean('room.camera.follow_user');
    const smsVerificationEnabled = useConfigBoolean('sms.identity.verification.enabled');
    const smsButtonEnabled = useConfigBoolean('sms.identity.verification.button.enabled');
    const phoneVerificationStatus = useConfigValue<number>('phone.verification.status') ?? 0;
    const phoneCollectionStatus = useConfigValue<number>('phone.collection.status') ?? 0;
    const avatarActionsCollapsed = useUserStore(x => x.avatarActionsCollapsed);
    const wiredUiWarningSkipEnabled = useConfigBoolean(WIRED_UI_WARNING_SKIP_ENABLED_KEY, true);
    const wiredUiWarningIgnored = useUserStore(x => (x.uiFlags & UiFlagEnum.WiredUiWarningIgnored) !== 0);
    // `unk_85b9312`: the question before the warnings are skipped, while it is up.
    const [ askingWiredUiWarningSkip, setAskingWiredUiWarningSkip ] = useState(false);
    const template = useTemplate(TEMPLATE_ID);
    const statusTemplate = useTemplate(STATUS_TEMPLATE_ID);
    const themes = useThemeSession();
    // Flash hides the button on the click and never shows it again for this window.
    const [ phoneResetSent, setPhoneResetSent ] = useState(false);
    // The theme picked and not answered yet, which the menu shows meanwhile; and why the server refused one.
    const [ themePending, setThemePending ] = useState<string | undefined>(undefined);
    const [ themeStatus, setThemeStatus ] = useState('');
    // Only the last pick's answer is shown: an earlier one's is overtaken.
    const lastThemePick = useRef<string | undefined>(undefined);

    const showPhoneReset = !phoneResetSent && smsVerificationEnabled && (phoneVerificationStatus !== PHONE_STATUS_DONE)
        && ((phoneCollectionStatus === PHONE_STATUS_DONE) || (smsButtonEnabled && (phoneCollectionStatus === PHONE_STATUS_NONE)));

    // The list's height as its rows arrange it: the shown ones, its `spacing` between them.
    const options = template && findTemplateChild(template.elements, 'other_settings_options');
    const backButton = template && findTemplateChild(template.elements, 'back_btn');
    const rows = (options?.children ?? []).filter(row => !row.hidden
        && ((row.name !== 'disable_room_camera_follow') || cameraFollowEnabled)
        && ((row.name !== 'ignore_wired_ui_warning') || wiredUiWarningSkipEnabled)
        && ((row.name !== 'btn_reset_phone_number_collection') || showPhoneReset));

    // The theme chooser's rows, after the list's own: a label, the menu and, after a refusal, the reason.
    const themeLabel = options && findTemplateChild(options.children, 'online_indicator_preference_label');
    const themeMenu = options && findTemplateChild(options.children, 'online_indicator_preference');
    const themeStatusLine = statusTemplate && findTemplateChild(statusTemplate.elements, 'graphics_renderer_status');
    const showThemeStatus = !!themeStatus && !!themeStatusLine;
    const themeRows = (themes?.choices.length && themeLabel && themeMenu) ? [ themeLabel, themeMenu, ...((showThemeStatus && themeStatusLine) ? [ themeStatusLine ] : []) ] : [];
    const themeKeys = [ '', ...(themes?.choices.map(choice => choice.key) ?? []) ];
    const themeKey = themePending ?? themes?.chosen ?? '';

    const pickTheme = (index: number) => {
        const key = themeKeys[index] ?? '';

        if (key === themeKey) return;

        lastThemePick.current = key;
        setThemePending(key);
        setThemeStatus('');
        chooseTheme(key, (ok, message) => {
            if (lastThemePick.current !== key) return;

            setThemePending(undefined);

            if (!ok) setThemeStatus(message);
        });
    };

    const themeItems: TemplateItem[] = themeRows.length
        ? [
                { key: 'theme_label', from: 'online_indicator_preference_label', bindings: { '': { caption: t('turbo.theme.chooser.title', 'Theme') } } },
                {
                    key: 'theme_menu',
                    from: 'online_indicator_preference',
                    bindings: {
                        '': {
                            options: [ t('turbo.theme.chooser.default', 'Hotel default'), ...(themes?.choices.map(choice => choice.name) ?? []) ],
                            selection: Math.max(0, themeKeys.indexOf(themeKey)),
                            onSelect: pickTheme,
                        },
                    },
                },
                ...((showThemeStatus && themeStatusLine)
                    ? [ {
                            key: 'theme_status',
                            from: themeStatusLine,
                            bindings: { '': { caption: themeStatus } },
                            arrange: ({ root }) => root()?.setWidth(options?.width ?? themeStatusLine.width),
                        } ]
                    : []),
            ]
        : [];

    const shown = [ ...rows, ...themeRows ];
    const optionsHeight = shown.reduce((height, row) => height + row.height, 0) + (Math.max(0, shown.length - 1) * Number(options?.vars.spacing ?? 0));
    const backY = (options?.y ?? 0) + optionsHeight + MARGIN;

    return (
        <>
            <ToolbarSettingsWindow
                windowId="toolbar_other_settings"
                templateId={TEMPLATE_ID}
                height={backButton ? (backY + backButton.height + MARGIN) : undefined}
                arrange={({ find }) => find('back_btn')?.setY(backY)}
                bindings={{
                    other_settings_options: { added: themeItems },
                    ignore_room_invites_checkbox: { selected: roomInvitesIgnored, onPointerTap: () => setRoomInvitesIgnored(send, !roomInvitesIgnored) },
                    // `OtherSettingsView.unk_85b931`: a cinematic camera has the room's camera, which then follows nothing.
                    disable_room_camera_follow: { visible: cameraFollowEnabled, disableSection: cinematicControlled },
                    disable_room_camera_follow_checkbox: {
                        selected: cameraFollowDisabled,
                        onPointerTap: () => {
                            if (!cinematicControlled) setRoomCameraFollowDisabled(send, !cameraFollowDisabled);
                        },
                    },
                    ignore_wired_ui_warning: { visible: wiredUiWarningSkipEnabled },
                    ignore_wired_ui_warning_checkbox: {
                        selected: wiredUiWarningIgnored,
                        onPointerTap: () => {
                            if (wiredUiWarningIgnored) setWiredUiWarningIgnored(send, false);
                            else setAskingWiredUiWarningSkip(true);
                        },
                    },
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
                    keyboard_layout: {
                        options: KEYBOARD_LAYOUTS.map(layout => t(`memenu.settings.other.keyboard_layout.${layout}`, layout.toUpperCase())),
                        selection: keyboardLayout,
                        onSelect: (index) => {
                            if (index !== keyboardLayout) setKeyboardLayout(send, index);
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
            {askingWiredUiWarningSkip && (
                <WiredUiSafetyWarningView
                    ignore
                    onConfirm={() => {
                        setWiredUiWarningIgnored(send, true);
                        setAskingWiredUiWarningSkip(false);
                    }}
                    onCancel={() => setAskingWiredUiWarningSkip(false)}
                />
            )}
        </>
    );
};
