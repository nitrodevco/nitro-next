/**
 * A chat line's bubble width: the one the server forces for it (a wired message's "chat bubble width"),
 * else the viewer's own setting (`ChatMessageParser.chatBubbleWidthOverride`, `PooledChatBubble.recreate`).
 * 0 is a width of its own - wide - so the parsers may not default to it.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createLoader } from './load-source.mjs';

const load = createLoader();
const api = { '@nitrodevco/nitro-api': { RoomChatBubbleWidthType: { Wide: 0, Normal: 1, Thin: 2 } } };
const { chatBubbleWidthFor } = load(new URL('../packages/nitro-theme/src/chat/ChatBubbleWidthSetting.ts', import.meta.url), api);

/** A message of these values, read in turn; `bytesAvailable` while some are left. */
const wrapperOf = (values) => {
    const left = [ ...values ];
    const read = () => left.shift();

    return {
        get bytesAvailable() {
            return left.length > 0;
        },
        readInt: read,
        readString: read,
        readBoolean: read,
    };
};

/** Index, text, gesture, style, no links, tracking id, receiver. */
const LINE = [ 3, 'hello', 0, 34, 0, -1, -1 ];

for (const name of [ 'ChatMessage', 'ShoutMessage', 'WhisperMessage' ]) {
    const { [name]: Message } = load(new URL(`../packages/nitro-packets/src/incoming/Room/Chat/${name}.ts`, import.meta.url), api);
    const overrideOf = values => new Message().parse(wrapperOf(values)).chatBubbleWidthOverride;

    await test(`${name} reads the forced width, and none from a server that sends no such field`, () => {
        assert.equal(overrideOf([ ...LINE, 0 ]), 0);
        assert.equal(overrideOf([ ...LINE, 2, false ]), 2);
        assert.equal(overrideOf([ ...LINE, -1 ]), -1);
        assert.equal(overrideOf(LINE), -1);
        assert.equal(overrideOf(LINE.slice(0, 6)), -1);
    });
}

await test('a forced width wins over the setting of whoever sees the line', () => {
    for (const setting of [ 0, 1, 2 ]) {
        assert.deepEqual([ 0, 1, 2 ].map(override => chatBubbleWidthFor(override, setting)), [ 2000, 350, 240 ]);
    }
});

await test('a line with none takes the setting', () => {
    assert.deepEqual([ 0, 1, 2 ].map(setting => chatBubbleWidthFor(-1, setting)), [ 2000, 350, 240 ]);
});
