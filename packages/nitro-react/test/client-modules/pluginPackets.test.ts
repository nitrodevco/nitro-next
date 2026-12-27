import assert from 'node:assert/strict';
import { test } from 'node:test';

import { stopPluginMessages, syncPluginMessages } from '../../src/client-modules/pluginMessages';
import { claimPluginComposer, claimPluginParser, isPluginPacketListed, sendPluginPacket, stopPluginPackets, syncPluginPackets } from '../../src/client-modules/pluginPackets';

class Request {
    public parse() {
        return { asked: true };
    }
}

class Answer {
    public constructor(private readonly params: { value: number }) { }

    public compose() {
        return [ this.params.value ];
    }
}

type Ctor = abstract new (...args: never[]) => object;

/** The connection as the socket keeps it: a class at a header each way, and who listens to a parser. */
const fakeSocket = () => {
    const incoming = new Map<number, Ctor>();
    const outgoing = new Map<number, Ctor>();
    const listeners = new Map<Ctor, (data: object) => void>();
    const sent: { header: number; values: unknown[] }[] = [];
    const socket = {
        registerExtensionPacket: ({ direction, header, ctor }: { direction: 'incoming' | 'outgoing'; header: number; ctor: Ctor }) => {
            const map = (direction === 'incoming') ? incoming : outgoing;

            if (map.has(header)) return undefined;

            map.set(header, ctor);

            return () => map.delete(header);
        },
        subscribe: (ctor: Ctor, listener: (data: object) => void) => {
            listeners.set(ctor, listener);

            return () => listeners.delete(ctor);
        },
        send: (...packets: { compose: () => unknown[] }[]) => {
            for (const packet of packets) {
                const header = [ ...outgoing ].find(([ , ctor ]) => packet instanceof ctor)?.[0];

                assert.ok(header !== undefined, 'sent a composer that has no header');
                sent.push({ header, values: packet.compose() });
            }
        },
    };

    /** A packet arriving at `header`: parsed by the class there and handed to its listener, as the socket does. */
    const receive = (header: number) => {
        const ctor = incoming.get(header) as (new () => { parse: () => object }) | undefined;

        if (!ctor) return false;

        listeners.get(ctor)?.(new ctor().parse());

        return true;
    };

    return { socket: socket as never, receive, sent, incoming, outgoing };
};

// The case that needed it: a plugin's packet has no number of its own any more, only the one the server lists for its name.
void test('a packet claimed by name is read and sent at the header the server lists, and moves when the list does', () => {
    const { socket, receive, sent } = fakeSocket();
    const heard: object[] = [];
    const unclaimParser = claimPluginParser('bugreport.request', Request, data => heard.push(data));
    const unclaimComposer = claimPluginComposer('bugreport.capture', Answer);

    try {
        assert.equal(isPluginPacketListed('bugreport.capture'), false);
        assert.equal(receive(32767), false);

        syncPluginPackets(socket, new Map([ [ 'bugreport.request', 32767 ], [ 'bugreport.capture', 32766 ] ]));

        assert.equal(isPluginPacketListed('bugreport.capture'), true);
        assert.equal(receive(32767), true);
        assert.deepEqual(heard, [ { asked: true } ]);

        sendPluginPacket('bugreport.capture', new Answer({ value: 1 }));
        assert.deepEqual(sent, [ { header: 32766, values: [ 1 ] } ]);

        // Another plugin loaded: the server listed the names again, at other headers.
        syncPluginPackets(socket, new Map([ [ 'bugreport.request', 32765 ], [ 'bugreport.capture', 32764 ] ]));

        assert.equal(receive(32767), false);
        assert.equal(receive(32765), true);
        assert.equal(heard.length, 2);

        sendPluginPacket('bugreport.capture', new Answer({ value: 2 }));
        assert.deepEqual(sent[1], { header: 32764, values: [ 2 ] });
    } finally {
        unclaimParser?.();
        unclaimComposer?.();
        stopPluginPackets();
    }
});

void test('what is sent before the server lists the name goes out when it does, the last few of it', () => {
    const { socket, sent } = fakeSocket();
    const unclaim = claimPluginComposer('clienterrors.report', Answer);

    try {
        for (let value = 1; value <= 20; value++) sendPluginPacket('clienterrors.report', new Answer({ value: value }));

        assert.deepEqual(sent, []);

        syncPluginPackets(socket, new Map([ [ 'clienterrors.report', 32000 ] ]));

        assert.equal(sent.length, 16);
        assert.deepEqual(sent[0], { header: 32000, values: [ 5 ] });
        assert.deepEqual(sent[15], { header: 32000, values: [ 20 ] });
    } finally {
        unclaim?.();
        stopPluginPackets();
    }
});

void test('a name has one parser and one composer, and a claim given up leaves its header free', () => {
    const { socket, incoming, outgoing } = fakeSocket();
    const first = claimPluginParser('skills.state', Request, () => undefined);

    try {
        assert.equal(claimPluginParser('skills.state', Request, () => undefined), undefined);

        syncPluginPackets(socket, new Map([ [ 'skills.state', 31000 ] ]));
        assert.equal(incoming.size, 1);

        first?.();
        assert.equal(incoming.size, 0);

        // The connection closed: nothing stays at a header, and nothing waits for the next one.
        const unclaim = claimPluginComposer('skills.state', Answer);

        assert.equal(outgoing.size, 1);
        stopPluginPackets();
        assert.equal(outgoing.size, 0);
        sendPluginPacket('skills.state', new Answer({ value: 1 }));
        stopPluginPackets();
        syncPluginPackets(socket, new Map([ [ 'skills.state', 31000 ] ]));
        unclaim?.();
    } finally {
        stopPluginPackets();
    }
});

void test('the server\'s list names a hand-written packet as an entry with no schema, beside the plugins\' messages', () => {
    const { socket, receive, incoming } = fakeSocket();
    const heard: object[] = [];
    const unclaim = claimPluginParser('skills.state', Request, data => heard.push(data));

    try {
        syncPluginMessages(socket, [ { name: 'skills.state', header: 32767, schema: '' }, { name: 'skills.train', header: 32766, schema: '[["skill","int"]]' } ]);

        // The message has its own parser at its header; the packet is the module's, at the header listed for its name.
        assert.equal(incoming.size, 2);
        assert.equal(receive(32767), true);
        assert.deepEqual(heard, [ { asked: true } ]);

        stopPluginMessages();
        assert.equal(incoming.size, 0);
    } finally {
        unclaim?.();
        stopPluginMessages();
    }
});
