// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type JoinHabboGroupComposerType = {
    groupId: number;
};

export class JoinHabboGroupComposer implements IOutgoingPacket<JoinHabboGroupComposerType> {
    public constructor(private params: JoinHabboGroupComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
        ];
    }
}
