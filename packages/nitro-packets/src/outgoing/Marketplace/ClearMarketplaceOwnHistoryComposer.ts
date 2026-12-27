// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Mark the sold (2) or expired (3) own offers seen. */
export type ClearMarketplaceOwnHistoryComposerType = {
    category: number;
};

export class ClearMarketplaceOwnHistoryComposer implements IOutgoingPacket<ClearMarketplaceOwnHistoryComposerType> {
    public constructor(private params: ClearMarketplaceOwnHistoryComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.category,
        ];
    }
}
