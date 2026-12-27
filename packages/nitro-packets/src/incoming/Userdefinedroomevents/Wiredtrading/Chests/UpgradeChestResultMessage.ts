// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type UpgradeChestResultMessageType = {
    chestId: number;
    /** 0 is success. */
    resultCode: number;
};

export class UpgradeChestResultMessage implements IIncomingPacket<UpgradeChestResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): UpgradeChestResultMessageType {
        const packet: UpgradeChestResultMessageType = {
            chestId: wrapper.readInt(),
            resultCode: wrapper.readInt(),
        };

        return packet;
    }
}
