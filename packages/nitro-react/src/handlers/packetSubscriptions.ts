/**
 * The plumbing every `register<Feature>Handlers` file builds on: `on` describes one packet
 * listener, and `subscribeAll` attaches a list of them and hands back one unsubscribe.
 */
import { IncomingPacketConstructor } from '@nitrodevco/nitro-api';

import { WebSocketConnection } from '#base/context/communication';

type Subscribe = WebSocketConnection['subscribe'];

/** One listener, not yet attached. */
export type PacketSubscription = (subscribe: Subscribe) => () => void;

/** Generic so each handler's `data` is typed from its packet. */
export const on = <T extends object>(event: IncomingPacketConstructor<T>, handler: (data: T) => void): PacketSubscription =>
    subscribe => subscribe(event, handler);

export const subscribeAll = (subscribe: Subscribe, subscriptions: PacketSubscription[]) => {
    const unsubscribes = subscriptions.map(subscription => subscription(subscribe));

    return () => {
        for (const unsubscribe of unsubscribes) unsubscribe();
    };
};
