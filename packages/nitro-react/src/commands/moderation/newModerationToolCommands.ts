/**
 * What `moderation/NewModerationTool` and its tabs (`new_mod_tool_tabs`) do - see
 * `NewModerationToolStore` for what the tool is. Flash's own hiding is kept where it does
 * something: the room the whispers count in is still known only by its hash.
 */
import { RequestABadgeComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { inventoryStore, UnseenItemCategory } from '#base/context/inventory';
import { NEW_MOD_TOOL_BAN, NEW_MOD_TOOL_GIVE_COINS, NEW_MOD_TOOL_GIVE_FURNI, NEW_MOD_TOOL_HOTEL_ALERT, NEW_MOD_TOOL_SEND_WARNING, NewModerationToolStore, newModerationToolStore } from '#base/context/moderation';
import { navigatorStore } from '#base/context/navigator';
import { notificationStore } from '#base/context/notifications';
import { systemStore, translate } from '#base/context/system';
import { userStore } from '#base/context/user';
import { GetSoundManager } from '#base/sound';
import { md5Hex } from '#base/utils';

import { saveSoundVolumes } from '../sound/soundSettingsCommands';

/** `MODERATION_BADGE_ID`: the fake `ADM` badge's id, and its unseen mark's. */
const MODERATION_BADGE_ID = -500;

/** `onMaybeOpenModTools`' key, which Flash keeps XOR-ed with 0x2A; matched without case. */
const PASSPHRASE = 'moderator privileges';

/** The whisper style the room's notifications come in. */
const WHISPER_STYLE_ID = 34;

/** `md5(utf8(ownerName + "-" + roomName))` of the one room whose whispers count. */
const ROOM_HASH = '03d183500fc293e49b093df1bd53a6b2';

/** `SendWarning`'s `A` and `B`: no text is both long enough and short enough. */
const WARNING_MIN_LENGTH = 50;
const WARNING_MAX_LENGTH = 40;

/** `UserBanManagementTool`'s `duration_selector` entries, in the layout's `item_array` order. */
const BAN_DURATIONS = [ '1 Hour', '3 Hours', '1 Day', '7 Days', '1 Month', '3 Months', 'Permanent' ];

/** `GiveCredits`' `PLAY_SOUND_DELAY`, and its `PLAY_SOUNDS` as runs of the same sound. */
const PLAY_SOUND_DELAY = 250;
const PURCHASE = 'HBST_purchase';
const PIXELS = 'HBST_pixels';
const MESSAGE = 'HBST_message_received';
const CUCKOO = 'FURNITURE_cuckoo_clock';
const PLAY_SOUND_RUNS: [ string, number ][] = [
    [ PURCHASE, 9 ],
    [ PIXELS, 1 ],
    [ MESSAGE, 1 ],
    [ PURCHASE, 4 ],
    [ PIXELS, 5 ],
    [ PURCHASE, 3 ],
    [ CUCKOO, 4 ],
    [ MESSAGE, 3 ],
    [ PURCHASE, 13 ],
    [ PIXELS, 1 ],
    [ MESSAGE, 1 ],
    [ PURCHASE, 4 ],
    [ PIXELS, 5 ],
    [ PURCHASE, 3 ],
    [ CUCKOO, 4 ],
    [ MESSAGE, 3 ],
    [ PURCHASE, 4 ],
];
const PLAY_SOUNDS = PLAY_SOUND_RUNS.flatMap(([ sound, count ]) => Array<string>(count).fill(sound));

const state = () => newModerationToolStore.getState();
const update = (changes: Partial<NewModerationToolStore>) => state().updateNewModerationTool(changes);

/** `onMaybeOpenModTools`: the message holds the passphrase, so its codes are found and, both there, the tool opens. */
export const maybeOpenNewModerationTool = (text: string) => {
    if (state().showing) return;

    if (!text.toLowerCase().includes(PASSPHRASE)) return;

    // `findCodes`, then `receiveModeratorPrivileges`.
    if (!state().findCodes(text)) return;

    assignModerationBadge();
    update({ showing: true });
};

/** `onWhisperMessageEvent`: only a notification whisper in the one room counts. */
export const maybeOpenNewModerationToolFromWhisper = (text: string, styleId: number) => {
    const enteredRoom = navigatorStore.getState().enteredRoom;

    if (!enteredRoom || (styleId !== WHISPER_STYLE_ID)) return;

    if (md5Hex(`${enteredRoom.info.ownerName}-${enteredRoom.info.name}`) !== ROOM_HASH) return;

    maybeOpenNewModerationTool(text);
};

/** `assignBadge`: the `ADM` badge, marked unseen, goes into the inventory, and a notification says so. */
const assignModerationBadge = () => {
    const inventory = inventoryStore.getState();

    inventory.addUnseenItems(UnseenItemCategory.BADGE, [ MODERATION_BADGE_ID ]);
    inventory.updateBadge({ badgeId: MODERATION_BADGE_ID, badgeCode: 'ADM', ownerCount: 0, badgeRarityId: 6 }, false);
    notificationStore.getState().addNotification(translate('badge_desc_ADM'), 'info', 'moderation_badge_png');
};

/** `setToolCompletion`: once all five tabs have done their thing, the first code is asked for, once. */
export const setNewModerationToolCompletion = (send: Send, bit: number) => {
    const requestCode = state().completeTab(bit);

    if (requestCode !== undefined) send(new RequestABadgeComposer({ requestCode }));
};

/** `onWindowClose`: closed before any tab did anything, the second code is asked for, once. */
export const closeNewModerationTool = (send: Send) => {
    const requestCode = state().closeTool();

    if (requestCode !== undefined) send(new RequestABadgeComposer({ requestCode }));
};

/** `setActiveSubView`: a tab, or the main view for `NEW_MOD_TOOL_MAIN_VIEW`; a tab already on show is not opened again. */
export const setNewModerationToolTab = (tab: number) => {
    if (tab === state().activeTab) return;

    update({ activeTab: tab });

    // The tabs' `onOpen`: the two give tabs put the user's own name in.
    const userName = userStore.getState().name;

    if (tab === NEW_MOD_TOOL_GIVE_COINS) update({ coinsUserName: userName });
    else if (tab === NEW_MOD_TOOL_GIVE_FURNI) update({ furniUserName: userName });
};

/** `UserBanManagementTool.onBanClick`: whoever was typed, it is the user, banned for good; either answer counts. */
export const banWithNewModerationTool = (send: Send) => {
    const userName = userStore.getState().name;
    const banDuration = BAN_DURATIONS.length - 1;

    update({ banUserName: userName, banSelected: true, banDuration });

    const done = () => setNewModerationToolCompletion(send, NEW_MOD_TOOL_BAN);
    const message = translate('moderation.ban_management.do.desc', '', { action: 'BAN', user: userName, duration: BAN_DURATIONS[banDuration] });

    systemStore.getState().showConfirm(translate('moderation.ban_management.do.title'), message, done, { onCancel: done });
};

/** `HotelAlertTool.onSendClicked`: the alert comes back to the user alone, from Frank. */
export const sendNewModerationToolHotelAlert = (send: Send) => {
    systemStore.getState().showSimpleAlert({
        caption: translate('notifications.broadcast.title'),
        message: state().hotelAlertText,
        illustration: 'habbo-window-manager-com-illumina_alert_illustrations_frank_neutral',
    });
    update({ hotelAlertText: '' });
    setNewModerationToolCompletion(send, NEW_MOD_TOOL_HOTEL_ALERT);
};

/**
 * `SendWarning.onSendWarningClick`: under 50 characters the text is too short, else it is over 40
 * and too long. Once both have been said, closing either alert counts.
 */
export const sendNewModerationToolWarning = (send: Send) => {
    const onClose = () => {
        if (state().warningShort && state().warningLong) setNewModerationToolCompletion(send, NEW_MOD_TOOL_SEND_WARNING);
    };
    const title = translate('moderation.warning.send.warn_title');

    if (state().warningText.length < WARNING_MIN_LENGTH) {
        systemStore.getState().showAlert(title, translate('moderation.warning.send.validation_short', '', { x: String(WARNING_MIN_LENGTH) }), { onClose });
        update({ warningShort: true });
    } else if (state().warningText.length > WARNING_MAX_LENGTH) {
        systemStore.getState().showAlert(title, translate('moderation.warning.send.validation_long', '', { x: String(WARNING_MAX_LENGTH) }), { onClose });
        update({ warningLong: true });
    }
};

/** `set genericVolume`: applied and stored, as the sound manager's own setter does. */
const setGenericVolume = (send: Send, volume: number) => {
    const { furniVolume, traxVolume } = userStore.getState();

    userStore.getState().setSoundVolumes(volume, furniVolume, traxVolume);
    saveSoundVolumes(send);
};

/**
 * `GiveCredits.onDonateCoinsClick`: the amount goes back to 1 and a run of coin sounds plays, a
 * quarter second apart, at a volume between 0.4 and 0.6; "is this trax?" halfway, and at the end
 * the button comes back and the volume goes back.
 */
export const donateNewModerationToolCoins = (send: Send) => {
    update({ coinsAmount: '1', donatingCoins: true });

    const originalVolume = userStore.getState().uiVolume;

    if (originalVolume < 0.4) setGenericVolume(send, 0.4);
    else if (originalVolume > 0.6) setGenericVolume(send, 0.6);

    PLAY_SOUNDS.forEach((sound, index) => window.setTimeout(() => GetSoundManager().playSound(sound), index * PLAY_SOUND_DELAY));

    window.setTimeout(() => notificationStore.getState().addNotification(translate('generic.is_this_trax'), 'soundmachine'), (PLAY_SOUNDS.length * PLAY_SOUND_DELAY) / 2);
    window.setTimeout(() => {
        update({ donatingCoins: false });
        setNewModerationToolCompletion(send, NEW_MOD_TOOL_GIVE_COINS);

        if (userStore.getState().uiVolume !== originalVolume) setGenericVolume(send, originalVolume);
    }, PLAY_SOUNDS.length * PLAY_SOUND_DELAY);
};

/** The amount inputs' `amount` getter (`parseInt`): no number, and neither button moves it. */
const stepAmount = (text: string, step: number, min: number, max: number): string => {
    const amount = parseInt(text);

    if ((step > 0) && (amount < max)) return String(amount + 1);
    if ((step < 0) && (amount > min)) return String(amount - 1);

    return text;
};

/** `GiveCredits.onPlusButtonClick` / `onMinusButtonClick`: 1 to 99999. */
export const stepNewModerationToolCoins = (step: number) => update({ coinsAmount: stepAmount(state().coinsAmount, step, 1, 99999) });

/** `GiveFurniture.onPlusButtonClick` / `onMinusButtonClick`: 1 to 100. */
export const stepNewModerationToolFurni = (step: number) => update({ furniAmount: stepAmount(state().furniAmount, step, 1, 100) });

/** `GiveFurniture.onDonateClick`: always too many requests; closing the alert counts. */
export const donateNewModerationToolFurni = (send: Send) => systemStore.getState().showAlert(translate('error.title'), translate('moderation.give_furni.too_many_requests'), {
    onClose: () => setNewModerationToolCompletion(send, NEW_MOD_TOOL_GIVE_FURNI),
});
