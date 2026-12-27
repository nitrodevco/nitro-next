// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetYoutubeDisplayStatusComposerType = {
    objectId: number;
};

export class GetYoutubeDisplayStatusComposer implements IOutgoingPacket<GetYoutubeDisplayStatusComposerType> {
    public constructor(private params: GetYoutubeDisplayStatusComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
