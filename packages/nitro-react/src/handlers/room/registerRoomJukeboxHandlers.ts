import { RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { FurniListAddOrUpdateEventMessage, FurniListInvalidateEventMessage, FurniListRemoveEventMessage, FurniListRemoveMultipleEventMessage, GetSongInfoComposer, GetUserSongDisksComposer, JukeboxSongDisk, JukeboxSongDisksMessage, NowPlayingMessage, UserSongDisksInventoryMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { roomStore } from '#base/context/room';
import { soundStore } from '#base/context/sound';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * What the playlist editor is told by three messages. Any of it can be missing until they have all
 * arrived.
 */
export type JukeboxData = {
    /** Your own disks: the disk id against the song on it. */
    songDisks?: Record<number, number>;
    maxLength?: number;
    /** The disks in the jukebox, in playing order (`JukeboxSongDisksMessage`, not the sound machine's `PlayListMessage`). */
    playList?: JukeboxSongDisk[];
    nowPlayingSongId?: number;
};

/**
 * A jukebox keeps nothing on the furni: the disks in it and your own disks arrive separately, and
 * the editor needs all of it at once. Each message merges what it knows into the open request.
 *
 * A disk only carries its song's id, so a name the client has not been told is asked for as soon as
 * the disk turns up. The editor reads the names from `soundStore.songInfoById`.
 *
 * Your own disks are only ever sent when asked for, so they are asked for again each time your
 * inventory changes while the editor is open: a disk put in the jukebox or taken out moves them.
 */
export const registerRoomJukeboxHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { mergeRoomWidgetData } = roomStore.getState();

    const merge = (data: Partial<JukeboxData>) => {
        mergeRoomWidgetData<JukeboxData>(RoomObjectWidgetRequestEvent.JUKEBOX_PLAYLIST_EDITOR, data);
    };

    /** Asks for whatever names are still missing, in one request rather than one each. */
    const requestMissingSongs = (songIds: number[]) => {
        const known = soundStore.getState().songInfoById;
        const missing = songIds.filter(songId => !!songId && !known[songId]);

        if (!missing.length) return;

        send(new GetSongInfoComposer({ songIds: [ ...new Set(missing) ] }));
    };

    const refreshSongDisks = () => {
        if (roomStore.getState().openWidgets[RoomObjectWidgetRequestEvent.JUKEBOX_PLAYLIST_EDITOR]) send(new GetUserSongDisksComposer({}));
    };

    return subscribeAll(subscribe, [
        on(UserSongDisksInventoryMessage, (data) => {
            merge({ songDisks: data.songDisks });
            requestMissingSongs(Object.values(data.songDisks));
        }),

        on(JukeboxSongDisksMessage, (data) => {
            merge({ maxLength: data.maxLength, playList: data.songDisks });
            requestMissingSongs(data.songDisks.map(disk => disk.songId));
        }),

        on(NowPlayingMessage, (data) => {
            roomStore.getState().setNowPlayingSongId(data.currentSongId);
            merge({ nowPlayingSongId: data.currentSongId });
            requestMissingSongs([ data.currentSongId ]);
        }),

        on(FurniListInvalidateEventMessage, refreshSongDisks),
        on(FurniListAddOrUpdateEventMessage, refreshSongDisks),
        on(FurniListRemoveEventMessage, refreshSongDisks),
        on(FurniListRemoveMultipleEventMessage, refreshSongDisks),
    ]);
};
