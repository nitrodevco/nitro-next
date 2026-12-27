// Body filled by hand: the packet sync must not replace it.
import { IChestItemType, IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SelfDonateItemComposerType = {
    type: IChestItemType;
    amount: number;
};

/**
 * Sent by `roomevents/misc/SelfDonationTool` (sandbox hotels only) with the three fields of the
 * chosen `ChestItemType` and an amount; a null poster id goes out as the empty string. Answered by
 * `SelfDonationResultMessage`. The packet tool files it under `Users/`.
 */
export class SelfDonateItemComposer implements IOutgoingPacket<SelfDonateItemComposerType> {
    public constructor(private params: SelfDonateItemComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.type.isWallItem,
            this.params.type.typeId,
            this.params.type.legacyPosterId ?? '',
            this.params.amount,
            // The furni's state, which only a picker left out of Habbo's release fills.
            '',
        ];
    }
}
