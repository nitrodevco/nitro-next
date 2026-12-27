// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The stats category (1 floor, 2 wall, 3 limited), the furni type and, for a poster, its poster id,
 * which is sent only when there is one.
 */
export type GetMarketplaceItemStatsComposerType = {
    category: number;
    furniTypeId: number;
    extraData: string | undefined;
};

export class GetMarketplaceItemStatsComposer implements IOutgoingPacket<GetMarketplaceItemStatsComposerType> {
    public constructor(private params: GetMarketplaceItemStatsComposerType) { }

    public compose(): (number | string | boolean)[] {
        const data: (number | string | boolean)[] = [];

        data.push(this.params.category);
        data.push(this.params.furniTypeId);

        if ((this.params.extraData !== undefined) && (this.params.extraData.length > 0)) data.push(this.params.extraData);

        return data;
    }
}
