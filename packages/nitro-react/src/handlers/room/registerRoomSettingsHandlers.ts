import { BannedUsersFromRoomEventMessage, FlatControllerAddedEventMessage, FlatControllerRemovedEventMessage, FlatControllersEventMessage, RoomSettingsDataEventMessage, RoomSettingsErrorEventMessage, RoomSettingsSavedEventMessage, RoomSettingsSaveErrorEventMessage, UserUnbannedFromRoomEventMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { RoomSettingsFormError, roomStore } from '#base/context/room';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * The server's save error as the text to show and the input to show it over. `info` names the field
 * for code 16, and the tag for the tag codes.
 */
const roomSettingsSaveError = (errorCode: number, info: string): RoomSettingsFormError => {
    switch (errorCode) {
        case 5: return { key: 'navigator.roomsettings.passwordismandatory', field: 'password' };
        case 7: return { key: 'navigator.roomsettings.roomnameismandatory', field: 'name' };
        case 8: return { key: 'navigator.roomsettings.unacceptablewords', field: 'name' };
        case 10: return { key: 'navigator.roomsettings.unacceptablewords', field: 'description' };
        case 11: return { key: 'navigator.roomsettings.unacceptablewords', field: 'tags', tag: info };
        case 12: return { key: 'navigator.roomsettings.nonuserchoosabletag', field: 'tags', tag: info };
        case 13: return { key: 'navigator.roomsettings.toomanycharacters', field: 'tags', tag: info };
        case 16:
            if (info === 'idleSleepTimeoutSeconds') return { key: 'navigator.roomsettings.idle_sleep_timeout.invalid', field: 'idleSleepTimeout' };
            if (info === 'idleAutokickTimeoutSeconds') return { key: 'navigator.roomsettings.idle_autokick_timeout.invalid', field: 'idleAutokickTimeout' };

            return { key: `navigator.roomsettings.save.error.${errorCode}`, field: 'name' };
        // Flash shows "Update failed: error " + code over the name field; here it is a key, so a
        // hotel can word it.
        default: return { key: `navigator.roomsettings.save.error.${errorCode}`, field: 'name' };
    }
};

/**
 * The room settings window's round trips. The window stays open whether a save is refused (showing
 * why) or goes through.
 */
export const registerRoomSettingsHandlers = ({ subscribe }: WebSocketConnection) => {
    const {
        setRoomSettingsForm,
        setRoomSettingsFormError,
        setRoomSettingsFormSaving,
        setRoomControllers,
        addRoomController,
        removeRoomController,
        setRoomBannedUsers,
        removeRoomBannedUser,
    } = roomStore.getState();

    return subscribeAll(subscribe, [
        on(RoomSettingsDataEventMessage, (data) => {
            setRoomSettingsForm(data);
        }),

        // Flash's `reloadRoomList` here redraws nothing: the navigator skips results it already shows.
        on(RoomSettingsSavedEventMessage, () => {
            setRoomSettingsFormSaving(false);
        }),

        on(RoomSettingsSaveErrorEventMessage, (data) => {
            setRoomSettingsFormError(roomSettingsSaveError(data.errorCode, data.info));
        }),

        on(RoomSettingsErrorEventMessage, (data) => {
            setRoomSettingsFormError({ key: `navigator.roomsettings.error.${data.errorCode}`, field: 'name' });
        }),

        on(FlatControllersEventMessage, (data) => {
            setRoomControllers(data.controllers);
        }),

        // Rights given and taken away come back one at a time rather than as a fresh list.
        on(FlatControllerAddedEventMessage, (data) => {
            addRoomController(data.controller);
        }),

        on(FlatControllerRemovedEventMessage, (data) => {
            removeRoomController(data.userId);
        }),

        on(BannedUsersFromRoomEventMessage, (data) => {
            setRoomBannedUsers(data.bannedUsers);
        }),

        on(UserUnbannedFromRoomEventMessage, (data) => {
            removeRoomBannedUser(data.userId);
        }),
    ]);
};
