/**
 * The jukebox playlist editor, its handlers, widget and view run together: a disk is named whether
 * its song's info arrived before the editor opened or only after it was asked for, the disks you own
 * are asked for again as your inventory changes, and its buttons play and pause the jukebox and
 * preview a disk.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as zustand from 'zustand';

import { loadModule, loadSource, readSource, transpile } from '../../../../tools/load-source.mjs';

const EDITOR = 'editor';
const JUKEBOX_ID = 90;
const SONG = { id: 7, code: '', songName: 'Sunset', data: '', length: 9000, creator: 'Ana' };

class GetSongInfoComposer {
    constructor(params) {
        this.params = params;
    }
}

class GetUserSongDisksComposer {}

const INVENTORY_CHANGES = { FurniListAddOrUpdateEventMessage: 'added', FurniListInvalidateEventMessage: 'invalidated', FurniListRemoveEventMessage: 'removed', FurniListRemoveMultipleEventMessage: 'removedMultiple' };
const packets = { ...INVENTORY_CHANGES, GetSongInfoComposer, GetUserSongDisksComposer, AddJukeboxDiskComposer: class {}, RemoveJukeboxDiskComposer: class {}, JukeboxSongDisksMessage: 'disks', NowPlayingMessage: 'playing', UserSongDisksInventoryMessage: 'inventory' };
const api = { RoomObjectWidgetRequestEvent: { JUKEBOX_PLAYLIST_EDITOR: EDITOR } };
const React = { createElement: (type, props) => props };

const loadComponent = (path, dependencies) => loadModule(transpile(readSource(`nitro-react/src/${path}.tsx`), { tsx: true }), dependencies, { React });

const openEditor = () => {
    const { soundStore } = loadSource('nitro-react/src/context/sound/store/SoundStore', { zustand });
    const room = {
        openWidgets: { [EDITOR]: { objectId: JUKEBOX_ID, data: {} } },
        setNowPlayingSongId: () => {},
        mergeRoomWidgetData: (type, change) => {
            const request = room.openWidgets[type];

            if (request) room.openWidgets[type] = { ...request, data: { ...request.data, ...change } };
        },
    };
    const sent = [];
    const used = [];
    const handlers = [];
    let selection = null;

    loadSource('nitro-react/src/handlers/room/registerRoomJukeboxHandlers', {
        '@nitrodevco/nitro-api': api,
        '@nitrodevco/nitro-packets': packets,
        '#base/context/room': { roomStore: { getState: () => room } },
        '#base/context/sound': { soundStore },
        '../packetSubscriptions': { on: (message, handler) => handlers.push([ message, handler ]), subscribeAll: () => () => {} },
    }).registerRoomJukeboxHandlers({ send: composer => sent.push(composer), subscribe: () => {} });

    const { FurniturePlaylistEditorWidget } = loadComponent('components/room/widgets/furniture/FurniturePlaylistEditorWidget', {
        react: { useEffect: () => {} },
        '@nitrodevco/nitro-api': api,
        '@nitrodevco/nitro-packets': packets,
        '#base/commands': {
            sendUseFurniture: (send, objectId, param) => used.push([ objectId, param ]),
            playSongPreview: songId => soundStore.getState().setPreviewSongId(songId),
            stopSongPreview: () => soundStore.getState().setPreviewSongId(undefined),
        },
        '#base/context/communication': { useWebSocketContext: () => ({ send: () => {} }) },
        '#base/context/room': { useRoomWidget: type => room.openWidgets[type], useRoomWidgetActions: () => ({ closeRoomWidget: () => {} }) },
        '#base/context/sound': { useSoundStore: selector => selector(soundStore.getState()) },
        '#base/views/room-widgets/furniture/FurniturePlaylistEditorView': { FurniturePlaylistEditorView: 'view' },
    });
    const { FurniturePlaylistEditorView } = loadComponent('views/room-widgets/furniture/FurniturePlaylistEditorView', {
        react: { useState: () => [ selection, (value) => {
            selection = value;
        } ] },
        '#base/context/system': { useWindowActions: () => ({ showWindow: () => {} }) },
        '#base/theme': { LayoutImage: name => name, TemplateWindow: 'window', useTemplate: id => id },
    });

    const props = () => FurniturePlaylistEditorWidget();
    const bindings = () => FurniturePlaylistEditorView(props()).bindings;
    const status = () => bindings().now_playing_container.added[0];
    const tap = (binding) => {
        assert.ok(!binding.disabled, 'the button is disabled');
        binding.onPointerTap({ stopPropagation: () => {} });
    };

    return {
        sent,
        used,
        room,
        tap,
        /** The sound manager's handler keeps every song the client is told of (`registerSoundManagerHandlers`). */
        learn: song => soundStore.getState().addSongInfo([ song ]),
        receive: (message, data) => handlers.filter(([ type ]) => type === message).forEach(([ , handler ]) => handler(data)),
        shown: () => {
            const { inventory, playList, nowPlaying } = props();
            const names = ({ songName, creator }) => `${songName} / ${creator}`;

            // Copied out of the module's own context, whose arrays are not this one's.
            return { inventory: [ ...inventory.map(names) ], playList: [ ...playList.map(names) ], nowPlaying };
        },
        status,
        disk: () => bindings().music_inventory_itemgrid.items[0].bindings,
        entry: index => bindings().playlist_editor_itemlist.items[index].bindings,
        preview: () => bindings().preview_play_container.added[0],
    };
};

