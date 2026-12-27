// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type PurchaseFromCatalogAsGiftComposerType = {
    pageId: number;
    offerCode: number;
    extraParam: string;
    recieverName: string;
    message: string;
    boxStuffTypeId: number;
    boxTypeId: number;
    ribbonTypeId: number;
    showPurchaserName: boolean;
};

export class PurchaseFromCatalogAsGiftComposer implements IOutgoingPacket<PurchaseFromCatalogAsGiftComposerType> {
    public constructor(private params: PurchaseFromCatalogAsGiftComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.pageId,
            this.params.offerCode,
            this.params.extraParam,
            this.params.recieverName,
            this.params.message,
            this.params.boxStuffTypeId,
            this.params.boxTypeId,
            this.params.ribbonTypeId,
            this.params.showPurchaserName,
        ];
    }
}
