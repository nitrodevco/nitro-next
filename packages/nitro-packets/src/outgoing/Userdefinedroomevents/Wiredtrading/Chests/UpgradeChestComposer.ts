// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UpgradeChestComposerType = {
    chestId: number;
    /** How many capacity upgrades to buy: the amount dropdown's selection + 1, up to `wired.<coins|furni>_chest.max_upgrades`. */
    amount: number;
};

/** Answered by `UpgradeChestResultMessage`. */
export class UpgradeChestComposer implements IOutgoingPacket<UpgradeChestComposerType> {
    public constructor(private params: UpgradeChestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.chestId,
            this.params.amount,
        ];
    }
}
