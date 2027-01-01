import { RoomDoorModeEnum } from '@nitrodevco/nitro-api';
import { AssignRightsComposer, DeleteRoomComposer, GetBannedUsersFromRoomComposer, GetFlatControllersComposer, GetRoomSettingsComposer, RemoveAllRightsComposer, RemoveRightsComposer, RoomSettingsDataEventMessageType, SaveRoomSettingsComposer, UnbanUserFromRoomComposer } from '@nitrodevco/nitro-packets';
import { useEffect, useState } from 'react';

import { useWebSocketContext } from '#base/context/communication';
import { useNavigatorStore } from '#base/context/navigator';
import { RoomSettingsErrorField, RoomSettingsFormError, useRoomSettingsFormActions, useRoomStore } from '#base/context/room';
import { useHomeRoomId, useIsWindowVisible, useTranslation, useWindowActions, useWindowParams } from '#base/context/system';
import { ClientGates, useAccountSafetyLocked, useClientGate, useFriends, useOwnHasClub } from '#base/context/user';
import { ROOM_SETTINGS_TAB_ACCESS, ROOM_SETTINGS_TAB_RIGHTS, RoomSettingsView } from '#base/views/room-widgets/room-settings/RoomSettingsView';

/** The first tab, which the window always opens on. */
const FIRST_TAB = 1;

const TAB_CLUB_AND_CHAT = 4;
const TAB_MODERATION = 5;

/**
 * The highest visitor cap without and with club (`clubLevel >= 1`). Checked against Flash by
 * `scripts/drift/constants.py`.
 */
const MAXIMUM_ROOM_VISITORS = 50;
const HC_MAXIMUM_ROOM_VISITORS = 75;

const MIN_IDLE_SLEEP_TIMEOUT_SECONDS = 30;
const MAX_IDLE_SLEEP_TIMEOUT_SECONDS = 3600;
const MIN_IDLE_AUTOKICK_TIMEOUT_SECONDS = 60;
const MAX_IDLE_AUTOKICK_TIMEOUT_SECONDS = 36000;
const MIN_IDLE_AUTOKICK_OFFSET_SECONDS = 30;

/**
 * The `maxvisitors` steps run from 10 to the cap by 5; the room's own `maximumVisitorsLimit` plays
 * no part, as in Flash. When the room's current maximum is above the cap, the cap is selected and so
 * saved. Any other value that is not a step selects the first one.
 */
const visitorStepsFor = (hasClub: boolean): number[] => {
    const steps: number[] = [];
    const cap = hasClub ? HC_MAXIMUM_ROOM_VISITORS : MAXIMUM_ROOM_VISITORS;

    for (let step = 10; step <= cap; step += 5) steps.push(step);

    return steps;
};

/** The tab of the field a refusal is shown on. */
const tabForField = (field: RoomSettingsErrorField): number => {
    if ((field === 'password') || (field === 'passwordConfirm')) return ROOM_SETTINGS_TAB_ACCESS;
    if ((field === 'idleSleepTimeout') || (field === 'idleAutokickTimeout')) return TAB_CLUB_AND_CHAT;

    return FIRST_TAB;
};

/**
 * The room settings window (`RoomSettingsCtrl`). The form is asked for when the window opens and
 * thrown away when it closes, so a second visit always shows what the server has.
 *
 * The password pair is held here rather than on the form: the server never sends the current one
 * back, so it only travels when it has been typed, and the whole save is refused when the two fields
 * differ, as in Flash.
 *
 * There is no Save button, as in Flash: a pick saves at once, a text field saves when it is left,
 * and a refusal is shown over the field it is about.
 */
