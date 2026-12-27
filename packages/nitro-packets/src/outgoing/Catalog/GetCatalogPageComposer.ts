// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetCatalogPageComposerType = {
    pageId: number;
    offerId: number;
    catalogType: string;
};

export class GetCatalogPageComposer implements IOutgoingPacket<GetCatalogPageComposerType> {
    public constructor(private params: GetCatalogPageComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.pageId,
            this.params.offerId,
            this.params.catalogType,
        ];
    }
}
