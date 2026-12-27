import { NowPlayingMessageType } from '@nitrodevco/nitro-packets';

import { HabboMusicPrioritiesEnum } from '../HabboMusicPrioritiesEnum';
import type { HabboMusicController } from './HabboMusicController';

/**
 * A room's jukeboxes (`JukeboxPlayListController`). The server keeps the list and says what plays;
 * this plays that song at the room priority from where the room is in it, and asks ahead for the
 * info and samples of the next. It stops only what it started, so a jukebox that plays nothing
 * leaves a sound machine's song, at the same priority, alone.
 *
 * Only the playback half is here; the playlist editor reads the disk list from the room store
 * (`registerRoomJukeboxHandlers`).
 */
export class JukeboxPlayListController {
    private _disposed = false;
    private _isPlaying = false;
    private _nowPlayingSongId = -1;
    private _playPosition = -1;

    constructor(private readonly _musicController: HabboMusicController) {}

    public get priority(): number {
        return HabboMusicPrioritiesEnum.PRIORITY_ROOM_PLAYLIST;
    }

    public get nowPlayingSongId(): number {
        return this._nowPlayingSongId;
    }

    public get playPosition(): number {
        return this._playPosition;
    }

    public get isPlaying(): boolean {
        return this._isPlaying;
    }

    public get disposed(): boolean {
        return this._disposed;
    }

    public dispose(): void {
        if (this._disposed) return;

        if (this._isPlaying) this.stopPlaying();

        this._disposed = true;
    }

    public stopPlaying(): void {
        this._musicController.stop(this.priority);
        this._nowPlayingSongId = -1;
        this._playPosition = -1;
        this._isPlaying = false;
    }

    /** The start position comes from `syncCount`, in milliseconds. */
    public onNowPlaying(data: NowPlayingMessageType): void {
        if (data.currentSongId >= 0) {
            this._isPlaying = true;
            this._musicController.playSong(data.currentSongId, HabboMusicPrioritiesEnum.PRIORITY_ROOM_PLAYLIST, data.syncCount / 1000, 0, 1, 1);
            this._nowPlayingSongId = data.currentSongId;
        } else if (this._isPlaying) {
            this.stopPlaying();
        }

        if (data.nextSongId >= 0) this._musicController.addSongInfoRequest(data.nextSongId);

        this._playPosition = data.currentPosition;
    }
}