const receiveDisks = (editor, playing = SONG.id) => {
    editor.receive('inventory', { songDisks: { 50: SONG.id } });
    editor.receive('disks', { maxLength: 10, songDisks: [ { diskId: 51, songId: SONG.id }, { diskId: 52, songId: SONG.id } ] });
    editor.receive('playing', { currentSongId: playing });
};

const NAMED = { inventory: [ 'Sunset / Ana' ], playList: [ 'Sunset / Ana', 'Sunset / Ana' ], nowPlaying: 'Sunset' };

await test('a song the client already knows is named, and not asked for again', () => {
    const editor = openEditor();

    editor.learn(SONG);
    receiveDisks(editor);

    assert.deepEqual(editor.shown(), NAMED);
    assert.equal(editor.sent.length, 0);
});

await test('an unknown song is blank until its info arrives', () => {
    const editor = openEditor();

    receiveDisks(editor);

    assert.deepEqual(editor.shown(), { inventory: [ ' / ' ], playList: [ ' / ', ' / ' ], nowPlaying: '' });
    assert.equal(editor.sent[0].params.songIds[0], SONG.id);

    editor.learn(SONG);

    assert.deepEqual(editor.shown(), NAMED);
});

for (const change of Object.values(INVENTORY_CHANGES)) {
    await test(`the disks you own are asked for again when your inventory changes (${change}), while the editor is open`, () => {
        const editor = openEditor();
        const requests = () => editor.sent.filter(composer => composer instanceof GetUserSongDisksComposer).length;

        editor.receive(change, {});
        assert.equal(requests(), 1);

        editor.room.openWidgets = {};
        editor.receive(change, {});
        assert.equal(requests(), 1);
    });
}

await test('a stopped jukebox plays from the entry selected, or from the first', () => {
    const editor = openEditor();

    receiveDisks(editor, -1);
    assert.equal(editor.status().key, 'play_now');

    editor.tap(editor.status().bindings.play_now_button);
    editor.tap(editor.entry(1)['']);
    editor.tap(editor.status().bindings.play_now_button);

    assert.deepEqual(editor.used, [ [ JUKEBOX_ID, 0 ], [ JUKEBOX_ID, 1 ] ]);
});

await test('a playing jukebox is paused, its song\'s name known or not', () => {
    const editor = openEditor();

    receiveDisks(editor);
    assert.equal(editor.status().key, 'now_playing');

    editor.tap(editor.status().bindings.button_pause);

    assert.deepEqual(editor.used, [ [ JUKEBOX_ID, 0 ] ]);
});

await test('a disk of yours is previewed and stopped, from the disk or from the preview box', () => {
    const editor = openEditor();
    const icon = () => editor.disk().image_button_play_pause.asset;

    editor.learn(SONG);
    receiveDisks(editor);
    assert.match(icon(), /icon_play\.png$/);
    assert.equal(editor.preview().key, 'get_more_music');

    editor.tap(editor.disk().button_play_pause);
    assert.match(icon(), /icon_pause\.png$/);
    assert.equal(editor.preview().key, 'play_preview');
    assert.equal(editor.preview().bindings.preview_play_track_name.caption, 'Sunset');
    assert.equal(editor.preview().bindings.preview_play_author_name.caption, 'Ana');

    editor.tap(editor.disk().button_play_pause);
    assert.match(icon(), /icon_play\.png$/);

    editor.tap(editor.disk().button_play_pause);
    editor.tap(editor.preview().bindings.stop_preview_button);
    assert.match(icon(), /icon_play\.png$/);
    assert.equal(editor.used.length, 0);
});
