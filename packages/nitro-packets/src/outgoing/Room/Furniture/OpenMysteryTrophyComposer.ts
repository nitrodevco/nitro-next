// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type OpenMysteryTrophyComposerType = {
    objectId: number;
    /** What the winner wants engraved on it; it cannot be changed afterwards. */
    inscription: string;
};

export class OpenMysteryTrophyComposer implements IOutgoingPacket<OpenMysteryTrophyComposerType> {
    public constructor(private params: OpenMysteryTrophyComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.inscription,
        ];
    }
}
