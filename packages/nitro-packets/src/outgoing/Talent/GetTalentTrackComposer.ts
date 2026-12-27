// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The talent track to send (`helper` or `citizenship`). */
export type GetTalentTrackComposerType = {
    trackName: string;
};

export class GetTalentTrackComposer implements IOutgoingPacket<GetTalentTrackComposerType> {
    public constructor(private params: GetTalentTrackComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.trackName,
        ];
    }
}
