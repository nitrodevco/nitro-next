/**
 * The paid name change: the offer and reserved names the server pushes to a client that announced
 * `paid_name_change`, the answer to the window's check, and a change's result. What each does is in
 * `paidNameChangeCommands`.
 *
 * `CheckUserNameResult` also answers the other name boxes; this takes only an answer flagged as its
 * own, for the name its window is checking. A server that does not know the feature never sends
 * the offer, and the window says changes are unavailable.
 */
import { CheckUserNameResultMessage, PaidNameChangeOfferMessage, PaidNameChangeResultMessage, ReservedNamesMessage } from '@nitrodevco/nitro-packets';

import { onPaidNameChangeNameChecked, onPaidNameChangeResult, onReservedNames } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { userStore } from '#base/context/user';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerPaidNameChangeHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { setPaidNameChangeOffer } = userStore.getState();

    return subscribeAll(subscribe, [
        // Kept whether or not the window is open.
        on(PaidNameChangeOfferMessage, data => setPaidNameChangeOffer(data.offer)),

        on(ReservedNamesMessage, data => onReservedNames(data.reservedNames)),

        on(CheckUserNameResultMessage, (data) => {
            if (data.paidNameChange) onPaidNameChangeNameChecked(data.resultCode, data.name);
        }),

        on(PaidNameChangeResultMessage, data => onPaidNameChangeResult(send, data.result)),
    ]);
};
