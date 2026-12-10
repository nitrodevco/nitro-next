/**
 * Not Flash's: the packets of Turbo's plugins that are read and written by hand (Turbo's
 * `docs/plugin-packets.md`). A plugin's packet has a name and no fixed header: the server gives it
 * one as the plugin loads and lists it beside the plugins' messages (`TurboPluginMessagesMessage`,
 * an entry with no schema). This keeps every parser and composer claimed by name - a client
 * module's (`api.packets`) and the client's own extensions' - and puts each at its header whenever
 * the server's list arrives or changes, so nothing in the client names a plugin packet by number.
 */
import { IncomingPacketConstructor, IOutgoingPacket, NitroLogger, OutgoingPacketConstructor } from '@nitrodevco/nitro-api';

import { WebSocketConnection } from '#base/context/communication';

type Listener = (data: object) => void;

type Claim = {
    name: string;
    direction: 'incoming' | 'outgoing';
    ctor: IncomingPacketConstructor<object> | OutgoingPacketConstructor<object>;
    listener?: Listener;
    /** What was sent before the server listed the name, to go out when it does. */
    waiting?: IOutgoingPacket<object>[];
    unbind?: () => void;
};

/** How many packets a composer keeps for a name the server has not listed yet; the oldest go first. */
const MAX_WAITING = 16;

let connection: WebSocketConnection | undefined;
let headers: ReadonlyMap<string, number> = new Map();

const claims = new Map<string, Claim>();

const key = (direction: Claim['direction'], name: string) => `${direction}:${name}`;

const bind = (claim: Claim) => {
    const header = headers.get(claim.name);

    if (!connection || (header === undefined) || claim.unbind) return;

    const unregister = connection.registerExtensionPacket((claim.direction === 'incoming')
        ? { direction: 'incoming', header, ctor: claim.ctor as IncomingPacketConstructor<object> }
        : { direction: 'outgoing', header, ctor: claim.ctor as OutgoingPacketConstructor<object> });

    if (!unregister) {
        NitroLogger.warn('ClientModules', `Plugin packet ${claim.name}: the ${claim.direction} header ${header} the server gave it is taken.`);

        return;
    }

    const unsubscribe = ((claim.direction === 'incoming') && claim.listener) ? connection.subscribe(claim.ctor as IncomingPacketConstructor<object>, claim.listener) : undefined;

    claim.unbind = () => {
        unsubscribe?.();
        unregister();
    };

    const waiting = claim.waiting;

    claim.waiting = undefined;

    if (waiting?.length) connection.send(...waiting);
};

const unbind = (claim: Claim) => {
    claim.unbind?.();
    claim.unbind = undefined;
};

const claim = (entry: Claim): (() => void) | undefined => {
    const id = key(entry.direction, entry.name);

    if (claims.has(id)) return undefined;

    claims.set(id, entry);
    bind(entry);

    return () => {
        if (claims.get(id) !== entry) return;

        unbind(entry);
        claims.delete(id);
    };
};

/**
 * Reads the plugin packet `name` with `ctor` and hands each to `listener`, from whenever the server
 * lists the name. Returns its removal - `undefined` when the name already has a parser.
 */
export const claimPluginParser = <T extends object>(name: string, ctor: IncomingPacketConstructor<T>, listener: (data: T) => void) =>
    claim({ name, direction: 'incoming', ctor, listener });

/**
 * Sends `ctor` as the plugin packet `name`, from whenever the server lists the name: sent through
 * the connection before that it is dropped as a composer with no header, through `sendPluginPacket`
 * it waits. Returns its removal - `undefined` when the name already has a composer.
 */
export const claimPluginComposer = <T extends object>(name: string, ctor: OutgoingPacketConstructor<T>) =>
    claim({ name, direction: 'outgoing', ctor });

/**
 * Sends a packet of the composer claimed for `name`. Before the server has listed the name it is
 * kept (the last few) and goes out when the list arrives: an extension the server accepted may have
 * something to say between that answer and the list that follows it.
 */
export const sendPluginPacket = (name: string, packet: IOutgoingPacket<object>) => {
    const entry = claims.get(key('outgoing', name));

    if (!entry) {
        NitroLogger.warn('ClientModules', `Plugin packet ${name}: no composer was claimed for it; not sent.`);

        return;
    }

    if (entry.unbind && connection) {
        connection.send(packet);

        return;
    }

    entry.waiting = [ ...(entry.waiting ?? []), packet ].slice(-MAX_WAITING);
};

/** Whether the server lists the plugin packet `name`, so a composer claimed for it would go out. */
export const isPluginPacketListed = (name: string) => headers.has(name);

/** Takes the server's whole list of hand-written plugin packets, replacing the last: every claim moves to its new header. */
export const syncPluginPackets = (socket: WebSocketConnection, listed: ReadonlyMap<string, number>) => {
    for (const entry of claims.values()) unbind(entry);

    connection = socket;
    headers = listed;

    for (const entry of claims.values()) bind(entry);
};

/** Forgets the list: the connection closed, or the server declined `client.messages`. The claims stay for the next list. */
export const stopPluginPackets = () => {
    for (const entry of claims.values()) {
        unbind(entry);
        entry.waiting = undefined;
    }

    connection = undefined;
    headers = new Map();
};
