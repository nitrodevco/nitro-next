// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ControlYoutubeDisplayPlaybackComposerType = {
    objectId: number;
    /** 0 pause, 1 play, 2 the next video, 3 the one before it. */
    commandId: number;
};

export class ControlYoutubeDisplayPlaybackComposer implements IOutgoingPacket<ControlYoutubeDisplayPlaybackComposerType> {
    public constructor(private params: ControlYoutubeDisplayPlaybackComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.commandId,
        ];
    }
}
