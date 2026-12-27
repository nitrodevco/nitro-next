import { IRoomWidgetRequest, RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { GetSongInfoComposer, ITraxSongInfoSong, JukeboxSongDisk, JukeboxSongDisksMessage, NowPlayingMessage, TraxSongInfoMessage, UserSongDisksInventoryMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { roomStore } from '#base/context/room';
import { soundStore } from '#base/context/sound';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * What the playlist editor is told by four messages. Any of it can be missing until they have all
 * arrived.
 */
export type JukeboxData = {
    /** Your own disks: the disk id against the song on it. */
    songDisks?: Record<number, number>;
    maxLength?: number;
    /** The disks in the jukebox, in playing order (`JukeboxSongDisksMessage`, not the sound machine's `PlayListMessage`). */
    playList?: JukeboxSongDisk[];
    /** Whatever names the client has been told, by song id. */
    songs?: Record<number, ITraxSongInfoSong>;
    nowPlayingSongId?: number;
};

/**
 * A jukebox keeps nothing on the furni: the disks in it, your own disks and the song names arrive
 * separately, and the editor needs all of it at once. Each message merges what it knows into the
 * open request.
 *
 * A disk only carries its song's id, so a name the client has not been told is asked for as soon as
 * the disk turns up.
 */
export const registerRoomJukeboxHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const getRequest = () => roomStore.getState().openWidgets[RoomObjectWidgetRequestEvent.JUKEBOX_PLAYLIST_EDITOR] as IRoomWidgetRequest<JukeboxData> | undefined;
    const { mergeRoomWidgetData } = roomStore.getState();

    const merge = (data: Partial<JukeboxData> | ((previous: Partial<JukeboxData>) => Partial<JukeboxData>)) => {
        mergeRoomWidgetData<JukeboxData>(RoomObjectWidgetRequestEvent.JUKEBOX_PLAYLIST_EDITOR, data);
    };

    /** Asks for whatever names are still missing, in one request rather than one each. */
    const requestMissingSongs = (songIds: number[]) => {
        const known = { ...soundStore.getState().songInfoById, ...(getRequest()?.data?.songs ?? {}) };
        const missing = songIds.filter(songId => !!songId && !known[songId]);

        if (!missing.length) return;

        send(new GetSongInfoComposer({ songIds: [ ...new Set(missing) ] }));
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

        // Two batches of names can land between renders, so the map is built from what the store
        // holds rather than what this render saw.
        on(TraxSongInfoMessage, (data) => {
            merge((previous) => {
                const songs = { ...previous.songs };

                for (const song of data.songs) songs[song.id] = song;

                return { songs };
            });
        }),

        on(NowPlayingMessage, (data) => {
            roomStore.getState().setNowPlayingSongId(data.currentSongId);
            merge({ nowPlayingSongId: data.currentSongId });
            requestMissingSongs([ data.currentSongId ]);
        }),
    ]);
};