export const RoomSettingsWidget = () => {
    const isVisible = useIsWindowVisible('room_settings');
    const params = useWindowParams('room_settings');
    const enteredRoom = useNavigatorStore(x => x.enteredRoom);
    const categories = useNavigatorStore(x => x.flatCategories);
    // The room the params name, else the one you are in.
    const roomId = params.roomId ?? enteredRoom?.info.roomId ?? 0;
    const groupId = (params.roomId !== undefined) ? (params.groupId ?? -1) : (enteredRoom?.info.groupId ?? -1);
    const removeTabsForNavigatorView = !enteredRoom || (enteredRoom.info.roomId !== roomId);
    const storedForm = useRoomStore(x => x.roomSettingsForm);
    // Settings for any room but the one asked for are not this window's.
    const form = (storedForm && (storedForm.roomId === roomId)) ? storedForm : undefined;
    const error = useRoomStore(x => x.roomSettingsFormError);
    const controllers = useRoomStore(x => x.roomControllers);
    const bannedUsers = useRoomStore(x => x.roomBannedUsers);
    const { setRoomSettingsForm, updateRoomSettingsForm, setRoomSettingsFormError, setRoomSettingsFormSaving } = useRoomSettingsFormActions();
    // The friend list is kept by id; the rights tab wants it as a list to filter.
    const friends = useFriends();
    const hasClub = useOwnHasClub();
    const isStaff = useClientGate(ClientGates.RoomSettingsStaff);
    const accountSafetyLocked = useAccountSafetyLocked();
    const homeRoomId = useHomeRoomId();
    const { hideWindow, showAlert, showConfirm } = useWindowActions();
    const t = useTranslation();
    const { send } = useWebSocketContext();

    const [ tab, setTab ] = useState(FIRST_TAB);
    const [ password, setPassword ] = useState('');
    const [ passwordConfirm, setPasswordConfirm ] = useState('');
    const [ friendFilter, setFriendFilter ] = useState('');
    const [ selectedBannedUser, setSelectedBannedUser ] = useState(0);
    // The refusal the tab was last moved for: each refusal moves it once.
    const [ shownError, setShownError ] = useState<RoomSettingsFormError>();
    // The room the window was last showing: another one starts it afresh.
    const [ shownRoomId, setShownRoomId ] = useState(roomId);

    useEffect(() => {
        if (!isVisible || !roomId) return;

        send(new GetRoomSettingsComposer({ roomId }));

        return () => {
            // Closing drops the form, so re-opening asks the server again rather than reusing it.
            setRoomSettingsForm(undefined);
        };
    }, [ isVisible, roomId, send, setRoomSettingsForm ]);

    /*
     * The rights and ban lists are asked for when their tab is opened, as most visits never look at
     * either.
     */
    useEffect(() => {
        if (!isVisible || !roomId) return;

        if (tab === ROOM_SETTINGS_TAB_RIGHTS) send(new GetFlatControllersComposer({ roomId }));
        if (tab === TAB_MODERATION) send(new GetBannedUsersFromRoomComposer({ roomId }));
    }, [ isVisible, roomId, tab, send ]);

    if (roomId !== shownRoomId) {
        setShownRoomId(roomId);
        setTab(FIRST_TAB);
        setPassword('');
        setPasswordConfirm('');
        setFriendFilter('');
        setSelectedBannedUser(0);
    }

    // A fresh window starts on the first tab with nothing typed into it.
    if (!isVisible && ((tab !== FIRST_TAB) || password.length || passwordConfirm.length || friendFilter.length || selectedBannedUser)) {
        setTab(FIRST_TAB);
        setPassword('');
        setPasswordConfirm('');
        setFriendFilter('');
        setSelectedBannedUser(0);
    }

    // Someone no longer on the ban list is not selected any more either.
    if (selectedBannedUser && !bannedUsers.some(user => user.userId === selectedBannedUser)) setSelectedBannedUser(0);

    if (error !== shownError) {
        setShownError(error);

        if (error) setTab(tabForField(error.field));
    }

    if (!isVisible || !form) return null;

    const visitorSteps = visitorStepsFor(hasClub);
    const visitorCap = visitorSteps[visitorSteps.length - 1];
    const selectedVisitorsFor = (maximumVisitors: number) => (visitorSteps.includes(maximumVisitors)
        ? maximumVisitors
        : ((maximumVisitors > visitorCap) ? visitorCap : visitorSteps[0]));
    const selectedVisitors = selectedVisitorsFor(form.maximumVisitors);

    /** The home room and a group's base room cannot be deleted. */
    const deleteRoom = () => {
        if (form.roomId === homeRoomId) {
            showAlert(t('navigator.delete.homeroom.title'), t('navigator.delete.homeroom.body'));

            return;
        }

        if (groupId > 0) {
            showAlert(t('group.deletebase.title'), t('group.deletebase.body'));

            return;
        }

        showConfirm(t('navigator.roomsettings'), t('navigator.roomsettings.deleteroom.confirm.message', '', { room_name: form.name }), () => {
            send(new DeleteRoomComposer({ roomId: form.roomId }));
            hideWindow('room_settings');
        });
    };

    /**
     * A room behaviour switch only saves once both timeouts it turns on are in range; until then it
     * waits, without an error, for the field to be fixed.
     */
    const behaviourError = (next: RoomSettingsDataEventMessageType): RoomSettingsFormError | undefined => {
        if (!hasClub) return undefined;

        const sleepTimeout = next.idleSleepEnabled ? next.idleSleepTimeoutSeconds : 0;
        const autokickTimeout = next.idleAutokickEnabled ? next.idleAutokickTimeoutSeconds : 0;

        if (next.idleSleepEnabled && ((sleepTimeout < MIN_IDLE_SLEEP_TIMEOUT_SECONDS) || (sleepTimeout > MAX_IDLE_SLEEP_TIMEOUT_SECONDS))) return { key: 'navigator.roomsettings.idle_sleep_timeout.invalid', field: 'idleSleepTimeout' };

        if (next.idleAutokickEnabled && ((autokickTimeout < MIN_IDLE_AUTOKICK_TIMEOUT_SECONDS) || (autokickTimeout > MAX_IDLE_AUTOKICK_TIMEOUT_SECONDS))) return { key: 'navigator.roomsettings.idle_autokick_timeout.invalid', field: 'idleAutokickTimeout' };

        // The kick has to come at least half a minute after the sleep, or neither is applied.
        if (next.idleSleepEnabled && next.idleAutokickEnabled && (autokickTimeout < (sleepTimeout + MIN_IDLE_AUTOKICK_OFFSET_SECONDS))) return { key: 'navigator.roomsettings.idle_autokick_timeout.offset.invalid', field: 'idleAutokickTimeout' };

        return undefined;
    };

    /**
     * Every rule that can refuse the save, in Flash's order, over the form with `changes` on top: a
     * pick saves in the same handler that makes it, before the store has re-rendered.
     */
    const save = (changes: Partial<RoomSettingsDataEventMessageType> = {}) => {
        const next = { ...form, ...changes };
        const isPasswordDoor = Number(next.doorMode) === Number(RoomDoorModeEnum.Password);

        if (isPasswordDoor && (password !== passwordConfirm)) {
            setRoomSettingsFormError({ key: 'navigator.roomsettings.invalidconfirm', field: 'passwordConfirm' });

            return;
        }

        /*
         * The idle timeouts are only read and sent for a club member; for anyone else the whole
         * behaviour block goes back as the server sent it, which is what the disabled controls still
         * hold.
         */
        const refused = behaviourError(next);

        if (refused) {
            setRoomSettingsFormError(refused);

            return;
        }

        // A save that is sent takes every marked field back to normal.
        setRoomSettingsFormError(undefined);
        setRoomSettingsFormSaving(true);

        send(new SaveRoomSettingsComposer({
            roomId: next.roomId,
            roomName: next.name,
            roomDescription: next.description,
            doorMode: next.doorMode,
            // Only a password door carries one, and only what was typed here.
            password: isPasswordDoor ? password : '',
            // The capped value is what is sent.
            maxVisitors: selectedVisitorsFor(next.maximumVisitors),
            categoryId: next.categoryId,
            tags: next.tags,
            tradeMode: next.tradeMode,
            allowPets: next.allowPets,
            allowFoodConsume: next.allowFoodConsume,
            allowWalkThrough: next.allowWalkThrough,
            hideWalls: next.hideWalls,
            wallThickness: next.wallThickness,
            floorThickness: next.floorThickness,
            whoCanMute: next.moderation.whoCanMute,
            whoCanKick: next.moderation.whoCanKick,
            whoCanBan: next.moderation.whoCanBan,
            chatFloodSensitivity: next.chatFloodSensitivity,
            leaveOnDoorTileEnabled: next.leaveOnDoorTileEnabled,
            idleSleepEnabled: next.idleSleepEnabled,
            idleSleepTimeoutSeconds: next.idleSleepEnabled ? next.idleSleepTimeoutSeconds : 0,
            idleAutokickEnabled: next.idleAutokickEnabled,
            idleAutokickTimeoutSeconds: next.idleAutokickEnabled ? next.idleAutokickTimeoutSeconds : 0,
            muteAllPets: next.muteAllPets,
        }));
    };

    const selectSetting = (changes: Partial<RoomSettingsDataEventMessageType>) => {
        updateRoomSettingsForm(changes);
        save(changes);
    };

    /** The switch always changes; it saves only when the timeouts allow it. */
    const selectBehaviour = (changes: Partial<RoomSettingsDataEventMessageType>) => {
        updateRoomSettingsForm(changes);

        if (!behaviourError({ ...form, ...changes })) save(changes);
    };

    return (
        <RoomSettingsView
            settings={form}
            categories={categories}
            controllers={controllers}
            bannedUsers={bannedUsers}
            selectedBannedUser={selectedBannedUser}
            friends={Object.values(friends)}
            friendFilter={friendFilter}
            password={password}
            passwordConfirm={passwordConfirm}
            visitorSteps={visitorSteps}
            selectedVisitors={selectedVisitors}
            hasClub={hasClub}
            isGroupRoom={groupId > 0}
            // The delete link only exists while standing in the room it would delete.
            canDelete={!!enteredRoom && (enteredRoom.info.roomId === form.roomId)}
            deleteDisabled={accountSafetyLocked}
            isStaff={isStaff}
            tab={tab}
            removeTabsForNavigatorView={removeTabsForNavigatorView}
            error={error}
            onChangeTab={setTab}
            onChange={updateRoomSettingsForm}
            onSelectSetting={selectSetting}
            onSelectBehaviour={selectBehaviour}
            onCommit={() => save()}
            onChangePassword={setPassword}
            onChangePasswordConfirm={setPasswordConfirm}
            onChangeFriendFilter={setFriendFilter}
            onGiveRights={userId => send(new AssignRightsComposer({ userId }))}
            onTakeRights={userId => send(new RemoveRightsComposer({ userIds: [ userId ] }))}
            onTakeAllRights={() => showConfirm(t('navigator.flatctrls.removeconfirm.title'), t('navigator.flatctrls.removeconfirm.info'), () => send(new RemoveAllRightsComposer({ roomId: form.roomId })))}
            onSelectBannedUser={setSelectedBannedUser}
            onUnban={() => selectedBannedUser && send(new UnbanUserFromRoomComposer({ userId: selectedBannedUser, roomId: form.roomId }))}
            onDeleteRoom={deleteRoom}
            onClose={() => hideWindow('room_settings')}
        />
    );
};
