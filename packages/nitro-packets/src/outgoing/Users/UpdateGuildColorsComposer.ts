// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UpdateGuildColorsComposerType = {
    groupId: number;
    primaryColorId: number;
    secondaryColorId: number;
};

export class UpdateGuildColorsComposer implements IOutgoingPacket<UpdateGuildColorsComposerType> {
    public constructor(private params: UpdateGuildColorsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.primaryColorId,
            this.params.secondaryColorId,
        ];
    }
}
