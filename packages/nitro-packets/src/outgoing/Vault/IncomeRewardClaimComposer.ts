// Body filled by hand: the packet sync must not replace it.
import { Byte, IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The reward category to claim, as a byte; -1 claims every category. */
export type IncomeRewardClaimComposerType = {
    rewardCategory: number;
};

export class IncomeRewardClaimComposer implements IOutgoingPacket<IncomeRewardClaimComposerType> {
    public constructor(private params: IncomeRewardClaimComposerType) { }

    public compose(): (number | string | boolean | Byte)[] {
        return [
            new Byte(this.params.rewardCategory),
        ];
    }
}
