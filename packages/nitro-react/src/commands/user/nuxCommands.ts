/**
 * Habbo's new user lobbies (`nux.lobbies.enabled`), for a "real noob" (`NoobnessLevel` 2):
 *
 * - Entering the home room starts a timer of `nux.noob.lobby.popup.delay` seconds (70 by default;
 *   Habbo has 90), after which "Enter a room to meet other new users" comes up at 20,20. Any other
 *   room, or leaving, takes the offer and its timer down; `nux/lobbyoffer/show` and `/hide` do the
 *   same.
 * - Taking the offer goes to a lobby the server picks. It stays up until that room is entered.
 * - Leaving a room, instead of the hotel view, out of a lobby goes home and out of anywhere else to
 *   a lobby; the toolbar's reception button does too.
 * - The gift selection's last pick takes the window down and sends every pick.
 */
import { NoobnessLevelEnum, RoomDoorModeEnum } from '@nitrodevco/nitro-api';
import { EventLogComposer, ForwardToSomeRoomComposer, INewUserExperienceGiftSelection, NewUserExperienceGetGiftsComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { navigatorStore } from '#base/context/navigator';
import { onboardingStore } from '#base/context/onboarding';
import { configBoolean, configString, systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';

import { goToHomeRoom } from '../navigator/navigatorCommands';

const DEFAULT_POPUP_DELAY_SECONDS = 70;

const NOOB_LOBBY = 'predefined_noob_lobby';

let offerTimer: ReturnType<typeof setTimeout> | undefined;

export const isNoobLobbyUser = (): boolean =>
    configBoolean('nux.lobbies.enabled')
    && Number(userStore.getState().noobnessLevel) === Number(NoobnessLevelEnum.RealNoob);

/** The timer and the window. */
export const hideNoobLobbyOffer = () => {
    if (offerTimer !== undefined) clearTimeout(offerTimer);

    offerTimer = undefined;

    onboardingStore.getState().setNoobLobbyOffer(false);
};

export const showNoobLobbyOffer = (send: Send) => {
    if (!isNoobLobbyUser()) return;

    hideNoobLobbyOffer();
    onboardingStore.getState().setNoobLobbyOffer(true);
    send(new EventLogComposer({ event: 'NewNavigator', data: 'nux.offer.lobby', action: 'nux.offer.lobby', extraString: '', extraInt: 0 }));
};

/** Called with the room's id when a room session starts, and with none when it ends. */
export const onRoomSessionForNoobLobbyOffer = (send: Send, roomId: number | undefined) => {
    if (!isNoobLobbyUser()) return;

    const homeRoomId = systemStore.getState().homeRoomId;

    if ((roomId === undefined) || (roomId !== homeRoomId)) {
        hideNoobLobbyOffer();

        return;
    }

    const seconds = parseInt(configString('nux.noob.lobby.popup.delay'), 10);

    if (offerTimer !== undefined) clearTimeout(offerTimer);

    offerTimer = setTimeout(() => {
        offerTimer = undefined;
        showNoobLobbyOffer(send);
    }, (Number.isNaN(seconds) ? DEFAULT_POPUP_DELAY_SECONDS : seconds) * 1000);
};

export const goToNoobLobby = (send: Send) => send(new ForwardToSomeRoomComposer({ forwardData: NOOB_LOBBY }));

/** Whether the room the user was last let into is a new user lobby. */
const isInNoobLobby = () => Number(navigatorStore.getState().enteredRoom?.info.doorMode) === Number(RoomDoorModeEnum.NoobLobby);

/**
 * For a new user, goes home out of a lobby and to the lobby out of anywhere else. False when the
 * user is not one, and the hotel view comes up as usual.
 */
export const leaveRoomAsNewUser = (send: Send): boolean => {
    if (!isNoobLobbyUser()) return false;

    if (isInNoobLobby()) goToHomeRoom(send);
    else goToNoobLobby(send);

    return true;
};

/** The gift selection goes, then every step's pick is sent. */
export const sendNuxGifts = (send: Send, selections: INewUserExperienceGiftSelection[]) => {
    onboardingStore.getState().setGiftOffer(undefined);
    send(new NewUserExperienceGetGiftsComposer({ selections }));
};
