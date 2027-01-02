import { RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { AddJukeboxDiskComposer, RemoveJukeboxDiskComposer } from '@nitrodevco/nitro-packets';
import { useEffect } from 'react';

import { playSongPreview, sendUseFurniture, stopSongPreview } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoomWidget, useRoomWidgetActions } from '#base/context/room';
import { useSoundStore } from '#base/context/sound';
import { JukeboxData } from '#base/handlers';
import { FurniturePlaylistEditorView, PlaylistEditorSong } from '#base/views/room-widgets/furniture/FurniturePlaylistEditorView';

/**
 * The jukebox playlist editor. Everything on screen comes from `registerRoomJukeboxHandlers`, which
 * the request handler sets going as the furni is used. The editor itself sends a disk added or
 * removed, and uses the jukebox to play or pause it for the room; a preview is heard by you alone.
 */
export const FurniturePlaylistEditorWidget = () => {
    const request = useRoomWidget<JukeboxData>(RoomObjectWidgetRequestEvent.JUKEBOX_PLAYLIST_EDITOR);
    const { closeRoomWidget } = useRoomWidgetActions();
    const { send } = useWebSocketContext();
    const songs = useSoundStore(x => x.songInfoById);
    const previewSongId = useSoundStore(x => x.previewSongId);

    // The preview stops with the window.
    useEffect(() => () => stopSongPreview(), []);

    const data = request?.data;

    if (!request || !data) return null;

    // The messages behind `data` arrive one at a time, so any part of it can still be missing.
    const playList = data.playList ?? [];

    const toSong = (id: number, songId: number): PlaylistEditorSong => ({
        id,
        songId,
        songName: songs[songId]?.songName ?? '',
        creator: songs[songId]?.creator ?? '',
        length: songs[songId]?.length ?? 0,
    });

    /*
     * A disk in your inventory names a song; the song is what has a title. Until the song's info has
     * arrived the title is blank, with no placeholder text.
     */
    const inventory = Object.entries(data.songDisks ?? {}).map(([ diskId, songId ]) => toSong(parseInt(diskId, 10), songId));

    // Nothing playing is -1.
    const nowPlayingSongId = data.nowPlayingSongId ?? -1;

    return (
        <FurniturePlaylistEditorView
            inventory={inventory}
            playList={playList.map(disk => toSong(disk.diskId, disk.songId))}
            maxLength={data.maxLength ?? 0}
            isPlaying={nowPlayingSongId >= 0}
            nowPlaying={songs[nowPlayingSongId]?.songName ?? ''}
            preview={(previewSongId !== undefined) ? toSong(previewSongId, previewSongId) : undefined}
            onAdd={diskId => send(new AddJukeboxDiskComposer({ diskId, slotNumber: playList.length }))}
            onRemove={slotNumber => send(new RemoveJukeboxDiskComposer({ slotNumber }))}
            onTogglePlay={position => sendUseFurniture(send, request.objectId, position)}
            onPreview={playSongPreview}
            onStopPreview={stopSongPreview}
            onClose={() => closeRoomWidget(RoomObjectWidgetRequestEvent.JUKEBOX_PLAYLIST_EDITOR)}
        />
    );
};
