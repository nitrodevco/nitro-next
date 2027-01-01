/**
 * The client's own chat commands in the completion (`chatInputClientCommands`): every `:word` the
 * command handlers run is offered, to a user for whom it does something.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import { completeChatCommand, mergeChatCommands } from '../../src/utils/chatCommandCompletion';
import { ChatInputClientCommandRights, chatInputClientCommands } from '../../src/views/room-widgets/chat-input/chatInputClientCommands';

const COMMANDS = path.join(import.meta.dirname, '../../src/commands');
/** Opens nothing here, or is only passed on to the server, which lists its own. */
const NOT_OFFERED = [ 'mail', 'moonwalk', 'habnam', 'yyxxabxa', 'mutepets', 'mpgame' ];

const NO_RIGHTS: ChatInputClientCommandRights = {
    wired: false,
    staff: false,
    ambassador: false,
    vip: false,
    camera: false,
    anyRoomController: false,
    furniChooserAnyRoom: false,
    roomStateAnyRoom: false,
    news: false,
    expression67: false,
    selfDonation: false,
};
const ALL_RIGHTS = Object.fromEntries(Object.keys(NO_RIGHTS).map(key => [ key, true ])) as unknown as ChatInputClientCommandRights;

const commandsOf = (rights: Partial<ChatInputClientCommandRights> = {}) => chatInputClientCommands((key, fallback) => fallback ?? key, { ...NO_RIGHTS, ...rights });
const wordsOf = (rights?: Partial<ChatInputClientCommandRights>) => commandsOf(rights).flatMap(x => [ x.name, ...x.aliases ]);
const offered = (text: string, controllerLevel: number, rights?: Partial<ChatInputClientCommandRights>) => completeChatCommand({ text, commands: commandsOf(rights), controllerLevel, roomUserNames: [ 'Alice' ], serverValues: null })
    .suggestions.map(x => x.label);

const handled = [ 'room/roomChatCommands.ts', 'wired/wiredChatCommands.ts' ]
    .flatMap(file => [ ...readFileSync(path.join(COMMANDS, file), 'utf8').matchAll(/case ':(\w+)'/g) ].map(x => x[1]));

void test('every command the client runs is offered, and nothing it does not run', () => {
    const words = new Set([ ...wordsOf(ALL_RIGHTS), ...wordsOf() ]);

    assert.ok(handled.length > 50, 'the handlers were read');
    assert.deepEqual(handled.filter(x => !words.has(x)).sort(), [ ...NOT_OFFERED ].sort());
    assert.deepEqual([ ...words ].filter(x => !handled.includes(x)).sort(), [ 'shout', 'speak', 'whisper' ]);
});

void test('no two commands share a word', () => {
    for (const words of [ wordsOf(ALL_RIGHTS), wordsOf() ]) assert.equal(new Set(words).size, words.length);
});

void test('a user without rights is offered what works for everyone', () => {
    assert.deepEqual(offered(':sig', 0), [ ':sign <number>' ]);
    assert.deepEqual(offered(':screens', 0), [ ':screenshot [options]' ]);
    assert.deepEqual(offered(':ignore ', 0), [ 'Alice' ]);

    for (const text of [ ':furn', ':picka', ':kic', ':floo', ':rollb', ':kis', ':camer', ':aaler', ':donat', ':playt' ]) assert.deepEqual(offered(text, 0), [], text);
});

void test('room rights and the gates that stand in for them open the room\'s commands', () => {
    assert.deepEqual(offered(':furn', 1), [ ':furni' ]);
    assert.deepEqual(offered(':furn', 0, { ambassador: true }), [ ':furni' ]);
    assert.deepEqual(offered(':ejectp', 1), []);
    assert.deepEqual(offered(':ejectp', 4), [ ':ejectpets' ]);
    assert.deepEqual(offered(':ejectp', 0, { anyRoomController: true }), [ ':ejectpets' ]);
    assert.deepEqual(offered(':rollb', 0, { roomStateAnyRoom: true }), [ ':rollback' ]);
});

void test('staff get the server\'s :kick and :mute, everyone else the client\'s', () => {
    const serverKick = { ...commandsOf()[0], name: 'kick', aliases: [], category: 'Moderation' };
    const categoryOf = (staff: boolean) => mergeChatCommands(commandsOf({ staff }), [ serverKick ]).filter(x => x.name === 'kick').map(x => x.category);

    assert.deepEqual(categoryOf(true), [ 'Moderation' ]);
    assert.deepEqual(categoryOf(false), [ 'Client' ]);
});

void test('a chat mode goes by its localized word', () => {
    const commands = chatInputClientCommands((key, fallback) => (key === 'widgets.chatinput.mode.whisper') ? ':susurrar' : (fallback ?? key), NO_RIGHTS);

    assert.equal(commands[0].usage, ':susurrar <who> <message>');
});
