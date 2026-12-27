// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SetClothingChangeDataComposerType = {
    objectId: number;
    /** Which of the booth's two outfits is being replaced: "M" or "F". */
    gender: string;
    /** The outfit itself. The booth keeps one per gender and only this one changes. */
    figure: string;
};

export class SetClothingChangeDataComposer implements IOutgoingPacket<SetClothingChangeDataComposerType> {
    public constructor(private params: SetClothingChangeDataComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.gender,
            this.params.figure,
        ];
    }
}
