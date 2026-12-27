/**
 * The targeted offer packets (`OfferController`), and the request it sends.
 *
 * - `GetNextTargetedOfferComposer` goes out on the user object's arrival: product data is loaded
 *   before the client mounts, so that is the first moment both it and the session are there.
 * - An offer in tracking state 4 (`TARGETED_OFFER_STATE_MINIMIZED`) docks in the toolbar, any other
 *   opens its dialog. Its expiry time is taken when the packet lands.
 * - With no targeted offer, the page's `TargetedWebOffer.checkOffer` is called, with
 *   `targetedWebOfferCheckResponse` and `targetedWebOfferCheckFailed` published on the page for it
 *   to answer through. A Habbo Mall offer goes to `onHabboMallOffer`; the failure callback does
 *   nothing, and a page without the function is no answer. The unsubscribe takes the callbacks off
 *   the page.
 *
 * The dialog reads the purse from `userStore`, so it follows every update on its own.
 */
import { GetNextTargetedOfferComposer, TargetedOfferEventMessage, TargetedOfferNotFoundEventMessage, UserObjectMessage } from '@nitrodevco/nitro-packets';

import { maximizeTargetedOffer, minimizeTargetedOffer, onHabboMallOffer } from '#base/commands';
import { Send, WebSocketConnection } from '#base/context/communication';
import { createHabboMallOffer, createTargetedOffer, TARGETED_OFFER_STATE_MINIMIZED } from '#base/context/targeted-offers';
import { tryCallPageFunction } from '#base/utils';

import { on, subscribeAll } from '../packetSubscriptions';

const MALL_OFFER_RESULT_CALLBACK = 'targetedWebOfferCheckResponse';
const MALL_OFFER_FAILED_CALLBACK = 'targetedWebOfferCheckFailed';

const startMallOfferHelper = (send: Send) => {
    Reflect.set(globalThis, MALL_OFFER_RESULT_CALLBACK, (data: unknown) => {
        if ((data === null) || (data === undefined)) return;

        onHabboMallOffer(send, createHabboMallOffer(Object(data) as Record<string, unknown>));
    });
    Reflect.set(globalThis, MALL_OFFER_FAILED_CALLBACK, () => {});

    tryCallPageFunction('TargetedWebOffer.checkOffer');
};

const disposeMallOfferHelper = () => {
    Reflect.deleteProperty(globalThis, MALL_OFFER_RESULT_CALLBACK);
    Reflect.deleteProperty(globalThis, MALL_OFFER_FAILED_CALLBACK);
};

export const registerTargetedOfferHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const unsubscribe = subscribeAll(subscribe, [
        on(UserObjectMessage, () => send(new GetNextTargetedOfferComposer({}))),

        on(TargetedOfferEventMessage, (data) => {
            const offer = createTargetedOffer(data.data, performance.now());

            if (offer.trackingState === TARGETED_OFFER_STATE_MINIMIZED) minimizeTargetedOffer(send, offer);
            else maximizeTargetedOffer(send, offer);
        }),

        on(TargetedOfferNotFoundEventMessage, () => startMallOfferHelper(send)),
    ]);

    return () => {
        unsubscribe();
        disposeMallOfferHelper();
    };
};
