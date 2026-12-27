import { TraxSequencer } from '../trax/TraxSequencer';

/**
 * A song the music controller knows (`SongDataEntry`): what `TraxSongInfoMessage` or a playlist said
 * about it, the score (`songData`) once the info is in, and its sequencer once its samples are asked
 * for.
 */
export class SongDataEntry {
    public soundObject: TraxSequencer | null;
    public songData = '';
    public diskId = -1;
    /** Seconds into the song at which a sound machine's list resumes it. */
    public startPlayHeadPos = 0;

    constructor(
        public readonly id: number,
        /** Milliseconds. */
        public readonly length: number,
        public readonly name: string,
        public readonly creator: string,
        soundObject: TraxSequencer | null,
    ) {
        this.soundObject = soundObject;
    }

    public get loaded(): boolean {
        return !!this.soundObject?.ready;
    }
}
