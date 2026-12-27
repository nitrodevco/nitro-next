// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type CreditFurniRedeemComposerType = {
    objectId: number;
};

export class CreditFurniRedeemComposer implements IOutgoingPacket<CreditFurniRedeemComposerType> {
    public constructor(private params: CreditFurniRedeemComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
