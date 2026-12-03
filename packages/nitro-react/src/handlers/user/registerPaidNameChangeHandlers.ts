/**
 * The listeners of build 128's paid name change (`_unmatched/UnknownClass_b2d590`'s constructor):
 * the offer and the reserved names the server pushes to a client that announced `paid_name_change`,
 * the answer to the window's check, and a change's result. What each does is
 * `paidNameChangeCommands`. Its fifth, on `UserRightsMessageEvent`, only refreshes the window: the
 * club it reads is the user store's here, which the open window watches.
 *
 * `CheckUserNameResult` also answers the new user flow's name box and the free name change
 * (`registerOnboardingHandlers`); this one takes only the answer for the name its window is
 * checking. A server that does not know the feature never sends the offer, and the window says
 * changes are unavailable.
 */
import { CheckUserNameResultMessage, PaidNameChangeOfferMessage, PaidNameChangeResultMessage, ReservedNamesMessage } from '@nitrodevco/nitro-packets';

import { onPaidNameChangeNameChecked, onPaidNameChangeResult, onReservedNames } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { userStore } from '#base/context/user';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerPaidNameChangeHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { setPaidNameChangeOffer } = userStore.getState();

    return subscribeAll(subscribe, [
        // The offer is kept as it arrives, the window open or not; an open window is refreshed on it (`refresh`).
        on(PaidNameChangeOfferMessage, data => setPaidNameChangeOffer(data.offer)),

        on(ReservedNamesMessage, data => onReservedNames(data.reservedNames)),

        on(CheckUserNameResultMessage, data => onPaidNameChangeNameChecked(data.resultCode, data.name)),

        on(PaidNameChangeResultMessage, data => onPaidNameChangeResult(send, data.result)),
    ]);
};
